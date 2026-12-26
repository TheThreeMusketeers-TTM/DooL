package com.dool.domain.qna.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.dto.AnswerStatusResponse;
import com.dool.domain.qna.dto.TodayQuestionResponse;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.QuestionRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 오늘의 질문 (자물쇠 규칙). 따로 예약 작업을 돌리지 않고, 커플 중 누가 열 때 정한다.
 * <ul>
 *   <li>처음 열면 첫 질문을 준다</li>
 *   <li>지금 질문에 한 명이라도 안 답했으면 날짜가 지나도 그 질문을 계속 준다</li>
 *   <li>둘 다 답했으면, 둘 다 답한 날(늦게 답한 사람의 날짜, 한국 시간)의 다음 날 0시부터 다음 질문을 준다.
 *       그래서 하루에 최대 1개다</li>
 * </ul>
 * 다음 질문은 id 순서대로, 마지막으로 받은 질문의 id 다음으로 큰 id의 질문이다 (CSV 순서 = 나오는 순서).
 * 번호(♡)는 받은 순서대로 1, 2, 3…이고, date는 그 질문을 배정한 날이다.
 */
@Service
@RequiredArgsConstructor
public class TodayQuestionService {

    private static final int COUPLE_SIZE = 2;

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final PokeService pokeService;
    private final Clock clock;

    /**
     * READ COMMITTED로 돈다. MariaDB 기본(REPEATABLE READ)이면 잠금을 기다린 뒤 다시 확인해도
     * 트랜잭션 처음의 스냅샷을 읽어서, 상대가 방금 배정한 질문을 못 보고 중복으로 넣으려 할 수 있다
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TodayQuestionResponse getToday(Long userId) {
        LocalDate today = LocalDate.now(clock);
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));

        Optional<CoupleQuestion> last = coupleQuestionRepository.findFirstByCoupleIdOrderByNoDesc(couple.getId());
        CoupleQuestion current = last.filter(cq -> !readyForNext(cq, today))
                .orElseGet(() -> assignNext(couple.getId(), today));

        Set<Long> answeredUserIds = answerRepository.findByCoupleQuestionId(current.getId()).stream()
                .map(answer -> answer.getUser().getId())
                .collect(Collectors.toSet());
        User me = couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
        User partner = couple.partnerOf(userId);
        return TodayQuestionResponse.of(
                current,
                AnswerStatusResponse.of(me, answeredUserIds.contains(me.getId())),
                AnswerStatusResponse.of(partner, answeredUserIds.contains(partner.getId())),
                pokeService.remainingToday(userId, today));
    }

    /** 둘 다 답했고, 둘 다 답한 날이 오늘보다 앞이면 다음 질문으로 넘어갈 때다 */
    private boolean readyForNext(CoupleQuestion coupleQuestion, LocalDate today) {
        List<Answer> answers = answerRepository.findByCoupleQuestionId(coupleQuestion.getId());
        if (answers.size() < COUPLE_SIZE) {
            return false;
        }
        LocalDate bothAnsweredOn = answers.stream()
                .map(answer -> answer.getCreatedAt().toLocalDate())
                .max(LocalDate::compareTo)
                .orElseThrow();
        return today.isAfter(bothAnsweredOn);
    }

    /**
     * 커플 행을 잠근 뒤 한 번 더 확인하고 다음 질문을 배정한다.
     * 두 사람이 동시에 열어도 먼저 잠근 쪽이 배정하고, 나중 쪽은 그 질문을 그대로 받는다.
     */
    private CoupleQuestion assignNext(Long coupleId, LocalDate today) {
        Couple locked = coupleRepository.findByIdForUpdate(coupleId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        Optional<CoupleQuestion> last = coupleQuestionRepository.findFirstByCoupleIdOrderByNoDesc(coupleId);
        if (last.isPresent() && !readyForNext(last.get(), today)) {
            return last.get();
        }
        long lastQuestionId = last.map(cq -> cq.getQuestion().getId()).orElse(0L);
        int no = last.map(CoupleQuestion::getNo).orElse(0) + 1;
        Question next = questionRepository.findFirstByIdGreaterThanOrderByIdAsc(lastQuestionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NO_QUESTION_LEFT));
        return coupleQuestionRepository.save(CoupleQuestion.of(locked, next, no, today));
    }
}
