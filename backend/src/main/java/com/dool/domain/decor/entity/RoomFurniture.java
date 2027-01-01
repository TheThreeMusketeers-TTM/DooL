package com.dool.domain.decor.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 방에 놓인 가구 하나. x·y는 방 그림 좌표로 가구 그림의 왼쪽 위, z가 클수록 위에 그린다 */
@Entity
@Table(name = "room_furniture")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RoomFurniture {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    /** 가구 그림 이름 (예: BED) */
    @Column(nullable = false, length = 50)
    private String item;

    @Column(nullable = false)
    private int x;

    @Column(nullable = false)
    private int y;

    @Column(nullable = false)
    private boolean flipped;

    @Column(nullable = false)
    private int z;

    /** 칠한 색 "#RRGGBB". 없으면 기본 색 */
    @Column(length = 7)
    private String color;

    /** 캐릭터 앞(FRONT)·뒤(BACK). 없으면 앱이 놓인 위치로 정한다 */
    @Column(length = 5)
    private String layer;

    RoomFurniture(Room room, String item, int x, int y, boolean flipped, int z, String color, String layer) {
        this.room = room;
        this.item = item;
        this.x = x;
        this.y = y;
        this.flipped = flipped;
        this.z = z;
        this.color = color;
        this.layer = layer;
    }
}
