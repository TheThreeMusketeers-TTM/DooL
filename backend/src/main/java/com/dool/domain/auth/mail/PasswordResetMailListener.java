package com.dool.domain.auth.mail;

import jakarta.annotation.PreDestroy;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * 코드 저장이 끝난 뒤 다른 스레드에서 메일을 보낸다.
 * 요청이 메일을 기다리면 가입한 이메일만 응답이 느려져 가입 여부가 드러난다. 실패하면 사용자가 다시 보내기를 누른다
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PasswordResetMailListener {

    private final Mailer mailer;
    private final ExecutorService worker = Executors.newSingleThreadExecutor(task -> new Thread(task, "password-reset-mail"));

    @TransactionalEventListener
    public void onMail(PasswordResetMail mail) {
        worker.execute(() -> {
            try {
                mailer.send(mail.to(), mail.subject(), mail.text());
            } catch (RuntimeException e) {
                log.warn("비밀번호 찾기 메일을 보내지 못했습니다", e);
            }
        });
    }

    @PreDestroy
    void stop() throws InterruptedException {
        worker.shutdown();
        worker.awaitTermination(5, TimeUnit.SECONDS);
    }
}
