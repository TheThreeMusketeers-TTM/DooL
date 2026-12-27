package com.dool.domain.mypage.dto;

import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import java.time.LocalDate;

/**
 * 마이페이지 상단 프로필 · 커플 · 구독 · 1년 서재 요약 응답 (DL-84).
 */
public record MypageSummaryResponse(
        MyProfile me,
        PartnerProfile partner,
        CoupleSummary couple,
        SubscriptionSummary subscription,
        LibrarySummary librarySummary) {

    public record MyProfile(
            Long id,
            String nickname,
            String email,
            Provider provider,
            Gender gender) {
    }

    public record PartnerProfile(
            Long id,
            String nickname) {
    }

    public record CoupleSummary(
            Long id,
            LocalDate startedOn,
            String ddayTitle,
            Long ddayCount,
            int coins) {
    }

    public record SubscriptionSummary(
            String plan,
            String label,
            boolean isPro) {

        public static SubscriptionSummary free() {
            return new SubscriptionSummary("FREE", "무료 플랜", false);
        }
    }

    public record LibrarySummary(
            int qnaBookCount,
            int completedQnaCount,
            int currentYear,
            PetSpecies petKind,
            String petName,
            int petLevel,
            int petReachedStages,
            int petTotalStages) {
    }
}
