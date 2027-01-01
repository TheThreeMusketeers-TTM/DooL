package com.dool.domain.auth.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 메일 설정 (application.yml의 mail.*). 값은 환경 변수나 backend/.env로 넣는다.
 *
 * @param type log면 메일을 보내지 않고 서버 로그에 찍는다(로컬 전용), smtp면 실제로 보낸다. 비어 있으면 막는다
 * @param host SMTP 서버 주소
 * @param port SMTP 포트
 * @param from 보내는 사람 주소
 */
@ConfigurationProperties("mail")
public record MailSettings(String type, String host, String port, String from) {

    public boolean isLog() {
        return "log".equalsIgnoreCase(type);
    }

    public boolean isSmtp() {
        return "smtp".equalsIgnoreCase(type) && hasText(host) && hasText(port) && hasText(from);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
