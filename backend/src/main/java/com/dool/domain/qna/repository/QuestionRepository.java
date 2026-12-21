package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Question;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    @Query("select q.id from Question q")
    List<Long> findAllIds();

    /** id가 lastId보다 큰 질문 중 첫 번째. 오늘의 질문을 CSV 순서대로 주는 데 쓴다 */
    Optional<Question> findFirstByIdGreaterThanOrderByIdAsc(Long lastId);
}
