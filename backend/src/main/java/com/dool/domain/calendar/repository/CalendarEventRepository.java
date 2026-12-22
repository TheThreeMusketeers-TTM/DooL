package com.dool.domain.calendar.repository;

import com.dool.domain.calendar.entity.CalendarEvent;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {

    @Query("select e from CalendarEvent e join fetch e.creator"
            + " where e.id = :id and e.couple.id = :coupleId")
    Optional<CalendarEvent> findByIdAndCoupleId(@Param("id") Long id, @Param("coupleId") Long coupleId);

    /**
     * 지정한 기간(rangeStart ~ rangeEnd)과 하루라도 겹치는 커플 일정을 조회한다.
     * 월 경계를 넘는 연속 일정도 시작 달과 종료 달 모두에서 누락 없이 조회된다.
     */
    @Query("select e from CalendarEvent e join fetch e.creator"
            + " where e.couple.id = :coupleId"
            + " and e.startDate <= :rangeEnd"
            + " and coalesce(e.endDate, e.startDate) >= :rangeStart"
            + " order by e.startDate asc, coalesce(e.endDate, e.startDate) desc, e.id asc")
    List<CalendarEvent> findAllOverlappingRange(
            @Param("coupleId") Long coupleId,
            @Param("rangeStart") LocalDate rangeStart,
            @Param("rangeEnd") LocalDate rangeEnd);
}
