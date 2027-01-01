package com.dool.domain.auth.dto;

import com.dool.domain.user.entity.User;

/**
 * 소셜 로그인 결과. 앱은 accessToken을 저장하고 다음 화면을 정한다.
 * termsAgreed false → 약관 동의(POST /api/users/me/agreements) / true → GET /api/users/me로 다음 화면을 정한다
 * (사귄 날짜 → 커플 연결 → 캐릭터 만들기 → 홈 순서로 안 끝난 것부터)
 *
 * @param newUser     이번에 처음 가입했으면 true
 * @param partnerLeft 짝꿍이 탈퇴해서 혼자 남았으면 true
 */
public record SocialLoginResponse(
        String accessToken, boolean newUser, boolean termsAgreed, boolean hasCharacter, boolean partnerLeft) {

    public static SocialLoginResponse of(String accessToken, User user, boolean newUser) {
        return new SocialLoginResponse(
                accessToken, newUser, user.hasAgreedRequiredTerms(), user.hasCharacter(), user.isPartnerLeft());
    }
}
