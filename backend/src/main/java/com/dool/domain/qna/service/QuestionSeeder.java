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
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 서버가 시작할 때 DB의 질문을 resources/qna/questions.csv에 맞춘다.
 * DB에 없는 번호는 추가하고, 문장이나 분류가 다른 질문은 아직 아무 커플도 받지 않았을 때만 고친다.
 * 받은 커플이 있으면 이미 쓴 답과 질문이 어긋나므로 그대로 둔다. CSV에서 지운 질문도 DB에서 지우지 않는다.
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

    /** 추가한 질문 수를 돌려준다 (고친 질문은 세지 않는다) */
    @Transactional
    public int seed() {
        List<Question> csv = readCsv();
        Map<Long, Question> existing = questionRepository.findAll().stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        List<Question> missing = csv.stream()
                .filter(q -> !existing.containsKey(q.getId()))
                .toList();
        updateChanged(csv, existing);
        questionRepository.saveAll(missing);
        if (!missing.isEmpty()) {
            log.info("질문 {}개를 추가했다", missing.size());
        }
        return missing.size();
    }

    private void updateChanged(List<Question> csv, Map<Long, Question> existing) {
        List<Question> changed = csv.stream()
                .filter(q -> existing.containsKey(q.getId()) && !existing.get(q.getId()).sameAs(q))
                .toList();
        if (changed.isEmpty()) {
            return;
        }
        Set<Long> assigned = questionRepository.findAssignedIds();
        List<Long> updated = new ArrayList<>();
        List<Long> kept = new ArrayList<>();
        for (Question q : changed) {
            if (assigned.contains(q.getId())) {
                kept.add(q.getId());
            } else {
                existing.get(q.getId()).changeTo(q);
                updated.add(q.getId());
            }
        }
        if (!updated.isEmpty()) {
            log.info("질문 {}개를 CSV에 맞춰 고쳤다: {}", updated.size(), updated);
        }
        if (!kept.isEmpty()) {
            log.info("CSV와 다르지만 이미 받은 커플이 있어 그대로 둔 질문: {}", kept);
        }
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
