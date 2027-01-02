package com.dool.domain.study.controller;

import com.dool.domain.study.dto.BetRequest;
import com.dool.domain.study.dto.BetResponse;
import com.dool.domain.study.dto.StudyRoomResponse;
import com.dool.domain.study.dto.StudyWeekResponse;
import com.dool.domain.study.dto.TodoCheckRequest;
import com.dool.domain.study.dto.TodoListResponse;
import com.dool.domain.study.dto.TodoRequest;
import com.dool.domain.study.service.StudyBetService;
import com.dool.domain.study.service.StudyService;
import com.dool.domain.study.service.StudyTodoService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/study")
@RequiredArgsConstructor
public class StudyController {

    private final StudyService studyService;
    private final StudyTodoService studyTodoService;
    private final StudyBetService studyBetService;

    @GetMapping("/room")
    public StudyRoomResponse getRoom(@LoginUserId Long userId) {
        return studyService.getRoom(userId);
    }

    @PostMapping("/start")
    public StudyRoomResponse start(@LoginUserId Long userId) {
        return studyService.start(userId);
    }

    @PostMapping("/stop")
    public StudyRoomResponse stop(@LoginUserId Long userId) {
        return studyService.stop(userId);
    }

    @PostMapping("/discard")
    public StudyRoomResponse discard(@LoginUserId Long userId) {
        return studyService.discard(userId);
    }

    @GetMapping("/week")
    public StudyWeekResponse getWeek(@LoginUserId Long userId) {
        return studyService.getWeek(userId);
    }

    @GetMapping("/todos")
    public TodoListResponse getTodos(@LoginUserId Long userId) {
        return studyTodoService.getToday(userId);
    }

    @PostMapping("/todos")
    @ResponseStatus(HttpStatus.CREATED)
    public TodoListResponse.Item addTodo(@LoginUserId Long userId, @RequestBody TodoRequest request) {
        return studyTodoService.add(userId, request.content());
    }

    @PatchMapping("/todos/{id}")
    public TodoListResponse.Item checkTodo(@LoginUserId Long userId, @PathVariable Long id,
            @Valid @RequestBody TodoCheckRequest request) {
        return studyTodoService.check(userId, id, request.done());
    }

    @DeleteMapping("/todos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTodo(@LoginUserId Long userId, @PathVariable Long id) {
        studyTodoService.delete(userId, id);
    }

    @GetMapping("/bet")
    public BetResponse getBet(@LoginUserId Long userId) {
        return studyBetService.get(userId);
    }

    @PutMapping("/bet")
    public BetResponse setBet(@LoginUserId Long userId, @RequestBody BetRequest request) {
        return studyBetService.set(userId, request.content());
    }
}
