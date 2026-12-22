package com.dool.domain.character.repository;

import com.dool.domain.character.entity.UserEquip;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserEquipRepository extends JpaRepository<UserEquip, Long> {

    List<UserEquip> findByUserId(Long userId);

    @Query("select e from UserEquip e join fetch e.user where e.user.id in :userIds")
    List<UserEquip> findByUserIdIn(@Param("userIds") Collection<Long> userIds);
}
