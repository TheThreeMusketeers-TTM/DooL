package com.dool.domain.timelapse.entity;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 타임랩스 클립. 영상 파일은 업로드 API(DL-50)로 먼저 올리고, 여기에는 주소와 실제 찍힌 길이만 저장한다.
 * 주간 몰아보기는 폰에서 클립을 이어 재생한다. 앨범에 저장할 때만 합친 영상 파일을 만든다(WeeklyVideoService).
 */
@Entity
@Table(name = "clips", indexes = @Index(name = "idx_clips_couple_created_at", columnList = "couple_id, created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Clip {

    /** 한 클립 최대 길이(초) */
    public static final BigDecimal MAX_SECONDS = new BigDecimal("10.0");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    /** 찍은 사람 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** 실제 찍힌 길이. 소수 첫째 자리까지, 0 초과 10.0 이하 */
    @Column(nullable = false, precision = 3, scale = 1)
    private BigDecimal seconds;

    @Column(name = "video_url", nullable = false, length = 500)
    private String videoUrl;

    /** 찍은(올린) 시각, 한국 시간 */
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private Clip(Couple couple, User user, BigDecimal seconds, String videoUrl, LocalDateTime now) {
        this.couple = couple;
        this.user = user;
        this.seconds = seconds;
        this.videoUrl = videoUrl;
        this.createdAt = now;
    }

    public static Clip of(Couple couple, User user, BigDecimal seconds, String videoUrl, LocalDateTime now) {
        return new Clip(couple, user, seconds, videoUrl, now);
    }
}
