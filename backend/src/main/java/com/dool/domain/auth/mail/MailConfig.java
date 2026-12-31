package com.dool.domain.auth.mail;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** 메일 설정값(mail.*)을 읽는다 */
@Configuration
@EnableConfigurationProperties(MailSettings.class)
public class MailConfig {
}
