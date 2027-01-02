package com.dool.domain.qna.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 질문. id는 자동 증가가 아니라 resources/qna/questions.csv에 적은 번호를 그대로 쓴다.
 * 서버가 시작할 때 CSV에 맞춰 추가하거나 고친다 (QuestionSeeder)
 */
@Entity
@Table(name = "questions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Question {

    @Id
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QuestionCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private QuestionType type;

    @Column(nullable = false, length = 200)
    private String content;

    private Question(Long id, QuestionCategory category, QuestionType type, String content) {
        this.id = id;
        this.category = category;
        this.type = type;
        this.content = content;
    }

    /** 사진 카테고리와 사진 타입은 항상 함께 간다 */
    public static Question of(Long id, QuestionCategory category, QuestionType type, String content) {
        boolean photoCategory = category == QuestionCategory.PHOTO;
        boolean photoType = type == QuestionType.PHOTO;
        if (photoCategory != photoType) {
            throw new IllegalArgumentException("사진 카테고리 질문만 PHOTO 타입을 쓴다: " + id);
        }
        return new Question(id, category, type, content);
    }

    public boolean sameAs(Question other) {
        return category == other.category && type == other.type && content.equals(other.content);
    }

    /** 번호는 그대로 두고 분류 · 타입 · 문장을 바꾼다. 이미 받은 커플이 있으면 답과 어긋나니 쓰지 않는다 */
    public void changeTo(Question other) {
        this.category = other.category;
        this.type = other.type;
        this.content = other.content;
    }
}
