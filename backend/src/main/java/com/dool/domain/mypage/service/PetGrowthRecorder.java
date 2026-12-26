package com.dool.domain.mypage.service;

import com.dool.domain.mypage.entity.PetGrowthRecord;
import com.dool.domain.mypage.repository.PetGrowthRecordRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.event.PetLeveledUpEvent;
import com.dool.domain.pet.repository.PetRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 펫 레벨업 이벤트 수신 시 도달 날짜를 pet_growth_records에 기록한다 (DL-84).
 * 한 번의 경험치로 여러 단계가 한꺼번에 올라도 빠진 단계까지 모두 도달 날짜를 남긴다.
 */
@Component
@RequiredArgsConstructor
public class PetGrowthRecorder {

    private final PetRepository petRepository;
    private final PetGrowthRecordRepository petGrowthRecordRepository;
    private final Clock clock;

    @EventListener
    @Transactional
    public void onPetLeveledUp(PetLeveledUpEvent event) {
        Pet pet = petRepository.findById(event.petId()).orElse(null);
        if (pet == null) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        int reachedLevel = Math.min(5, Math.max(2, event.level()));
        for (int lv = 2; lv <= reachedLevel; lv++) {
            if (!petGrowthRecordRepository.existsByPetIdAndLevel(pet.getId(), lv)) {
                petGrowthRecordRepository.save(
                        PetGrowthRecord.of(pet, lv, today, pet.getAccessory(), now));
            }
        }
    }
}
