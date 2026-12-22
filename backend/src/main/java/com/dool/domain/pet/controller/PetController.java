package com.dool.domain.pet.controller;

import com.dool.domain.pet.dto.PetResponse;
import com.dool.domain.pet.service.PetService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pets")
@RequiredArgsConstructor
public class PetController {

    private final PetService petService;

    @GetMapping("/me")
    public PetResponse getMyPet(@LoginUserId Long userId) {
        return petService.getMyPet(userId);
    }
}
