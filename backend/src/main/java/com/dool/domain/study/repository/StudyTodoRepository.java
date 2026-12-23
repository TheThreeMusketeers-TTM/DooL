package com.dool.domain.study.repository;

import com.dool.domain.study.entity.StudyTodo;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudyTodoRepository extends JpaRepository<StudyTodo, Long> {

    List<StudyTodo> findByUserIdAndTodoDateOrderById(Long userId, LocalDate todoDate);

    Optional<StudyTodo> findByIdAndUserId(Long id, Long userId);

    long countByUserIdAndTodoDate(Long userId, LocalDate todoDate);
}
