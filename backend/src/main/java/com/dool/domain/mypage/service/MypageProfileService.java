package com.dool.domain.mypage.service;

import com.dool.domain.couple.dto.DdayResponse;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.dto.MypageSummaryResponse;
import com.dool.domain.mypage.dto.MypageSummaryResponse.CoupleSummary;
import com.dool.domain.mypage.dto.MypageSummaryResponse.LibrarySummary;
import com.dool.domain.mypage.dto.MypageSummaryResponse.MyProfile;
import com.dool.domain.mypage.dto.MypageSummaryResponse.PartnerProfile;
import com.dool.domain.mypage.dto.MypageSummaryResponse.SubscriptionSummary;
import com.dool.domain.mypage.repository.QnaBookCoverRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.pet.service.PetGrowth;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 마이페이지 요약 조회 및 내 프로필 관리 서비스 (DL-84).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MypageProfileService {

    private static final int COUPLE_SIZE = 2;

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final AnswerRepository answerRepository;
    private final QnaBookCoverRepository qnaBookCoverRepository;
    private final PetRepository petRepository;
    private final Clock clock;

    public MypageSummaryResponse getSummary(Long userId) {
        Couple couple = findCouple(userId);
        User partner = couple.partnerOf(userId);
        User me = couple.partnerOf(partner.getId());
        LocalDate today = LocalDate.now(clock);

        DdayResponse dday = DdayResponse.of(couple, today);
        List<CoupleQuestion> questions = coupleQuestionRepository.findByCoupleIdOrderByNoDesc(couple.getId());
        Map<Long, List<Answer>> answersByQuestion = answerRepository.findByCoupleId(couple.getId()).stream()
                .collect(Collectors.groupingBy(a -> a.getCoupleQuestion().getId()));

        Set<Integer> years = new HashSet<>();
        int completedQnaCount = 0;
        for (CoupleQuestion cq : questions) {
            List<Answer> answers = answersByQuestion.getOrDefault(cq.getId(), List.of());
            if (!answers.isEmpty()) {
                years.add(cq.getDate().getYear());
            }
            if (answers.size() >= COUPLE_SIZE) {
                completedQnaCount++;
            }
        }
        qnaBookCoverRepository.findByCoupleIdOrderByBookYearDesc(couple.getId())
                .forEach(cover -> years.add(cover.getBookYear()));

        int currentYear = years.stream().max(Integer::compareTo).orElse(today.getYear());
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElse(null);

        return new MypageSummaryResponse(
                new MyProfile(me.getId(), me.getNickname(), me.getEmail(), me.getProvider(), me.getGender()),
                new PartnerProfile(partner.getId(), partner.getNickname()),
                new CoupleSummary(couple.getId(), dday.startDate(), dday.ddayTitle(), dday.dday(), couple.getCoins()),
                SubscriptionSummary.free(),
                new LibrarySummary(
                        years.size(),
                        completedQnaCount,
                        currentYear,
                        pet != null ? pet.getSpecies() : null,
                        pet != null ? pet.getName() : null,
                        pet != null ? pet.getLevel() : 0,
                        pet != null ? pet.getLevel() : 0,
                        PetGrowth.MAX_LEVEL));
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }
}
