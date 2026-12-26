package com.dool.domain.study.repository;

import com.dool.domain.study.entity.StudyBet;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface StudyBetRepository extends JpaRepository<StudyBet, Long> {

    Optional<StudyBet> findByCoupleIdAndWeekStart(Long coupleId, LocalDate weekStart);

    List<StudyBet> findByCoupleIdAndSettledAtIsNullAndWeekStartBefore(Long coupleId, LocalDate weekStart);

    @Query("select distinct b.couple.id from StudyBet b where b.settledAt is null and b.weekStart < :thisWeek")
    List<Long> findCoupleIdsToSettle(LocalDate thisWeek);
}
