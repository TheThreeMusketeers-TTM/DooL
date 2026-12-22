package com.dool.domain.shop.service;

import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.entity.ItemSubCategory;
import com.dool.domain.shop.repository.ItemRepository;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 서버가 시작할 때 resources/shop/items.csv의 아이템 중 DB에 없는 code만 추가한다.
 * 이미 있는 아이템은 건드리지 않으니, 아이템을 더 넣으려면 CSV 아래에 새 code로 적으면 된다.
 * CSV 형식: code,category,sub,price,snacks,startDate,spriteKey,name (첫 줄은 제목 줄). name은 마지막 칸이다
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ItemSeeder implements ApplicationRunner {

    static final String CSV_PATH = "shop/items.csv";

    private final ItemRepository itemRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed();
    }

    /** 추가한 아이템 수를 돌려준다 */
    @Transactional
    public int seed() {
        Set<String> existing = new HashSet<>(itemRepository.findAllCodes());
        List<Item> missing = readCsv().stream()
                .filter(item -> !existing.contains(item.getCode()))
                .toList();
        itemRepository.saveAll(missing);
        if (!missing.isEmpty()) {
            log.info("상점 아이템 {}개를 추가했다", missing.size());
        }
        return missing.size();
    }

    private List<Item> readCsv() {
        List<Item> items = new ArrayList<>();
        Set<String> codes = new HashSet<>();
        ClassPathResource resource = new ClassPathResource(CSV_PATH);
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            reader.readLine(); // 제목 줄
            int lineNo = 1;
            String line;
            while ((line = reader.readLine()) != null) {
                lineNo++;
                if (line.isBlank()) {
                    continue;
                }
                String[] cols = line.split(",", 8);
                if (cols.length != 8 || cols[0].isBlank() || cols[7].isBlank()) {
                    throw new IllegalStateException(CSV_PATH + " " + lineNo + "번째 줄 형식이 틀렸다: " + line);
                }
                String code = cols[0].trim();
                if (!codes.add(code)) {
                    throw new IllegalStateException(CSV_PATH + "에 code " + code + "가 두 번 있다");
                }
                items.add(Item.of(
                        code,
                        ItemCategory.valueOf(cols[1].trim()),
                        cols[2].isBlank() ? null : ItemSubCategory.valueOf(cols[2].trim()),
                        cols[7].trim(),
                        Integer.parseInt(cols[3].trim()),
                        Integer.parseInt(cols[4].trim()),
                        cols[6].isBlank() ? null : cols[6].trim(),
                        LocalDate.parse(cols[5].trim())));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(CSV_PATH + "를 읽지 못했다", e);
        }
        return items;
    }
}
