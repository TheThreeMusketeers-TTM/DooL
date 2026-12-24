package com.dool.domain.home.service;

import com.dool.domain.character.dto.CharacterResponse;
import com.dool.domain.character.service.CharacterService;
import com.dool.domain.couple.dto.DdayResponse;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.decor.service.RoomService;
import com.dool.domain.home.dto.HomeResponse;
import com.dool.domain.home.dto.HomeResponse.Person;
import com.dool.domain.letter.repository.LetterRepository;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.pet.service.PetService;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
// 펫이 아직 없는 커플은 조회하면서 알을 만들 수 있어서 읽기 전용으로 두지 않는다
@Transactional
public class HomeService {

    private final CoupleRepository coupleRepository;
    private final CharacterService characterService;
    private final PetService petService;
    private final RoomService roomService;
    private final LetterRepository letterRepository;
    private final NotificationRepository notificationRepository;
    private final Clock clock;

    public HomeResponse getHome(Long userId) {
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        User partner = couple.partnerOf(userId);
        User me = couple.partnerOf(partner.getId());
        Map<Long, CharacterResponse> looks = characterService.looksOf(List.of(me, partner));

        return new HomeResponse(
                DdayResponse.of(couple, LocalDate.now(clock)),
                new Person(me.getId(), me.getNickname(), looks.get(me.getId())),
                new Person(partner.getId(), partner.getNickname(), looks.get(partner.getId())),
                couple.getCoins(),
                notificationRepository.countByUserIdAndReadAtIsNullAndCreatedAtLessThanEqual(userId, LocalDateTime.now(clock)),
                letterRepository.countByReceiverIdAndReadAtIsNullAndDeliverAtLessThanEqual(userId, LocalDateTime.now(clock)),
                petService.petOf(couple, userId),
                roomService.roomOf(couple));
    }
}
