package com.dool.domain.user.dto;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;

/**
 * 내 정보. 앱은 스플래시에서 이 값으로 어느 화면으로 갈지 정한다.
 * 약관 동의 전 → 약관 동의 / 캐릭터 없음 → 캐릭터 만들기 / 커플 연결 전 → 사귄 날짜 / 연결됨 → 홈
 *
 * @param termsAgreed 필수 약관 2개에 동의했는지. 이메일 가입은 가입할 때 받아서 항상 true,
 *                    소셜 첫 가입은 약관 화면에서 동의하기 전까지 false
 */
public record UserMeResponse(
        Long id,
        String nickname,
        Provider provider,
        boolean termsAgreed,
        boolean hasCharacter,
        boolean connected) {

    public static UserMeResponse of(User user, boolean connected) {
        return new UserMeResponse(
                user.getId(),
                user.getNickname(),
                user.getProvider(),
                user.hasAgreedRequiredTerms(),
                user.hasCharacter(),
                connected);
    }
}
