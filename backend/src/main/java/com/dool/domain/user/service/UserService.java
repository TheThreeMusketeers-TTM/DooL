package com.dool.domain.user.service;

import com.dool.domain.auth.dto.AgreementsRequest;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.user.dto.UserMeResponse;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final CoupleRepository coupleRepository;
    private final Clock clock;

    public UserMeResponse getMe(Long userId) {
        User user = findUser(userId);
        return UserMeResponse.of(user, coupleRepository.existsByMember(userId));
    }

    /**
     * 가입한 뒤 약관 동의 (소셜 첫 가입용). 필수 2개가 true가 아니면 REQUIRED_TERMS_NOT_AGREED.
     * 이미 동의한 사람이 다시 보내도 오류 없이 처리한다: 필수 동의 시각은 그대로, 마케팅은 이번 값을 따른다
     */
    @Transactional
    public UserMeResponse agreeTerms(Long userId, AgreementsRequest request) {
        if (!request.termsAgreed() || !request.privacyAgreed()) {
            throw new BusinessException(ErrorCode.REQUIRED_TERMS_NOT_AGREED);
        }
        User user = findUser(userId);
        user.agreeTermsAfterSignup(request.marketingAgreed(), LocalDateTime.now(clock));
        return UserMeResponse.of(user, coupleRepository.existsByMember(userId));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }
}
