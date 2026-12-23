package com.dool.domain.calendar.entity;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.user.entity.User;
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
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 공유 캘린더 일정.
 * 단일 일정은 end_date가 null이고, 연속 일정은 start_date보다 뒤인 end_date를 갖는다.
 * 자동 기념일(100일·주년)은 이 테이블에 저장하지 않고 커플의 사귄 날로 동적 계산한다.
 */
@Entity
@Table(
        name = "calendar_events",
        indexes = @Index(
                name = "idx_calendar_events_couple_dates",
                columnList = "couple_id, start_date, end_date"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CalendarEvent {

    public static final int MAX_TITLE_LENGTH = 30;
    public static final int MAX_MEMO_LENGTH = 80;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    /** 일정을 등록한 사람. 개인 일정(PERSONAL)의 수정·삭제 권한과 색상 구분 기준이 된다 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CalendarCategory category;

    /** "#RRGGBB" 형식의 카테고리 대표 색상 */
    @Column(name = "color_code", nullable = false, length = 7)
    private String colorCode;

    /** 일정 제목. 최대 30자 */
    @Column(nullable = false, length = MAX_TITLE_LENGTH)
    private String title;

    /** 일정 시작 날짜 (한국 시간 기준) */
    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    /** 연속 일정 종료 날짜. 단일 일정이면 null */
    @Column(name = "end_date")
    private LocalDate endDate;

    /** 선택 메모. 최대 80자, 비어 있으면 null */
    @Column(length = MAX_MEMO_LENGTH)
    private String memo;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** 수정 시각. 수정했을 때만 채워진다 */
    private LocalDateTime updatedAt;

    private CalendarEvent(Couple couple, User creator, CalendarCategory category, String colorCode,
            String title, LocalDate startDate, LocalDate endDate, String memo, LocalDateTime now) {
        this.couple = couple;
        this.creator = creator;
        this.category = category;
        this.colorCode = colorCode;
        this.title = title;
        this.startDate = startDate;
        this.endDate = endDate;
        this.memo = memo;
        this.createdAt = now;
    }

    public static CalendarEvent of(Couple couple, User creator, CalendarCategory category, String colorCode,
            String title, LocalDate startDate, LocalDate endDate, String memo, LocalDateTime now) {
        LocalDate normalizedEnd = normalizeEndDate(startDate, endDate);
        String resolvedColor = resolveColorCode(category, colorCode);
        return new CalendarEvent(
                couple,
                creator,
                category,
                resolvedColor,
                title.trim(),
                startDate,
                normalizedEnd,
                normalizeMemo(memo),
                now);
    }

    public void update(CalendarCategory category, String colorCode, String title,
            LocalDate startDate, LocalDate endDate, String memo, LocalDateTime now) {
        this.category = category;
        this.colorCode = resolveColorCode(category, colorCode);
        this.title = title.trim();
        this.startDate = startDate;
        this.endDate = normalizeEndDate(startDate, endDate);
        this.memo = normalizeMemo(memo);
        this.updatedAt = now;
    }

    public boolean isPersonal() {
        return category == CalendarCategory.PERSONAL;
    }

    public boolean isCreatedBy(Long userId) {
        return creator.getId().equals(userId);
    }

    /** 공동 일정은 커플 모두 수정·삭제할 수 있고, 개인 일정은 작성자 본인만 할 수 있다 */
    public boolean isEditableBy(Long userId) {
        return !isPersonal() || isCreatedBy(userId);
    }

    private static LocalDate normalizeEndDate(LocalDate startDate, LocalDate endDate) {
        if (endDate == null || endDate.isEqual(startDate)) {
            return null;
        }
        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("종료 날짜는 시작 날짜보다 빠를 수 없다");
        }
        return endDate;
    }

    private static String resolveColorCode(CalendarCategory category, String colorCode) {
        if (category == CalendarCategory.PERSONAL) {
            return CalendarCategory.PERSONAL.getDefaultColor();
        }
        if (colorCode == null || colorCode.isBlank()) {
            return category.getDefaultColor();
        }
        return colorCode.trim().toUpperCase();
    }

    private static String normalizeMemo(String memo) {
        if (memo == null) {
            return null;
        }
        String trimmed = memo.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
