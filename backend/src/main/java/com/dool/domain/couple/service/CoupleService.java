package com.dool.domain.couple.service;

import com.dool.domain.couple.dto.CoupleStatusResponse;
import com.dool.domain.couple.dto.DdayResponse;
import com.dool.domain.couple.dto.InviteCodeResponse;
import com.dool.domain.couple.dto.UpdateDdayRequest;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.entity.InviteCode;
import com.dool.domain.couple.event.CoupleConnectedEvent;
import com.dool.domain.couple.event.StartDateChangedEvent;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.couple.repository.InviteCodeRepository;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CoupleService {

    private static final int MAX_GENERATE_TRIES = 10;

    private final CoupleRepository coupleRepository;
    private final InviteCodeRepository inviteCodeRepository;
    private final UserRepository userRepository;
    private final InviteCodeGenerator inviteCodeGenerator;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /** 내 초대 코드. 아직 쓸 수 있는 코드가 있으면 그대로 주고, 없으면 새로 만든다 */
    @Transactional
    public InviteCodeResponse getOrIssueMyCode(Long userId) {
        LocalDateTime now = LocalDateTime.now(clock);
        if (coupleRepository.existsByMember(userId)) {
            throw new BusinessException(ErrorCode.ALREADY_COUPLED);
        }
        InviteCode code = inviteCodeRepository
                .findFirstByUserIdAndUsedAtIsNullAndExpiresAtAfterOrderByIdDesc(userId, now)
                .orElseGet(() -> inviteCodeRepository.save(
                        InviteCode.issue(newUniqueCode(), findUser(userId), now)));
        return InviteCodeResponse.of(code, now);
    }

    /**
     * 상대 코드로 연결한다. 커플 생성, 사귄 날 옮기기, 두 사람의 짝꿍 탈퇴 표시 지우기, 코드 사용 처리,
     * 연결 이벤트(펫 알 지급)를 한 트랜잭션으로 처리한다.
     */
    @Transactional
    public CoupleStatusResponse connect(Long userId, String rawCode) {
        LocalDateTime now = LocalDateTime.now(clock);
        if (coupleRepository.existsByMember(userId)) {
            throw new BusinessException(ErrorCode.ALREADY_COUPLED);
        }
        String code = rawCode.trim().toUpperCase(Locale.ROOT);
        InviteCode inviteCode = inviteCodeRepository.findByCodeForUpdate(code)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVITE_CODE_NOT_FOUND));
        if (inviteCode.isUsed()) {
            throw new BusinessException(ErrorCode.INVITE_CODE_ALREADY_USED);
        }
        if (inviteCode.isExpired(now)) {
            throw new BusinessException(ErrorCode.INVITE_CODE_EXPIRED);
        }
        if (inviteCode.isOwnedBy(userId)) {
            throw new BusinessException(ErrorCode.CANNOT_CONNECT_SELF);
        }
        User owner = inviteCode.getUser();
        if (coupleRepository.existsByMember(owner.getId())) {
            throw new BusinessException(ErrorCode.PARTNER_ALREADY_COUPLED);
        }

        User joiner = findUser(userId);
        Couple couple = coupleRepository.save(Couple.connect(owner, joiner, now));
        owner.changePartnerLeft(false);
        joiner.changePartnerLeft(false);
        inviteCode.markUsed(now);
        eventPublisher.publishEvent(
                new CoupleConnectedEvent(couple.getId(), owner.getId(), userId));
        return CoupleStatusResponse.of(couple, userId);
    }

    /** 내 커플 상태. 연결 대기 화면이 일정 간격으로 부른다 */
    public CoupleStatusResponse getMyStatus(Long userId) {
        return coupleRepository.findByMember(userId)
                .map(couple -> CoupleStatusResponse.of(couple, userId))
                .orElseGet(CoupleStatusResponse::notConnected);
    }

    /**
     * 사귄 날과 디데이 이름을 고친다. 보낸 것만 바꾸고, 두 사람 중 누구나 할 수 있다.
     * 사귄 날은 오늘(한국 시간)보다 뒤인 날짜를 막고, 바뀌면 {@link StartDateChangedEvent}로 알려서
     * 상대 알림(Epic 7)이 받을 수 있게 한다.
     */
    @Transactional
    public DdayResponse updateDday(Long userId, UpdateDdayRequest request) {
        if (request.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        LocalDate today = LocalDate.now(clock);
        LocalDate startDate = request.startDate();
        if (startDate != null && startDate.isAfter(today)) {
            throw new BusinessException(ErrorCode.START_DATE_IN_FUTURE);
        }
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        if (request.ddayTitle() != null) {
            couple.changeDdayTitle(request.ddayTitle());
        }
        if (startDate != null) {
            couple.changeStartDate(startDate);
            eventPublisher.publishEvent(new StartDateChangedEvent(
                    couple.getId(), userId, couple.partnerOf(userId).getId(), startDate));
        }
        return DdayResponse.of(couple, today);
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }

    private String newUniqueCode() {
        for (int i = 0; i < MAX_GENERATE_TRIES; i++) {
            String code = inviteCodeGenerator.generate();
            if (!inviteCodeRepository.existsByCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("초대 코드를 만들지 못했다");
    }
}
