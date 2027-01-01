package com.dool.domain.pet.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.event.CoupleConnectedEvent;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.dto.AdoptRequest;
import com.dool.domain.pet.dto.CompanionResponse;
import com.dool.domain.pet.dto.PetCareResponse;
import com.dool.domain.pet.dto.PetResponse;
import com.dool.domain.pet.entity.PastPet;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetLog;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.event.PetLeveledUpEvent;
import com.dool.domain.pet.event.PetRetiringEvent;
import com.dool.domain.pet.repository.PastPetRepository;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.shop.service.OwnershipService;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PetService {

    private static final Pattern ACCESSORY_KEY = Pattern.compile("[A-Z0-9_]{1,30}");

    private final PetRepository petRepository;
    private final PetLogRepository petLogRepository;
    private final PastPetRepository pastPetRepository;
    private final CoupleRepository coupleRepository;
    private final UserRepository userRepository;
    private final OwnershipService ownershipService;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /** 커플이 연결되면 알을 준다. 연결과 같은 트랜잭션이라 알 만들기가 실패하면 연결도 취소된다 */
    @EventListener
    public void onCoupleConnected(CoupleConnectedEvent event) {
        createEgg(coupleRepository.getReferenceById(event.coupleId()));
    }

    @Transactional
    public PetResponse getMyPet(Long userId) {
        return petOf(findCouple(userId), userId);
    }

    /** 홈 화면에서 쓴다. 펫이 생기기 전에 연결된 커플은 처음 조회할 때 알을 준다 */
    @Transactional
    public PetResponse petOf(Couple couple, Long userId) {
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseGet(() -> createEgg(couple));
        return responseOf(pet, userId);
    }

    @Transactional
    public PetCareResponse stroke(Long userId) {
        Pet pet = lockMyPet(userId);
        int left = strokesLeft(userId);
        if (left <= 0) {
            throw new BusinessException(ErrorCode.STROKE_LIMIT_EXCEEDED);
        }
        return care(pet, userId, PetAction.STROKE, PetGrowth.STROKE_EXP);
    }

    // 잠금을 얻은 뒤에 상대가 방금 남긴 기록까지 세려면 READ_COMMITTED여야 한다
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public PetCareResponse feedSnack(Long userId) {
        Pet pet = lockMyPet(userId);
        if (pet.isEgg()) {
            throw new BusinessException(ErrorCode.PET_IS_EGG);
        }
        if (snackFeedsLeft(pet) <= 0) {
            throw new BusinessException(ErrorCode.SNACK_LIMIT_EXCEEDED);
        }
        if (pet.getSnacks() <= 0) {
            throw new BusinessException(ErrorCode.NO_SNACK);
        }
        pet.useSnack();
        return care(pet, userId, PetAction.SNACK, PetGrowth.SNACK_EXP);
    }

    @Transactional
    public PetResponse rename(Long userId, String rawName) {
        String name = rawName == null ? "" : rawName.trim();
        if (name.isEmpty() || name.codePointCount(0, name.length()) > PetGrowth.NAME_MAX_LENGTH) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Pet pet = lockMyPet(userId);
        if (pet.isEgg()) {
            throw new BusinessException(ErrorCode.PET_IS_EGG);
        }
        pet.rename(name);
        return responseOf(pet, userId);
    }

    /** 새 알을 받는다. 다 큰 펫은 방에 함께 살고, 방이 꽉 찼으면 한 마리를 골라 독립시킨다 */
    @Transactional
    public PetResponse adopt(Long userId, AdoptRequest request) {
        Pet pet = lockMyPet(userId);
        if (!pet.isGrown()) {
            throw new BusinessException(ErrorCode.PET_NOT_GROWN);
        }
        releaseForRoom(pet.getCouple().getId(), request);
        eventPublisher.publishEvent(new PetRetiringEvent(pet.getId(), !request.releasesCurrent()));
        // 방에 함께 사는 펫과 다른 종이 나오게 한다
        Set<PetSpecies> living = pastPetRepository.findByCoupleIdAndInRoomTrueOrderByIdAsc(pet.getCouple().getId())
                .stream()
                .map(PastPet::getSpecies)
                .collect(Collectors.toSet());
        pet.restartAsEgg(randomSpecies(living), LocalDateTime.now(clock));
        return responseOf(pet, userId);
    }

    private void releaseForRoom(Long coupleId, AdoptRequest request) {
        List<PastPet> companions = pastPetRepository.findByCoupleIdAndInRoomTrueOrderByIdAsc(coupleId);
        boolean chosen = request.releaseId() != null || request.releasesCurrent();
        if (companions.size() < PetGrowth.MAX_COMPANIONS) {
            // 자리가 있는데 독립을 보냈으면 화면이 옛 상태이므로 거절한다
            if (chosen) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            return;
        }
        if (!chosen) {
            throw new BusinessException(ErrorCode.PET_ROOM_FULL);
        }
        if (request.releaseId() == null) {
            return;
        }
        if (request.releasesCurrent()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        companions.stream()
                .filter(c -> c.getId().equals(request.releaseId()))
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_INPUT))
                .leaveRoom();
    }

    /** 간식을 산 커플의 간식 수를 늘린다. 펫 행을 잠가서 쓰다듬기·간식 주기와 겹치지 않게 한다 */
    @Transactional
    public int addSnacks(Couple couple, int amount) {
        Pet pet = petRepository.findByCoupleIdForUpdate(couple.getId()).orElseGet(() -> createEgg(couple));
        pet.addSnacks(amount);
        return pet.getSnacks();
    }

    @Transactional(readOnly = true)
    public int snacksOf(Long coupleId) {
        return petRepository.findByCoupleId(coupleId).map(Pet::getSnacks).orElse(0);
    }

    /** 펫 소품을 씌우거나 벗긴다. 커플 공용이고, 가진 소품만 씌울 수 있고, 알은 꾸미지 않는다 */
    @Transactional
    public PetResponse setAccessory(Long userId, String rawAccessory) {
        String accessory = rawAccessory == null || rawAccessory.isBlank() ? null : rawAccessory.trim();
        if (accessory != null && !ACCESSORY_KEY.matcher(accessory).matches()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Pet pet = lockMyPet(userId);
        if (pet.isEgg()) {
            throw new BusinessException(ErrorCode.PET_IS_EGG);
        }
        if (accessory != null && !ownershipService.ownedSpriteKeysOfCouple(pet.getCouple().getId())
                .contains("pet_accessory/" + accessory)) {
            throw new BusinessException(ErrorCode.ITEM_NOT_AVAILABLE);
        }
        pet.equipAccessory(accessory);
        return responseOf(pet, userId);
    }

    private PetCareResponse care(Pet pet, Long userId, PetAction action, int exp) {
        // 다 큰 펫은 경험치를 더 쌓지 않으니 기록에도 0으로 남긴다
        int gained = pet.getLevel() >= PetGrowth.MAX_LEVEL ? 0 : exp;
        boolean leveledUp = pet.addExp(exp);
        petLogRepository.save(PetLog.of(pet, userRepository.getReferenceById(userId), action, gained,
                LocalDateTime.now(clock)));
        if (leveledUp) {
            eventPublisher.publishEvent(new PetLeveledUpEvent(pet.getCouple().getId(), userId, pet.getId(), pet.getLevel()));
        }
        return PetCareResponse.of(pet, leveledUp, strokesLeft(userId), snackFeedsLeft(pet));
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    /** 펫 행을 잠그고 가져온다. 경험치·간식·쓰다듬기 횟수를 바꾸기 전에 쓴다 */
    private Pet lockMyPet(Long userId) {
        // 구매·보상과 같은 순서(커플 → 펫)로 잠가야 서로 기다리다 멈추지 않는다
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        Couple couple = coupleRepository.findByIdForUpdate(coupleId).orElseThrow();
        return petRepository.findByCoupleIdForUpdate(couple.getId()).orElseGet(() -> createEgg(couple));
    }

    private PetResponse responseOf(Pet pet, Long userId) {
        List<CompanionResponse> companions = pastPetRepository
                .findByCoupleIdAndInRoomTrueOrderByIdAsc(pet.getCouple().getId()).stream()
                .map(CompanionResponse::of)
                .toList();
        return PetResponse.of(pet, strokesLeft(userId), snackFeedsLeft(pet), companions);
    }

    /** 커플이 오늘 더 줄 수 있는 간식 수. 두 사람이 합쳐서 센다 */
    private int snackFeedsLeft(Pet pet) {
        LocalDate today = LocalDate.now(clock);
        long done = petLogRepository.countByPetAndAction(
                pet.getId(), PetAction.SNACK, today.atStartOfDay(), today.plusDays(1).atStartOfDay());
        return (int) Math.max(0, PetGrowth.SNACK_FEEDS_PER_DAY - done);
    }

    private int strokesLeft(Long userId) {
        LocalDate today = LocalDate.now(clock);
        long done = petLogRepository.countByUserAndAction(
                userId, PetAction.STROKE, today.atStartOfDay(), today.plusDays(1).atStartOfDay());
        return (int) Math.max(0, PetGrowth.STROKES_PER_DAY - done);
    }

    private Pet createEgg(Couple couple) {
        return petRepository.save(Pet.egg(couple, randomSpecies(Set.of()), LocalDateTime.now(clock)));
    }

    private PetSpecies randomSpecies(Set<PetSpecies> exclude) {
        List<PetSpecies> candidates = Arrays.stream(PetSpecies.values())
                .filter(s -> !exclude.contains(s))
                .toList();
        return candidates.get(ThreadLocalRandom.current().nextInt(candidates.size()));
    }
}
