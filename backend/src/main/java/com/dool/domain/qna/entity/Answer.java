package com.dool.domain.qna.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 답. 한 사람은 질문 하나에 답을 하나만 쓴다.
 * 글 질문은 content, 사진 질문은 photo_url을 쓴다. updated_at은 고쳤을 때만 채워지고 앱이 "수정됨"을 보여 준다
 */
@Entity
@Table(
        name = "answers",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_answers_couple_question_user",
                columnNames = {"couple_question_id", "user_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Answer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_question_id", nullable = false)
    private CoupleQuestion coupleQuestion;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** 최대 500자. 사진 질문이면 비어 있다 */
    @Column(length = 500)
    private String content;

    /** 사진 질문의 사진 주소. 저장 위치는 DL-50에서 정한다 */
    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private Answer(CoupleQuestion coupleQuestion, User user, String content, String photoUrl, LocalDateTime now) {
        this.coupleQuestion = coupleQuestion;
        this.user = user;
        this.content = content;
        this.photoUrl = photoUrl;
        this.createdAt = now;
    }

    public static Answer of(CoupleQuestion coupleQuestion, User user, String content, String photoUrl,
            LocalDateTime now) {
        return new Answer(coupleQuestion, user, content, photoUrl, now);
    }

    public void edit(String content, String photoUrl, LocalDateTime now) {
        this.content = content;
        this.photoUrl = photoUrl;
        this.updatedAt = now;
    }

    public boolean isEdited() {
        return updatedAt != null;
    }
}
