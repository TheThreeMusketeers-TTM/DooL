package com.dool.domain.shop.repository;

import com.dool.domain.shop.entity.CoupleItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoupleItemRepository extends JpaRepository<CoupleItem, Long> {

    @Query("select ci.item.id from CoupleItem ci where ci.couple.id = :coupleId")
    List<Long> findItemIdsByCoupleId(@Param("coupleId") Long coupleId);

    boolean existsByCoupleIdAndItemId(Long coupleId, Long itemId);

    /** 아이템마다 몇 커플이 샀는지. [아이템 id, 수] */
    @Query("select ci.item.id, count(ci) from CoupleItem ci group by ci.item.id")
    List<Object[]> countPurchasesByItem();
}
