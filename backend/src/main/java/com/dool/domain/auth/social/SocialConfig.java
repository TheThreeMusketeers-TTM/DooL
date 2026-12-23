package com.dool.domain.auth.social;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** 소셜 로그인 설정값(social.*)을 읽는다 */
@Configuration
@EnableConfigurationProperties(SocialProperties.class)
public class SocialConfig {
}
