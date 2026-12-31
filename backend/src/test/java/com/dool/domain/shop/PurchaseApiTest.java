package com.dool.domain.shop;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.shop.entity.CoinLog;
import com.dool.domain.shop.entity.CoinLogReason;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
class PurchaseApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private CoupleItemRepository coupleItemRepository;

    @Autowired
    private CoinLogRepository coinLogRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        couple = connect(minji, junho);
    }

    // ---------- 아이템 구매 ----------

    @Test
    void 사면_코인이_줄고_아이템을_갖는다() throws Exception {
        couple.addCoins(500);

        purchase(minji, "dress-sky")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("dress-sky"))
                .andExpect(jsonPath("$.coins").value(220))
                .andExpect(jsonPath("$.snacks").value(0));
        assertThat(couple.getCoins()).isEqualTo(220);
        assertThat(coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), item("dress-sky").getId())).isTrue();
    }

    @Test
    void 산_아이템은_두_사람_모두_가진_것으로_나온다() throws Exception {
        couple.addCoins(500);
        purchase(minji, "dress-sky").andExpect(status().isOk());

        for (User user : List.of(minji, junho)) {
            mockMvc.perform(get("/api/shop/items").header("Authorization", bearer(user)))
                    .andExpect(jsonPath("$[?(@.code=='dress-sky')].owned").value(true))
                    .andExpect(jsonPath("$[?(@.code=='dress-sky')].soldCount").value(1));
        }
    }

    @Test
    void 코인은_두_사람이_같이_쓴다() throws Exception {
        couple.addCoins(500);

        purchase(minji, "dress-sky").andExpect(jsonPath("$.coins").value(220));
        purchase(junho, "shoes-sneakers").andExpect(jsonPath("$.coins").value(60));
    }

    @Test
    void 코인이_딱_맞으면_살_수_있다() throws Exception {
        couple.addCoins(280);

        purchase(minji, "dress-sky").andExpect(status().isOk()).andExpect(jsonPath("$.coins").value(0));
    }

    @Test
    void 코인이_모자라면_못_산다() throws Exception {
        couple.addCoins(279);

        purchase(minji, "dress-sky")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOT_ENOUGH_COINS"));
        assertThat(couple.getCoins()).isEqualTo(279);
        assertThat(coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), item("dress-sky").getId())).isFalse();
        assertThat(logsOf(couple)).isEmpty();
    }

    @Test
    void 이미_가진_아이템은_다시_못_산다() throws Exception {
        couple.addCoins(1000);
        purchase(minji, "dress-sky").andExpect(status().isOk());

        purchase(junho, "dress-sky")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_ALREADY_OWNED"));
        assertThat(couple.getCoins()).isEqualTo(720);
        assertThat(logsOf(couple)).hasSize(1);
    }

    @Test
    void 기본_아이템은_이미_가진_것이라_살_수_없다() throws Exception {
        couple.addCoins(100);

        purchase(minji, "hair-bob")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_ALREADY_OWNED"));
        assertThat(couple.getCoins()).isEqualTo(100);
    }

    @Test
    void 없는_아이템은_살_수_없다() throws Exception {
        purchase(minji, "nothing")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_FOUND"));
    }

    @Test
    void 판매를_멈췄거나_판매_시작_전인_아이템은_살_수_없다() throws Exception {
        couple.addCoins(1000);
        ReflectionTestUtils.setField(item("dress-sky"), "onSale", false);
        ReflectionTestUtils.setField(item("shoes-sneakers"), "saleStartDate", LocalDate.now(SEOUL).plusDays(1));

        purchase(minji, "dress-sky")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_ON_SALE"));
        purchase(minji, "shoes-sneakers")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_ON_SALE"));
        assertThat(couple.getCoins()).isEqualTo(1000);
    }

    // ---------- 간식 구매 ----------

    @Test
    void 간식을_사면_커플_간식_수가_늘고_보유로는_남지_않는다() throws Exception {
        couple.addCoins(500);

        purchase(minji, "snack-5")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.coins").value(370))
                .andExpect(jsonPath("$.snacks").value(5));
        mockMvc.perform(get("/api/pets/me").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.snacks").value(5));
        assertThat(coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), item("snack-5").getId())).isFalse();
    }

    @Test
    void 간식은_여러_번_살_수_있다() throws Exception {
        couple.addCoins(500);

        purchase(minji, "snack-5").andExpect(jsonPath("$.snacks").value(5));
        purchase(junho, "snack-5").andExpect(jsonPath("$.snacks").value(10)).andExpect(jsonPath("$.coins").value(240));
        purchase(minji, "snack-1").andExpect(jsonPath("$.snacks").value(11));
    }

    @Test
    void 코인이_모자라면_간식도_늘지_않는다() throws Exception {
        couple.addCoins(29);

        purchase(minji, "snack-1").andExpect(status().isConflict());
        mockMvc.perform(get("/api/pets/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.snacks").value(0));
    }

    @Test
    void 아이템을_사도_이미_있는_간식_수를_알려_준다() throws Exception {
        couple.addCoins(1000);
        purchase(minji, "snack-12").andExpect(jsonPath("$.snacks").value(12));

        purchase(minji, "dress-sky").andExpect(jsonPath("$.snacks").value(12));
    }

    // ---------- 한 번에 사기 ----------

    @Test
    void 아이템_여러_개와_간식_여러_개를_한_번에_산다() throws Exception {
        couple.addCoins(1000);

        cart(minji, line("dress-sky", 1), line("shoes-sneakers", 1), line("snack-5", 3))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codes.length()").value(3))
                .andExpect(jsonPath("$.total").value(830))
                .andExpect(jsonPath("$.coins").value(170))
                .andExpect(jsonPath("$.snacks").value(15));

        assertThat(coupleItemRepository.existsByCoupleIdAndItemId(couple.getId(), item("dress-sky").getId())).isTrue();
        assertThat(logsOf(couple)).extracting(CoinLog::getAmount).containsExactly(-280, -160, -390);
        assertThat(logsOf(couple)).extracting(CoinLog::getBalance).containsExactly(720, 560, 170);
    }

    @Test
    void 합계가_모자라면_하나도_사지_않는다() throws Exception {
        couple.addCoins(439);

        cart(minji, line("dress-sky", 1), line("shoes-sneakers", 1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOT_ENOUGH_COINS"));

        assertNothingBought(439);
    }

    @Test
    void 이미_가진_것이_섞여_있으면_전부_취소한다() throws Exception {
        couple.addCoins(1000);

        cart(minji, line("dress-sky", 1), line("hair-bob", 1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_ALREADY_OWNED"));

        assertNothingBought(1000);
    }

    @Test
    void 간식이_아닌_상품은_하나만_살_수_있다() throws Exception {
        couple.addCoins(1000);

        cart(minji, line("dress-sky", 2)).andExpect(status().isBadRequest());

        assertNothingBought(1000);
    }

    @Test
    void 빈_장바구니와_겹친_상품과_이상한_개수는_거절한다() throws Exception {
        couple.addCoins(1000);

        cart(minji).andExpect(status().isBadRequest());
        cart(minji, line("snack-1", 1), line("snack-1", 1)).andExpect(status().isBadRequest());
        cart(minji, line("snack-1", 0)).andExpect(status().isBadRequest());
        cart(minji, line("snack-1", 100)).andExpect(status().isBadRequest());

        assertNothingBought(1000);
    }

    // ---------- 일회용 편지지 ----------

    @Test
    void 일회용_편지지는_살_때마다_남은_수가_늘고_보유로는_남지_않는다() throws Exception {
        couple.addCoins(500);

        cart(minji, line("letter-heart-once", 3)).andExpect(status().isOk()).andExpect(jsonPath("$.coins").value(440));
        cart(junho, line("letter-heart-once", 2)).andExpect(status().isOk());

        assertOneTimeLeft("letter-heart-once", 5);
        assertThat(coupleItemRepository.findItemIdsByCoupleId(couple.getId())).isEmpty();
    }

    @Test
    void 일회용_편지지는_보낼_때_한_장씩_줄고_없으면_못_보낸다() throws Exception {
        couple.addCoins(100);
        cart(minji, line("letter-heart-once", 1)).andExpect(status().isOk());

        sendLetter(junho, "letter-heart").andExpect(status().isCreated());
        assertOneTimeLeft("letter-heart-once", 0);
        sendLetter(minji, "letter-heart")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
    }

    @Test
    void 영구_소장한_편지지는_일회용이_줄지_않고_일회용을_더_살_수_없다() throws Exception {
        couple.addCoins(500);
        cart(minji, line("letter-heart-once", 2)).andExpect(status().isOk());
        purchase(minji, "letter-heart").andExpect(status().isOk());

        sendLetter(minji, "letter-heart").andExpect(status().isCreated());
        assertOneTimeLeft("letter-heart-once", 2);
        cart(minji, line("letter-heart-once", 1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_ALREADY_OWNED"));
    }

    // ---------- 코인 내역 ----------

    @Test
    void 살_때마다_코인_내역이_남는다() throws Exception {
        couple.addCoins(500);
        purchase(minji, "dress-sky").andExpect(status().isOk());
        purchase(junho, "snack-1").andExpect(status().isOk());

        List<CoinLog> logs = logsOf(couple);
        assertThat(logs).hasSize(2);
        CoinLog first = logs.get(0);
        assertThat(first.getReason()).isEqualTo(CoinLogReason.PURCHASE);
        assertThat(first.getAmount()).isEqualTo(-280);
        assertThat(first.getBalance()).isEqualTo(220);
        assertThat(first.getUser().getId()).isEqualTo(minji.getId());
        assertThat(first.getItem().getCode()).isEqualTo("dress-sky");
        assertThat(logs.get(1).getAmount()).isEqualTo(-30);
        assertThat(logs.get(1).getBalance()).isEqualTo(190);
        assertThat(logs.get(1).getUser().getId()).isEqualTo(junho.getId());
    }

    @Test
    void 홈에_남은_코인이_나온다() throws Exception {
        couple.addCoins(500);
        purchase(minji, "dress-sky").andExpect(status().isOk());

        mockMvc.perform(get("/api/home").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.coins").value(220));
    }

    // ---------- 권한 ----------

    @Test
    void 커플이_아니면_살_수_없다() throws Exception {
        purchase(newUser(), "dress-sky")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰_없이는_살_수_없다() throws Exception {
        mockMvc.perform(post("/api/shop/items/dress-sky/purchase")).andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "purchase-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private Item item(String code) {
        return itemRepository.findByCode(code).orElseThrow();
    }

    private List<CoinLog> logsOf(Couple target) {
        return coinLogRepository.findAll().stream()
                .filter(l -> l.getCouple().getId().equals(target.getId()))
                .toList();
    }

    private ResultActions purchase(User user, String code) throws Exception {
        return mockMvc.perform(post("/api/shop/items/" + code + "/purchase").header("Authorization", bearer(user)));
    }

    private void assertOneTimeLeft(String code, int count) throws Exception {
        mockMvc.perform(get("/api/shop/items").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$[?(@.code=='" + code + "')].count").value(count));
    }

    private ResultActions sendLetter(User user, String paper) throws Exception {
        return mockMvc.perform(post("/api/letters")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"안녕\",\"content\":\"잘 자\",\"paper\":\"" + paper + "\"}"));
    }

    private static String line(String code, int quantity) {
        return "{\"code\":\"" + code + "\",\"quantity\":" + quantity + "}";
    }

    private ResultActions cart(User user, String... lines) throws Exception {
        return mockMvc.perform(post("/api/shop/purchase")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[" + String.join(",", lines) + "]}"));
    }

    private void assertNothingBought(int coins) {
        assertThat(couple.getCoins()).isEqualTo(coins);
        assertThat(logsOf(couple)).isEmpty();
        assertThat(coupleItemRepository.findItemIdsByCoupleId(couple.getId())).isEmpty();
    }

    private Couple connect(User owner, User joiner) throws Exception {
        String body = mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(owner)))
                .andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"code\":\"") + 8;
        String code = body.substring(i, body.indexOf('"', i));
        mockMvc.perform(post("/api/couples/connect")
                        .header("Authorization", bearer(joiner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk());
        return coupleRepository.findByMember(owner.getId()).orElseThrow();
    }
}
