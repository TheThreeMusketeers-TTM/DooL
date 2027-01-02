package com.dool.domain.reward.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.event.PetLeveledUpEvent;
import com.dool.domain.pet.service.PetService;
import com.dool.domain.reward.dto.StreakRewardResponse;
import com.dool.domain.reward.entity.MissionCompletion;
import com.dool.domain.reward.event.MissionCompletedEvent;
import com.dool.domain.reward.repository.MissionCompletionRepository;
import com.dool.domain.shop.entity.CoinLog;
import com.dool.domain.shop.entity.CoinLogReason;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RewardService {

    private final MissionCompletionRepository completionRepository;
    private final CoupleRepository coupleRepository;
    private final UserRepository userRepository;
    private final CoinLogRepository coinLogRepository;
    private final PetService petService;
    private final EntityManager entityManager;
    private final Clock clock;

    /** 간식·연속 보너스는 하루 한 번. 둘 다 끝낸 코인은 날짜가 달라도 주고, 연속 보너스는 같은 날이어야 한다 */
    @EventListener
    @Transactional
    public void onMissionCompleted(MissionCompletedEvent event) {
        Couple couple = lock(event.coupleId());
        User user = userRepository.getReferenceById(event.userId());
        if (event.partnerDone()) {
            pay(couple, user, RewardRules.BOTH_COMPLETED_COINS);
        }
        LocalDate today = LocalDate.now(clock);
        List<MissionCompletion> completions = completionRepository.findAllForUpdate(couple.getId(), today);
        boolean done = completions.stream()
                .anyMatch(m -> m.getCompletedOn().equals(today) && m.getUser().getId().equals(event.userId()));
        if (done) {
            return;
        }
        completions.add(completionRepository.save(MissionCompletion.of(couple, user, today)));
        petService.addSnacks(couple, RewardRules.MISSION_SNACKS);

        Set<LocalDate> bothDays = Streak.bothDays(completions);
        if (bothDays.contains(today) && Streak.count(bothDays, today) % RewardRules.STREAK_DAYS == 0) {
            pay(couple, user, RewardRules.STREAK_COINS);
        }
    }

    /** 레벨은 내려가지 않으니 한 펫의 같은 레벨 보상은 한 번만 나간다 */
    @EventListener
    @Transactional
    public void onPetLeveledUp(PetLeveledUpEvent event) {
        int coins = RewardRules.levelUpCoins(event.level());
        if (coins > 0) {
            pay(lock(event.coupleId()), userRepository.getReferenceById(event.userId()), coins);
        }
    }

    @Transactional(readOnly = true)
    public StreakRewardResponse streak(Long userId) {
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        Long partnerId = couple.partnerOf(userId).getId();
        LocalDate today = LocalDate.now(clock);
        List<MissionCompletion> completions = completionRepository.findByCoupleId(couple.getId());
        int streak = Streak.count(Streak.bothDays(completions), today);
        List<StreakRewardResponse.Day> week = IntStream.rangeClosed(1 - RewardRules.STREAK_DAYS, 0)
                .mapToObj(today::plusDays)
                .map(day -> new StreakRewardResponse.Day(
                        day, completed(completions, userId, day), completed(completions, partnerId, day)))
                .toList();
        return new StreakRewardResponse(streak, RewardRules.STREAK_DAYS - streak % RewardRules.STREAK_DAYS,
                RewardRules.STREAK_COINS, RewardRules.BOTH_COMPLETED_COINS, week);
    }

    private boolean completed(List<MissionCompletion> completions, Long userId, LocalDate day) {
        return completions.stream()
                .anyMatch(m -> m.getCompletedOn().equals(day) && m.getUser().getId().equals(userId));
    }

    /** 먼저 읽어 둔 커플이 있어도 잠근 뒤의 코인 값을 다시 읽는다 */
    private Couple lock(Long coupleId) {
        Couple couple = coupleRepository.findById(coupleId).orElseThrow();
        entityManager.flush();
        entityManager.refresh(couple, LockModeType.PESSIMISTIC_WRITE);
        return couple;
    }

    // 로컬 DB의 reason 칸이 enum이라 값을 늘리지 않고 보상은 모두 MISSION으로 남긴다
    private void pay(Couple couple, User user, int amount) {
        couple.addCoins(amount);
        coinLogRepository.save(CoinLog.of(
                couple, user, CoinLogReason.MISSION, amount, couple.getCoins(), null, LocalDateTime.now(clock)));
    }
}
