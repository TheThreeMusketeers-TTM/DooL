package com.dool.domain.study.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.service.NotificationService;
import com.dool.domain.study.dto.StudyRoomResponse;
import com.dool.domain.study.dto.StudyWeekResponse;
import com.dool.domain.study.entity.StudySession;
import com.dool.domain.study.repository.StudySessionRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StudyService {

    private final StudySessionRepository studySessionRepository;
    private final CoupleRepository coupleRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    @Transactional(readOnly = true)
    public StudyRoomResponse getRoom(Long userId) {
        return roomOf(findCouple(userId), userId, LocalDateTime.now(clock));
    }

    /** 이미 공부 중이면 그대로 둔다. 커플 행을 잠가서 두 번 눌러도 타이머는 하나만 생긴다 */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public StudyRoomResponse start(Long userId) {
        Couple couple = lockCouple(userId);
        LocalDateTime now = LocalDateTime.now(clock);
        if (studySessionRepository.findByUserIdAndEndedAtIsNull(userId).isEmpty()) {
            User me = couple.partnerOf(couple.partnerOf(userId).getId());
            boolean first = !studySessionRepository.existsByUserIdAndStartedAtGreaterThanEqual(
                    userId, now.toLocalDate().atStartOfDay());
            StudySession session = studySessionRepository.save(StudySession.start(me, now));
            if (first) {
                String name = me.getNickname() == null ? "상대가" : me.getNickname() + "님이";
                notificationService.send(couple.partnerOf(userId), NotificationType.STUDY,
                        name + " 공부를 시작했어요", session.getId());
            }
        }
        return roomOf(couple, userId, now);
    }

    /** 공부 중이 아니면 아무것도 하지 않는다 */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public StudyRoomResponse stop(Long userId) {
        Couple couple = lockCouple(userId);
        LocalDateTime now = LocalDateTime.now(clock);
        studySessionRepository.findByUserIdAndEndedAtIsNull(userId).ifPresent(session -> session.stop(now));
        return roomOf(couple, userId, now);
    }

    /** 켜 놓고 잊은 타이머를 기록 없이 버린다. 공부 중이 아니면 아무것도 하지 않는다 */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public StudyRoomResponse discard(Long userId) {
        Couple couple = lockCouple(userId);
        studySessionRepository.findByUserIdAndEndedAtIsNull(userId).ifPresent(studySessionRepository::delete);
        return roomOf(couple, userId, LocalDateTime.now(clock));
    }

    @Transactional(readOnly = true)
    public StudyWeekResponse getWeek(Long userId) {
        Couple couple = findCouple(userId);
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        User partner = couple.partnerOf(userId);
        return new StudyWeekResponse(weekStart, today,
                weekOf(couple.partnerOf(partner.getId()), weekStart, now),
                weekOf(partner, weekStart, now));
    }

    private StudyWeekResponse.Member weekOf(User user, LocalDate weekStart, LocalDateTime now) {
        List<StudySession> sessions = studySessionRepository.findByUserId(user.getId());
        List<Long> daily = IntStream.range(0, 7)
                .mapToObj(i -> StudyTime.secondsOn(sessions, weekStart.plusDays(i), now))
                .toList();
        long total = daily.stream().mapToLong(Long::longValue).sum();
        return new StudyWeekResponse.Member(user.getId(), user.getNickname(), daily, total,
                StudyTime.streakDays(sessions, now));
    }

    private StudyRoomResponse roomOf(Couple couple, Long userId, LocalDateTime now) {
        User partner = couple.partnerOf(userId);
        return new StudyRoomResponse(memberOf(couple.partnerOf(partner.getId()), now), memberOf(partner, now));
    }

    private StudyRoomResponse.Member memberOf(User user, LocalDateTime now) {
        LocalDate today = now.toLocalDate();
        List<StudySession> sessions = studySessionRepository.findEndingAfter(user.getId(), today.atStartOfDay());
        StudySession running = sessions.stream().filter(s -> s.getEndedAt() == null).findFirst().orElse(null);
        long elapsed = running == null ? 0 : Duration.between(running.getStartedAt(), now).toSeconds();
        return new StudyRoomResponse.Member(user.getId(), user.getNickname(), running != null, elapsed,
                StudyTime.secondsOn(sessions, today, now));
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    private Couple lockCouple(Long userId) {
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        return coupleRepository.findByIdForUpdate(coupleId).orElseThrow();
    }
}
