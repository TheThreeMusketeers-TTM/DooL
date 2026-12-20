package com.dool.domain.couple.dto;

import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.User;

/** 상대 정보. 상대 모습은 GET /api/characters/partner로 받는다 */
public record PartnerResponse(Long id, String nickname, Gender gender) {

    public static PartnerResponse of(User user) {
        return new PartnerResponse(user.getId(), user.getNickname(), user.getGender());
    }
}
