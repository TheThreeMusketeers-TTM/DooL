package com.dool.domain.pet.repository;

import com.dool.domain.pet.entity.Pet;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PetRepository extends JpaRepository<Pet, Long> {

    Optional<Pet> findByCoupleId(Long coupleId);

    /** 펫 행을 잠그고 읽는다. 두 사람이 동시에 누르면 경험치·간식·횟수 확인이 차례로 처리된다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pet p where p.couple.id = :coupleId")
    Optional<Pet> findByCoupleIdForUpdate(@Param("coupleId") Long coupleId);
}
