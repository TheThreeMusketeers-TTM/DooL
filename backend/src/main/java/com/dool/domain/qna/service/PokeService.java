package com.dool.domain.qna.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.dto.PokeResponse;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Poke;
import com.dool.domain.qna.entity.PokeType;
import com.dool.domain.qna.event.PokeSentEvent;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.PokeRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 문답 콕 찌르기 (pokes 테이블, type=QNA). 내가 답했고 상대는 아직 안 답한 질문에서만 찌를 수 있다.
 * 찌른 사람 기준 하루(한국 시간 0시~다음 0시) 3번까지이고, 공부방(STUDY) 콕 찌르기는 세지 않는다.
 */
@Service
@RequiredArgsConstructor
public class PokeService {

    static final int DAILY_LIMIT = 3;

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final AnswerRepository answerRepository;
    private final PokeRepository pokeRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /**
     * 콕 찌르기. 찌르면 {@link PokeSentEvent}가 나간다.
     * 동시에 여러 번 눌러도 3번을 넘지 않도록, 커플 행을 잠그고 READ COMMITTED로 오늘 보낸 수를 센다
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public PokeResponse poke(Long userId, Long coupleQuestionId) {
        LocalDateTime now = LocalDateTime.now(clock);
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        coupleRepository.findByIdForUpdate(couple.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        CoupleQuestion coupleQuestion = coupleQuestionRepository.findByIdAndCoupleId(coupleQuestionId, couple.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.COUPLE_QUESTION_NOT_FOUND));

        User me = couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
        User partner = couple.partnerOf(userId);
        if (answerRepository.findByCoupleQuestionIdAndUserId(coupleQuestionId, userId).isEmpty()) {
            throw new BusinessException(ErrorCode.POKE_NEEDS_MY_ANSWER);
        }
        if (answerRepository.findByCoupleQuestionIdAndUserId(coupleQuestionId, partner.getId()).isPresent()) {
            throw new BusinessException(ErrorCode.PARTNER_ALREADY_ANSWERED);
        }

        int remaining = remainingToday(userId, now.toLocalDate());
        if (remaining == 0) {
            throw new BusinessException(ErrorCode.POKE_LIMIT_EXCEEDED);
        }

        pokeRepository.save(Poke.ofQna(coupleQuestion, me, partner, now));
        eventPublisher.publishEvent(new PokeSentEvent(
                PokeType.QNA, couple.getId(), coupleQuestionId, userId, partner.getId()));
        return new PokeResponse(DAILY_LIMIT - remaining + 1, remaining - 1);
    }

    /** 그날(한국 시간) 더 찌를 수 있는 수. 질문별이 아니라 보낸 사람 기준이다 */
    @Transactional(readOnly = true)
    public int remainingToday(Long userId, LocalDate today) {
        long sent = pokeRepository.countBySenderIdAndTypeAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                userId, PokeType.QNA, today.atStartOfDay(), today.plusDays(1).atStartOfDay());
        return (int) Math.max(0, DAILY_LIMIT - sent);
    }
}
