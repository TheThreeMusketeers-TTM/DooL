package com.dool.domain.user.dto;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import java.time.LocalDate;

/**
 * 내 정보. 앱은 스플래시에서 이 값으로 어느 화면으로 갈지 정한다. 가입 순서대로 안 끝난 것부터 보여 준다.
 * 약관 동의 전 → 약관 동의 / 커플 연결 전 → 사귄 날이 없으면 사귄 날짜, 있으면 커플 연결
 * / 캐릭터 없음 → 캐릭터 만들기 / 모두 마침 → 홈
 *
 * @param termsAgreed 필수 약관 2개에 동의했는지. 이메일 가입은 가입할 때 받아서 항상 true,
 *                    소셜 첫 가입은 약관 화면에서 동의하기 전까지 false
 * @param startDate   커플 연결 전에 저장한 사귄 날. 없으면 null.
 *                    연결된 뒤의 사귄 날은 이 값이 아니라 GET /api/couples/me를 쓴다
 * @param partnerLeft 짝꿍이 탈퇴해서 혼자 남았으면 true. 새 가입자와 구분해 연결 끊김 화면을 보여 줄 때 쓴다
 */
public record UserMeResponse(
        Long id,
        String nickname,
        Provider provider,
        boolean termsAgreed,
        boolean hasCharacter,
        boolean connected,
        LocalDate startDate,
        boolean partnerLeft) {

    public static UserMeResponse of(User user, boolean connected) {
        return new UserMeResponse(
                user.getId(),
                user.getNickname(),
                user.getProvider(),
                user.hasAgreedRequiredTerms(),
                user.hasCharacter(),
                connected,
                user.getStartDate(),
                user.isPartnerLeft());
    }
}
