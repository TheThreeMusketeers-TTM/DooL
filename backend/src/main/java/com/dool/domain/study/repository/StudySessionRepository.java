package com.dool.domain.study.repository;

import com.dool.domain.study.entity.StudySession;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudySessionRepository extends JpaRepository<StudySession, Long> {

    Optional<StudySession> findByUserIdAndEndedAtIsNull(Long userId);

    List<StudySession> findByUserId(Long userId);

    boolean existsByUserIdAndStartedAtGreaterThanEqual(Long userId, LocalDateTime from);

    /** from 뒤까지 걸쳐 있는 기록 (진행 중 포함) */
    @Query("select s from StudySession s where s.user.id = :userId and (s.endedAt is null or s.endedAt > :from)")
    List<StudySession> findEndingAfter(@Param("userId") Long userId, @Param("from") LocalDateTime from);
}
