package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Reply;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReplyRepository extends JpaRepository<Reply, Long> {

    List<Reply> findByAnswerIdOrderByCreatedAtAsc(Long answerId);
}
