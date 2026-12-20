package com.dool.domain.couple.repository;

import com.dool.domain.couple.entity.InviteCode;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InviteCodeRepository extends JpaRepository<InviteCode, Long> {

    boolean existsByCode(String code);

    /** 연결할 때 쓴다. 두 사람이 같은 코드를 동시에 쓰지 못하게 잠근다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from InviteCode c join fetch c.user where c.code = :code")
    Optional<InviteCode> findByCodeForUpdate(@Param("code") String code);

    /** 아직 쓸 수 있는 내 코드 (가장 최근 것) */
    Optional<InviteCode> findFirstByUserIdAndUsedAtIsNullAndExpiresAtAfterOrderByIdDesc(
            Long userId, LocalDateTime now);
}
