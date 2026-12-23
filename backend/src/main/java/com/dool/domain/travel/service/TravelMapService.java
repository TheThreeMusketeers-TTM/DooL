package com.dool.domain.travel.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.dto.RegionCoverResponse;
import com.dool.domain.travel.dto.TravelLogResponse;
import com.dool.domain.travel.dto.TravelMapResponse;
import com.dool.domain.travel.dto.TravelRegionSummaryResponse;
import com.dool.domain.travel.dto.TravelStampBookResponse;
import com.dool.domain.travel.dto.TravelStampResponse;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelPhoto;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.entity.TravelRegionCover;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.travel.repository.TravelPhotoRepository;
import com.dool.domain.travel.repository.TravelRegionCoverRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 전국 여행 지도 요약·달성률·스탬프 도감·지역 대표 사진 서비스 (DL-67).
 * 모든 계산 규칙(19개 지역, 5단계 잔디 레벨, 정수 반올림 달성률, 대표 사진 자동 폴백)은
 * 프론트 도트 퍼즐 맵(frontend/src/utils/koreaMap.js)과 동일하게 유지한다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TravelMapService {

    private final CoupleRepository coupleRepository;
    private final TravelLogRepository travelLogRepository;
    private final TravelPhotoRepository travelPhotoRepository;
    private final TravelRegionCoverRepository travelRegionCoverRepository;
    private final Clock clock;

    /** 전국 19개 지역 지도 요약 및 발자취 달성률 조회 */
    public TravelMapResponse getMap(Long userId) {
        Couple couple = findCouple(userId);
        List<TravelRegionSummaryResponse> regions = summarizeAllRegions(couple, userId);
        Progress progress = calculateProgress(regions);
        return new TravelMapResponse(
                progress.visitedCount(),
                progress.totalCount(),
                progress.percent(),
                progress.rankLabel(),
                regions);
    }

    /** 전국 19개 지역 스탬프 도감 조회 */
    public TravelStampBookResponse getStamps(Long userId) {
        Couple couple = findCouple(userId);
        List<TravelRegionSummaryResponse> regions = summarizeAllRegions(couple, userId);
        Progress progress = calculateProgress(regions);
        List<TravelStampResponse> stamps = regions.stream()
                .map(r -> new TravelStampResponse(
                        r.region(),
                        r.name(),
                        r.shortName(),
                        r.visited(),
                        r.visitCount(),
                        r.grassLevel(),
                        r.firstVisitedDate(),
                        r.latestVisitedDate(),
                        r.coverPhotoUrl()))
                .toList();
        return new TravelStampBookResponse(
                progress.visitedCount(),
                progress.totalCount(),
                progress.percent(),
                progress.rankLabel(),
                stamps);
    }

    /**
     * 포토 뷰 지역 대표 사진 지정·교체.
     * 커플 중 누구나 변경할 수 있으며, 우리 커플이 해당 지역에 등록한 사진만 지정할 수 있다.
     */
    @Transactional
    public RegionCoverResponse updateRegionCover(Long userId, TravelRegion region, Long photoId) {
        Couple couple = findCouple(userId);
        TravelPhoto photo = travelPhotoRepository.findByIdAndCoupleId(photoId, couple.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.TRAVEL_PHOTO_NOT_FOUND));
        if (photo.getTravelLog().getRegion() != region) {
            throw new BusinessException(ErrorCode.TRAVEL_PHOTO_REGION_MISMATCH);
        }

        LocalDateTime now = LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
        TravelRegionCover cover = travelRegionCoverRepository.findByCoupleIdAndRegion(couple.getId(), region)
                .map(existing -> {
                    existing.changePhoto(photo, now);
                    return existing;
                })
                .orElseGet(() -> travelRegionCoverRepository.save(
                        TravelRegionCover.of(couple, region, photo, now)));
        return RegionCoverResponse.of(cover);
    }

    private List<TravelRegionSummaryResponse> summarizeAllRegions(Couple couple, Long viewerId) {
        // 방문일 최신순(visitDate DESC, id DESC)으로 조회
        List<TravelLog> allLogs = travelLogRepository.findAllByCoupleId(couple.getId());
        Map<TravelRegion, List<TravelLog>> logsByRegion = new EnumMap<>(TravelRegion.class);
        for (TravelLog log : allLogs) {
            logsByRegion.computeIfAbsent(log.getRegion(), k -> new ArrayList<>()).add(log);
        }

        Map<TravelRegion, TravelRegionCover> coversByRegion = new EnumMap<>(TravelRegion.class);
        for (TravelRegionCover cover : travelRegionCoverRepository.findAllByCoupleId(couple.getId())) {
            coversByRegion.put(cover.getRegion(), cover);
        }

        List<TravelRegionSummaryResponse> summaries = new ArrayList<>(TravelRegion.values().length);
        for (TravelRegion region : TravelRegion.values()) {
            List<TravelLog> regionLogs = logsByRegion.getOrDefault(region, List.of());
            if (regionLogs.isEmpty()) {
                summaries.add(new TravelRegionSummaryResponse(
                        region,
                        region.getDisplayName(),
                        region.getShortName(),
                        false,
                        0,
                        0,
                        null,
                        null,
                        0,
                        null,
                        null,
                        false,
                        null));
                continue;
            }

            TravelLog latestLog = regionLogs.get(0);
            LocalDate latestVisitedDate = latestLog.getVisitDate();
            LocalDate firstVisitedDate = regionLogs.get(regionLogs.size() - 1).getVisitDate();

            List<TravelPhoto> regionPhotos = new ArrayList<>();
            for (TravelLog log : regionLogs) {
                regionPhotos.addAll(log.getPhotos());
            }

            ResolvedCover resolvedCover = resolveCover(coversByRegion.get(region), regionPhotos);
            int visitCount = regionLogs.size();

            summaries.add(new TravelRegionSummaryResponse(
                    region,
                    region.getDisplayName(),
                    region.getShortName(),
                    true,
                    visitCount,
                    calculateGrassLevel(visitCount),
                    firstVisitedDate,
                    latestVisitedDate,
                    regionPhotos.size(),
                    resolvedCover.photoId(),
                    resolvedCover.photoUrl(),
                    resolvedCover.customCover(),
                    TravelLogResponse.of(latestLog, viewerId)));
        }
        return summaries;
    }

    private static ResolvedCover resolveCover(TravelRegionCover customCover, List<TravelPhoto> regionPhotos) {
        if (customCover != null) {
            Long customPhotoId = customCover.getPhoto().getId();
            for (TravelPhoto photo : regionPhotos) {
                if (photo.getId().equals(customPhotoId)) {
                    return new ResolvedCover(photo.getId(), photo.getPhotoUrl(), true);
                }
            }
        }
        if (!regionPhotos.isEmpty()) {
            TravelPhoto fallback = regionPhotos.get(0);
            return new ResolvedCover(fallback.getId(), fallback.getPhotoUrl(), false);
        }
        return new ResolvedCover(null, null, false);
    }

    /** 5단계 보라 잔디 레벨: 0회(0) / 1~2회(1) / 3~5회(2) / 6~9회(3) / 10회+(4) */
    static int calculateGrassLevel(int visitCount) {
        if (visitCount <= 0) {
            return 0;
        }
        if (visitCount <= 2) {
            return 1;
        }
        if (visitCount <= 5) {
            return 2;
        }
        if (visitCount <= 9) {
            return 3;
        }
        return 4;
    }

    private static Progress calculateProgress(List<TravelRegionSummaryResponse> regions) {
        int totalCount = TravelRegion.values().length;
        int visitedCount = (int) regions.stream().filter(TravelRegionSummaryResponse::visited).count();
        int percent = (int) Math.round((visitedCount * 100.0) / totalCount);

        String rankLabel;
        if (percent >= 100) {
            rankLabel = "전국 완전 정복";
        } else if (percent >= 75) {
            rankLabel = "전국 정복 직전";
        } else if (percent >= 50) {
            rankLabel = "전국 누비는 커플";
        } else if (percent >= 25) {
            rankLabel = "발자취 수집가";
        } else if (visitedCount > 0) {
            rankLabel = "설레는 첫 여행";
        } else {
            rankLabel = "첫 발자취 대기 중";
        }
        return new Progress(visitedCount, totalCount, percent, rankLabel);
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    private record ResolvedCover(Long photoId, String photoUrl, boolean customCover) {
    }

    private record Progress(int visitedCount, int totalCount, int percent, String rankLabel) {
    }
}
