package com.dool.domain.shop;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.shop.entity.CoupleItem;
import com.dool.domain.shop.entity.Item;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.shop.service.ItemSeeder;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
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
class ShopApiTest {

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
    private ItemSeeder itemSeeder;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ObjectMapper objectMapper;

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

    // ---------- 아이템 데이터 ----------

    @Test
    void 서버가_시작하면_CSV의_아이템이_들어_있다() {
        assertThat(itemRepository.count()).isGreaterThanOrEqualTo(40);
        assertThat(itemSeeder.seed()).isZero();
    }

    @Test
    void 없는_아이템만_다시_채운다() {
        Item hairBob = item("hair-bob");
        itemRepository.delete(hairBob);
        itemRepository.flush();

        assertThat(itemSeeder.seed()).isEqualTo(1);
        assertThat(itemRepository.findAllCodes()).contains("hair-bob");
    }

    @Test
    void 가격이_0인_아이템은_기본_아이템이다() {
        assertThat(item("hair-bob").isBasic()).isTrue();
        assertThat(item("room-rug").isBasic()).isTrue();
        assertThat(item("letter-basic").isBasic()).isTrue();
        assertThat(item("dress-sky").isBasic()).isFalse();
        assertThat(item("snack-1").isBasic()).isFalse();
    }

    @Test
    void 간식_탭이_아닌_아이템에는_간식_수를_줄_수_없다() {
        LocalDate day = LocalDate.of(2026, 1, 1);
        assertThatThrownBy(() -> Item.of("x", ItemCategory.ROOM, null, "x", 10, 3, null, day))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Item.of("x", ItemCategory.SNACK, null, "x", 10, 0, null, day))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Item.of("x", ItemCategory.ROOM, null, "x", -1, 0, null, day))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // ---------- 목록 ----------

    @Test
    void 목록에_아이템_정보가_나온다() throws Exception {
        JsonNode dress = find(list(items(minji, "")), "dress-sky");

        assertThat(dress.get("category").asText()).isEqualTo("CHARACTER");
        assertThat(dress.get("subCategory").asText()).isEqualTo("TOP");
        assertThat(dress.get("name").asText()).isEqualTo("민소매 원피스");
        assertThat(dress.get("price").asInt()).isEqualTo(280);
        assertThat(dress.get("spriteKey").asText()).isEqualTo("outfit/DRESS_SKY");
        assertThat(dress.get("snacks").asInt()).isZero();
        assertThat(dress.get("soldCount").asLong()).isZero();
        assertThat(dress.has("isNew")).isTrue();
    }

    @Test
    void 몸마다_그림이_다른_옷은_그림_키가_둘이다() throws Exception {
        JsonNode tee = find(list(items(minji, "")), "outfit-tee");

        assertThat(tee.get("spriteKey").asText()).isEqualTo("outfit/TEE_FEMALE;outfit/TEE_MALE");
    }

    @Test
    void 종류를_고르면_그_종류만_나온다() throws Exception {
        List<JsonNode> snacks = list(items(minji, "?category=SNACK"));

        assertThat(snacks).hasSize(3).allMatch(n -> n.get("category").asText().equals("SNACK"));
        assertThat(snacks).extracting(n -> n.get("snacks").asInt()).containsExactlyInAnyOrder(1, 5, 12);
        assertThat(list(items(minji, "?category=ROOM")))
                .isNotEmpty()
                .allMatch(n -> n.get("category").asText().equals("ROOM"));
    }

    @Test
    void 종류를_안_고르면_전부_나온다() throws Exception {
        assertThat(list(items(minji, ""))).hasSize((int) itemRepository.count());
    }

    @Test
    void 잘못된_종류나_정렬은_입력_오류다() throws Exception {
        mockMvc.perform(get("/api/shop/items?category=NOPE").header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        mockMvc.perform(get("/api/shop/items?sort=NOPE").header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest());
    }

    // ---------- 보유 여부 ----------

    @Test
    void 기본_아이템은_처음부터_가진_것으로_나온다() throws Exception {
        List<JsonNode> all = list(items(minji, ""));

        assertThat(find(all, "hair-bob").get("owned").asBoolean()).isTrue();
        assertThat(find(all, "room-rug").get("owned").asBoolean()).isTrue();
        assertThat(find(all, "letter-basic").get("owned").asBoolean()).isTrue();
        assertThat(find(all, "dress-sky").get("owned").asBoolean()).isFalse();
    }

    @Test
    void 산_아이템은_두_사람_모두_가진_것으로_나온다() throws Exception {
        buy(couple, "dress-sky");

        assertThat(find(list(items(minji, "")), "dress-sky").get("owned").asBoolean()).isTrue();
        assertThat(find(list(items(junho, "")), "dress-sky").get("owned").asBoolean()).isTrue();
    }

    @Test
    void 다른_커플이_산_아이템은_내_것이_아니다() throws Exception {
        Couple other = connect(newUser(), newUser());
        buy(other, "dress-sky");

        JsonNode dress = find(list(items(minji, "")), "dress-sky");
        assertThat(dress.get("owned").asBoolean()).isFalse();
        assertThat(dress.get("soldCount").asLong()).isEqualTo(1);
    }

    @Test
    void 간식은_보유로_치지_않는다() throws Exception {
        assertThat(find(list(items(minji, "")), "snack-1").get("owned").asBoolean()).isFalse();
    }

    // ---------- 새로 나왔어요 ----------

    @Test
    void 판매_시작_후_14일까지_새로_나왔어요다() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        startOn("dress-sky", today);
        startOn("shoes-sneakers", today.minusDays(14));
        startOn("acc-hairpin", today.minusDays(15));

        List<JsonNode> all = list(items(minji, ""));
        assertThat(find(all, "dress-sky").get("isNew").asBoolean()).isTrue();
        assertThat(find(all, "shoes-sneakers").get("isNew").asBoolean()).isTrue();
        assertThat(find(all, "acc-hairpin").get("isNew").asBoolean()).isFalse();
    }

    @Test
    void 판매_시작_전이거나_판매를_멈춘_아이템은_안_나온다() throws Exception {
        startOn("dress-sky", LocalDate.now(SEOUL).plusDays(1));
        ReflectionTestUtils.setField(item("shoes-sneakers"), "onSale", false);

        List<String> codes = codes(list(items(minji, "")));
        assertThat(codes).doesNotContain("dress-sky", "shoes-sneakers").contains("acc-hairpin");
    }

    // ---------- 정렬 ----------

    @Test
    void 기본_정렬은_최신순이다() throws Exception {
        startOn("room-sofa", LocalDate.now(SEOUL));

        List<JsonNode> all = list(items(minji, ""));
        assertThat(all.get(0).get("code").asText()).isEqualTo("room-sofa");
        assertThat(dates(all)).isSortedAccordingTo(java.util.Comparator.reverseOrder());
    }

    @Test
    void 가격순으로_정렬한다() throws Exception {
        List<Integer> cheap = list(items(minji, "?sort=CHEAP")).stream().map(n -> n.get("price").asInt()).toList();
        List<Integer> pricey = list(items(minji, "?sort=PRICEY")).stream().map(n -> n.get("price").asInt()).toList();

        assertThat(cheap).isSorted();
        assertThat(pricey).isSortedAccordingTo(java.util.Comparator.reverseOrder());
        assertThat(cheap.get(0)).isZero();
        assertThat(pricey.get(0)).isEqualTo(500);
    }

    @Test
    void 많이_산_순으로_정렬한다() throws Exception {
        Couple second = connect(newUser(), newUser());
        Couple third = connect(newUser(), newUser());
        buy(couple, "acc-glasses");
        buy(second, "acc-glasses");
        buy(third, "acc-glasses");
        buy(second, "acc-ribbon");
        buy(third, "acc-ribbon");
        buy(third, "pet-scarf");

        List<JsonNode> all = list(items(minji, "?sort=POPULAR&category=CHARACTER"));
        assertThat(all.get(0).get("code").asText()).isEqualTo("acc-glasses");
        assertThat(all.get(0).get("soldCount").asLong()).isEqualTo(3);
        assertThat(all.get(1).get("code").asText()).isEqualTo("acc-ribbon");
        assertThat(all.get(1).get("soldCount").asLong()).isEqualTo(2);
    }

    // ---------- 코인 충전 상품 ----------

    @Test
    void 코인_충전_상품_목록이_나온다() throws Exception {
        mockMvc.perform(get("/api/shop/coin-products").header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].id").value("COIN_100"))
                .andExpect(jsonPath("$[0].coins").value(100))
                .andExpect(jsonPath("$[1].id").value("COIN_500"))
                .andExpect(jsonPath("$[1].bonus").value(50))
                .andExpect(jsonPath("$[1].priceLabel").value("5,900원"));
    }

    // ---------- 권한 ----------

    @Test
    void 커플이_아니면_상점_목록을_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/shop/items").header("Authorization", bearer(newUser())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰_없이는_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/shop/items")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/shop/coin-products")).andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "shop-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private Item item(String code) {
        return itemRepository.findByOnSaleTrue().stream()
                .filter(i -> i.getCode().equals(code))
                .findFirst()
                .orElseThrow();
    }

    private void startOn(String code, LocalDate date) {
        ReflectionTestUtils.setField(item(code), "saleStartDate", date);
    }

    private void buy(Couple buyer, String code) {
        coupleItemRepository.save(CoupleItem.of(buyer, item(code), LocalDateTime.now(SEOUL)));
    }

    private ResultActions items(User user, String query) throws Exception {
        return mockMvc.perform(get("/api/shop/items" + query).header("Authorization", bearer(user)))
                .andExpect(status().isOk());
    }

    private List<JsonNode> list(ResultActions result) throws Exception {
        JsonNode array = objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
        List<JsonNode> out = new ArrayList<>();
        array.forEach(out::add);
        return out;
    }

    private JsonNode find(List<JsonNode> all, String code) {
        return all.stream().filter(n -> n.get("code").asText().equals(code)).findFirst().orElseThrow();
    }

    private List<String> codes(List<JsonNode> all) {
        return all.stream().map(n -> n.get("code").asText()).toList();
    }

    private List<LocalDate> dates(List<JsonNode> all) {
        return all.stream().map(n -> item(n.get("code").asText()).getSaleStartDate()).toList();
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
