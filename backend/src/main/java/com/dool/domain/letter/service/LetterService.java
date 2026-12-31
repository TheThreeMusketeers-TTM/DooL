package com.dool.domain.letter.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.letter.dto.LetterRequest;
import com.dool.domain.letter.dto.LetterResponse;
import com.dool.domain.letter.dto.MailboxResponse;
import com.dool.domain.letter.dto.SentLetterResponse;
import com.dool.domain.letter.entity.Letter;
import com.dool.domain.letter.repository.LetterRepository;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.service.NotificationService;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.repository.CoupleConsumableRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LetterService {

    private final LetterRepository letterRepository;
    private final CoupleRepository coupleRepository;
    private final ItemRepository itemRepository;
    private final CoupleItemRepository coupleItemRepository;
    private final CoupleConsumableRepository consumableRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    /** 날짜를 정한 편지는 그날 0시에 도착한다 */
    @Transactional
    public SentLetterResponse send(Long userId, LetterRequest request) {
        String title = trimmed(request.title());
        String content = trimmed(request.content());
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate deliverOn = request.deliverOn();
        if (title.isEmpty() || title.length() > Letter.TITLE_MAX
                || content.isEmpty() || content.length() > Letter.CONTENT_MAX
                || (deliverOn != null && !deliverOn.isAfter(now.toLocalDate()))) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Couple couple = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
        User partner = couple.partnerOf(userId);
        User me = couple.partnerOf(partner.getId());
        Letter letter = letterRepository.save(Letter.of(me, partner, title, content, paperOf(couple, request.paper()),
                deliverOn == null ? now : deliverOn.atStartOfDay(), now));
        String sender = me.getNickname() == null ? "상대" : me.getNickname() + "님";
        notificationService.send(partner, NotificationType.LETTER, sender + "의 편지가 도착했어요", letter.getId(),
                letter.getDeliverAt());
        return new SentLetterResponse(letter.getId(), letter.getDeliverAt());
    }

    public MailboxResponse getMailbox(Long userId) {
        LocalDateTime now = LocalDateTime.now(clock);
        List<LetterResponse> unread = new ArrayList<>();
        List<MailboxResponse.Coming> coming = new ArrayList<>();
        List<LetterResponse> read = new ArrayList<>();
        for (Letter letter : letterRepository.findByReceiverIdOrderByDeliverAtDescIdDesc(userId)) {
            if (letter.getDeliverAt().isAfter(now)) {
                LocalDate deliverOn = letter.getDeliverAt().toLocalDate();
                // 곧 도착하는 것부터 보여준다
                coming.add(0, new MailboxResponse.Coming(letter.getId(), letter.getSender().getNickname(), deliverOn,
                        ChronoUnit.DAYS.between(now.toLocalDate(), deliverOn)));
            } else {
                (letter.getReadAt() == null ? unread : read).add(LetterResponse.of(letter));
            }
        }
        return new MailboxResponse(unread, coming, read);
    }

    /** 편지를 열고 읽음으로 바꾼다. 아직 도착하지 않았거나 내게 온 편지가 아니면 없는 것으로 본다 */
    @Transactional
    public LetterResponse read(Long userId, Long letterId) {
        LocalDateTime now = LocalDateTime.now(clock);
        Letter letter = letterRepository.findByIdAndReceiverIdAndDeliverAtLessThanEqual(letterId, userId, now)
                .orElseThrow(() -> new BusinessException(ErrorCode.LETTER_NOT_FOUND));
        letter.read(now);
        return LetterResponse.of(letter);
    }

    private static String trimmed(String text) {
        return text == null ? "" : text.trim();
    }

    private Item paperOf(Couple couple, String code) {
        if (code == null) {
            return null;
        }
        Item paper = itemRepository.findByCode(code)
                .filter(item -> item.getCategory() == ItemCategory.LETTER)
                .orElseThrow(() -> new BusinessException(ErrorCode.ITEM_NOT_FOUND));
        if (!paper.isBasic() && !coupleItemRepository.findItemIdsByCoupleId(couple.getId()).contains(paper.getId())) {
            useOneTime(couple, code);
        }
        return paper;
    }

    /** 영구 소장이 아니면 일회용 한 장을 쓴다. 편지를 못 보내면 함께 되돌아간다 */
    private void useOneTime(Couple couple, String code) {
        boolean used = itemRepository.findByCode(code + Item.ONE_TIME_SUFFIX)
                .map(once -> consumableRepository.useOne(couple.getId(), once.getId()) == 1)
                .orElse(false);
        if (!used) {
            throw new BusinessException(ErrorCode.ITEM_NOT_AVAILABLE);
        }
    }
}
