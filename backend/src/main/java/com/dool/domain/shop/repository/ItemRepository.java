package com.dool.domain.shop.repository;

import com.dool.domain.shop.entity.Item;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ItemRepository extends JpaRepository<Item, Long> {

    List<Item> findByOnSaleTrue();

    @Query("select i.code from Item i")
    List<String> findAllCodes();
}
