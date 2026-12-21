package com.dool.domain.qna.entity;

import com.dool.domain.couple.entity.Couple;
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
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 커플에게 배정된 그날의 질문. no는 커플별 번호(♡213)다.
 * 하루에 하나, 번호는 겹치지 않고, 같은 질문은 다시 나오지 않는다
 */
@Entity
@Table(
        name = "couple_questions",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_couple_questions_couple_date", columnNames = {"couple_id", "date"}),
                @UniqueConstraint(name = "uk_couple_questions_couple_no", columnNames = {"couple_id", "no"}),
                @UniqueConstraint(name = "uk_couple_questions_couple_question",
                        columnNames = {"couple_id", "question_id"})})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CoupleQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(nullable = false)
    private int no;

    /** 질문이 배정된 날 (한국 시간) */
    @Column(nullable = false)
    private LocalDate date;

    private CoupleQuestion(Couple couple, Question question, int no, LocalDate date) {
        this.couple = couple;
        this.question = question;
        this.no = no;
        this.date = date;
    }

    public static CoupleQuestion of(Couple couple, Question question, int no, LocalDate date) {
        return new CoupleQuestion(couple, question, no, date);
    }
}
