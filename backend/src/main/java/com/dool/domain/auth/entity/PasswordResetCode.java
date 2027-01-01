package com.dool.domain.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 비밀번호 찾기 코드. 이메일마다 한 줄이고, 다시 보내면 덮어쓴다.
 * 가입하지 않은 이메일도 똑같이 저장한다 (응답과 제한으로 가입 여부가 드러나지 않게). 그래서 users와 연결하지 않는다.
 * 코드와 토큰은 원래 값이 아니라 해시만 갖는다.
 */
@Entity
@Table(name = "password_reset_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PasswordResetCode {

    private static final Duration CODE_VALID = Duration.ofMinutes(10);
    private static final Duration TOKEN_VALID = Duration.ofMinutes(10);
    private static final Duration RESEND_AFTER = Duration.ofSeconds(60);
    private static final int MAX_SENDS_PER_DAY = 5;
    private static final int MAX_FAILURES = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    /** 맞게 입력해서 다 쓴 코드면 null */
    @Column(length = 100)
    private String codeHash;

    /** 마지막으로 코드를 보낸 시각. 유효 시간과 다시 보내기 간격을 여기서 계산한다 */
    @Column(nullable = false)
    private LocalDateTime sentAt;

    /** sentAt 날짜(한국 시간)에 보낸 횟수 */
    @Column(nullable = false)
    private int sendCount;

    /** 이번 코드를 틀린 횟수 */
    @Column(nullable = false)
    private int failedCount;

    /** 코드가 맞았을 때 준 토큰. 쓰고 나면 null */
    @Column(unique = true, length = 64)
    private String tokenHash;

    private LocalDateTime tokenIssuedAt;

    public PasswordResetCode(String email, String codeHash, LocalDateTime now) {
        this.email = email;
        this.codeHash = codeHash;
        this.sentAt = now;
        this.sendCount = 1;
    }

    /** 60초가 지났고 오늘 5번을 다 쓰지 않았는지 */
    public boolean canResend(LocalDateTime now) {
        return !now.isBefore(sentAt.plus(RESEND_AFTER)) && (!sentToday(now) || sendCount < MAX_SENDS_PER_DAY);
    }

    /** 새 코드로 바꾼다. 전에 보낸 코드와 토큰은 못 쓰게 된다 */
    public void resend(String codeHash, LocalDateTime now) {
        this.sendCount = sentToday(now) ? sendCount + 1 : 1;
        this.codeHash = codeHash;
        this.sentAt = now;
        this.failedCount = 0;
        clearToken();
    }

    public boolean isCodeExpired(LocalDateTime now) {
        return !now.isBefore(sentAt.plus(CODE_VALID));
    }

    public boolean isLocked() {
        return failedCount >= MAX_FAILURES;
    }

    public void fail() {
        this.failedCount++;
    }

    /** 코드가 맞았다. 코드는 다시 못 쓰고 토큰으로 바꾼다 */
    public void issueToken(String tokenHash, LocalDateTime now) {
        this.codeHash = null;
        this.tokenHash = tokenHash;
        this.tokenIssuedAt = now;
    }

    public boolean isTokenExpired(LocalDateTime now) {
        return !now.isBefore(tokenIssuedAt.plus(TOKEN_VALID));
    }

    public void clearToken() {
        this.tokenHash = null;
        this.tokenIssuedAt = null;
    }

    private boolean sentToday(LocalDateTime now) {
        return sentAt.toLocalDate().equals(now.toLocalDate());
    }
}
