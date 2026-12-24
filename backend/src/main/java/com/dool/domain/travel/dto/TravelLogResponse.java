package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelRegion;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** 여행 기록 응답. editable은 조회하는 사용자가 작성자 본인인지 기준으로 계산된다 */
public record TravelLogResponse(
        Long id,
        Long coupleId,
        Long creatorId,
        String creatorNickname,
        TravelRegion region,
        LocalDate visitDate,
        LocalDate visitEndDate,
        String content,
        List<TravelPhotoResponse> photos,
        boolean editable,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static TravelLogResponse of(TravelLog log, Long viewerId) {
        List<TravelPhotoResponse> photoResponses = log.getPhotos().stream()
                .map(TravelPhotoResponse::of)
                .toList();
        return new TravelLogResponse(
                log.getId(),
                log.getCouple().getId(),
                log.getCreator().getId(),
                log.getCreator().getNickname(),
                log.getRegion(),
                log.getVisitDate(),
                log.getVisitEndDate(),
                log.getContent(),
                photoResponses,
                log.isEditableBy(viewerId),
                log.getCreatedAt(),
                log.getUpdatedAt());
    }
}
