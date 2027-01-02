package com.dool.domain.decor;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.shop.entity.CoupleItem;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.LocalDateTime;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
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
class DecorApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();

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
    private PetRepository petRepository;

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

    // ---------- 방 ----------

    @Test
    void 저장한_적이_없으면_기본_방이_나온다() throws Exception {
        room(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wall").value("WALL_BASIC"))
                .andExpect(jsonPath("$.floor").value("FLOOR_BASIC"))
                .andExpect(jsonPath("$.wallColor").value("#FCFCFC"))
                .andExpect(jsonPath("$.floorColor").value("#E3C7A2"))
                .andExpect(jsonPath("$.furniture.length()").value(1))
                .andExpect(jsonPath("$.furniture[0].item").value("RUG_ROUND"))
                .andExpect(jsonPath("$.furniture[0].x").value(16))
                .andExpect(jsonPath("$.furniture[0].y").value(151))
                .andExpect(jsonPath("$.furniture[0].flipped").value(false))
                .andExpect(jsonPath("$.furniture[0].z").value(0));
    }

    @Test
    void 가진_가구를_놓고_저장하면_두_사람이_같은_방을_본다() throws Exception {
        own("room-bed", "room-frame-heart");

        saveRoom(minji, """
                {"furniture":[
                  {"item":"FRAME_HEART","x":40,"y":30,"flipped":true,"z":2,"color":"#ff0000"},
                  {"item":"BED","x":10,"y":100,"flipped":false,"z":1}
                ]}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.furniture.length()").value(2));

        for (User user : new User[] {minji, junho}) {
            room(user)
                    .andExpect(jsonPath("$.furniture[0].item").value("BED"))
                    .andExpect(jsonPath("$.furniture[0].z").value(1))
                    .andExpect(jsonPath("$.furniture[0].color", nullValue()))
                    .andExpect(jsonPath("$.furniture[1].item").value("FRAME_HEART"))
                    .andExpect(jsonPath("$.furniture[1].x").value(40))
                    .andExpect(jsonPath("$.furniture[1].y").value(30))
                    .andExpect(jsonPath("$.furniture[1].flipped").value(true))
                    .andExpect(jsonPath("$.furniture[1].color").value("#FF0000"));
        }
    }

    @Test
    void 가구_목록은_통째로_바뀌고_같은_가구를_다시_놓을_수_있다() throws Exception {
        own("room-bed", "room-sofa");
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"z\":0}]}").andExpect(status().isOk());

        saveRoom(junho, "{\"furniture\":[{\"item\":\"BED\",\"x\":50,\"y\":60,\"z\":0},{\"item\":\"SOFA\",\"x\":5,\"y\":5,\"z\":1}]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.furniture.length()").value(2));
        room(minji)
                .andExpect(jsonPath("$.furniture[0].item").value("BED"))
                .andExpect(jsonPath("$.furniture[0].x").value(50))
                .andExpect(jsonPath("$.furniture[1].item").value("SOFA"));
    }

    @Test
    void 가구_목록을_비워서_보내면_모두_치운다() throws Exception {
        saveRoom(minji, "{\"furniture\":[]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.furniture.length()").value(0));
        room(junho).andExpect(jsonPath("$.furniture.length()").value(0));
    }

    @Test
    void 기본_러그는_사지_않아도_놓을_수_있다() throws Exception {
        saveRoom(minji, "{\"furniture\":[{\"item\":\"RUG_ROUND\",\"x\":20,\"y\":140,\"z\":0}]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.furniture[0].x").value(20));
    }

    @Test
    void 가지지_않은_가구는_놓을_수_없다() throws Exception {
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"z\":0}]}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
        room(minji).andExpect(jsonPath("$.furniture[0].item").value("RUG_ROUND"));
    }

    @Test
    void 방_그림_밖_좌표는_거절한다() throws Exception {
        own("room-bed");

        for (String position : new String[] {"\"x\":128,\"y\":0", "\"x\":0,\"y\":184", "\"x\":-1,\"y\":0", "\"x\":0,\"y\":-1"}) {
            saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\"," + position + ",\"z\":0}]}")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("FURNITURE_OUT_OF_ROOM"));
        }
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":127,\"y\":183,\"z\":0}]}").andExpect(status().isOk());
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":0,\"y\":0,\"z\":0}]}").andExpect(status().isOk());
    }

    @Test
    void 같은_가구를_두_번_놓을_수_없다() throws Exception {
        own("room-bed");

        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":1,\"y\":1,\"z\":0},{\"item\":\"BED\",\"x\":9,\"y\":9,\"z\":1}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 가구_정보가_모자라거나_형식이_틀리면_거절한다() throws Exception {
        own("room-bed");

        for (String bad : new String[] {
                "{\"item\":\"BED\",\"y\":1,\"z\":0}",
                "{\"x\":1,\"y\":1,\"z\":0}",
                "{\"item\":\"bed\",\"x\":1,\"y\":1,\"z\":0}",
                "{\"item\":\"BED\",\"x\":1,\"y\":1,\"z\":-1}",
                "{\"item\":\"BED\",\"x\":1,\"y\":1,\"z\":0,\"color\":\"red\"}"}) {
            saveRoom(minji, "{\"furniture\":[" + bad + "]}").andExpect(status().isBadRequest());
        }
    }

    @Test
    void 가구는_쉰_개까지만_놓을_수_있다() throws Exception {
        String many = IntStream.range(0, 51)
                .mapToObj(i -> "{\"item\":\"ITEM_" + i + "\",\"x\":1,\"y\":1,\"z\":0}")
                .collect(Collectors.joining(","));

        saveRoom(minji, "{\"furniture\":[" + many + "]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 벽지와_바닥은_기본이거나_가진_것만_쓴다() throws Exception {
        saveRoom(minji, "{\"wall\":\"WALL_FLOWER_STRIPE\"}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
        saveRoom(minji, "{\"floor\":\"FLOOR_LONG_PLANK\"}").andExpect(status().isForbidden());

        own("room-wall-flower-stripe", "room-floor-long-plank");
        saveRoom(minji, "{\"wall\":\"WALL_FLOWER_STRIPE\",\"floor\":\"FLOOR_LONG_PLANK\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wall").value("WALL_FLOWER_STRIPE"))
                .andExpect(jsonPath("$.floor").value("FLOOR_LONG_PLANK"));
        saveRoom(junho, "{\"wall\":\"WALL_BASIC\",\"floor\":\"FLOOR_BASIC\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wall").value("WALL_BASIC"));
    }

    @Test
    void 벽과_바닥_색은_대문자로_저장하고_형식이_틀리면_거절한다() throws Exception {
        saveRoom(minji, "{\"wallColor\":\"#fff3df\",\"floorColor\":\"#9c6b45\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wallColor").value("#FFF3DF"))
                .andExpect(jsonPath("$.floorColor").value("#9C6B45"));

        saveRoom(minji, "{\"wallColor\":\"FFF3DF\"}").andExpect(status().isBadRequest());
        saveRoom(minji, "{\"floorColor\":\"#GGGGGG\"}").andExpect(status().isBadRequest());
    }

    @Test
    void 고른_앞뒤는_저장되고_고르지_않으면_비어_있다() throws Exception {
        own("room-bed");
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"layer\":\"FRONT\"}]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.furniture[0].layer").value("FRONT"));
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100}]}")
                .andExpect(jsonPath("$.furniture[0].layer").isEmpty());
        saveRoom(minji, "{\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"layer\":\"TOP\"}]}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void 보내지_않은_값은_그대로_둔다() throws Exception {
        own("room-bed");
        saveRoom(minji, "{\"wallColor\":\"#FFF3DF\",\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"z\":0}]}")
                .andExpect(status().isOk());

        saveRoom(minji, "{\"floorColor\":\"#9C6B45\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wallColor").value("#FFF3DF"))
                .andExpect(jsonPath("$.floorColor").value("#9C6B45"))
                .andExpect(jsonPath("$.furniture[0].item").value("BED"));
    }

    @Test
    void 두_사람이_차례로_저장하면_나중_것이_남는다() throws Exception {
        saveRoom(minji, "{\"wallColor\":\"#FFF3DF\"}").andExpect(status().isOk());
        saveRoom(junho, "{\"wallColor\":\"#E2EEF9\"}").andExpect(status().isOk());

        room(minji).andExpect(jsonPath("$.wallColor").value("#E2EEF9"));
    }

    @Test
    void 홈_화면에_저장한_방이_나온다() throws Exception {
        own("room-bed");
        saveRoom(minji, "{\"wallColor\":\"#FFF3DF\",\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"z\":0}]}")
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/home").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.room.wallColor").value("#FFF3DF"))
                .andExpect(jsonPath("$.room.furniture[0].item").value("BED"));
    }

    @Test
    void 커플이_아니면_방을_볼_수도_저장할_수도_없다() throws Exception {
        User alone = newUser();

        room(alone).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        saveRoom(alone, "{}").andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰_없이는_방을_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/rooms/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/rooms/me").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- 펫 소품 ----------

    @Test
    void 가진_펫_소품을_씌우고_벗길_수_있다() throws Exception {
        own("pet-ribbon");
        hatch();

        accessory(minji, "RIBBON")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessory").value("RIBBON"));
        mockMvc.perform(get("/api/pets/me").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.accessory").value("RIBBON"));

        accessory(junho, null).andExpect(status().isOk()).andExpect(jsonPath("$.accessory", nullValue()));
        mockMvc.perform(get("/api/pets/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.accessory", nullValue()));
    }

    @Test
    void 가지지_않은_펫_소품은_씌울_수_없다() throws Exception {
        hatch();

        accessory(minji, "BEANIE")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
    }

    @Test
    void 알일_때는_펫_소품을_저장할_수_없다() throws Exception {
        own("pet-ribbon");

        accessory(minji, "RIBBON")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PET_IS_EGG"));
    }

    @Test
    void 펫_소품_이름_형식이_틀리면_거절한다() throws Exception {
        hatch();

        accessory(minji, "rib bon").andExpect(status().isBadRequest());
    }

    @Test
    void 홈_화면에_펫_소품이_나온다() throws Exception {
        own("pet-scarf");
        hatch();
        accessory(minji, "SCARF").andExpect(status().isOk());

        mockMvc.perform(get("/api/home").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.pet.accessory").value("SCARF"))
                .andExpect(jsonPath("$.pet.level").value(2));
    }

    // ---------- 캐릭터 착용 ----------

    @Test
    void 가지지_않은_아이템은_입을_수_없다() throws Exception {
        saveCharacter(minji, "{\"parts\":{\"hair\":\"LONG\"}}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
        saveCharacter(minji, "{\"parts\":{\"shoes\":\"SNEAKERS\"}}").andExpect(status().isForbidden());
    }

    @Test
    void 산_아이템은_두_사람_모두_입을_수_있다() throws Exception {
        own("hair-long", "shoes-sneakers");

        saveCharacter(minji, "{\"parts\":{\"hair\":\"LONG\",\"shoes\":\"SNEAKERS\"}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.hair").value("LONG"));
        saveCharacter(junho, "{\"parts\":{\"hair\":\"LONG\"}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.hair").value("LONG"));
    }

    @Test
    void 몸마다_그림이_다른_옷은_산_상품_하나로_두_몸_모두_입는다() throws Exception {
        own("outfit-hoodie");

        saveCharacter(minji, "{\"parts\":{\"body\":\"FEMALE\",\"outfit\":\"HOODIE_FEMALE\"}}").andExpect(status().isOk());
        saveCharacter(junho, "{\"parts\":{\"body\":\"MALE\",\"outfit\":\"HOODIE_MALE\"}}").andExpect(status().isOk());
    }

    @Test
    void 커플이_아닌_사람은_기본_아이템만_입을_수_있다() throws Exception {
        User alone = newUser();

        saveCharacter(alone, "{\"parts\":{\"hair\":\"SHORT\"}}").andExpect(status().isOk());
        saveCharacter(alone, "{\"parts\":{\"hair\":\"LONG\"}}").andExpect(status().isForbidden());
    }

    @Test
    void 다른_커플이_산_아이템은_입을_수_없다() throws Exception {
        Couple other = connect(newUser(), newUser());
        coupleItemRepository.save(CoupleItem.of(other, itemRepository.findByCode("hair-long").orElseThrow(), LocalDateTime.now()));

        saveCharacter(minji, "{\"parts\":{\"hair\":\"LONG\"}}").andExpect(status().isForbidden());
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "decor-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private void own(String... codes) {
        for (String code : codes) {
            coupleItemRepository.save(CoupleItem.of(couple, itemRepository.findByCode(code).orElseThrow(), LocalDateTime.now()));
        }
    }

    /** 알을 깬 상태로 만든다 */
    private void hatch() {
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseThrow();
        ReflectionTestUtils.setField(pet, "level", 2);
    }

    private ResultActions room(User user) throws Exception {
        return mockMvc.perform(get("/api/rooms/me").header("Authorization", bearer(user)));
    }

    private ResultActions saveRoom(User user, String json) throws Exception {
        return mockMvc.perform(put("/api/rooms/me")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions accessory(User user, String name) throws Exception {
        String json = name == null ? "{}" : "{\"accessory\":\"" + name + "\"}";
        return mockMvc.perform(put("/api/pets/me/accessory")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions saveCharacter(User user, String json) throws Exception {
        return mockMvc.perform(put("/api/characters/me")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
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
