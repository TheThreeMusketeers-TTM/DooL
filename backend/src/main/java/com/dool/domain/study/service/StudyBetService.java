package com.dool.domain.study.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.service.NotificationService;
import com.dool.domain.study.dto.BetResponse;
import com.dool.domain.study.entity.StudyBet;
import com.dool.domain.study.entity.StudySession;
import com.dool.domain.study.repository.StudyBetRepository;
import com.dool.domain.study.repository.StudySessionRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 한 주 내기. 주가 끝나면 StudyBetScheduler가 결과를 정하고, 놓친 것은 처음 조회할 때 정한다.
 * 커플 행을 잠가서 두 사람이 동시에 열거나 정해도 한 번만 처리한다
 */
@Service
@RequiredArgsConstructor
public class StudyBetService {

    private final StudyBetRepository studyBetRepository;
    private final StudySessionRepository studySessionRepository;
    private final CoupleRepository coupleRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BetResponse get(Long userId) {
        Couple couple = lockCouple(userId);
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate thisWeek = weekStartOf(now.toLocalDate());
        settleEnded(couple, now);
        return responseOf(couple, thisWeek);
    }

    /** 지난 주까지의 내기 중 결과가 안 정해진 것이 있는 커플 */
    @Transactional(readOnly = true)
    public List<Long> coupleIdsToSettle() {
        return studyBetRepository.findCoupleIdsToSettle(weekStartOf(LocalDate.now(clock)));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void settleCouple(Long coupleId) {
        coupleRepository.findByIdForUpdate(coupleId)
                .ifPresent(couple -> settleEnded(couple, LocalDateTime.now(clock)));
    }

    private void settleEnded(Couple couple, LocalDateTime now) {
        studyBetRepository.findByCoupleIdAndSettledAtIsNullAndWeekStartBefore(couple.getId(), weekStartOf(now.toLocalDate()))
                .stream()
                .filter(bet -> !waitsForTimer(couple, bet, now))
                .forEach(bet -> settle(couple, bet, now));
    }

    // 주를 넘겨 켜져 있는 타이머는 지워질 수 있어, 월요일 하루는 끝나기를 기다린다
    private boolean waitsForTimer(Couple couple, StudyBet bet, LocalDateTime now) {
        LocalDateTime weekEnd = bet.getWeekStart().plusWeeks(1).atStartOfDay();
        return now.isBefore(weekEnd.plusDays(1)) && Stream.of(couple.getUser1(), couple.getUser2())
                .anyMatch(user -> studySessionRepository.findByUserIdAndEndedAtIsNull(user.getId())
                        .filter(session -> session.getStartedAt().isBefore(weekEnd))
                        .isPresent());
    }

    /** 이번 주 내기를 정하거나 바꾼다 */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BetResponse set(Long userId, String rawContent) {
        String content = rawContent == null ? "" : rawContent.trim();
        if (content.isEmpty() || content.length() > StudyBet.CONTENT_MAX) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Couple couple = lockCouple(userId);
        LocalDate thisWeek = weekStartOf(LocalDate.now(clock));
        studyBetRepository.findByCoupleIdAndWeekStart(couple.getId(), thisWeek)
                .ifPresentOrElse(bet -> bet.change(content),
                        () -> studyBetRepository.save(StudyBet.of(couple, thisWeek, content)));
        return responseOf(couple, thisWeek);
    }

    private void settle(Couple couple, StudyBet bet, LocalDateTime now) {
        long first = weekSeconds(couple.getUser1(), bet.getWeekStart(), now);
        long second = weekSeconds(couple.getUser2(), bet.getWeekStart(), now);
        User loser = first == second ? null : first < second ? couple.getUser1() : couple.getUser2();
        bet.settle(loser, now);
        for (User user : List.of(couple.getUser1(), couple.getUser2())) {
            notificationService.send(user, NotificationType.BET, "지난 내기 결과가 나왔어요", bet.getId());
        }
    }

    private long weekSeconds(User user, LocalDate weekStart, LocalDateTime now) {
        // 기다려도 켜져 있는 타이머는 잊은 것으로 보고 뺀다
        List<StudySession> sessions = studySessionRepository.findEndingAfter(user.getId(), weekStart.atStartOfDay())
                .stream()
                .filter(session -> session.getEndedAt() != null)
                .toList();
        return IntStream.range(0, 7)
                .mapToLong(i -> StudyTime.secondsOn(sessions, weekStart.plusDays(i), now))
                .sum();
    }

    private BetResponse responseOf(Couple couple, LocalDate thisWeek) {
        return new BetResponse(thisWeek, weekOf(couple, thisWeek), weekOf(couple, thisWeek.minusWeeks(1)));
    }

    private BetResponse.Week weekOf(Couple couple, LocalDate weekStart) {
        return studyBetRepository.findByCoupleIdAndWeekStart(couple.getId(), weekStart)
                .map(BetResponse.Week::of)
                .orElse(null);
    }

    private static LocalDate weekStartOf(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    private Couple lockCouple(Long userId) {
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        return coupleRepository.findByIdForUpdate(coupleId).orElseThrow();
    }
}
