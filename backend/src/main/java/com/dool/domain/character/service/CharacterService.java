package com.dool.domain.character.service;

import com.dool.domain.character.dto.CharacterResponse;
import com.dool.domain.character.dto.SaveCharacterRequest;
import com.dool.domain.character.entity.CharacterLayer;
import com.dool.domain.character.entity.UserEquip;
import com.dool.domain.character.repository.UserEquipRepository;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.shop.service.OwnershipService;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CharacterService {

    private static final Pattern ITEM_KEY = Pattern.compile("[A-Z0-9_]{1,50}");
    private static final Pattern HEX_COLOR = Pattern.compile("#[0-9A-Fa-f]{6}");
    private static final int NICKNAME_MAX = 8;
    private static final Gender FALLBACK_BODY = Gender.FEMALE;

    private final UserEquipRepository userEquipRepository;
    private final UserRepository userRepository;
    private final CoupleRepository coupleRepository;
    private final OwnershipService ownershipService;

    public CharacterResponse getMine(Long userId) {
        return lookOf(findUser(userId));
    }

    public CharacterResponse getPartner(Long userId) {
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PARTNER_NOT_CONNECTED));
        return lookOf(couple.partnerOf(userId));
    }

    /** 몸을 저장하면 회원 성별도 같이 맞추고, 닉네임을 보냈으면 함께 저장한다 */
    @Transactional
    public CharacterResponse save(Long userId, SaveCharacterRequest request) {
        User user = findUser(userId);
        Map<CharacterLayer, String> parts = parseParts(request.parts(), ownershipService.ownedSpriteKeys(userId));
        Map<CharacterLayer, String> colors = parseColors(request.colors());
        String nickname = parseNickname(request.nickname());

        Map<CharacterLayer, UserEquip> saved = userEquipRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(UserEquip::getLayer, Function.identity()));

        Gender body = parts.containsKey(CharacterLayer.BODY)
                ? Gender.valueOf(parts.get(CharacterLayer.BODY))
                : currentBody(user, saved);
        BaseItems.defaultsFor(body).forEach(parts::putIfAbsent);

        for (CharacterLayer layer : CharacterLayer.values()) {
            String item = parts.get(layer);
            UserEquip row = saved.get(layer);
            if (item == null) {
                if (row != null) {
                    userEquipRepository.delete(row);
                }
            } else if (row == null) {
                userEquipRepository.save(UserEquip.of(user, layer, item, colors.get(layer)));
            } else {
                row.change(item, colors.get(layer));
            }
        }
        user.updateCharacter(nickname, body);
        return toResponse(parts, colors);
    }

    /** 여러 사람의 캐릭터를 쿼리 한 번으로 구한다 */
    public Map<Long, CharacterResponse> looksOf(Collection<User> users) {
        List<Long> ids = users.stream().map(User::getId).toList();
        Map<Long, List<UserEquip>> rowsByUser = userEquipRepository.findByUserIdIn(ids).stream()
                .collect(Collectors.groupingBy(row -> row.getUser().getId()));
        return users.stream().collect(Collectors.toMap(
                User::getId, user -> lookOf(user, rowsByUser.getOrDefault(user.getId(), List.of()))));
    }

    private CharacterResponse lookOf(User user) {
        return lookOf(user, userEquipRepository.findByUserId(user.getId()));
    }

    private CharacterResponse lookOf(User user, List<UserEquip> rows) {
        if (rows.isEmpty()) {
            Gender body = user.getGender() != null ? user.getGender() : FALLBACK_BODY;
            return toResponse(new EnumMap<>(BaseItems.defaultsFor(body)), Map.of());
        }
        Map<CharacterLayer, String> parts = new EnumMap<>(CharacterLayer.class);
        Map<CharacterLayer, String> colors = new EnumMap<>(CharacterLayer.class);
        rows.stream().sorted(Comparator.comparing(UserEquip::getLayer)).forEach(row -> {
            parts.put(row.getLayer(), row.getItem());
            if (row.getColor() != null) {
                colors.put(row.getLayer(), row.getColor());
            }
        });
        return toResponse(parts, colors);
    }

    private Gender currentBody(User user, Map<CharacterLayer, UserEquip> saved) {
        UserEquip body = saved.get(CharacterLayer.BODY);
        if (body != null) {
            return Gender.valueOf(body.getItem());
        }
        return user.getGender() != null ? user.getGender() : FALLBACK_BODY;
    }

    private Map<CharacterLayer, String> parseParts(Map<String, String> raw, Set<String> owned) {
        Map<CharacterLayer, String> parts = new EnumMap<>(CharacterLayer.class);
        if (raw == null) {
            return parts;
        }
        raw.forEach((key, value) -> {
            CharacterLayer layer = CharacterLayer.fromKey(key)
                    .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_INPUT));
            if (value == null || value.isBlank()) {
                return;
            }
            String item = value.trim();
            if (!ITEM_KEY.matcher(item).matches()) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            // 몸은 아이템이 아니라 고르는 것이고, 나머지는 우리 커플이 가진 아이템만 입을 수 있다
            boolean allowed = layer == CharacterLayer.BODY
                    ? BaseItems.isBase(layer, item)
                    : owned.contains(layer.key() + "/" + item);
            if (!allowed) {
                throw new BusinessException(ErrorCode.ITEM_NOT_AVAILABLE);
            }
            parts.put(layer, item);
        });
        return parts;
    }

    private Map<CharacterLayer, String> parseColors(Map<String, String> raw) {
        Map<CharacterLayer, String> colors = new EnumMap<>(CharacterLayer.class);
        if (raw == null) {
            return colors;
        }
        raw.forEach((key, value) -> {
            CharacterLayer layer = CharacterLayer.fromColorKey(key)
                    .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_INPUT));
            if (value == null || value.isBlank()) {
                return;
            }
            String color = value.trim();
            if (!HEX_COLOR.matcher(color).matches()) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            colors.put(layer, color.toUpperCase(Locale.ROOT));
        });
        return colors;
    }

    private String parseNickname(String raw) {
        if (raw == null) {
            return null;
        }
        String nickname = raw.trim();
        if (nickname.isEmpty() || nickname.length() > NICKNAME_MAX) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return nickname;
    }

    private CharacterResponse toResponse(Map<CharacterLayer, String> parts, Map<CharacterLayer, String> colors) {
        Map<String, String> partsOut = new LinkedHashMap<>();
        Map<String, String> colorsOut = new LinkedHashMap<>();
        for (CharacterLayer layer : CharacterLayer.values()) {
            if (!parts.containsKey(layer)) {
                continue;
            }
            partsOut.put(layer.key(), parts.get(layer));
            if (colors.containsKey(layer)) {
                colorsOut.put(layer.colorKey(), colors.get(layer));
            }
        }
        return new CharacterResponse(partsOut, colorsOut);
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }
}
