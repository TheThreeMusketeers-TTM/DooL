package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.CoupleQuestion;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CoupleQuestionRepository extends JpaRepository<CoupleQuestion, Long> {

    Optional<CoupleQuestion> findByCoupleIdAndDate(Long coupleId, LocalDate date);

    /** 그 커플의 질문일 때만 찾는다. 다른 커플의 질문은 없는 것처럼 다룬다 */
    Optional<CoupleQuestion> findByIdAndCoupleId(Long id, Long coupleId);

    /** 그 커플이 마지막으로 받은 질문 (번호가 가장 큰 것) */
    Optional<CoupleQuestion> findFirstByCoupleIdOrderByNoDesc(Long coupleId);
}
