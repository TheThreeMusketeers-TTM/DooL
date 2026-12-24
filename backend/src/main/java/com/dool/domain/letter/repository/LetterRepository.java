package com.dool.domain.letter.repository;

import com.dool.domain.letter.entity.Letter;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LetterRepository extends JpaRepository<Letter, Long> {

    @EntityGraph(attributePaths = {"sender", "paper"})
    List<Letter> findByReceiverIdOrderByDeliverAtDescIdDesc(Long receiverId);

    Optional<Letter> findByIdAndReceiverIdAndDeliverAtLessThanEqual(Long id, Long receiverId, LocalDateTime now);

    int countByReceiverIdAndReadAtIsNullAndDeliverAtLessThanEqual(Long receiverId, LocalDateTime now);
}
