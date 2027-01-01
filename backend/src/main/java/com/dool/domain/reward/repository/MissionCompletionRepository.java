package com.dool.domain.reward.repository;

import com.dool.domain.reward.entity.MissionCompletion;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MissionCompletionRepository extends JpaRepository<MissionCompletion, Long> {

    /** 잠금 조회라 상대가 방금 커밋한 완료도 보인다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from MissionCompletion m where m.couple.id = :coupleId and m.completedOn <= :today")
    List<MissionCompletion> findAllForUpdate(@Param("coupleId") Long coupleId, @Param("today") LocalDate today);

    List<MissionCompletion> findByCoupleId(Long coupleId);
}
