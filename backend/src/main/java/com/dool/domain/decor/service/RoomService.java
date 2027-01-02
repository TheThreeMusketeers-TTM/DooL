package com.dool.domain.decor.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.decor.dto.FurnitureDto;
import com.dool.domain.decor.dto.RoomResponse;
import com.dool.domain.decor.dto.SaveRoomRequest;
import com.dool.domain.decor.entity.Room;
import com.dool.domain.decor.entity.Room.FurnitureSpec;
import com.dool.domain.decor.repository.RoomRepository;
import com.dool.domain.shop.service.OwnershipService;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RoomService {

    private static final Pattern ITEM_KEY = Pattern.compile("[A-Z0-9_]{1,50}");
    private static final Pattern HEX_COLOR = Pattern.compile("#[0-9A-Fa-f]{6}");
    private static final Set<String> LAYERS = Set.of("FRONT", "BACK");
    private static final int MAX_FURNITURE = 50;
    private static final int MAX_Z = 1000;

    private final RoomRepository roomRepository;
    private final CoupleRepository coupleRepository;
    private final OwnershipService ownershipService;
    private final Clock clock;

    /** 저장한 적이 없으면 기본 방을 돌려준다 (저장하지는 않는다) */
    @Transactional(readOnly = true)
    public RoomResponse getMyRoom(Long userId) {
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        return roomOf(coupleId);
    }

    /** 홈 화면에서 쓴다 */
    public RoomResponse roomOf(Couple couple) {
        return roomOf(couple.getId());
    }

    private RoomResponse roomOf(Long coupleId) {
        return RoomResponse.of(roomRepository.findByCoupleId(coupleId)
                .orElseGet(() -> Room.basic(coupleRepository.getReferenceById(coupleId), LocalDateTime.now(clock))));
    }

    /**
     * 방을 저장한다. 커플 행을 잠그고 시작해서 두 사람이 동시에 저장하면 차례로 처리되고 나중 것이 남는다.
     * 보내지 않은 값은 그대로 둔다
     */
    @Transactional
    public RoomResponse save(Long userId, SaveRoomRequest request) {
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        Couple couple = coupleRepository.findByIdForUpdate(coupleId).orElseThrow();
        Set<String> owned = ownershipService.ownedSpriteKeysOfCouple(coupleId);

        String wall = parseSurface(request.wall(), Room.DEFAULT_WALL, "wall/", owned);
        String floor = parseSurface(request.floor(), Room.DEFAULT_FLOOR, "floor/", owned);
        String wallColor = parseColor(request.wallColor());
        String floorColor = parseColor(request.floorColor());
        List<FurnitureSpec> furniture = request.furniture() == null ? null : parseFurniture(request.furniture(), owned);

        LocalDateTime now = LocalDateTime.now(clock);
        Room room = roomRepository.findByCoupleId(coupleId)
                .orElseGet(() -> roomRepository.save(Room.basic(couple, now)));
        room.change(wall, floor, wallColor, floorColor, now);
        if (furniture != null) {
            room.replaceFurniture(furniture);
        }
        return RoomResponse.of(room);
    }

    /** 벽지·바닥. 기본 것이거나 가진 것만 쓸 수 있다 */
    private String parseSurface(String raw, String basic, String folder, Set<String> owned) {
        if (raw == null) {
            return null;
        }
        String name = raw.trim();
        if (!ITEM_KEY.matcher(name).matches()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        if (!name.equals(basic) && !owned.contains(folder + name)) {
            throw new BusinessException(ErrorCode.ITEM_NOT_AVAILABLE);
        }
        return name;
    }

    private String parseColor(String raw) {
        if (raw == null) {
            return null;
        }
        String color = raw.trim();
        if (!HEX_COLOR.matcher(color).matches()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return color.toUpperCase(Locale.ROOT);
    }

    private List<FurnitureSpec> parseFurniture(List<FurnitureDto> raw, Set<String> owned) {
        if (raw.size() > MAX_FURNITURE) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Set<String> seen = new HashSet<>();
        List<FurnitureSpec> specs = new ArrayList<>();
        for (FurnitureDto f : raw) {
            if (f == null || f.item() == null || f.x() == null || f.y() == null) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            String item = f.item().trim();
            // 가구는 한 개씩 사니까 같은 가구는 방에 하나만 놓는다
            if (!ITEM_KEY.matcher(item).matches() || !seen.add(item)) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            if (!owned.contains("furniture/" + item)) {
                throw new BusinessException(ErrorCode.ITEM_NOT_AVAILABLE);
            }
            if (f.x() < 0 || f.x() >= Room.WIDTH || f.y() < 0 || f.y() >= Room.HEIGHT) {
                throw new BusinessException(ErrorCode.FURNITURE_OUT_OF_ROOM);
            }
            int z = f.z() == null ? 0 : f.z();
            if (z < 0 || z >= MAX_Z) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            if (f.layer() != null && !LAYERS.contains(f.layer())) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
            specs.add(new FurnitureSpec(
                    item, f.x(), f.y(), Boolean.TRUE.equals(f.flipped()), z, parseColor(f.color()), f.layer()));
        }
        return specs;
    }
}
