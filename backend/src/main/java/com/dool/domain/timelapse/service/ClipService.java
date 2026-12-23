package com.dool.domain.timelapse.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.timelapse.dto.ClipRequest;
import com.dool.domain.timelapse.dto.ClipResponse;
import com.dool.domain.timelapse.dto.TodayClipsResponse;
import com.dool.domain.timelapse.dto.WeekClipsResponse;
import com.dool.domain.timelapse.entity.Clip;
import com.dool.domain.timelapse.event.ClipUploadedEvent;
import com.dool.domain.timelapse.repository.ClipRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.dool.global.storage.FileUploadService;
import com.dool.global.storage.UploadKind;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 타임랩스 클립 올리기와 오늘·이번 주 클립 보기. 커플로 연결된 사람만 쓸 수 있고, 자기 커플 클립만 보인다.
 * 오늘·이번 주는 한국 시간(Clock) 기준이고, 한 주는 월요일부터 일요일까지다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClipService {

    private final CoupleRepository coupleRepository;
    private final ClipRepository clipRepository;
    private final FileUploadService fileUploadService;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /**
     * 클립 올리기. 영상은 업로드 API로 먼저 올리고 받은 주소를 넣는다.
     * 저장하면 {@link ClipUploadedEvent}가 나간다.
     */
    @Transactional
    public ClipResponse upload(Long userId, ClipRequest request) {
        Couple couple = findCouple(userId);
        BigDecimal seconds = validSeconds(request.seconds());
        String videoUrl = request.videoUrl().trim();
        if (!fileUploadService.isUploadedUrl(videoUrl, UploadKind.VIDEO)) {
            throw new BusinessException(ErrorCode.INVALID_VIDEO_URL);
        }

        // 초 단위로 맞춘다. 올리기 응답과 조회 응답의 시각이 같게 보이도록 (DB는 마이크로초까지만 저장)
        LocalDateTime now = LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
        Clip clip = clipRepository.save(Clip.of(couple, me(couple, userId), seconds, videoUrl, now));
        eventPublisher.publishEvent(new ClipUploadedEvent(
                couple.getId(), clip.getId(), userId, couple.partnerOf(userId).getId(), seconds, now));
        return ClipResponse.of(clip, userId);
    }

    /** 오늘 두 사람이 찍은 클립과 사람별 개수 */
    public TodayClipsResponse getToday(Long userId) {
        Couple couple = findCouple(userId);
        LocalDateTime now = LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
        LocalDate today = now.toLocalDate();
        List<ClipResponse> clips = find(couple, today, today.plusDays(1), userId);
        int myCount = (int) clips.stream().filter(ClipResponse::mine).count();
        return new TodayClipsResponse(today, now, myCount, clips.size() - myCount, clips);
    }

    /** 이번 주(월~일) 두 사람이 찍은 클립과 총 길이 */
    public WeekClipsResponse getThisWeek(Long userId) {
        Couple couple = findCouple(userId);
        LocalDate monday = LocalDate.now(clock).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<ClipResponse> clips = find(couple, monday, monday.plusWeeks(1), userId);
        BigDecimal total = clips.stream()
                .map(ClipResponse::seconds)
                .reduce(BigDecimal.ZERO.setScale(1), BigDecimal::add);
        return new WeekClipsResponse(monday, monday.plusDays(6), clips.size(), total, clips);
    }

    /** [from 0시, to 0시) 사이 클립 */
    private List<ClipResponse> find(Couple couple, LocalDate from, LocalDate to, Long userId) {
        return clipRepository.findInRange(couple.getId(), from.atStartOfDay(), to.atStartOfDay()).stream()
                .map(clip -> ClipResponse.of(clip, userId))
                .toList();
    }

    /** 소수 첫째 자리로 반올림한 뒤 0 초과 10.0 이하인지 본다 */
    private static BigDecimal validSeconds(BigDecimal seconds) {
        BigDecimal rounded = seconds.setScale(1, RoundingMode.HALF_UP);
        if (rounded.signum() <= 0 || rounded.compareTo(Clip.MAX_SECONDS) > 0) {
            throw new BusinessException(ErrorCode.INVALID_CLIP_SECONDS);
        }
        return rounded;
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    private static User me(Couple couple, Long userId) {
        return couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
    }
}
