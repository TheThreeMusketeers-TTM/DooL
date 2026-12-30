package com.dool.domain.mypage.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.dto.PetAlbumResponse;
import com.dool.domain.mypage.dto.PetAlbumResponse.PastPetEntry;
import com.dool.domain.mypage.dto.PetAlbumResponse.StageEntry;
import com.dool.domain.mypage.entity.PetGrowthRecord;
import com.dool.domain.mypage.repository.PetGrowthRecordRepository;
import com.dool.domain.pet.entity.PastPet;
import com.dool.domain.pet.entity.PastPetStage;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetLog;
import com.dool.domain.pet.event.PetRetiringEvent;
import com.dool.domain.pet.repository.PastPetRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.pet.service.PetGrowth;
import com.dool.domain.pet.service.PetService;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 1년 서재 — 펫 5단계 성장 앨범 조회 서비스 (DL-84).
 * pet_growth_records에 기록된 실제 도달 날짜를 우선 사용하고,
 * 과거 데이터는 pet_logs 누적 경험치로 단계별 도달 날짜를 보완 계산한다.
 */
@Service
@RequiredArgsConstructor
public class MypagePetAlbumService {

    private static final String[] STAGE_LABELS = {"", "알", "아기", "어린이", "청소년", "성체"};
    private static final String[] STAGE_NOTES_REACHED = {
            "",
            "우리 방에 첫 알이 도착한 날",
            "따끈한 알에서 깨어나 아기가 되었어요",
            "쑥쑥 자라 활발한 어린이가 되었어요",
            "듬직한 청소년으로 멋지게 성장했어요",
            "사랑으로 가득 자라 성체가 되었어요"
    };
    private static final String[] STAGE_NOTES_PENDING = {
            "",
            "곧 첫 알이 도착할 거예요",
            "알에서 깨어나 아기가 될 날을 기다리고 있어요",
            "어린이로 자랄 날을 기다리며 자라고 있어요",
            "청소년으로 성장할 날을 기다리며 자라고 있어요",
            "성체가 될 날을 기다리며 자라고 있어요"
    };

    private final CoupleRepository coupleRepository;
    private final PetRepository petRepository;
    private final PetService petService;
    private final PetGrowthRecordRepository petGrowthRecordRepository;
    private final PastPetRepository pastPetRepository;
    private final EntityManager entityManager;
    private final Clock clock;

    @Transactional
    public PetAlbumResponse getPetAlbum(Long userId) {
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));

        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseGet(() -> {
            petService.petOf(couple, userId);
            return petRepository.findByCoupleId(couple.getId()).orElseThrow();
        });

        List<PastPetEntry> pastPets = pastPetRepository.findByCoupleIdOrderByIdDesc(couple.getId()).stream()
                .map(this::entryOf)
                .toList();

        return new PetAlbumResponse(
                pet.getSpecies(),
                pet.getName(),
                pet.getLevel(),
                pet.getCreatedAt().toLocalDate(),
                stagesOf(pet),
                pastPets);
    }

    /** 새 알로 바뀌기 전에 지금 펫의 성장 기록을 옮겨 둔다. 성장 기록은 펫 행을 다시 쓰므로 비운다 */
    @EventListener
    public void onPetRetiring(PetRetiringEvent event) {
        Pet pet = petRepository.findById(event.petId()).orElseThrow();
        List<PastPetStage> stages = stagesOf(pet).stream()
                .map(s -> new PastPetStage(s.level(), s.reachedDate(), s.accessory()))
                .toList();
        pastPetRepository.save(PastPet.of(pet, event.inRoom(), stages, LocalDateTime.now(clock)));
        petGrowthRecordRepository.deleteByPetId(pet.getId());
    }

    private PastPetEntry entryOf(PastPet past) {
        List<StageEntry> stages = past.getStages().stream()
                .map(s -> new StageEntry(
                        s.level(), STAGE_LABELS[s.level()], s.reachedDate(), s.accessory(), STAGE_NOTES_REACHED[s.level()]))
                .toList();
        return new PastPetEntry(
                past.getSpecies(), past.getName(), past.isInRoom(), stages.get(0).reachedDate(), stages);
    }

    private List<StageEntry> stagesOf(Pet pet) {
        LocalDate firstMetDate = pet.getCreatedAt().toLocalDate();
        Map<Integer, PetGrowthRecord> savedRecords = petGrowthRecordRepository
                .findByPetIdOrderByLevelAsc(pet.getId()).stream()
                .collect(Collectors.toMap(PetGrowthRecord::getLevel, Function.identity()));

        // 저장된 기록이 빠진 과거 레벨업은 pet_logs 누적 경험치로 도달 날짜를 역산한다
        Map<Integer, LocalDate> inferredDates = inferReachedDatesFromLogs(pet);

        List<StageEntry> stages = new ArrayList<>(PetGrowth.MAX_LEVEL);
        LocalDate lastKnownDate = firstMetDate;
        for (int lv = 1; lv <= PetGrowth.MAX_LEVEL; lv++) {
            boolean reached = lv <= pet.getLevel();
            LocalDate reachedDate = null;
            String accessory = null;

            if (reached) {
                if (lv == 1) {
                    reachedDate = firstMetDate;
                } else {
                    PetGrowthRecord record = savedRecords.get(lv);
                    if (record != null) {
                        reachedDate = record.getReachedDate();
                        accessory = record.getAccessory();
                    } else {
                        reachedDate = inferredDates.getOrDefault(lv, lastKnownDate);
                        if (lv == pet.getLevel()) {
                            accessory = pet.getAccessory();
                        }
                    }
                    lastKnownDate = reachedDate;
                }
            }

            stages.add(new StageEntry(
                    lv,
                    STAGE_LABELS[lv],
                    reachedDate,
                    accessory,
                    reached ? STAGE_NOTES_REACHED[lv] : STAGE_NOTES_PENDING[lv]));
        }

        return stages;
    }

    private Map<Integer, LocalDate> inferReachedDatesFromLogs(Pet pet) {
        if (pet.getLevel() <= 1) {
            return Map.of();
        }
        List<PetLog> logs = entityManager.createQuery(
                        "select l from PetLog l where l.pet.id = :petId and l.createdAt >= :since order by l.createdAt asc, l.id asc",
                        PetLog.class)
                .setParameter("petId", pet.getId())
                .setParameter("since", pet.getCreatedAt())
                .getResultList();

        Map<Integer, LocalDate> result = new HashMap<>();
        int simLevel = 1;
        int simExp = 0;
        for (PetLog log : logs) {
            if (simLevel >= PetGrowth.MAX_LEVEL) {
                break;
            }
            simExp += log.getExp();
            while (simLevel < PetGrowth.MAX_LEVEL && simExp >= PetGrowth.expToNext(simLevel)) {
                simExp -= PetGrowth.expToNext(simLevel);
                simLevel++;
                result.putIfAbsent(simLevel, log.getCreatedAt().toLocalDate());
            }
        }
        return result;
    }
}
