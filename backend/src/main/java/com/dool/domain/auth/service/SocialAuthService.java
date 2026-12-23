package com.dool.domain.auth.service;

import com.dool.domain.auth.dto.SocialLoginResponse;
import com.dool.domain.auth.social.SocialTokenVerifier;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * 소셜 로그인. 토큰을 회사 서버에서 확인하고, provider + provider_id로 회원을 찾거나 새로 만든 뒤 우리 토큰을 준다.
 * 회사 서버 호출이 DB 트랜잭션 안에서 기다리지 않도록 메서드 전체에 트랜잭션을 걸지 않는다 (저장은 저장소 메서드 단위).
 * 소셜 회원은 이메일을 저장하지 않는다 (users.email 유니크 제약 때문에 같은 이메일의 이메일 회원과 부딪히지 않게).
 */
@Service
@RequiredArgsConstructor
public class SocialAuthService {

    private final SocialTokenVerifier socialTokenVerifier;
    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;

    public SocialLoginResponse login(Provider provider, String token) {
        String providerId = socialTokenVerifier.verify(provider, token);

        Optional<User> found = userRepository.findByProviderAndProviderId(provider, providerId);
        boolean newUser = found.isEmpty();
        User user = found.orElseGet(() -> signup(provider, providerId));
        return SocialLoginResponse.of(jwtProvider.createAccessToken(user.getId()), user, newUser);
    }

    /** 처음 들어온 사람. 약관 동의와 캐릭터는 아직 없다 */
    private User signup(Provider provider, String providerId) {
        try {
            return userRepository.saveAndFlush(User.ofSocial(provider, providerId, null));
        } catch (DataIntegrityViolationException e) {
            // 같은 사람이 처음 로그인을 동시에 두 번 보낸 경우. (provider, provider_id) 유니크 제약에 걸리면 먼저 만들어진 회원을 쓴다
            return userRepository.findByProviderAndProviderId(provider, providerId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.SOCIAL_PROVIDER_ERROR));
        }
    }
}
