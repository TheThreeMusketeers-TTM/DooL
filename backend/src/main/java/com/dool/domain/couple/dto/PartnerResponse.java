package com.dool.domain.couple.dto;

import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.User;

/** 상대 캐릭터 정보 (연결 완료 화면, 스플래시에서 오른쪽에 그린다) */
public record PartnerResponse(Long id, String nickname, Gender gender, String hair, String skin) {

    public static PartnerResponse of(User user) {
        return new PartnerResponse(
                user.getId(), user.getNickname(), user.getGender(), user.getHair(), user.getSkin());
    }
}
