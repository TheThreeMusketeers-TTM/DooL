package com.dool.domain.couple.repository;

import com.dool.domain.couple.entity.Couple;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoupleRepository extends JpaRepository<Couple, Long> {

    @Query("select count(c) > 0 from Couple c where c.user1.id = :userId or c.user2.id = :userId")
    boolean existsByMember(@Param("userId") Long userId);

    @Query("select c from Couple c join fetch c.user1 join fetch c.user2"
            + " where c.user1.id = :userId or c.user2.id = :userId")
    Optional<Couple> findByMember(@Param("userId") Long userId);
}
