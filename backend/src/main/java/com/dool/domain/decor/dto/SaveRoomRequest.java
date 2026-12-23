package com.dool.domain.decor.dto;

import java.util.List;

/** 방 저장. 보내지 않은(null) 값은 그대로 두고, furniture는 보내면 통째로 바꾼다 (빈 목록이면 모두 치운다) */
public record SaveRoomRequest(
        String wall, String floor, String wallColor, String floorColor, List<FurnitureDto> furniture) {
}
