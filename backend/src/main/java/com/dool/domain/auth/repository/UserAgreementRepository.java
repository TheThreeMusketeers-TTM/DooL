package com.dool.domain.auth.repository;

import com.dool.domain.auth.entity.UserAgreement;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAgreementRepository extends JpaRepository<UserAgreement, Long> {

    List<UserAgreement> findByUserId(Long userId);
}
