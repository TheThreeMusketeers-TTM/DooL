package com.dool.domain.travel.repository;

import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelRegion;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TravelLogRepository extends JpaRepository<TravelLog, Long> {

    @Query("select distinct l from TravelLog l"
            + " join fetch l.creator"
            + " left join fetch l.photos"
            + " where l.id = :id and l.couple.id = :coupleId")
    Optional<TravelLog> findByIdAndCoupleId(@Param("id") Long id, @Param("coupleId") Long coupleId);

    @Query("select distinct l from TravelLog l"
            + " join fetch l.creator"
            + " left join fetch l.photos"
            + " where l.couple.id = :coupleId"
            + " order by l.visitDate desc, l.id desc")
    List<TravelLog> findAllByCoupleId(@Param("coupleId") Long coupleId);

    @Query("select distinct l from TravelLog l"
            + " join fetch l.creator"
            + " left join fetch l.photos"
            + " where l.couple.id = :coupleId and l.region = :region"
            + " order by l.visitDate desc, l.id desc")
    List<TravelLog> findAllByCoupleIdAndRegion(
            @Param("coupleId") Long coupleId,
            @Param("region") TravelRegion region);
}
