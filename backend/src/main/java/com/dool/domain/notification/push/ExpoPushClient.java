package com.dool.domain.notification.push;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Expo 푸시 서비스 호출. 테스트에서는 이 클래스만 가짜로 바꾼다 */
@Slf4j
@Component
public class ExpoPushClient {

    private static final String URL = "https://exp.host/--/api/v2/push/send";
    private static final int BATCH = 100; // Expo가 한 번에 받는 최대 개수
    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final RestClient restClient;

    public ExpoPushClient() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(TIMEOUT);
        requestFactory.setReadTimeout(TIMEOUT);
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
    }

    /** 보내고, 더는 쓸 수 없다고 돌아온 토큰을 알려준다. 보내기에 실패해도 다시 보내지 않는다 */
    public List<String> send(List<PushMessage> messages) {
        List<String> dead = new ArrayList<>();
        for (int from = 0; from < messages.size(); from += BATCH) {
            List<PushMessage> batch = messages.subList(from, Math.min(from + BATCH, messages.size()));
            try {
                Result result = restClient.post().uri(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(batch)
                        .retrieve()
                        .body(Result.class);
                // 결과는 보낸 순서대로 온다
                for (int i = 0; result != null && result.data() != null && i < result.data().size(); i++) {
                    Ticket ticket = result.data().get(i);
                    if (ticket.details() != null && "DeviceNotRegistered".equals(ticket.details().error())) {
                        dead.add(batch.get(i).to());
                    }
                }
            } catch (RestClientException e) {
                log.warn("푸시 {}건을 보내지 못했어요: {}", batch.size(), e.getMessage());
            }
        }
        return dead;
    }

    record Result(List<Ticket> data) {
    }

    record Ticket(String status, Details details) {
    }

    record Details(String error) {
    }
}
