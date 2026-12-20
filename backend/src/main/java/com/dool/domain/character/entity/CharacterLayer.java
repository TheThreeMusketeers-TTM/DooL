package com.dool.domain.character.entity;

import java.util.Arrays;
import java.util.Optional;

/** 캐릭터 부위. 선언 순서가 그리는 순서(아래 → 위)다 */
public enum CharacterLayer {

    BODY("body", "skinColor"),
    SHOES("shoes", null),
    BOTTOM("bottom", null),
    OUTFIT("outfit", "outfitColor"),
    HAIR("hair", "hairColor"),
    ACCESSORY("accessory", null);

    private final String key;
    private final String colorKey;

    CharacterLayer(String key, String colorKey) {
        this.key = key;
        this.colorKey = colorKey;
    }

    public String key() {
        return key;
    }

    public String colorKey() {
        return colorKey;
    }

    public static Optional<CharacterLayer> fromKey(String key) {
        return Arrays.stream(values()).filter(layer -> layer.key.equals(key)).findFirst();
    }

    public static Optional<CharacterLayer> fromColorKey(String colorKey) {
        return Arrays.stream(values()).filter(layer -> colorKey.equals(layer.colorKey)).findFirst();
    }
}
