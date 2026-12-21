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
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 오늘의 질문. 따로 예약 작업을 돌리지 않고, 그날(한국 시간) 커플 중 누가 처음 열 때 배정한다.
 * 날짜가 한국 시간 0시에 바뀌므로 질문도 0시에 바뀐다.
 * 하루에 하나만, 질문 id 순서대로 준다: 그 커플이 마지막으로 받은 질문의 id 다음으로 큰 id의 질문.
 * 그래서 CSV에 적힌 순서가 곧 나오는 순서이고, 나중에 CSV 아래에 추가한 질문도 이어서 나온다.
 * 번호(♡)는 받은 순서대로 1, 2, 3…이다.
 */
@Service
@RequiredArgsConstructor
public class TodayQuestionService {

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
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

        CoupleQuestion todays = coupleQuestionRepository.findByCoupleIdAndDate(couple.getId(), today)
                .orElseGet(() -> assign(couple.getId(), today));

        Set<Long> answeredUserIds = answerRepository.findByCoupleQuestionId(todays.getId()).stream()
                .map(answer -> answer.getUser().getId())
                .collect(Collectors.toSet());
        User me = couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
        User partner = couple.partnerOf(userId);
        return TodayQuestionResponse.of(
                todays,
                AnswerStatusResponse.of(me, answeredUserIds.contains(me.getId())),
                AnswerStatusResponse.of(partner, answeredUserIds.contains(partner.getId())));
    }

    /**
     * 커플 행을 잠근 뒤 한 번 더 확인하고 배정한다.
     * 두 사람이 동시에 열어도 먼저 잠근 쪽이 배정하고, 나중 쪽은 그 질문을 그대로 받는다.
     */
    private CoupleQuestion assign(Long coupleId, LocalDate today) {
        Couple locked = coupleRepository.findByIdForUpdate(coupleId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        return coupleQuestionRepository.findByCoupleIdAndDate(coupleId, today)
                .orElseGet(() -> {
                    Optional<CoupleQuestion> last = coupleQuestionRepository.findFirstByCoupleIdOrderByNoDesc(coupleId);
                    long lastQuestionId = last.map(cq -> cq.getQuestion().getId()).orElse(0L);
                    int no = last.map(CoupleQuestion::getNo).orElse(0) + 1;
                    Question next = questionRepository.findFirstByIdGreaterThanOrderByIdAsc(lastQuestionId)
                            .orElseThrow(() -> new BusinessException(ErrorCode.NO_QUESTION_LEFT));
                    return coupleQuestionRepository.save(CoupleQuestion.of(locked, next, no, today));
                });
    }
}
