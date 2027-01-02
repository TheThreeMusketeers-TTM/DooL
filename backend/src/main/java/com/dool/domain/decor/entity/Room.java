package com.dool.domain.decor.entity;

import com.dool.domain.couple.entity.Couple;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 커플이 같이 꾸미는 방. 저장한 적이 없으면 기본 방이다 (앱 homeMock의 room과 같은 기본값) */
@Entity
@Table(name = "rooms")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Room {

    /** 방 그림 크기(도트). 앱 roomLayout.js의 ROOM_WIDTH · ROOM_HEIGHT와 같다 */
    public static final int WIDTH = 128;
    public static final int HEIGHT = 184;

    // 기본 방의 벽지·바닥. 누구나 가지고 있다
    public static final String DEFAULT_WALL = "WALL_BASIC";
    public static final String DEFAULT_FLOOR = "FLOOR_BASIC";
    public static final String DEFAULT_WALL_COLOR = "#FCFCFC";
    public static final String DEFAULT_FLOOR_COLOR = "#E3C7A2";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false, unique = true)
    private Couple couple;

    @Column(nullable = false, length = 50)
    private String wall;

    @Column(nullable = false, length = 50)
    private String floor;

    @Column(nullable = false, length = 7)
    private String wallColor;

    @Column(nullable = false, length = 7)
    private String floorColor;

    @OneToMany(mappedBy = "room", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("z ASC, id ASC")
    private List<RoomFurniture> furniture = new ArrayList<>();

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    private Room(Couple couple, LocalDateTime now) {
        this.couple = couple;
        this.wall = DEFAULT_WALL;
        this.floor = DEFAULT_FLOOR;
        this.wallColor = DEFAULT_WALL_COLOR;
        this.floorColor = DEFAULT_FLOOR_COLOR;
        this.updatedAt = now;
        // 기본 방에는 동그란 러그가 깔려 있다
        this.furniture.add(new RoomFurniture(this, "RUG_ROUND", 16, 151, false, 0, null, null));
    }

    public static Room basic(Couple couple, LocalDateTime now) {
        return new Room(couple, now);
    }

    /** 값이 null이면 그대로 둔다 */
    public void change(String wall, String floor, String wallColor, String floorColor, LocalDateTime now) {
        if (wall != null) {
            this.wall = wall;
        }
        if (floor != null) {
            this.floor = floor;
        }
        if (wallColor != null) {
            this.wallColor = wallColor;
        }
        if (floorColor != null) {
            this.floorColor = floorColor;
        }
        this.updatedAt = now;
    }

    /** 가구 목록을 통째로 바꾼다 */
    public void replaceFurniture(List<FurnitureSpec> specs) {
        furniture.clear();
        for (FurnitureSpec s : specs) {
            furniture.add(new RoomFurniture(this, s.item(), s.x(), s.y(), s.flipped(), s.z(), s.color(), s.layer()));
        }
    }

    /** 저장할 가구 한 개의 값 */
    public record FurnitureSpec(String item, int x, int y, boolean flipped, int z, String color, String layer) {
    }
}
