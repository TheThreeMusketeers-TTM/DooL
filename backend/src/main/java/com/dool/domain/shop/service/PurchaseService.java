package com.dool.domain.shop.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.service.PetService;
import com.dool.domain.shop.dto.PurchaseResponse;
import com.dool.domain.shop.entity.CoinLog;
import com.dool.domain.shop.entity.CoinLogReason;
import com.dool.domain.shop.entity.CoupleItem;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
    private final UserRepository userRepository;
    private final PetService petService;
    private final Clock clock;

    /**
     * 아이템을 산다. 코인 차감·보유 추가·내역 기록이 한 트랜잭션이다.
     * 커플 행을 잠그고 시작해서 두 사람이 동시에 눌러도 코인이 두 번 빠지지 않는다.
     * 간식은 보유로 남기지 않고 커플 간식 수를 늘린다 (여러 번 살 수 있다)
     */
    @Transactional
    public PurchaseResponse purchase(Long userId, String code) {
        // 커플을 먼저 읽어 두면 락을 기다린 뒤에도 옛 코인 값을 쓰게 되니, id만 구해서 잠금 조회로 처음 읽는다
        Long coupleId = coupleRepository.findIdByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        Couple couple = coupleRepository.findByIdForUpdate(coupleId).orElseThrow();

        Item item = itemRepository.findByCode(code)
                .orElseThrow(() -> new BusinessException(ErrorCode.ITEM_NOT_FOUND));
        LocalDateTime now = LocalDateTime.now(clock);
        if (!item.isOnSale() || item.getSaleStartDate().isAfter(LocalDate.now(clock))) {
            throw new BusinessException(ErrorCode.ITEM_NOT_ON_SALE);
        }

        boolean snack = item.getCategory() == ItemCategory.SNACK;
        if (!snack && (item.isBasic() || coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), item.getId()))) {
            throw new BusinessException(ErrorCode.ITEM_ALREADY_OWNED);
        }
        if (couple.getCoins() < item.getPrice()) {
            throw new BusinessException(ErrorCode.NOT_ENOUGH_COINS);
        }

        couple.spendCoins(item.getPrice());
        int snacks;
        if (snack) {
            snacks = petService.addSnacks(couple, item.getSnacks());
        } else {
            coupleItemRepository.save(CoupleItem.of(couple, item, now));
            snacks = petService.snacksOf(couple.getId());
        }
        coinLogRepository.save(CoinLog.of(
                couple, userRepository.getReferenceById(userId), CoinLogReason.PURCHASE,
                -item.getPrice(), couple.getCoins(), item, now));
        return new PurchaseResponse(item.getCode(), couple.getCoins(), snacks);
    }
}
