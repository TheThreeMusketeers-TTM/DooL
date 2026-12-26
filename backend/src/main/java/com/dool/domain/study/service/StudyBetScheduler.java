package com.dool.domain.study.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class StudyBetScheduler {

    private final StudyBetService studyBetService;

    // 주가 바뀌는 월요일 0시에 정해진다. 그때 서버가 꺼져 있었을 수 있어 매시 정각에 확인한다
    @Scheduled(cron = "0 0 * * * *", zone = "Asia/Seoul")
    public void settleEndedBets() {
        for (Long coupleId : studyBetService.coupleIdsToSettle()) {
            try {
                studyBetService.settleCouple(coupleId);
            } catch (RuntimeException e) {
                log.warn("내기 결과를 정하지 못했습니다. coupleId={}", coupleId, e);
            }
        }
    }
}
