package com.dool.domain.auth.service;

import com.dool.domain.auth.dto.PasswordResetRequest;
import com.dool.domain.auth.dto.ResetTokenResponse;
import com.dool.domain.auth.entity.PasswordResetCode;
import com.dool.domain.auth.mail.Mailer;
import com.dool.domain.auth.mail.PasswordResetMail;
import com.dool.domain.auth.repository.PasswordResetCodeRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 비밀번호 찾기: 코드 보내기 → 코드 확인 → 새 비밀번호 저장.
 * 가입하지 않은 이메일과 소셜 계정도 같은 순서로 처리해서 응답으로 가입 여부가 드러나지 않게 한다
 */
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private static final int TOKEN_BYTES = 32;

    private final PasswordResetCodeRepository resetCodeRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Mailer mailer;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    /** 코드를 만들고 메일을 보낸다. 가입하지 않은 이메일이면 기록만 하고 메일은 보내지 않는다 */
    @Transactional
    public void sendCode(String email) {
        if (!mailer.isConfigured()) {
            throw new BusinessException(ErrorCode.MAIL_NOT_CONFIGURED);
        }
        String code = "%06d".formatted(random.nextInt(1_000_000));
        saveCode(email, passwordEncoder.encode(code));
        userRepository.findByEmail(email)
                .map(user -> user.getProvider() == Provider.EMAIL
                        ? PasswordResetMail.code(email, code)
                        : PasswordResetMail.socialGuide(email, user.getProvider()))
                .ifPresent(eventPublisher::publishEvent);
    }

    private void saveCode(String email, String codeHash) {
        LocalDateTime now = LocalDateTime.now(clock);
        try {
            Optional<PasswordResetCode> saved = resetCodeRepository.findByEmailForUpdate(email);
            if (saved.isEmpty()) {
                resetCodeRepository.saveAndFlush(new PasswordResetCode(email, codeHash, now));
                return;
            }
            if (!saved.get().canResend(now)) {
                throw new BusinessException(ErrorCode.RESET_CODE_SEND_LIMIT);
            }
            saved.get().resend(codeHash, now);
        } catch (DataIntegrityViolationException | PessimisticLockingFailureException e) {
            // 같은 이메일로 처음 두 번을 동시에 보냈다. 하나만 보낸다
            throw new BusinessException(ErrorCode.RESET_CODE_SEND_LIMIT);
        }
    }

    /** 코드가 맞으면 새 비밀번호를 저장할 때 쓸 토큰을 준다. 틀린 횟수가 남아야 해서 오류를 던져도 되돌리지 않는다 */
    @Transactional(noRollbackFor = BusinessException.class)
    public ResetTokenResponse verifyCode(String email, String code) {
        LocalDateTime now = LocalDateTime.now(clock);
        PasswordResetCode saved = resetCodeRepository.findByEmailForUpdate(email)
                .filter(c -> c.getCodeHash() != null)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_RESET_CODE));
        if (saved.isLocked()) {
            throw new BusinessException(ErrorCode.RESET_CODE_LOCKED);
        }
        if (saved.isCodeExpired(now)) {
            throw new BusinessException(ErrorCode.RESET_CODE_EXPIRED);
        }
        if (!passwordEncoder.matches(code, saved.getCodeHash())) {
            saved.fail();
            throw new BusinessException(saved.isLocked() ? ErrorCode.RESET_CODE_LOCKED : ErrorCode.INVALID_RESET_CODE);
        }
        String token = newToken();
        saved.issueToken(hash(token), now);
        return new ResetTokenResponse(token);
    }

    /** 새 비밀번호를 저장한다. 비밀번호 조건이 틀리면 토큰은 그대로 남아 다시 보낼 수 있다 */
    @Transactional
    public void resetPassword(PasswordResetRequest request) {
        PasswordRule.check(request.newPassword());
        PasswordResetCode saved = resetCodeRepository.findByTokenHashForUpdate(hash(request.resetToken()))
                .filter(c -> !c.isTokenExpired(LocalDateTime.now(clock)))
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_RESET_TOKEN));
        User user = userRepository.findByEmail(saved.getEmail())
                .filter(u -> u.getProvider() == Provider.EMAIL)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_RESET_TOKEN));
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        saved.clearToken();
    }

    /** 하루가 지난 기록을 지운다. 오늘 보낸 횟수는 남는다 */
    @Transactional
    public void deleteOld() {
        resetCodeRepository.deleteSentBefore(LocalDateTime.now(clock).minusDays(1));
    }

    private String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** 토큰은 길고 무작위라 BCrypt 없이 SHA-256이면 충분하고, 값으로 바로 찾을 수 있다 */
    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
