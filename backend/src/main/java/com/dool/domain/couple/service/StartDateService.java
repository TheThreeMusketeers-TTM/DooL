package com.dool.domain.couple.service;

import com.dool.domain.couple.dto.StartDateResponse;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 커플 연결 전 사귄 날(users.start_date)을 저장한다.
 * 연결될 때 couples.start_date로 옮기는 규칙은 Couple.connect에 있다 (코드 만든 사람 날짜 우선).
 * 연결 후 수정은 디데이 수정 API(DL-11, PATCH /api/couples/me) 담당.
 */
@Service
@RequiredArgsConstructor
public class StartDateService {

    private final UserRepository userRepository;
    private final CoupleRepository coupleRepository;
    private final Clock clock;

    @Transactional
    public StartDateResponse saveMyStartDate(Long userId, LocalDate startDate) {
        if (coupleRepository.existsByMember(userId)) {
            throw new BusinessException(ErrorCode.ALREADY_COUPLED);
        }
        if (startDate != null && startDate.isAfter(LocalDate.now(clock))) {
            throw new BusinessException(ErrorCode.START_DATE_IN_FUTURE);
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        user.changeStartDate(startDate);
        return new StartDateResponse(user.getStartDate());
    }
}
