package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Question;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    @Query("select q.id from Question q")
    List<Long> findAllIds();

    /** 그 커플이 아직 받지 않은 질문 번호들 */
    @Query("select q.id from Question q where q.id not in"
            + " (select cq.question.id from CoupleQuestion cq where cq.couple.id = :coupleId)")
    List<Long> findUnusedIds(@Param("coupleId") Long coupleId);
}
