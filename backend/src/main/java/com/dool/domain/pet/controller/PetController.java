package com.dool.domain.pet.controller;

import com.dool.domain.pet.dto.AccessoryRequest;
import com.dool.domain.pet.dto.AdoptRequest;
import com.dool.domain.pet.dto.PetCareResponse;
import com.dool.domain.pet.dto.PetResponse;
import com.dool.domain.pet.dto.RenamePetRequest;
import com.dool.domain.pet.service.PetService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

    @PostMapping("/me/adopt")
    public PetResponse adopt(@LoginUserId Long userId, @RequestBody(required = false) AdoptRequest request) {
        return petService.adopt(userId, request == null ? new AdoptRequest(null, null) : request);
    }

    @PostMapping("/me/stroke")
    public PetCareResponse stroke(@LoginUserId Long userId) {
        return petService.stroke(userId);
    }

    @PostMapping("/me/snack")
    public PetCareResponse feedSnack(@LoginUserId Long userId) {
        return petService.feedSnack(userId);
    }

    @PutMapping("/me/accessory")
    public PetResponse setAccessory(@LoginUserId Long userId, @RequestBody AccessoryRequest request) {
        return petService.setAccessory(userId, request.accessory());
    }

    @PatchMapping("/me/name")
    public PetResponse rename(@LoginUserId Long userId, @RequestBody RenamePetRequest request) {
        return petService.rename(userId, request.name());
    }
}
