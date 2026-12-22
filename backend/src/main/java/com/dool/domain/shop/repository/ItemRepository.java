package com.dool.domain.shop.repository;

import com.dool.domain.shop.entity.Item;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ItemRepository extends JpaRepository<Item, Long> {

    List<Item> findByOnSaleTrue();

    Optional<Item> findByCode(String code);

    @Query("select i.code from Item i")
    List<String> findAllCodes();
}
