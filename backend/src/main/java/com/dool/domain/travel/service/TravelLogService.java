package com.dool.domain.travel.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.dto.TravelLogListResponse;
import com.dool.domain.travel.dto.TravelLogRequest;
import com.dool.domain.travel.dto.TravelLogResponse;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.travel.repository.TravelRegionCoverRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.dool.global.storage.FileUploadService;
import com.dool.global.storage.UploadKind;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 여행 기록 서비스. 커플로 연결된 사용자만 이용할 수 있으며, 자기 커플 기록만 다룬다 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TravelLogService {

    private final CoupleRepository coupleRepository;
    private final TravelLogRepository travelLogRepository;
    private final TravelRegionCoverRepository travelRegionCoverRepository;
    private final FileUploadService fileUploadService;
    private final Clock clock;

    /**
     * 여행 기록 목록 조회.
     * region이 null이면 커플의 전체 기록, 지정되면 해당 지역의 기록만 방문일 최신순으로 반환한다.
     * editable은 조회하는 사용자 본인이 작성한 기록인지에 따라 계산된다.
     */
    public TravelLogListResponse getLogs(Long userId, TravelRegion region) {
        Couple couple = findCouple(userId);
        List<TravelLog> logs = region == null
                ? travelLogRepository.findAllByCoupleId(couple.getId())
                : travelLogRepository.findAllByCoupleIdAndRegion(couple.getId(), region);

        List<TravelLogResponse> responses = logs.stream()
                .map(log -> TravelLogResponse.of(log, userId))
                .toList();
        return new TravelLogListResponse(region, responses.size(), responses);
    }

    /** 여행 기록 단건 상세 조회. 다른 커플의 기록이거나 없으면 404를 반환한다 */
    public TravelLogResponse getLog(Long userId, Long logId) {
        Couple couple = findCouple(userId);
        TravelLog log = findLog(couple, logId);
        return TravelLogResponse.of(log, userId);
    }

    /** 새 여행 기록 등록. creator_id는 로그인한 사용자로 자동 기록된다 */
    @Transactional
    public TravelLogResponse create(Long userId, TravelLogRequest request) {
        Couple couple = findCouple(userId);
        ValidatedInput input = validateInput(request);

        User creator = me(couple, userId);
        LocalDateTime now = LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple,
                creator,
                request.region(),
                request.visitDate(),
                request.visitEndDate(),
                input.content(),
                input.photoUrls(),
                now));
        return TravelLogResponse.of(saved, userId);
    }

    /** 여행 기록 수정. 작성자 본인만 수정할 수 있다 */
    @Transactional
    public TravelLogResponse update(Long userId, Long logId, TravelLogRequest request) {
        Couple couple = findCouple(userId);
        TravelLog log = findLog(couple, logId);
        if (!log.isEditableBy(userId)) {
            throw new BusinessException(ErrorCode.NOT_MY_TRAVEL_LOG);
        }
        ValidatedInput input = validateInput(request);

        TravelRegion previousRegion = log.getRegion();
        boolean regionChanged = previousRegion != request.region();
        clearCoverIfInvalidated(couple.getId(), previousRegion, log, regionChanged, input.photoUrls());

        LocalDateTime now = LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
        log.update(
                request.region(),
                request.visitDate(),
                request.visitEndDate(),
                input.content(),
                input.photoUrls(),
                now);
        // 새로 추가된 사진도 응답에 생성된 id가 바로 채워지도록 먼저 DB에 반영한다
        travelLogRepository.flush();
        return TravelLogResponse.of(log, userId);
    }

    /** 여행 기록 삭제. 작성자 본인만 삭제할 수 있으며 연결된 사진과 대표 사진 매핑도 함께 정리된다 */
    @Transactional
    public void delete(Long userId, Long logId) {
        Couple couple = findCouple(userId);
        TravelLog log = findLog(couple, logId);
        if (!log.isEditableBy(userId)) {
            throw new BusinessException(ErrorCode.NOT_MY_TRAVEL_LOG);
        }
        clearCoverIfInvalidated(couple.getId(), log.getRegion(), log, true, List.of());
        travelLogRepository.delete(log);
    }

    /**
     * 이 기록이 해당 지역의 대표 사진(travel_region_covers)을 가리키고 있을 때,
     * 기록 삭제·지역 이동·대표 사진 제거가 일어나면 외래키 충돌 전에 먼저 대표 사진 매핑을 정리한다.
     */
    private void clearCoverIfInvalidated(
            Long coupleId,
            TravelRegion region,
            TravelLog log,
            boolean forceClearIfOwnedByLog,
            List<String> nextPhotoUrls) {
        travelRegionCoverRepository.findByCoupleIdAndRegion(coupleId, region)
                .filter(cover -> cover.getPhoto().getTravelLog().getId().equals(log.getId()))
                .filter(cover -> forceClearIfOwnedByLog
                        || !log.willKeepPhoto(cover.getPhoto().getId(), nextPhotoUrls))
                .ifPresent(cover -> {
                    travelRegionCoverRepository.delete(cover);
                    travelRegionCoverRepository.flush();
                });
    }

    private ValidatedInput validateInput(TravelLogRequest request) {
        if (request.visitEndDate() != null && request.visitEndDate().isBefore(request.visitDate())) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        String content = request.content() == null ? null : request.content().trim();
        if (content != null && content.isEmpty()) {
            content = null;
        }
        if (content != null && content.length() > TravelLog.MAX_CONTENT_LENGTH) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        List<String> rawUrls = request.photoUrls() == null ? List.of() : request.photoUrls();
        if (rawUrls.size() > TravelLog.MAX_PHOTOS) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        List<String> normalizedUrls = new ArrayList<>(rawUrls.size());
        for (String rawUrl : rawUrls) {
            if (rawUrl == null || rawUrl.isBlank()) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            String trimmed = rawUrl.trim();
            if (!fileUploadService.isUploadedUrl(trimmed, UploadKind.IMAGE)) {
                throw new BusinessException(ErrorCode.INVALID_IMAGE_URL);
            }
            normalizedUrls.add(trimmed);
        }

        if (content == null && normalizedUrls.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return new ValidatedInput(content, normalizedUrls);
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    private TravelLog findLog(Couple couple, Long logId) {
        return travelLogRepository.findByIdAndCoupleId(logId, couple.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.TRAVEL_LOG_NOT_FOUND));
    }

    private static User me(Couple couple, Long userId) {
        return couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
    }

    private record ValidatedInput(String content, List<String> photoUrls) {
    }
}
