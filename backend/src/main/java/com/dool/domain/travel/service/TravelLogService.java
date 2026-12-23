package com.dool.domain.travel.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.dto.TravelLogRequest;
import com.dool.domain.travel.dto.TravelLogResponse;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.repository.TravelLogRepository;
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
    private final FileUploadService fileUploadService;
    private final Clock clock;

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

    private static User me(Couple couple, Long userId) {
        return couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
    }

    private record ValidatedInput(String content, List<String> photoUrls) {
    }
}
