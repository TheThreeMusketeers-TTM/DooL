package com.dool.domain.mypage.repository;

import com.dool.domain.mypage.entity.PetGrowthRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PetGrowthRecordRepository extends JpaRepository<PetGrowthRecord, Long> {

    List<PetGrowthRecord> findByPetIdOrderByLevelAsc(Long petId);

    boolean existsByPetIdAndLevel(Long petId, int level);

    void deleteByPetId(Long petId);
}
