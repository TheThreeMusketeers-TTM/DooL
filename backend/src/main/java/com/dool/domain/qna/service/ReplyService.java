package com.dool.domain.qna.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.dto.ReplyRequest;
import com.dool.domain.qna.dto.ReplyResponse;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.Reply;
import com.dool.domain.qna.event.ReplyWrittenEvent;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.ReplyRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 답글. 둘 다 답한 질문에서만, 두 사람 모두 양쪽 답 아래에 달 수 있다 (답 하나 아래에 대화처럼 이어진다).
 * 최대 120자이고, 고치기·지우기는 없다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReplyService {

    private static final int COUPLE_SIZE = 2;

    private final CoupleRepository coupleRepository;
    private final AnswerRepository answerRepository;
    private final ReplyRepository replyRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /** 답 하나에 달린 답글들, 단 순서대로 */
    public List<ReplyResponse> getReplies(Long userId, Long answerId) {
        Couple couple = findCouple(userId);
        Answer answer = findAnswer(couple, answerId);
        return replyRepository.findByAnswerIdOrderByCreatedAtAsc(answer.getId()).stream()
                .map(ReplyResponse::of)
                .toList();
    }

    /** 답글 달기. 둘 다 답하기 전이면 REPLY_BEFORE_BOTH_ANSWERED. 달면 {@link ReplyWrittenEvent}가 나간다 */
    @Transactional
    public ReplyResponse write(Long userId, Long answerId, ReplyRequest request) {
        Couple couple = findCouple(userId);
        Answer answer = findAnswer(couple, answerId);
        Long coupleQuestionId = answer.getCoupleQuestion().getId();
        if (answerRepository.findByCoupleQuestionId(coupleQuestionId).size() < COUPLE_SIZE) {
            throw new BusinessException(ErrorCode.REPLY_BEFORE_BOTH_ANSWERED);
        }
        User me = couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
        Reply reply = replyRepository.save(Reply.of(answer, me, request.content(), LocalDateTime.now(clock)));
        eventPublisher.publishEvent(new ReplyWrittenEvent(
                couple.getId(), coupleQuestionId, answer.getId(), reply.getId(),
                userId, couple.partnerOf(userId).getId()));
        return ReplyResponse.of(reply);
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    /** 우리 커플의 답만 찾는다. 다른 커플의 답은 없는 것처럼 다룬다 */
    private Answer findAnswer(Couple couple, Long answerId) {
        return answerRepository.findById(answerId)
                .filter(a -> a.getCoupleQuestion().getCouple().getId().equals(couple.getId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.ANSWER_NOT_FOUND));
    }
}
