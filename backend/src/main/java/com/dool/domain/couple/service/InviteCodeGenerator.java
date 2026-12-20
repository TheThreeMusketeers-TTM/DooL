package com.dool.domain.couple.service;

import com.dool.domain.couple.entity.InviteCode;
import java.security.SecureRandom;
import org.springframework.stereotype.Component;

/** 6자리 초대 코드를 만든다. 헷갈리는 글자(0, O, 1, I)는 뺀다 */
@Component
public class InviteCodeGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final SecureRandom random = new SecureRandom();

    public String generate() {
        StringBuilder sb = new StringBuilder(InviteCode.LENGTH);
        for (int i = 0; i < InviteCode.LENGTH; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
