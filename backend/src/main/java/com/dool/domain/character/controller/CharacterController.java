package com.dool.domain.character.controller;

import com.dool.domain.character.dto.CharacterResponse;
import com.dool.domain.character.dto.SaveCharacterRequest;
import com.dool.domain.character.service.CharacterService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/characters")
@RequiredArgsConstructor
public class CharacterController {

    private final CharacterService characterService;

    @GetMapping("/me")
    public CharacterResponse getMine(@LoginUserId Long userId) {
        return characterService.getMine(userId);
    }

    @GetMapping("/partner")
    public CharacterResponse getPartner(@LoginUserId Long userId) {
        return characterService.getPartner(userId);
    }

    @PutMapping("/me")
    public CharacterResponse save(@LoginUserId Long userId, @Valid @RequestBody SaveCharacterRequest request) {
        return characterService.save(userId, request);
    }
}
