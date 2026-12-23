package com.dool.domain.decor.controller;

import com.dool.domain.decor.dto.RoomResponse;
import com.dool.domain.decor.dto.SaveRoomRequest;
import com.dool.domain.decor.service.RoomService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    @GetMapping("/me")
    public RoomResponse getMyRoom(@LoginUserId Long userId) {
        return roomService.getMyRoom(userId);
    }

    @PutMapping("/me")
    public RoomResponse save(@LoginUserId Long userId, @RequestBody SaveRoomRequest request) {
        return roomService.save(userId, request);
    }
}
