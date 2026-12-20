package com.dool.domain.character.repository;

import com.dool.domain.character.entity.UserEquip;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserEquipRepository extends JpaRepository<UserEquip, Long> {

    List<UserEquip> findByUserId(Long userId);
}
