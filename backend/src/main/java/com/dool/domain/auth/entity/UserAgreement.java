package com.dool.domain.auth.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 약관 동의. 회원마다 약관 하나에 한 줄이다.
 * 선택 약관에 동의하지 않았으면 agreed=false로 남긴다. agreed_at은 마지막으로 동의 여부를 정한 시각
 */
@Entity
@Table(
        name = "user_agreements",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_user_agreements_user_type",
                columnNames = {"user_id", "type"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserAgreement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AgreementType type;

    @Column(nullable = false)
    private boolean agreed;

    @Column(name = "agreed_at", nullable = false)
    private LocalDateTime agreedAt;

    private UserAgreement(User user, AgreementType type, boolean agreed, LocalDateTime agreedAt) {
        this.user = user;
        this.type = type;
        this.agreed = agreed;
        this.agreedAt = agreedAt;
    }

    public static UserAgreement of(User user, AgreementType type, boolean agreed, LocalDateTime agreedAt) {
        return new UserAgreement(user, type, agreed, agreedAt);
    }
}
