package com.dool.domain.notification.push;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** 새 알림을 짧은 주기로 푸시한다. 예약 편지처럼 나중에 보일 알림도 같은 길로 나간다 */
@Component
@RequiredArgsConstructor
public class PushDispatcher {

    private final PushOutbox outbox;
    private final ExpoPushClient client;

    // HTTP 호출 동안 DB 트랜잭션을 잡지 않도록 꺼내기와 보내기를 나눈다
    @Scheduled(fixedDelayString = "${push.interval-ms:10000}", initialDelayString = "${push.interval-ms:10000}")
    public void dispatch() {
        List<PushMessage> messages = outbox.take();
        if (messages.isEmpty()) {
            return;
        }
        List<String> dead = client.send(messages);
        if (!dead.isEmpty()) {
            outbox.forget(dead);
        }
    }
}
