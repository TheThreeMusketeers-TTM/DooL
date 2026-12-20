package com.dool.domain.user.dto;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;

/**
 * 내 정보. 앱은 스플래시에서 이 값으로 어느 화면으로 갈지 정한다.
 * 캐릭터 없음 → 캐릭터 만들기 / 커플 연결 전 → 사귄 날짜 / 연결됨 → 홈
 */
public record UserMeResponse(
        Long id,
        String nickname,
        Provider provider,
        boolean hasCharacter,
        boolean connected) {

    public static UserMeResponse of(User user, boolean connected) {
        return new UserMeResponse(
                user.getId(),
                user.getNickname(),
                user.getProvider(),
                user.hasCharacter(),
                connected);
    }
}
