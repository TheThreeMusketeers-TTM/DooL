package com.dool.domain.reward.entity;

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
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 미션을 끝낸 날. 한 사람은 하루에 한 번만 남아서 보상이 두 번 나가지 않는다 */
@Entity
@Table(name = "mission_completions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "completed_on"}),
        indexes = @Index(name = "idx_mission_completions_couple", columnList = "couple_id, completed_on"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MissionCompletion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "completed_on", nullable = false)
    private LocalDate completedOn;

    private MissionCompletion(Couple couple, User user, LocalDate completedOn) {
        this.couple = couple;
        this.user = user;
        this.completedOn = completedOn;
    }

    public static MissionCompletion of(Couple couple, User user, LocalDate completedOn) {
        return new MissionCompletion(couple, user, completedOn);
    }
}
