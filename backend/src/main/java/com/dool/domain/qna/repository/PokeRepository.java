package com.dool.domain.qna.repository;

import com.dool.domain.qna.entity.Poke;
import com.dool.domain.qna.entity.PokeType;
import java.time.LocalDateTime;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PokeRepository extends JpaRepository<Poke, Long> {

    /**
     * from 이상 to 미만에 보낸 해당 종류의 콕 찌르기 수.
     * 하루 3번 제한은 문답만 있으니 type에 QNA를 넣어 센다
     */
    long countBySenderIdAndTypeAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Long senderId, PokeType type, LocalDateTime from, LocalDateTime to);
}
