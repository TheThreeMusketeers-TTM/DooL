package com.dool.domain.shop.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.service.PetService;
import com.dool.domain.shop.dto.CartPurchaseRequest;
import com.dool.domain.shop.dto.CartPurchaseResponse;
import com.dool.domain.shop.dto.PurchaseResponse;
import com.dool.domain.shop.entity.CoinLog;
import com.dool.domain.shop.entity.CoinLogReason;
import com.dool.domain.shop.entity.CoupleConsumable;
import com.dool.domain.shop.entity.CoupleItem;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.shop.repository.CoupleConsumableRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PurchaseService {

    private final CoupleRepository coupleRepository;
    private final ItemRepository itemRepository;
    private final CoupleItemRepository coupleItemRepository;
    private final CoinLogRepository coinLogRepository;
    private final CoupleConsumableRepository consumableRepository;
    private final UserRepository userRepository;
    private final PetService petService;
    private final Clock clock;

    private static final int MAX_LINES = 50;
    private static final int MAX_QUANTITY = 99;

    @Transactional
    public PurchaseResponse purchase(Long userId, String code) {
        CartPurchaseResponse bought = buy(userId, List.of(new CartPurchaseRequest.Line(code, 1)));
        return new PurchaseResponse(code, bought.coins(), bought.snacks());
    }

    @Transactional
    public CartPurchaseResponse purchase(Long userId, List<CartPurchaseRequest.Line> lines) {
        validate(lines);
        return buy(userId, lines);
    }

    /**
     * 상품을 산다. 코인 차감·보유 추가·내역 기록이 한 트랜잭션이라 하나라도 안 되면 전부 취소된다.
     * 커플 행을 잠그고 시작해서 두 사람이 동시에 눌러도 코인이 두 번 빠지지 않는다.
     * 간식과 일회용 편지지는 보유로 남기지 않고 수를 늘린다 (여러 번 살 수 있다)
     */
    private CartPurchaseResponse buy(Long userId, List<CartPurchaseRequest.Line> lines) {
        // 커플을 먼저 읽어 두면 락을 기다린 뒤에도 옛 코인 값을 쓰게 되니, id만 구해서 잠금 조회로 처음 읽는다
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        Couple couple = coupleRepository.findByIdForUpdate(coupleId).orElseThrow();

        // 전부 확인한 뒤에 바꾼다
        List<Item> items = lines.stream().map(line -> findBuyable(couple, line)).toList();
        int total = 0;
        for (int i = 0; i < items.size(); i++) {
            total += items.get(i).getPrice() * lines.get(i).count();
        }
        if (couple.getCoins() < total) {
            throw new BusinessException(ErrorCode.NOT_ENOUGH_COINS);
        }

        LocalDateTime now = LocalDateTime.now(clock);
        User user = userRepository.getReferenceById(userId);
        int addedSnacks = 0;
        for (int i = 0; i < items.size(); i++) {
            Item item = items.get(i);
            int count = lines.get(i).count();
            int price = item.getPrice() * count;
            couple.spendCoins(price);
            if (item.getCategory() == ItemCategory.SNACK) {
                addedSnacks += item.getSnacks() * count;
            } else if (item.isOneTime()) {
                if (consumableRepository.add(couple.getId(), item.getId(), count) == 0) {
                    consumableRepository.save(CoupleConsumable.of(couple, item, count));
                }
            } else {
                coupleItemRepository.save(CoupleItem.of(couple, item, now));
            }
            coinLogRepository.save(CoinLog.of(
                    couple, user, CoinLogReason.PURCHASE, -price, couple.getCoins(), item, now));
        }
        int snacks = addedSnacks > 0 ? petService.addSnacks(couple, addedSnacks) : petService.snacksOf(couple.getId());
        return new CartPurchaseResponse(
                items.stream().map(Item::getCode).toList(), total, couple.getCoins(), snacks);
    }

    private void validate(List<CartPurchaseRequest.Line> lines) {
        if (lines == null || lines.isEmpty() || lines.size() > MAX_LINES) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Set<String> codes = new HashSet<>();
        for (CartPurchaseRequest.Line line : lines) {
            if (line == null || line.code() == null || !codes.add(line.code())
                    || line.count() < 1 || line.count() > MAX_QUANTITY) {
                throw new BusinessException(ErrorCode.INVALID_INPUT);
            }
        }
    }

    private Item findBuyable(Couple couple, CartPurchaseRequest.Line line) {
        Item item = itemRepository.findByCode(line.code())
                .orElseThrow(() -> new BusinessException(ErrorCode.ITEM_NOT_FOUND));
        if (!item.isOnSale() || item.getSaleStartDate().isAfter(LocalDate.now(clock))) {
            throw new BusinessException(ErrorCode.ITEM_NOT_ON_SALE);
        }
        if (item.getCategory() == ItemCategory.SNACK) {
            return item;
        }
        if (item.isOneTime()) {
            // 영구 소장한 편지지는 일회용을 살 필요가 없다
            itemRepository.findByCode(item.getCode().replace(Item.ONE_TIME_SUFFIX, ""))
                    .filter(paper -> coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), paper.getId()))
                    .ifPresent(paper -> {
                        throw new BusinessException(ErrorCode.ITEM_ALREADY_OWNED);
                    });
            return item;
        }
        if (line.count() > 1) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        if (item.isBasic() || coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), item.getId())) {
            throw new BusinessException(ErrorCode.ITEM_ALREADY_OWNED);
        }
        return item;
    }
}
