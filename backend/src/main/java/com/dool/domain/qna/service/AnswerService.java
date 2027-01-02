package com.dool.domain.qna.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.dto.AnswerRequest;
import com.dool.domain.qna.dto.AnswerSideResponse;
import com.dool.domain.qna.dto.QuestionDetailResponse;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.QuestionType;
import com.dool.domain.qna.event.AnswerWrittenEvent;
import com.dool.domain.qna.event.BothAnsweredEvent;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.reward.event.MissionCompletedEvent;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.dool.global.storage.FileUploadService;
import com.dool.global.storage.UnusedFileEvent;
import com.dool.global.storage.UploadKind;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 답 쓰기·고치기·보기. 커플의 질문이면 날짜와 상관없이 답할 수 있다 (자물쇠 규칙: 둘 다 답할 때까지 질문이 남아 있다).
 * 상대 답 내용은 둘 다 답했을 때만 보여 준다. 답은 언제든 고칠 수 있고, 내 답만 고칠 수 있다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnswerService {

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final AnswerRepository answerRepository;
    private final FileUploadService fileUploadService;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /** 질문과 두 사람의 답 */
    public QuestionDetailResponse getQuestion(Long userId, Long coupleQuestionId) {
        Couple couple = findCouple(userId);
        return detail(couple, userId, findCoupleQuestion(couple, coupleQuestionId));
    }

    /**
     * 내 답 쓰기. 이미 답했으면 ALREADY_ANSWERED.
     * 쓰면 {@link AnswerWrittenEvent}가, 상대도 이미 답했으면 이어서 {@link BothAnsweredEvent}가 나간다.
     * 두 사람이 동시에 답해도 BothAnsweredEvent가 꼭 한 번 나가도록, 커플 행을 잠그고 READ COMMITTED로
     * 상대 답을 확인한다 (나중에 잠근 쪽이 먼저 쓴 답을 본다)
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public QuestionDetailResponse write(Long userId, Long coupleQuestionId, AnswerRequest request) {
        Couple couple = findCouple(userId);
        coupleRepository.findByIdForUpdate(couple.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        CoupleQuestion coupleQuestion = findCoupleQuestion(couple, coupleQuestionId);
        if (answerRepository.findByCoupleQuestionIdAndUserId(coupleQuestionId, userId).isPresent()) {
            throw new BusinessException(ErrorCode.ALREADY_ANSWERED);
        }
        Body body = validBody(coupleQuestion, request);
        LocalDateTime now = LocalDateTime.now(clock);
        try {
            answerRepository.saveAndFlush(Answer.of(
                    coupleQuestion, me(couple, userId), body.content(), body.photoUrl(), now));
        } catch (DataIntegrityViolationException e) {
            // 같은 사람이 거의 동시에 두 번 보낸 경우. (couple_question_id, user_id) 유니크 제약이 막는다
            throw new BusinessException(ErrorCode.ALREADY_ANSWERED);
        }

        Long partnerId = couple.partnerOf(userId).getId();
        eventPublisher.publishEvent(
                new AnswerWrittenEvent(couple.getId(), coupleQuestionId, userId, partnerId));
        boolean partnerAnswered = answerRepository.findByCoupleQuestionIdAndUserId(coupleQuestionId, partnerId).isPresent();
        // 지난 질문은 둘 다 답해야 넘어가므로, 새로 쓰는 답은 늘 오늘의 질문이다
        eventPublisher.publishEvent(new MissionCompletedEvent(couple.getId(), userId, partnerAnswered));
        if (partnerAnswered) {
            eventPublisher.publishEvent(new BothAnsweredEvent(
                    couple.getId(), coupleQuestionId, couple.getUser1().getId(), couple.getUser2().getId(),
                    now.toLocalDate()));
        }
        return detail(couple, userId, coupleQuestion);
    }

    /**
     * 내 답 고치기. 언제든 가능하고, 고치면 updated_at이 남는다. 상대 답이면 NOT_MY_ANSWER.
     * 사진을 바꾸면 {@link UnusedFileEvent}를 보내서 옛 사진 파일을 지운다
     */
    @Transactional
    public QuestionDetailResponse edit(Long userId, Long answerId, AnswerRequest request) {
        Couple couple = findCouple(userId);
        Answer answer = answerRepository.findById(answerId)
                .filter(a -> a.getCoupleQuestion().getCouple().getId().equals(couple.getId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.ANSWER_NOT_FOUND));
        if (!answer.getUser().getId().equals(userId)) {
            throw new BusinessException(ErrorCode.NOT_MY_ANSWER);
        }
        CoupleQuestion coupleQuestion = answer.getCoupleQuestion();
        Body body = validBody(coupleQuestion, request);
        String oldPhotoUrl = answer.getPhotoUrl();
        answer.edit(body.content(), body.photoUrl(), LocalDateTime.now(clock));
        if (oldPhotoUrl != null && !oldPhotoUrl.equals(body.photoUrl())) {
            eventPublisher.publishEvent(new UnusedFileEvent(oldPhotoUrl));
        }
        return detail(couple, userId, coupleQuestion);
    }

    private QuestionDetailResponse detail(Couple couple, Long userId, CoupleQuestion coupleQuestion) {
        List<Answer> answers = answerRepository.findByCoupleQuestionId(coupleQuestion.getId());
        User me = me(couple, userId);
        User partner = couple.partnerOf(userId);
        Answer mine = answerOf(answers, me);
        Answer theirs = answerOf(answers, partner);
        boolean bothAnswered = mine != null && theirs != null;
        return QuestionDetailResponse.of(
                coupleQuestion,
                AnswerSideResponse.of(me, mine, true),
                AnswerSideResponse.of(partner, theirs, bothAnswered));
    }

    private static Answer answerOf(List<Answer> answers, User user) {
        return answers.stream()
                .filter(answer -> answer.getUser().getId().equals(user.getId()))
                .findFirst()
                .orElse(null);
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    private CoupleQuestion findCoupleQuestion(Couple couple, Long coupleQuestionId) {
        return coupleQuestionRepository.findByIdAndCoupleId(coupleQuestionId, couple.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.COUPLE_QUESTION_NOT_FOUND));
    }

    private static User me(Couple couple, Long userId) {
        return couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
    }

    /** 질문 종류에 맞는 답인지 보고, 사진은 업로드 API로 올린 주소만 받는다 (아니면 INVALID_IMAGE_URL) */
    private Body validBody(CoupleQuestion coupleQuestion, AnswerRequest request) {
        Body body = Body.of(coupleQuestion.getQuestion().getType(), request);
        if (body.photoUrl() != null && !fileUploadService.isUploadedUrl(body.photoUrl(), UploadKind.IMAGE)) {
            throw new BusinessException(ErrorCode.INVALID_IMAGE_URL);
        }
        return body;
    }

    /** 질문 종류에 맞는 답 내용. 글 질문은 글만, 사진 질문은 사진 주소만 받고 나머지는 INVALID_INPUT */
    private record Body(String content, String photoUrl) {

        static Body of(QuestionType type, AnswerRequest request) {
            boolean hasContent = request.content() != null && !request.content().isBlank();
            boolean hasPhoto = request.photoUrl() != null && !request.photoUrl().isBlank();
            if (type == QuestionType.TEXT && hasContent && !hasPhoto) {
                return new Body(request.content(), null);
            }
            if (type == QuestionType.PHOTO && hasPhoto && !hasContent) {
                return new Body(null, request.photoUrl().trim());
            }
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
    }
}
