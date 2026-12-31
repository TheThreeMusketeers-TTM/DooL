package com.dool.domain.auth.service;

import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.util.regex.Pattern;

/** 비밀번호 조건. 가입과 비밀번호 찾기가 같이 쓴다 */
final class PasswordRule {

    /**
     * 영문 1자 이상 + 숫자 1자 이상, 8~64자. 공백과 한글은 받지 않는다.
     * 64자로 막는 건 BCrypt가 72바이트까지만 쓰기 때문이다
     */
    private static final Pattern RULE = Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)[\\x21-\\x7E]{8,64}$");

    private PasswordRule() {
    }

    static void check(String password) {
        if (!RULE.matcher(password).matches()) {
            throw new BusinessException(ErrorCode.INVALID_PASSWORD_FORMAT);
        }
    }
}
