package com.dool.domain.mypage.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.dto.ChangePasswordRequest;
import com.dool.domain.mypage.dto.VerifyPasswordRequest;
import com.dool.domain.mypage.dto.WithdrawAccountRequest;
import com.dool.domain.mypage.dto.WithdrawAccountResponse;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.persistence.EntityManager;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 커플 연결 해제 및 회원 탈퇴 서비스 (DL-84, 5-3-5).
 * 정책: 누른 사람만 즉시 탈퇴되며 커플 공동 데이터는 모두 삭제되고,
 *       상대방 계정은 유지된 채 커플 미연결 상태(초대 코드 대기)로 전환된다.
 */
@Service
@RequiredArgsConstructor
public class MypageAccountService {

    public static final String CONFIRM_PHRASE = "탈퇴합니다";

    /**
     * 영문 1자 이상 + 숫자 1자 이상, 8~64자. 공백과 한글은 받지 않는다 (EmailAuthService / PasswordRule과 동일 규칙).
     */
    private static final Pattern PASSWORD_RULE =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)[\\x21-\\x7E]{8,64}$");

    private final UserRepository userRepository;
    private final CoupleRepository coupleRepository;
    private final PasswordEncoder passwordEncoder;
    private final EntityManager entityManager;

    /**
     * 이메일 가입 회원의 현재 비밀번호가 맞는지 확인한다 (DL-120 1단계 확인).
     */
    @Transactional(readOnly = true)
    public void verifyCurrentPassword(Long userId, VerifyPasswordRequest request) {
        verifyEmailUserPassword(userId, request.currentPassword());
    }

    /**
     * 이메일 가입 회원의 비밀번호를 변경한다 (DL-120 2단계 변경).
     * 소셜 로그인 계정은 차단하고, 현재 비밀번호 일치 · 새 비밀번호 규칙 · 기존 비밀번호와 다름을 검증한다.
     */
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = verifyEmailUserPassword(userId, request.currentPassword());
        if (!PASSWORD_RULE.matcher(request.newPassword()).matches()) {
            throw new BusinessException(ErrorCode.INVALID_PASSWORD_FORMAT);
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPassword())) {
            throw new BusinessException(ErrorCode.SAME_AS_CURRENT_PASSWORD);
        }
        user.changePassword(passwordEncoder.encode(request.newPassword()));
    }

    private User verifyEmailUserPassword(Long userId, String currentPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        if (user.getProvider() != Provider.EMAIL || user.getPassword() == null) {
            throw new BusinessException(ErrorCode.PASSWORD_CHANGE_NOT_SUPPORTED);
        }
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new BusinessException(ErrorCode.INVALID_CURRENT_PASSWORD);
        }
        return user;
    }

    @Transactional
    public WithdrawAccountResponse withdraw(Long userId, WithdrawAccountRequest request) {
        String confirm = request.confirmText() == null ? "" : request.confirmText().trim();
        if (!CONFIRM_PHRASE.equals(confirm)) {
            throw new BusinessException(ErrorCode.INVALID_WITHDRAW_CONFIRM);
        }

        userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        Couple couple = coupleRepository.findByMember(userId).orElse(null);
        boolean coupleUnlinked = false;
        boolean partnerRetained = false;

        if (couple != null) {
            User partner = couple.partnerOf(userId);
            partner.changeStartDate(null);
            entityManager.flush();

            deleteCoupleData(couple.getId());
            coupleUnlinked = true;
            partnerRetained = true;
        } else {
            entityManager.flush();
        }

        deleteUserOwnedData(userId);
        entityManager.createQuery("delete from User u where u.id = :userId")
                .setParameter("userId", userId)
                .executeUpdate();
        entityManager.clear();

        return new WithdrawAccountResponse(userId, coupleUnlinked, partnerRetained);
    }

    /** FK 제약 순서(자식 → 부모)에 맞춰 커플 공동 데이터를 모두 삭제한다 */
    private void deleteCoupleData(Long coupleId) {
        // 1. 여행 지도 (대표 사진 → 여행 사진 → 여행 기록)
        deleteByCouple("delete from TravelRegionCover c where c.couple.id = :coupleId", coupleId);
        deleteByCouple(
                "delete from TravelPhoto p where p.travelLog.id in (select l.id from TravelLog l where l.couple.id = :coupleId)",
                coupleId);
        deleteByCouple("delete from TravelLog l where l.couple.id = :coupleId", coupleId);

        // 2. 1년 서재 & 1일 1문답 (표지, 댓글 → 답변, 콕찌르기 → 커플 질문)
        deleteByCouple("delete from QnaBookCover c where c.couple.id = :coupleId", coupleId);
        deleteByCouple(
                "delete from Reply r where r.answer.id in (select a.id from Answer a where a.coupleQuestion.couple.id = :coupleId)",
                coupleId);
        deleteByCouple(
                "delete from Poke p where p.coupleQuestion.id in (select q.id from CoupleQuestion q where q.couple.id = :coupleId)",
                coupleId);
        deleteByCouple(
                "delete from Answer a where a.coupleQuestion.id in (select q.id from CoupleQuestion q where q.couple.id = :coupleId)",
                coupleId);
        deleteByCouple("delete from CoupleQuestion q where q.couple.id = :coupleId", coupleId);

        // 3. 펫 (성장 기록, 돌봄 로그 → 펫)
        deleteByCouple(
                "delete from PetGrowthRecord g where g.pet.id in (select p.id from Pet p where p.couple.id = :coupleId)",
                coupleId);
        deleteByCouple(
                "delete from PetLog l where l.pet.id in (select p.id from Pet p where p.couple.id = :coupleId)",
                coupleId);
        deleteByCouple("delete from Pet p where p.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from PastPet p where p.couple.id = :coupleId", coupleId);

        // 4. 방 꾸미기 (가구 → 방)
        deleteByCouple(
                "delete from RoomFurniture f where f.room.id in (select r.id from Room r where r.couple.id = :coupleId)",
                coupleId);
        deleteByCouple("delete from Room r where r.couple.id = :coupleId", coupleId);

        // 5. 공유 캘린더 · 타임랩스 · 상점 · 공부 내기
        deleteByCouple("delete from CalendarEvent e where e.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from Clip c where c.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from CoinLog c where c.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from CoupleItem i where i.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from CoupleConsumable c where c.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from StudyBet b where b.couple.id = :coupleId", coupleId);
        deleteByCouple("delete from MissionCompletion m where m.couple.id = :coupleId", coupleId);

        // 6. 커플 본체
        deleteByCouple("delete from Couple c where c.id = :coupleId", coupleId);
    }

    /** 탈퇴하는 회원 본인에게 귀속된 데이터를 삭제한다 (상대방 계정 데이터는 보존) */
    private void deleteUserOwnedData(Long userId) {
        // 상대에게 남는 편지 알림은 편지보다 먼저 지운다
        deleteByUser("delete from Notification n where n.type = com.dool.domain.notification.entity.NotificationType.LETTER "
                + "and n.targetId in (select l.id from Letter l where l.sender.id = :userId)", userId);
        deleteByUser("delete from Letter l where l.sender.id = :userId or l.receiver.id = :userId", userId);
        deleteByUser("delete from Poke p where p.sender.id = :userId or p.receiver.id = :userId", userId);
        deleteByUser("delete from Reply r where r.user.id = :userId", userId);
        deleteByUser("delete from Answer a where a.user.id = :userId", userId);
        deleteByUser("delete from PetLog l where l.user.id = :userId", userId);
        deleteByUser("delete from StudySession s where s.user.id = :userId", userId);
        deleteByUser("delete from StudyTodo t where t.user.id = :userId", userId);
        deleteByUser("delete from InviteCode c where c.user.id = :userId", userId);
        deleteByUser("delete from UserEquip e where e.user.id = :userId", userId);
        deleteByUser("delete from Notification n where n.user.id = :userId", userId);
        deleteByUser("delete from NotificationSetting s where s.userId = :userId", userId);
        deleteByUser("delete from NotificationTypeSetting s where s.userId = :userId", userId);
        deleteByUser("delete from PushToken t where t.userId = :userId", userId);
    }

    private void deleteByCouple(String jpql, Long coupleId) {
        entityManager.createQuery(jpql)
                .setParameter("coupleId", coupleId)
                .executeUpdate();
    }

    private void deleteByUser(String jpql, Long userId) {
        entityManager.createQuery(jpql)
                .setParameter("userId", userId)
                .executeUpdate();
    }
}
