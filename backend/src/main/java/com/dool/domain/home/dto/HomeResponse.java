package com.dool.domain.home.dto;

import com.dool.domain.character.dto.CharacterResponse;
import com.dool.domain.couple.dto.DdayResponse;

/** 홈 화면 정보. 코인·편지·알림 수는 0, pet과 room은 null이고 해당 표가 생기면 채운다 */
public record HomeResponse(
        DdayResponse dday,
        Person me,
        Person partner,
        long coins,
        int unreadNotifications,
        int newLetters,
        Object pet,
        Object room) {

    public record Person(Long id, String nickname, CharacterResponse character) {
    }
}
