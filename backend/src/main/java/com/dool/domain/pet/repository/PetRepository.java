package com.dool.domain.pet.repository;

import com.dool.domain.pet.entity.Pet;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PetRepository extends JpaRepository<Pet, Long> {

    Optional<Pet> findByCoupleId(Long coupleId);
}
