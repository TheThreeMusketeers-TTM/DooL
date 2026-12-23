package com.dool.domain.timelapse.repository;

import com.dool.domain.timelapse.entity.Clip;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClipRepository extends JpaRepository<Clip, Long> {

    /** 이 커플이 [from, to) 사이에 찍은 클립, 찍은 순서대로 */
    @Query("select c from Clip c where c.couple.id = :coupleId and c.createdAt >= :from and c.createdAt < :to"
            + " order by c.createdAt asc, c.id asc")
    List<Clip> findInRange(@Param("coupleId") Long coupleId,
                           @Param("from") LocalDateTime from,
                           @Param("to") LocalDateTime to);
}
