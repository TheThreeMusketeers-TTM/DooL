package com.dool.domain.auth.repository;

import com.dool.domain.auth.entity.PasswordResetCode;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PasswordResetCodeRepository extends JpaRepository<PasswordResetCode, Long> {

    /** 행을 잠그고 읽는다. 동시에 여러 번 틀려도 횟수가 빠지지 않게 한다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PasswordResetCode c where c.email = :email")
    Optional<PasswordResetCode> findByEmailForUpdate(@Param("email") String email);

    /** 행을 잠그고 읽는다. 같은 토큰을 동시에 두 번 쓰지 못하게 한다 */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PasswordResetCode c where c.tokenHash = :tokenHash")
    Optional<PasswordResetCode> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    @Modifying
    @Query("delete from PasswordResetCode c where c.sentAt < :time")
    int deleteSentBefore(@Param("time") LocalDateTime time);
}
