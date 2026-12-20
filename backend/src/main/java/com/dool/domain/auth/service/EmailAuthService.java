package com.dool.domain.auth.service;

import com.dool.domain.auth.dto.AgreementsRequest;
import com.dool.domain.auth.dto.EmailCheckResponse;
import com.dool.domain.auth.dto.LoginRequest;
import com.dool.domain.auth.dto.SignupRequest;
import com.dool.domain.auth.dto.TokenResponse;
import com.dool.domain.auth.entity.AgreementType;
import com.dool.domain.auth.entity.UserAgreement;
import com.dool.domain.auth.repository.UserAgreementRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 이메일 가입·로그인 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmailAuthService {

    /**
     * 영문 1자 이상 + 숫자 1자 이상, 8~64자. 공백과 한글은 받지 않는다.
     * 64자로 막는 건 BCrypt가 72바이트까지만 쓰기 때문이다
     */
    private static final Pattern PASSWORD_RULE =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)[\\x21-\\x7E]{8,64}$");

    private final UserRepository userRepository;
    private final UserAgreementRepository userAgreementRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final Clock clock;

    /** 이메일은 요청 DTO에서 이미 공백을 지우고 소문자로 바꿨다 */
    public EmailCheckResponse checkEmail(String email) {
        return new EmailCheckResponse(!userRepository.existsByEmail(email));
    }

    @Transactional
    public TokenResponse signup(SignupRequest request) {
        String email = request.email();
        if (!PASSWORD_RULE.matcher(request.password()).matches()) {
            throw new BusinessException(ErrorCode.INVALID_PASSWORD_FORMAT);
        }
        AgreementsRequest agreements = request.agreements();
        if (!agreements.termsAgreed() || !agreements.privacyAgreed()) {
            throw new BusinessException(ErrorCode.REQUIRED_TERMS_NOT_AGREED);
        }
        if (userRepository.existsByEmail(email)) {
            throw new BusinessException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        User user;
        try {
            // 같은 이메일로 동시에 가입하면 유니크 제약에 걸린다
            user = userRepository.saveAndFlush(User.ofEmail(email, passwordEncoder.encode(request.password())));
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        LocalDateTime now = LocalDateTime.now(clock);
        userAgreementRepository.saveAll(List.of(
                UserAgreement.of(user, AgreementType.TERMS, true, now),
                UserAgreement.of(user, AgreementType.PRIVACY, true, now),
                UserAgreement.of(user, AgreementType.MARKETING, agreements.marketingAgreed(), now)));

        return new TokenResponse(jwtProvider.createAccessToken(user.getId()));
    }

    /** 없는 이메일과 틀린 비밀번호는 같은 오류로 알려 준다 (가입 여부가 드러나지 않게) */
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .filter(u -> u.getProvider() == Provider.EMAIL && u.getPassword() != null)
                .filter(u -> passwordEncoder.matches(request.password(), u.getPassword()))
                .orElseThrow(() -> new BusinessException(ErrorCode.LOGIN_FAILED));
        return new TokenResponse(jwtProvider.createAccessToken(user.getId()));
    }
}
