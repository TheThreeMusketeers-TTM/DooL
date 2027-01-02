package com.dool.domain.character.service;

import com.dool.domain.character.entity.CharacterLayer;
import com.dool.domain.user.entity.Gender;
import java.util.EnumMap;
import java.util.Map;
import java.util.Set;

/** 누구나 처음부터 가진 아이템. 앱의 CHARACTER_SPRITES, BODY_DEFAULTS와 맞춘다 */
final class BaseItems {

    private static final Map<CharacterLayer, Set<String>> ALLOWED = Map.of(
            CharacterLayer.BODY, Set.of("FEMALE", "MALE"),
            CharacterLayer.HAIR, Set.of("BOB", "SHORT"),
            CharacterLayer.OUTFIT, Set.of("TEE_FEMALE", "TEE_MALE"),
            CharacterLayer.BOTTOM, Set.of("SHORTS"),
            CharacterLayer.SHOES, Set.of(),
            CharacterLayer.ACCESSORY, Set.of());

    private static final Map<Gender, Map<CharacterLayer, String>> DEFAULTS = Map.of(
            Gender.FEMALE, new EnumMap<>(Map.of(
                    CharacterLayer.BODY, "FEMALE",
                    CharacterLayer.HAIR, "BOB",
                    CharacterLayer.OUTFIT, "TEE_FEMALE",
                    CharacterLayer.BOTTOM, "SHORTS")),
            Gender.MALE, new EnumMap<>(Map.of(
                    CharacterLayer.BODY, "MALE",
                    CharacterLayer.HAIR, "SHORT",
                    CharacterLayer.OUTFIT, "TEE_MALE",
                    CharacterLayer.BOTTOM, "SHORTS")));

    private BaseItems() {
    }

    static boolean isBase(CharacterLayer layer, String item) {
        return ALLOWED.get(layer).contains(item);
    }

    static Map<CharacterLayer, String> defaultsFor(Gender body) {
        return DEFAULTS.get(body);
    }
}
