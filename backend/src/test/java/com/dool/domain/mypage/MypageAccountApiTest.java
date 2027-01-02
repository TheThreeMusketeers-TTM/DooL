package com.dool.domain.mypage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.calendar.entity.CalendarCategory;
import com.dool.domain.calendar.entity.CalendarEvent;
import com.dool.domain.calendar.repository.CalendarEventRepository;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.entity.PetGrowthRecord;
import com.dool.domain.mypage.entity.QnaBookCover;
import com.dool.domain.mypage.repository.PetGrowthRecordRepository;
import com.dool.domain.mypage.repository.QnaBookCoverRepository;
import com.dool.domain.notification.entity.NotificationSetting;
import com.dool.domain.notification.entity.Notification;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.notification.service.NotificationService;
import com.dool.domain.notification.entity.NotificationTypeSetting;
import com.dool.domain.notification.entity.PushToken;
import com.dool.domain.notification.repository.NotificationSettingRepository;
import com.dool.domain.notification.repository.NotificationTypeSettingRepository;
import com.dool.domain.notification.repository.PushTokenRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetLog;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import com.dool.domain.qna.entity.Reply;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.QuestionRepository;
import com.dool.domain.qna.repository.ReplyRepository;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.entity.TravelRegionCover;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.travel.repository.TravelRegionCoverRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 커플 연결 해제 및 회원 탈퇴 API 테스트 (DL-84) */
@SpringBootTest
@Transactional
class MypageAccountApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 27, 0, 40);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private PetLogRepository petLogRepository;

    @Autowired
    private PetGrowthRecordRepository petGrowthRecordRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private CoupleQuestionRepository coupleQuestionRepository;

    @Autowired
    private AnswerRepository answerRepository;

    @Autowired
    private ReplyRepository replyRepository;

    @Autowired
    private QnaBookCoverRepository qnaBookCoverRepository;

    @Autowired
    private TravelLogRepository travelLogRepository;

    @Autowired
    private TravelRegionCoverRepository travelRegionCoverRepository;

    @Autowired
    private CalendarEventRepository calendarEventRepository;

    @Autowired
    private NotificationSettingRepository notificationSettingRepository;

    @Autowired
    private NotificationTypeSettingRepository notificationTypeSettingRepository;

    @Autowired
    private PushTokenRepository pushTokenRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        given(clock.instant()).willReturn(NOW.atZone(SEOUL).toInstant());
        given(clock.getZone()).willReturn(SEOUL);

        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        minji.changeStartDate(LocalDate.of(2025, 11, 1));
        junho.changeStartDate(LocalDate.of(2025, 11, 1));
        userRepository.flush();
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW.minusDays(100)));
    }

    @Test
    void 확인_문구가_틀리면_400이고_계정과_커플이_유지된다() throws Exception {
        mockMvc.perform(delete("/api/mypage/account")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"confirmText": "탈퇴"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_WITHDRAW_CONFIRM"));

        assertThat(userRepository.findById(minji.getId())).isPresent();
        assertThat(coupleRepository.findById(couple.getId())).isPresent();
    }

    @Test
    void 커플_연결_해제_및_회원_탈퇴_성공_상대방_계정은_미연결_상태로_유지된다() throws Exception {
        // 펫 + 로그 + 성장 기록
        Pet pet = petRepository.save(Pet.egg(couple, PetSpecies.HAM, NOW.minusDays(90)));
        petLogRepository.save(PetLog.of(pet, minji, PetAction.STROKE, 5, NOW.minusDays(80)));
        petGrowthRecordRepository.save(PetGrowthRecord.of(pet, 2, LocalDate.of(2026, 10, 15), null, NOW.minusDays(70)));

        // 문답 + 답변 + 댓글 + 책 표지
        Question q = questionRepository.save(Question.of(9201L, QuestionCategory.MEMORY, QuestionType.TEXT, "함께한 추억"));
        CoupleQuestion cq = coupleQuestionRepository.save(CoupleQuestion.of(couple, q, 1, LocalDate.of(2026, 11, 1)));
        Answer a1 = answerRepository.save(Answer.of(cq, minji, "좋았어", null, NOW.minusDays(30)));
        Answer a2 = answerRepository.save(Answer.of(cq, junho, "나도!", null, NOW.minusDays(30)));
        replyRepository.save(Reply.of(a2, minji, "헤헤", NOW.minusDays(29)));
        qnaBookCoverRepository.save(QnaBookCover.of(couple, 2026, "우리 2026", null, "lavender", "heart", null, NOW));

        // 여행 기록 + 사진 + 대표 사진
        TravelLog log = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.SEOUL, LocalDate.of(2026, 10, 10), null, "한강 산책",
                List.of("/files/images/2026/10/11111111-1111-1111-1111-111111111111.jpg"), NOW));
        travelLogRepository.flush();
        travelRegionCoverRepository.save(TravelRegionCover.of(couple, TravelRegion.SEOUL, log.getPhotos().get(0), NOW));

        // 캘린더 일정
        calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.ANNIVERSARY, null, "기념일", LocalDate.of(2026, 11, 1), null, null, NOW));

        // 탈퇴 회원 알림 설정 및 푸시 토큰
        notificationSettingRepository.save(new NotificationSetting(minji.getId(), true, null, null));
        notificationTypeSettingRepository.save(new NotificationTypeSetting(minji.getId(), NotificationType.LETTER, true));
        pushTokenRepository.save(new PushToken("ExponentPushToken[withdraw-test-minji]", minji.getId()));
        pushTokenRepository.save(new PushToken("ExponentPushToken[withdraw-test-junho]", junho.getId()));

        // 민지 탈퇴 실행
        mockMvc.perform(delete("/api/mypage/account")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"confirmText": "탈퇴합니다"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.withdrawnUserId").value(minji.getId()))
                .andExpect(jsonPath("$.coupleUnlinked").value(true))
                .andExpect(jsonPath("$.partnerRetained").value(true));

        // 민지 계정 및 커플 공동 데이터 모두 삭제됨
        assertThat(userRepository.findById(minji.getId())).isEmpty();
        assertThat(coupleRepository.findById(couple.getId())).isEmpty();
        assertThat(petRepository.findByCoupleId(couple.getId())).isEmpty();
        assertThat(qnaBookCoverRepository.findByCoupleIdOrderByBookYearDesc(couple.getId())).isEmpty();
        assertThat(pushTokenRepository.findByUserId(minji.getId())).isEmpty();

        // 상대방(준호) 계정은 유지되고 미연결 상태(connected=false)로 전환됨
        User remainingJunho = userRepository.findById(junho.getId()).orElseThrow();
        assertThat(remainingJunho.getStartDate()).isNull();
        assertThat(pushTokenRepository.findByUserId(junho.getId())).hasSize(1);

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", bearer(junho)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("준호"))
                .andExpect(jsonPath("$.hasCharacter").value(true))
                .andExpect(jsonPath("$.connected").value(false))
                .andExpect(jsonPath("$.startDate", nullValue()));
    }

    @Test
    void 탈퇴하면_상대에게_예약해_둔_편지_알림도_지워진다() throws Exception {
        mockMvc.perform(post("/api/letters")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "새해", "content": "복 많이 받아", "deliverOn": "2027-01-01"}
                                """))
                .andExpect(status().isCreated());
        notificationService.send(junho, NotificationType.PET, "펫 알림", null);

        mockMvc.perform(delete("/api/mypage/account")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"confirmText": "탈퇴합니다"}
                                """))
                .andExpect(status().isOk());

        assertThat(notificationRepository.findAll())
                .filteredOn(n -> n.getUser().getId().equals(junho.getId()))
                .extracting(Notification::getType)
                .containsExactly(NotificationType.PET);
    }

    private User newUser(String nickname, Gender gender) {
        int n = SEQ.incrementAndGet();
        User u = User.ofEmail("mypage_acct_" + n + "@dool.app", "encoded");
        u.agreeTerms(false, NOW.minusDays(120));
        u.updateCharacter(nickname, gender);
        return userRepository.save(u);
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
