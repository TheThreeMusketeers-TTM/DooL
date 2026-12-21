package com.dool.domain.qna.service;

import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import com.dool.domain.qna.repository.QuestionRepository;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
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
 * 서버가 시작할 때 resources/qna/questions.csv의 질문 중 DB에 없는 번호만 추가한다.
 * 이미 있는 번호는 건드리지 않으니, 질문을 더 넣으려면 CSV 아래에 새 번호로 적으면 된다.
 * CSV 형식: id,category,type,content (첫 줄은 제목 줄). content는 마지막 칸이라 쉼표가 들어가도 된다
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class QuestionSeeder implements ApplicationRunner {

    static final String CSV_PATH = "qna/questions.csv";

    private final QuestionRepository questionRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed();
    }

    /** 추가한 질문 수를 돌려준다 */
    @Transactional
    public int seed() {
        Set<Long> existing = new HashSet<>(questionRepository.findAllIds());
        List<Question> missing = readCsv().stream()
                .filter(q -> !existing.contains(q.getId()))
                .toList();
        questionRepository.saveAll(missing);
        if (!missing.isEmpty()) {
            log.info("질문 {}개를 추가했다", missing.size());
        }
        return missing.size();
    }

    private List<Question> readCsv() {
        List<Question> questions = new ArrayList<>();
        Set<Long> ids = new HashSet<>();
        ClassPathResource resource = new ClassPathResource(CSV_PATH);
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            String line = reader.readLine(); // 제목 줄
            int lineNo = 1;
            while ((line = reader.readLine()) != null) {
                lineNo++;
                if (line.isBlank()) {
                    continue;
                }
                String[] cols = line.split(",", 4);
                if (cols.length != 4 || cols[3].isBlank()) {
                    throw new IllegalStateException(CSV_PATH + " " + lineNo + "번째 줄 형식이 틀렸다: " + line);
                }
                Long id = Long.valueOf(cols[0].trim());
                if (!ids.add(id)) {
                    throw new IllegalStateException(CSV_PATH + "에 질문 번호 " + id + "가 두 번 있다");
                }
                questions.add(Question.of(
                        id,
                        QuestionCategory.valueOf(cols[1].trim()),
                        QuestionType.valueOf(cols[2].trim()),
                        cols[3].trim()));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(CSV_PATH + "를 읽지 못했다", e);
        }
        return questions;
    }
}
