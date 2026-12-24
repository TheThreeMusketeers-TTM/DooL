package com.dool.domain.travel.repository;

import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.entity.TravelRegionCover;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TravelRegionCoverRepository extends JpaRepository<TravelRegionCover, Long> {

    @Query("select c from TravelRegionCover c"
            + " join fetch c.photo p"
            + " join fetch p.travelLog"
            + " where c.couple.id = :coupleId")
    List<TravelRegionCover> findAllByCoupleId(@Param("coupleId") Long coupleId);

    @Query("select c from TravelRegionCover c"
            + " join fetch c.photo p"
            + " join fetch p.travelLog"
            + " where c.couple.id = :coupleId and c.region = :region")
    Optional<TravelRegionCover> findByCoupleIdAndRegion(
            @Param("coupleId") Long coupleId,
            @Param("region") TravelRegion region);
}
