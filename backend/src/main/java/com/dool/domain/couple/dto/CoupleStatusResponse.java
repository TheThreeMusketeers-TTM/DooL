package com.dool.domain.couple.dto;

import com.dool.domain.couple.entity.Couple;
import java.time.LocalDate;

/**
 * 내 커플 상태. 연결 전이면 connected=false이고 나머지는 비어 있다.
 * 연결 대기 화면이 일정 간격으로 불러서 connected가 true가 되면 연결 완료 화면으로 넘어간다.
 */
public record CoupleStatusResponse(
        boolean connected,
        Long coupleId,
        LocalDate startDate,
        String ddayTitle,
        PartnerResponse partner) {

    public static CoupleStatusResponse notConnected() {
        return new CoupleStatusResponse(false, null, null, null, null);
    }

    public static CoupleStatusResponse of(Couple couple, Long myUserId) {
        return new CoupleStatusResponse(
                true,
                couple.getId(),
                couple.getStartDate(),
                couple.getDdayTitle(),
                PartnerResponse.of(couple.partnerOf(myUserId)));
    }
}
