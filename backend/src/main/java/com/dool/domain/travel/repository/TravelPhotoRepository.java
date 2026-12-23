package com.dool.domain.travel.repository;

import com.dool.domain.travel.entity.TravelPhoto;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TravelPhotoRepository extends JpaRepository<TravelPhoto, Long> {

    List<TravelPhoto> findAllByTravelLogIdOrderBySortOrderAscIdAsc(Long travelLogId);
}
