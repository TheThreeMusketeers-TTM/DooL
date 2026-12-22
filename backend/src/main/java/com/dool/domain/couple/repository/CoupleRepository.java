package com.dool.domain.couple.repository;

import com.dool.domain.couple.entity.Couple;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoupleRepository extends JpaRepository<Couple, Long> {

    @Query("select count(c) > 0 from Couple c where c.user1.id = :userId or c.user2.id = :userId")
    boolean existsByMember(@Param("userId") Long userId);

    @Query("select c from Couple c join fetch c.user1 join fetch c.user2"
            + " where c.user1.id = :userId or c.user2.id = :userId")
    Optional<Couple> findByMember(@Param("userId") Long userId);

    @Query("select c.id from Couple c where c.user1.id = :userId or c.user2.id = :userId")
    Optional<Long> findIdByMember(@Param("userId") Long userId);

    /** 커플 행을 잠그고 읽는다. 두 사람이 동시에 오늘의 질문을 처음 열 때 하나만 배정되게 한다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Couple c where c.id = :id")
    Optional<Couple> findByIdForUpdate(@Param("id") Long id);
}
