package com.dool.domain.auth.dto;

import java.util.Locale;

/** 이메일은 검사하기 전에 앞뒤 공백을 지우고 소문자로 바꾼다. 저장과 비교도 모두 이 값으로 한다 */
final class EmailNormalizer {

    private EmailNormalizer() {
    }

    static String normalize(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }
}
