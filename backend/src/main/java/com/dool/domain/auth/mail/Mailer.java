package com.dool.domain.auth.mail;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/** 메일 한 통을 보낸다. MAIL_TYPE=log면 보내지 않고 로그에 찍는다 */
@Slf4j
@Component
@RequiredArgsConstructor
public class Mailer {

    private final MailSettings settings;
    private final ObjectProvider<JavaMailSender> javaMailSender;

    public boolean isConfigured() {
        return settings.isLog() || settings.isSmtp();
    }

    public void send(String to, String subject, String text) {
        if (settings.isLog()) {
            log.info("[MAIL_TYPE=log] 메일을 보내지 않고 로그에만 찍습니다\n받는 사람: {}\n제목: {}\n{}", to, subject, text);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(settings.from());
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        javaMailSender.getObject().send(message);
    }
}
