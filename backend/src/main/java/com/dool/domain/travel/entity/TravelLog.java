package com.dool.domain.travel.entity;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.user.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 커플의 지역별 여행 기록.
 * 당일치기 여행은 visit_end_date가 null이고, 연박 여행은 visit_date보다 뒤인 visit_end_date를 갖는다.
 * 여행 일기(content)와 첨부 사진(photos) 중 최소 1개 이상 있어야 저장할 수 있으며,
 * 수정·삭제는 작성자 본인만 가능하다.
 */
@Entity
@Table(
        name = "travel_logs",
        indexes = @Index(
                name = "idx_travel_logs_couple_region_date",
                columnList = "couple_id, region, visit_date"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TravelLog {

    public static final int MAX_CONTENT_LENGTH = 2000;
    public static final int MAX_PHOTOS = 10;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    /** 여행 기록을 작성한 사람. 작성자 본인만 수정·삭제할 수 있다 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TravelRegion region;

    /** 방문 시작 날짜 (한국 시간 기준) */
    @Column(name = "visit_date", nullable = false)
    private LocalDate visitDate;

    /** 연박 종료 날짜. 당일치기이면 null */
    @Column(name = "visit_end_date")
    private LocalDate visitEndDate;

    /** 여행 일기 또는 한 줄 메모. 최대 2,000자, 비어 있으면 null */
    @Column(columnDefinition = "TEXT")
    private String content;

    /** 첨부 사진 목록 (sort_order 오름차순). 최대 10장 */
    @OneToMany(mappedBy = "travelLog", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<TravelPhoto> photos = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** 수정 시각. 수정했을 때만 채워진다 */
    private LocalDateTime updatedAt;

    private TravelLog(Couple couple, User creator, TravelRegion region,
            LocalDate visitDate, LocalDate visitEndDate, String content, LocalDateTime now) {
        this.couple = couple;
        this.creator = creator;
        this.region = region;
        this.visitDate = visitDate;
        this.visitEndDate = visitEndDate;
        this.content = content;
        this.createdAt = now;
    }

    public static TravelLog of(Couple couple, User creator, TravelRegion region,
            LocalDate visitDate, LocalDate visitEndDate, String content,
            List<String> photoUrls, LocalDateTime now) {
        LocalDate normalizedEnd = normalizeEndDate(visitDate, visitEndDate);
        String normalizedContent = normalizeContent(content);
        List<String> normalizedUrls = normalizePhotoUrls(photoUrls);
        requireContentOrPhoto(normalizedContent, normalizedUrls);

        TravelLog log = new TravelLog(couple, creator, region, visitDate, normalizedEnd, normalizedContent, now);
        for (int i = 0; i < normalizedUrls.size(); i++) {
            log.photos.add(TravelPhoto.of(log, normalizedUrls.get(i), i, now));
        }
        return log;
    }

    public void update(TravelRegion region, LocalDate visitDate, LocalDate visitEndDate,
            String content, List<String> photoUrls, LocalDateTime now) {
        LocalDate normalizedEnd = normalizeEndDate(visitDate, visitEndDate);
        String normalizedContent = normalizeContent(content);
        List<String> normalizedUrls = normalizePhotoUrls(photoUrls);
        requireContentOrPhoto(normalizedContent, normalizedUrls);

        this.region = region;
        this.visitDate = visitDate;
        this.visitEndDate = normalizedEnd;
        this.content = normalizedContent;
        replacePhotos(normalizedUrls, now);
        this.updatedAt = now;
    }

    public boolean isCreatedBy(Long userId) {
        return creator.getId().equals(userId);
    }

    /** 여행 일기는 작성자 본인만 수정·삭제할 수 있다 */
    public boolean isEditableBy(Long userId) {
        return isCreatedBy(userId);
    }

    /**
     * 수정 후에도 지정한 photoId가 이 기록에 그대로 유지되는지 미리 계산한다.
     * 수정 시 지역 대표 사진(travel_region_covers) 외래키 충돌을 막기 위해 orphanRemoval 전에 검사할 때 쓴다.
     */
    public boolean willKeepPhoto(Long photoId, List<String> nextUrls) {
        if (photoId == null || nextUrls == null || nextUrls.isEmpty()) {
            return false;
        }
        Map<String, Deque<TravelPhoto>> existingByUrl = new HashMap<>();
        for (TravelPhoto photo : this.photos) {
            existingByUrl.computeIfAbsent(photo.getPhotoUrl(), k -> new ArrayDeque<>()).addLast(photo);
        }
        for (String rawUrl : nextUrls) {
            if (rawUrl == null || rawUrl.isBlank()) {
                continue;
            }
            Deque<TravelPhoto> candidates = existingByUrl.get(rawUrl.trim());
            if (candidates != null && !candidates.isEmpty()) {
                TravelPhoto reused = candidates.removeFirst();
                if (photoId.equals(reused.getId())) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * 수정 시 기존에 남아 있는 사진은 엔티티(id)를 유지한 채 sort_order만 갱신한다.
     * 추후 지역 대표 사진(DL-67)이 특정 photoId를 참조할 때도 글 수정만으로 연결이 끊어지지 않도록 한다.
     */
    private void replacePhotos(List<String> nextUrls, LocalDateTime now) {
        Map<String, Deque<TravelPhoto>> existingByUrl = new HashMap<>();
        for (TravelPhoto photo : this.photos) {
            existingByUrl.computeIfAbsent(photo.getPhotoUrl(), k -> new ArrayDeque<>()).addLast(photo);
        }

        List<TravelPhoto> nextPhotos = new ArrayList<>(nextUrls.size());
        for (int i = 0; i < nextUrls.size(); i++) {
            String url = nextUrls.get(i);
            Deque<TravelPhoto> candidates = existingByUrl.get(url);
            if (candidates != null && !candidates.isEmpty()) {
                TravelPhoto reused = candidates.removeFirst();
                reused.updateSortOrder(i);
                nextPhotos.add(reused);
            } else {
                nextPhotos.add(TravelPhoto.of(this, url, i, now));
            }
        }

        this.photos.clear();
        this.photos.addAll(nextPhotos);
    }

    private static LocalDate normalizeEndDate(LocalDate visitDate, LocalDate visitEndDate) {
        if (visitEndDate == null || visitEndDate.isEqual(visitDate)) {
            return null;
        }
        if (visitEndDate.isBefore(visitDate)) {
            throw new IllegalArgumentException("종료 날짜는 시작 날짜보다 빠를 수 없다");
        }
        return visitEndDate;
    }

    private static String normalizeContent(String content) {
        if (content == null) {
            return null;
        }
        String trimmed = content.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > MAX_CONTENT_LENGTH) {
            throw new IllegalArgumentException("여행 일기는 최대 " + MAX_CONTENT_LENGTH + "자까지 작성할 수 있다");
        }
        return trimmed;
    }

    private static List<String> normalizePhotoUrls(List<String> photoUrls) {
        if (photoUrls == null || photoUrls.isEmpty()) {
            return List.of();
        }
        if (photoUrls.size() > MAX_PHOTOS) {
            throw new IllegalArgumentException("사진은 최대 " + MAX_PHOTOS + "장까지 첨부할 수 있다");
        }
        List<String> normalized = new ArrayList<>(photoUrls.size());
        for (String url : photoUrls) {
            if (url == null || url.isBlank()) {
                throw new IllegalArgumentException("사진 주소는 비어 있을 수 없다");
            }
            String trimmed = url.trim();
            if (trimmed.length() > TravelPhoto.MAX_URL_LENGTH) {
                throw new IllegalArgumentException("사진 주소가 너무 길다");
            }
            normalized.add(trimmed);
        }
        return normalized;
    }

    private static void requireContentOrPhoto(String content, List<String> photoUrls) {
        if (content == null && photoUrls.isEmpty()) {
            throw new IllegalArgumentException("여행 일기 또는 사진 중 최소 1개 이상 입력해야 한다");
        }
    }
}
