package com.dool.domain.home.dto;

import com.dool.domain.character.dto.CharacterResponse;
import com.dool.domain.couple.dto.DdayResponse;
import com.dool.domain.decor.dto.RoomResponse;
import com.dool.domain.pet.dto.PetResponse;

/** 홈 화면 정보. 편지·알림 수는 아직 0이고 해당 기능이 생기면 채운다 */
public record HomeResponse(
        DdayResponse dday,
        Person me,
        Person partner,
        long coins,
        int unreadNotifications,
        int newLetters,
        PetResponse pet,
        RoomResponse room) {

    public record Person(Long id, String nickname, CharacterResponse character) {
    }
}
