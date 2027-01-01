package com.dool.domain.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.ColumnDefault;

/**
 * 회원. 가입할 때 만들어지고, 닉네임과 성별은 캐릭터 만들기 화면에서 채운다.
 */
@Entity
@Table(
        name = "users",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_users_provider_provider_id",
                columnNames = {"provider", "provider_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 이메일 가입이면 필수, 소셜 가입은 비어 있을 수 있다 */
    @Column(unique = true, length = 100)
    private String email;

    /** 암호화한 비밀번호. 이메일 가입만 쓴다 */
    @Column(length = 100)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Provider provider;

    /** 소셜 로그인 서비스가 주는 사용자 고유 번호 (DL-32에서 사용) */
    @Column(name = "provider_id", length = 100)
    private String providerId;

    /** 캐릭터 만들기 전에는 비어 있다. 최대 8자 */
    @Column(length = 8)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Gender gender;

    /** 커플 연결 전에 입력한 사귄 날. 비어 있을 수 있다 (DL-38에서 사용) */
    private LocalDate startDate;

    /** 약관 동의 시각. 이용약관·개인정보는 가입할 때 필수, 마케팅 정보 수신은 선택(동의 안 하면 null) */
    private LocalDateTime termsAgreedAt;

    private LocalDateTime privacyAgreedAt;

    private LocalDateTime marketingAgreedAt;

    /**
     * 짝꿍이 탈퇴해서 혼자 남았는지. 새 짝꿍과 연결되면 false로 돌아간다 (DL-130).
     * DB 기본값도 false로 둬서 이미 있는 회원은 false가 된다
     */
    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean partnerLeft;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private User(String email, String password, Provider provider, String providerId) {
        this.email = email;
        this.password = password;
        this.provider = provider;
        this.providerId = providerId;
    }

    /** 이메일 가입 회원 */
    public static User ofEmail(String email, String encodedPassword) {
        return new User(email, encodedPassword, Provider.EMAIL, null);
    }

    /** 소셜 가입 회원 */
    public static User ofSocial(Provider provider, String providerId, String email) {
        if (provider == Provider.EMAIL) {
            throw new IllegalArgumentException("소셜 가입에는 EMAIL을 쓸 수 없다");
        }
        return new User(email, null, provider, providerId);
    }

    /** 닉네임이 null이면 그대로 둔다. 머리·피부색·옷은 user_equips가 갖는다 */
    public void updateCharacter(String nickname, Gender gender) {
        if (nickname != null) {
            this.nickname = nickname;
        }
        this.gender = gender;
    }

    /** 커플 연결 전에 사귄 날을 저장한다. null이면 비운다. 미래 날짜인지는 서비스에서 먼저 검사한다 */
    public void changeStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    /** 비밀번호를 바꾼다. 암호화한 값을 받는다. 이메일 회원만 쓴다 (DL-111) */
    public void changePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    /** 짝꿍이 탈퇴해 혼자 남으면 true, 새 짝꿍과 연결되면 false (DL-130) */
    public void changePartnerLeft(boolean partnerLeft) {
        this.partnerLeft = partnerLeft;
    }

    /** 가입할 때 약관 동의를 기록한다. 필수 2개는 동의한 상태로, 마케팅은 동의했을 때만 시각을 남긴다 */
    public void agreeTerms(boolean marketingAgreed, LocalDateTime now) {
        this.termsAgreedAt = now;
        this.privacyAgreedAt = now;
        this.marketingAgreedAt = marketingAgreed ? now : null;
    }

    /**
     * 가입한 뒤에 약관 동의를 기록한다 (소셜 첫 가입은 로그인 뒤 약관 화면에서 받는다).
     * 다시 보내도 필수 2개는 처음 동의한 시각을 그대로 둔다. 마케팅은 이번 값을 따르고, 이미 동의했으면 처음 시각을 둔다.
     */
    public void agreeTermsAfterSignup(boolean marketingAgreed, LocalDateTime now) {
        if (termsAgreedAt == null) {
            this.termsAgreedAt = now;
        }
        if (privacyAgreedAt == null) {
            this.privacyAgreedAt = now;
        }
        if (!marketingAgreed) {
            this.marketingAgreedAt = null;
        } else if (marketingAgreedAt == null) {
            this.marketingAgreedAt = now;
        }
    }

    /** 필수 약관(이용약관, 개인정보 수집·이용)에 모두 동의했는지 */
    public boolean hasAgreedRequiredTerms() {
        return termsAgreedAt != null && privacyAgreedAt != null;
    }

    /** 캐릭터 만들기를 마쳤는지 (닉네임과 성별이 있으면 마친 것으로 본다) */
    public boolean hasCharacter() {
        return nickname != null && gender != null;
    }

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now(SEOUL);
        }
    }
}
