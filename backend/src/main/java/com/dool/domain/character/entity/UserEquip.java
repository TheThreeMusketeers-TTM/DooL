package com.dool.domain.character.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 사용자가 입고 있는 아이템. 부위마다 한 줄이고, 입지 않은 부위는 줄이 없다 */
@Entity
@Table(
        name = "user_equips",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_user_equips_user_layer",
                columnNames = {"user_id", "layer"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserEquip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CharacterLayer layer;

    @Column(nullable = false, length = 50)
    private String item;

    /** "#RRGGBB". 비어 있으면 앱이 기본색을 쓴다 */
    @Column(length = 7)
    private String color;

    private UserEquip(User user, CharacterLayer layer, String item, String color) {
        this.user = user;
        this.layer = layer;
        this.item = item;
        this.color = color;
    }

    public static UserEquip of(User user, CharacterLayer layer, String item, String color) {
        return new UserEquip(user, layer, item, color);
    }

    public void change(String item, String color) {
        this.item = item;
        this.color = color;
    }
}
