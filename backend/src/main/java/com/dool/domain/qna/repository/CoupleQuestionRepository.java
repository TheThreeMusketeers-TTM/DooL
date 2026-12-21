package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.CoupleQuestion;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CoupleQuestionRepository extends JpaRepository<CoupleQuestion, Long> {

    Optional<CoupleQuestion> findByCoupleIdAndDate(Long coupleId, LocalDate date);
}
