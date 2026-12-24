package com.dool.domain.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 푸시 설정. 줄이 없으면 전체 켜짐, 방해 금지 없음 */
@Entity
@Table(name = "notification_settings")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NotificationSetting {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private boolean pushOn;

    private LocalTime quietStart;

    private LocalTime quietEnd;

    public NotificationSetting(Long userId, boolean pushOn, LocalTime quietStart, LocalTime quietEnd) {
        this.userId = userId;
        this.pushOn = pushOn;
        this.quietStart = quietStart;
        this.quietEnd = quietEnd;
    }

    /** 방해 금지 시간 안인지. 23:00~08:00처럼 자정을 넘길 수 있고, 끝 시각은 포함하지 않는다 */
    public boolean isQuiet(LocalTime time) {
        if (quietStart == null || quietEnd == null || quietStart.equals(quietEnd)) {
            return false;
        }
        boolean afterStart = !time.isBefore(quietStart);
        boolean beforeEnd = time.isBefore(quietEnd);
        return quietStart.isBefore(quietEnd) ? afterStart && beforeEnd : afterStart || beforeEnd;
    }
}
