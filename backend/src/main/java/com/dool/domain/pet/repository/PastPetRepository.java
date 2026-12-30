package com.dool.domain.pet.repository;

import com.dool.domain.pet.entity.PastPet;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PastPetRepository extends JpaRepository<PastPet, Long> {

    List<PastPet> findByCoupleIdOrderByIdDesc(Long coupleId);

    List<PastPet> findByCoupleIdAndInRoomTrueOrderByIdAsc(Long coupleId);
}
