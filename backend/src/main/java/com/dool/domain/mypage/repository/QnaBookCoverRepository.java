package com.dool.domain.mypage.repository;

import com.dool.domain.mypage.entity.QnaBookCover;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QnaBookCoverRepository extends JpaRepository<QnaBookCover, Long> {

    List<QnaBookCover> findByCoupleIdOrderByBookYearDesc(Long coupleId);

    Optional<QnaBookCover> findByCoupleIdAndBookYear(Long coupleId, int bookYear);

    void deleteByCoupleId(Long coupleId);
}
