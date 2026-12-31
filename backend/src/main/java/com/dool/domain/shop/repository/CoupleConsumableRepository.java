package com.dool.domain.shop.repository;

import com.dool.domain.shop.entity.CoupleConsumable;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoupleConsumableRepository extends JpaRepository<CoupleConsumable, Long> {

    /** [아이템 id, 남은 수] */
    @Query("select c.item.id, c.quantity from CoupleConsumable c where c.couple.id = :coupleId")
    List<Object[]> findQuantities(@Param("coupleId") Long coupleId);

    /** 이미 있는 줄에 더한다. 줄이 없으면 0 */
    @Modifying
    @Query("update CoupleConsumable c set c.quantity = c.quantity + :count "
            + "where c.couple.id = :coupleId and c.item.id = :itemId")
    int add(@Param("coupleId") Long coupleId, @Param("itemId") Long itemId, @Param("count") int count);

    /** 하나 쓴다. 남은 것이 없으면 0. 한 문장이라 두 사람이 동시에 보내도 마지막 하나는 한 번만 쓰인다 */
    @Modifying
    @Query("update CoupleConsumable c set c.quantity = c.quantity - 1 "
            + "where c.couple.id = :coupleId and c.item.id = :itemId and c.quantity > 0")
    int useOne(@Param("coupleId") Long coupleId, @Param("itemId") Long itemId);
}
