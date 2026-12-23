package com.dool.domain.decor.dto;

import com.dool.domain.decor.entity.Room;
import com.dool.domain.decor.entity.RoomFurniture;
import java.util.Comparator;
import java.util.List;

public record RoomResponse(
        String wall, String floor, String wallColor, String floorColor, List<FurnitureDto> furniture) {

    public static RoomResponse of(Room room) {
        return new RoomResponse(
                room.getWall(), room.getFloor(), room.getWallColor(), room.getFloorColor(),
                // 방금 저장한 목록은 DB 정렬을 거치지 않아서, 그리는 순서(z)로 직접 정렬한다
                room.getFurniture().stream()
                        .sorted(Comparator.comparingInt(RoomFurniture::getZ))
                        .map(FurnitureDto::of)
                        .toList());
    }
}
