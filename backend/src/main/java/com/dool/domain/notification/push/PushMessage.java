package com.dool.domain.notification.push;

import java.util.Map;

/** Expo 푸시 서비스에 보내는 모양 그대로다 */
public record PushMessage(String to, String title, String body, Map<String, Object> data) {
}
