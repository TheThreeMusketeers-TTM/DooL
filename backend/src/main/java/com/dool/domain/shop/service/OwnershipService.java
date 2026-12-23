package com.dool.domain.shop.service;

import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 커플이 가진 아이템의 그림 키 목록 (예: hair/BOB). 기본 아이템과 산 아이템이 들어간다.
 * 캐릭터 착용·펫 소품·방 꾸미기가 "가진 아이템만 쓸 수 있다"를 검사할 때 쓴다
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OwnershipService {

    private final ItemRepository itemRepository;
    private final CoupleItemRepository coupleItemRepository;
    private final CoupleRepository coupleRepository;

    /** 커플이 아직 없으면 기본 아이템만 나온다 (온보딩에서 캐릭터를 먼저 꾸밀 때) */
    public Set<String> ownedSpriteKeys(Long userId) {
        return ownedSpriteKeysOfCouple(coupleRepository.findIdByMember(userId).orElse(null));
    }

    public Set<String> ownedSpriteKeysOfCouple(Long coupleId) {
        Set<Long> boughtIds = coupleId == null
                ? Set.of()
                : new HashSet<>(coupleItemRepository.findItemIdsByCoupleId(coupleId));
        Set<String> keys = new HashSet<>();
        for (Item item : itemRepository.findAll()) {
            if (item.getSpriteKey() != null && (item.isBasic() || boughtIds.contains(item.getId()))) {
                keys.addAll(List.of(item.getSpriteKey().split(";")));
            }
        }
        return keys;
    }
}
