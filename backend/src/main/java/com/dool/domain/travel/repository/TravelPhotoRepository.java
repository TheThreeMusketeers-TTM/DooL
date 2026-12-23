package com.dool.domain.travel.repository;

import com.dool.domain.travel.entity.TravelPhoto;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TravelPhotoRepository extends JpaRepository<TravelPhoto, Long> {

    List<TravelPhoto> findAllByTravelLogIdOrderBySortOrderAscIdAsc(Long travelLogId);

    @Query("select p from TravelPhoto p"
            + " join fetch p.travelLog l"
            + " where p.id = :photoId and l.couple.id = :coupleId")
    Optional<TravelPhoto> findByIdAndCoupleId(
            @Param("photoId") Long photoId,
            @Param("coupleId") Long coupleId);
}
