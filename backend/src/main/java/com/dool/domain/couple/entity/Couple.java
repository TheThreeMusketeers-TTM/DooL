package com.dool.domain.couple.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 커플. user1은 초대 코드를 만든 사람, user2는 코드를 입력한 사람이다.
 * 성별은 따지지 않는다. 한 사람은 커플 하나에만 들어갈 수 있다.
 */
@Entity
@Table(name = "couples")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Couple {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user1_id", nullable = false, unique = true)
    private User user1;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user2_id", nullable = false, unique = true)
    private User user2;

    /** 사귄 날. 비어 있을 수 있다. 연결 후 수정은 디데이 수정 API(DL-11) 담당 */
    private LocalDate startDate;

    /** 디데이 이름. 비어 있으면 앱이 "내 이름 ♥ 상대 이름"을 보여준다. 최대 20자 */
    @Column(length = 20)
    private String ddayTitle;

    /** 커플이 같이 쓰는 코인. 미션과 충전으로만 생기고 상점에서 쓴다 */
    @Column(nullable = false)
    private int coins;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private Couple(User user1, User user2, LocalDate startDate, LocalDateTime now) {
        this.user1 = user1;
        this.user2 = user2;
        this.startDate = startDate;
        this.coins = 0;
        this.createdAt = now;
    }

    /**
     * 코드를 만든 사람(owner)과 입력한 사람(joiner)을 커플로 만든다.
     * 사귄 날은 코드를 만든 사람 것을 먼저 쓰고, 없으면 입력한 사람 것을 쓴다.
     */
    public static Couple connect(User owner, User joiner, LocalDateTime now) {
        LocalDate startDate = owner.getStartDate() != null ? owner.getStartDate() : joiner.getStartDate();
        return new Couple(owner, joiner, startDate, now);
    }

    /** 사귄 날을 바꾼다. 오늘보다 뒤인 날짜인지는 서비스에서 먼저 검사한다 */
    public void changeStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    /** 디데이 이름을 바꾼다. 공백뿐이면 지워서 기본 이름으로 돌아간다 */
    public void changeDdayTitle(String title) {
        String trimmed = title == null ? "" : title.trim();
        this.ddayTitle = trimmed.isEmpty() ? null : trimmed;
    }

    public void addCoins(int amount) {
        coins += amount;
    }

    /** 코인이 모자란지는 서비스에서 먼저 검사한다 */
    public void spendCoins(int amount) {
        coins -= amount;
    }

    /** 나와 짝인 사람 */
    public User partnerOf(Long userId) {
        return user1.getId().equals(userId) ? user2 : user1;
    }
}
