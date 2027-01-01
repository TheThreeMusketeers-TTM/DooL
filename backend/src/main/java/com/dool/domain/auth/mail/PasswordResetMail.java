package com.dool.domain.auth.mail;

import com.dool.domain.user.entity.Provider;

/** 비밀번호 찾기 메일 한 통. 저장이 끝난 뒤 PasswordResetMailListener가 보낸다 */
public record PasswordResetMail(String to, String subject, String text) {

    public static PasswordResetMail code(String to, String code) {
        return new PasswordResetMail(to, "[DooL] 비밀번호 찾기 인증 코드", """
                인증 코드: %s

                10분 안에 앱에 입력해 주세요.
                직접 요청하지 않았다면 이 메일을 무시해 주세요. 비밀번호는 바뀌지 않아요.
                """.formatted(code));
    }

    public static PasswordResetMail socialGuide(String to, Provider provider) {
        String name = switch (provider) {
            case KAKAO -> "카카오";
            case NAVER -> "네이버";
            case GOOGLE -> "Google";
            case EMAIL -> throw new IllegalArgumentException("이메일 회원에게는 코드를 보낸다");
        };
        return new PasswordResetMail(to, "[DooL] 로그인 방법 안내", """
                %s로 가입한 계정이에요.

                비밀번호 없이 로그인 화면의 %s 버튼으로 로그인해 주세요.
                직접 요청하지 않았다면 이 메일을 무시해 주세요.
                """.formatted(name, name));
    }
}
