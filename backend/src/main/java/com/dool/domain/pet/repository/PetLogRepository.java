package com.dool.domain.pet.repository;

import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetLog;
import java.time.LocalDateTime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PetLogRepository extends JpaRepository<PetLog, Long> {

    @Query("select count(l) from PetLog l where l.user.id = :userId and l.action = :action"
            + " and l.createdAt >= :from and l.createdAt < :to")
    long countByUserAndAction(
            @Param("userId") Long userId,
            @Param("action") PetAction action,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    @Query("select count(l) from PetLog l where l.pet.id = :petId and l.action = :action"
            + " and l.createdAt >= :from and l.createdAt < :to")
    long countByPetAndAction(
            @Param("petId") Long petId,
            @Param("action") PetAction action,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);
}
