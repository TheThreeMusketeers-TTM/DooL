package com.dool.domain.decor.repository;

import com.dool.domain.decor.entity.Room;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByCoupleId(Long coupleId);
}
