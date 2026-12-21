package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Question;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    @Query("select q.id from Question q")
    List<Long> findAllIds();
}
