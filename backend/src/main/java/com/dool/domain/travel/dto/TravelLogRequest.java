package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelPhoto;
import com.dool.domain.travel.entity.TravelRegion;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * 여행 기록 등록·수정 요청.
 *
 * <ul>
 *   <li>region: 필수, 19개 지역 Enum (17개 시·도 + ULLEUNG + DOKDO)</li>
 *   <li>visitDate: 필수, "YYYY-MM-DD" 형식</li>
 *   <li>visitEndDate: 선택, 당일치기면 생략하거나 null (visitDate보다 빠를 수 없음)</li>
 *   <li>content: 선택, 최대 2,000자 (사진 없이 일기만 작성 가능)</li>
 *   <li>photoUrls: 선택, 최대 10장 (POST /api/files/images 로 업로드한 주소만 허용, 순서대로 sortOrder 부여)</li>
 *   <li>content와 photoUrls 중 최소 1개 이상 입력해야 한다</li>
 * </ul>
 */
public record TravelLogRequest(
        @NotNull TravelRegion region,
        @NotNull LocalDate visitDate,
        LocalDate visitEndDate,
        @Size(max = TravelLog.MAX_CONTENT_LENGTH) String content,
        @Size(max = TravelLog.MAX_PHOTOS) List<@NotBlank @Size(max = TravelPhoto.MAX_URL_LENGTH) String> photoUrls) {
}
