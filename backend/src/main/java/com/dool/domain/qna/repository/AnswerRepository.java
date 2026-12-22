package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Answer;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnswerRepository extends JpaRepository<Answer, Long> {

    List<Answer> findByCoupleQuestionId(Long coupleQuestionId);

    Optional<Answer> findByCoupleQuestionIdAndUserId(Long coupleQuestionId, Long userId);

    /** 그 커플의 모든 답. 지난 문답 상태와 연속 기록을 한 번에 계산하는 데 쓴다 */
    @Query("select a from Answer a where a.coupleQuestion.couple.id = :coupleId")
    List<Answer> findByCoupleId(@Param("coupleId") Long coupleId);
}
