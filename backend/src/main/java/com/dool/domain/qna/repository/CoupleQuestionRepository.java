package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.CoupleQuestion;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CoupleQuestionRepository extends JpaRepository<CoupleQuestion, Long> {

    Optional<CoupleQuestion> findByCoupleIdAndDate(Long coupleId, LocalDate date);

    /** 그 커플의 질문일 때만 찾는다. 다른 커플의 질문은 없는 것처럼 다룬다 */
    Optional<CoupleQuestion> findByIdAndCoupleId(Long id, Long coupleId);

    /** 그 커플이 마지막으로 받은 질문 (번호가 가장 큰 것) */
    Optional<CoupleQuestion> findFirstByCoupleIdOrderByNoDesc(Long coupleId);

    /** 그 커플이 받은 질문 전부, 최신순(번호 큰 것부터). 질문 내용도 같이 읽는다 */
    @EntityGraph(attributePaths = "question")
    List<CoupleQuestion> findByCoupleIdOrderByNoDesc(Long coupleId);
}
