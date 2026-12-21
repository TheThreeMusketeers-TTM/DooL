package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Answer;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AnswerRepository extends JpaRepository<Answer, Long> {

    List<Answer> findByCoupleQuestionId(Long coupleQuestionId);

    Optional<Answer> findByCoupleQuestionIdAndUserId(Long coupleQuestionId, Long userId);
}
