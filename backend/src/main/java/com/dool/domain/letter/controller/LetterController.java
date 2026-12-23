package com.dool.domain.letter.controller;

import com.dool.domain.letter.dto.LetterRequest;
import com.dool.domain.letter.dto.LetterResponse;
import com.dool.domain.letter.dto.MailboxResponse;
import com.dool.domain.letter.dto.SentLetterResponse;
import com.dool.domain.letter.service.LetterService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/letters")
@RequiredArgsConstructor
public class LetterController {

    private final LetterService letterService;

    @GetMapping
    public MailboxResponse getMailbox(@LoginUserId Long userId) {
        return letterService.getMailbox(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SentLetterResponse send(@LoginUserId Long userId, @RequestBody LetterRequest request) {
        return letterService.send(userId, request);
    }

    @PostMapping("/{id}/read")
    public LetterResponse read(@LoginUserId Long userId, @PathVariable Long id) {
        return letterService.read(userId, id);
    }
}
