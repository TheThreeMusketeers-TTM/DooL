package com.dool.domain.shop.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.shop.dto.CoinProductResponse;
import com.dool.domain.shop.dto.ShopItemResponse;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.repository.CoupleConsumableRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ShopService {

    /** 판매 시작 후 며칠까지 '새로 나왔어요'인지 */
    static final int NEW_DAYS = 14;

    // 가격은 임시. 스토어에 상품을 등록하면(DL-25) 그 값으로 맞춘다
    private static final List<CoinProductResponse> COIN_PRODUCTS = List.of(
            new CoinProductResponse("COIN_100", 100, 0, "1,200원", null),
            new CoinProductResponse("COIN_500", 500, 50, "5,900원", "인기"),
            new CoinProductResponse("COIN_1200", 1200, 200, "12,000원", null),
            new CoinProductResponse("COIN_3000", 3000, 700, "29,000원", "가장 많이"));

    private final ItemRepository itemRepository;
    private final CoupleItemRepository coupleItemRepository;
    private final CoupleRepository coupleRepository;
    private final CoupleConsumableRepository consumableRepository;
    private final Clock clock;

    /** 판매 중인 아이템 목록. category가 없으면 전부, sort가 없으면 최신순 */
    @Transactional(readOnly = true)
    public List<ShopItemResponse> getItems(Long userId, ItemCategory category, ShopSort sort) {
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        LocalDate today = LocalDate.now(clock);

        Set<Long> ownedIds = new HashSet<>(coupleItemRepository.findItemIdsByCoupleId(couple.getId()));
        Map<Long, Long> soldCounts = new HashMap<>();
        for (Object[] row : coupleItemRepository.countPurchasesByItem()) {
            soldCounts.put((Long) row[0], (Long) row[1]);
        }

        Map<Long, Integer> quantities = new HashMap<>();
        for (Object[] row : consumableRepository.findQuantities(couple.getId())) {
            quantities.put((Long) row[0], (Integer) row[1]);
        }

        return itemRepository.findByOnSaleTrue().stream()
                .filter(item -> category == null || item.getCategory() == category)
                .filter(item -> !item.getSaleStartDate().isAfter(today))
                .sorted(comparator(sort == null ? ShopSort.NEW : sort, soldCounts))
                .map(item -> ShopItemResponse.of(
                        item,
                        isOwned(item, ownedIds),
                        ChronoUnit.DAYS.between(item.getSaleStartDate(), today) <= NEW_DAYS,
                        soldCounts.getOrDefault(item.getId(), 0L),
                        quantities.getOrDefault(item.getId(), 0)))
                .toList();
    }

    public List<CoinProductResponse> getCoinProducts() {
        return COIN_PRODUCTS;
    }

    /** 간식과 일회용은 여러 번 살 수 있어서 보유로 치지 않는다 */
    private boolean isOwned(Item item, Set<Long> ownedIds) {
        return !item.isStackable() && (item.isBasic() || ownedIds.contains(item.getId()));
    }

    private Comparator<Item> comparator(ShopSort sort, Map<Long, Long> soldCounts) {
        Comparator<Item> bySold = Comparator.comparingLong((Item i) -> soldCounts.getOrDefault(i.getId(), 0L)).reversed();
        Comparator<Item> main = switch (sort) {
            case NEW -> Comparator.comparing(Item::getSaleStartDate).reversed();
            case POPULAR -> bySold;
            case CHEAP -> Comparator.comparingInt(Item::getPrice);
            case PRICEY -> Comparator.comparingInt(Item::getPrice).reversed();
        };
        // 같은 값이면 많이 산 순, 그다음은 code 순
        return main.thenComparing(bySold).thenComparing(Item::getCode);
    }
}
