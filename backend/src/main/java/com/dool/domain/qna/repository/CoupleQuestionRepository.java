package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.CoupleQuestion;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoupleQuestionRepository extends JpaRepository<CoupleQuestion, Long> {

    Optional<CoupleQuestion> findByCoupleIdAndDate(Long coupleId, LocalDate date);

    /** 그 커플이 지금까지 받은 질문 중 가장 큰 번호. 받은 적이 없으면 0 */
    @Query("select coalesce(max(cq.no), 0) from CoupleQuestion cq where cq.couple.id = :coupleId")
    int findMaxNo(@Param("coupleId") Long coupleId);
}
