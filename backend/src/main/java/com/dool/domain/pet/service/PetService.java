package com.dool.domain.pet.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.event.CoupleConnectedEvent;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.dto.PetResponse;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.concurrent.ThreadLocalRandom;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PetService {

    private final PetRepository petRepository;
    private final PetLogRepository petLogRepository;
    private final CoupleRepository coupleRepository;
    private final Clock clock;

    /** 커플이 연결되면 알을 준다. 연결과 같은 트랜잭션이라 알 만들기가 실패하면 연결도 취소된다 */
    @EventListener
    public void onCoupleConnected(CoupleConnectedEvent event) {
        createEgg(coupleRepository.getReferenceById(event.coupleId()));
    }

    @Transactional
    public PetResponse getMyPet(Long userId) {
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        // 펫이 생기기 전에 연결된 커플은 처음 조회할 때 알을 준다
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseGet(() -> createEgg(couple));

        LocalDate today = LocalDate.now(clock);
        long strokesToday = petLogRepository.countByUserAndAction(
                userId, PetAction.STROKE, today.atStartOfDay(), today.plusDays(1).atStartOfDay());
        int strokesLeft = (int) Math.max(0, PetGrowth.STROKES_PER_DAY - strokesToday);
        return PetResponse.of(pet, strokesLeft);
    }

    private Pet createEgg(Couple couple) {
        PetSpecies[] all = PetSpecies.values();
        PetSpecies species = all[ThreadLocalRandom.current().nextInt(all.length)];
        return petRepository.save(Pet.egg(couple, species, LocalDateTime.now(clock)));
    }
}
