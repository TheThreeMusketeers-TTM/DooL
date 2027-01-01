package com.dool.domain.decor.dto;

import com.dool.domain.decor.entity.RoomFurniture;

/** 방에 놓은 가구. 저장 요청과 응답에 같이 쓴다. flipped가 없으면 false, color가 없으면 기본 색, layer가 없으면 위치로 자동 */
public record FurnitureDto(String item, Integer x, Integer y, Boolean flipped, Integer z, String color, String layer) {

    public static FurnitureDto of(RoomFurniture f) {
        return new FurnitureDto(f.getItem(), f.getX(), f.getY(), f.isFlipped(), f.getZ(), f.getColor(), f.getLayer());
    }
}
