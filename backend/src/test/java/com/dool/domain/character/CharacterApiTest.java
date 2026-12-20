package com.dool.domain.character;

import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 캐릭터 저장·조회 API (DL-7) */
@SpringBootTest
@Transactional
class CharacterApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    // ---------- 조회 ----------

    @Test
    void 저장한_적이_없으면_기본_모습이_나온다() throws Exception {
        User minji = newUser();

        mine(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.body").value("FEMALE"))
                .andExpect(jsonPath("$.parts.hair").value("BOB"))
                .andExpect(jsonPath("$.parts.outfit").value("TEE_FEMALE"))
                .andExpect(jsonPath("$.parts", not(hasKey("bottom"))))
                .andExpect(jsonPath("$.colors").isEmpty());
    }

    @Test
    void 토큰_없이는_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/characters/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/characters/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- 저장 ----------

    @Test
    void 저장한_모습과_색이_그대로_조회된다() throws Exception {
        User minji = newUser();

        save(minji, """
                {"parts":{"body":"FEMALE","hair":"SHORT","outfit":"TEE_FEMALE"},
                 "colors":{"skinColor":"#e8b894","hairColor":"#794b36","outfitColor":"#F6C3D0"}}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.hair").value("SHORT"))
                .andExpect(jsonPath("$.colors.skinColor").value("#E8B894"))
                .andExpect(jsonPath("$.colors.hairColor").value("#794B36"))
                .andExpect(jsonPath("$.colors.outfitColor").value("#F6C3D0"));

        mine(minji)
                .andExpect(jsonPath("$.parts.body").value("FEMALE"))
                .andExpect(jsonPath("$.parts.hair").value("SHORT"))
                .andExpect(jsonPath("$.colors.skinColor").value("#E8B894"))
                .andExpect(jsonPath("$.colors.hairColor").value("#794B36"))
                .andExpect(jsonPath("$.colors.outfitColor").value("#F6C3D0"));
    }

    @Test
    void 비어_있는_부위는_몸에_맞는_기본_아이템이_들어간다() throws Exception {
        User junho = newUser();

        save(junho, "{\"parts\":{\"body\":\"MALE\"}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.hair").value("SHORT"))
                .andExpect(jsonPath("$.parts.outfit").value("TEE_MALE"))
                .andExpect(jsonPath("$.parts.bottom").value("SHORTS"));
    }

    @Test
    void 몸을_보내지_않으면_지금_몸을_그대로_쓴다() throws Exception {
        User junho = newUser();
        save(junho, "{\"parts\":{\"body\":\"MALE\"}}").andExpect(status().isOk());

        save(junho, "{\"colors\":{\"hairColor\":\"#2B2A33\"}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.body").value("MALE"))
                .andExpect(jsonPath("$.parts.outfit").value("TEE_MALE"));
    }

    @Test
    void 다시_저장하면_통째로_바뀌고_색은_보낸_것만_남는다() throws Exception {
        User junho = newUser();
        save(junho, """
                {"parts":{"body":"MALE","hair":"SHORT","bottom":"SHORTS"},
                 "colors":{"hairColor":"#2B2A33","outfitColor":"#FFFFFF"}}""")
                .andExpect(status().isOk());

        save(junho, """
                {"parts":{"body":"FEMALE","hair":"BOB"},"colors":{"hairColor":"#C9504F"}}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.body").value("FEMALE"))
                .andExpect(jsonPath("$.parts.outfit").value("TEE_FEMALE"))
                .andExpect(jsonPath("$.parts", not(hasKey("bottom"))));

        mine(junho)
                .andExpect(jsonPath("$.parts.body").value("FEMALE"))
                .andExpect(jsonPath("$.parts", not(hasKey("bottom"))))
                .andExpect(jsonPath("$.colors.hairColor").value("#C9504F"))
                .andExpect(jsonPath("$.colors", not(hasKey("outfitColor"))));
    }

    @Test
    void 몸을_저장하면_성별이_맞춰지고_닉네임까지_넣으면_캐릭터를_만든_것이_된다() throws Exception {
        User minji = newUser();
        mockMvc.perform(get("/api/users/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.hasCharacter").value(false));

        save(minji, "{\"nickname\":\"  민지 \",\"parts\":{\"body\":\"FEMALE\"}}").andExpect(status().isOk());

        mockMvc.perform(get("/api/users/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.nickname").value("민지"))
                .andExpect(jsonPath("$.hasCharacter").value(true));
    }

    @Test
    void 닉네임을_보내지_않으면_닉네임은_그대로다() throws Exception {
        User minji = newUser();
        save(minji, "{\"nickname\":\"민지\",\"parts\":{\"body\":\"FEMALE\"}}").andExpect(status().isOk());

        save(minji, "{\"parts\":{\"body\":\"MALE\"}}").andExpect(status().isOk());

        mockMvc.perform(get("/api/users/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.nickname").value("민지"));
    }

    // ---------- 거부 ----------

    @Test
    void 모르는_부위는_거부한다() throws Exception {
        save(newUser(), "{\"parts\":{\"cape\":\"RED\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 가지고_있지_않은_아이템은_거부한다() throws Exception {
        save(newUser(), "{\"parts\":{\"hair\":\"LONG_HAIR\"}}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
        save(newUser(), "{\"parts\":{\"accessory\":\"GLASSES\"}}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
    }

    @Test
    void 아이템_키_형식이_틀리면_거부한다() throws Exception {
        save(newUser(), "{\"parts\":{\"hair\":\"bob\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 색_형식이_틀리거나_모르는_색_이름은_거부한다() throws Exception {
        save(newUser(), "{\"colors\":{\"hairColor\":\"red\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        save(newUser(), "{\"colors\":{\"eyeColor\":\"#FFFFFF\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 닉네임이_비었거나_8자를_넘으면_거부한다() throws Exception {
        save(newUser(), "{\"nickname\":\"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        save(newUser(), "{\"nickname\":\"123456789\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        save(newUser(), "{\"nickname\":\"12345678\"}").andExpect(status().isOk());
    }

    @Test
    void 거부된_저장은_아무것도_바꾸지_않는다() throws Exception {
        User minji = newUser();
        save(minji, "{\"nickname\":\"민지\",\"parts\":{\"hair\":\"SHORT\"}}").andExpect(status().isOk());

        save(minji, "{\"nickname\":\"바뀌면 안 돼\",\"parts\":{\"hair\":\"BOB\",\"accessory\":\"GLASSES\"}}")
                .andExpect(status().isForbidden());

        mine(minji).andExpect(jsonPath("$.parts.hair").value("SHORT"));
        mockMvc.perform(get("/api/users/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.nickname").value("민지"));
    }

    // ---------- 상대 캐릭터 ----------

    @Test
    void 커플이면_상대_캐릭터를_볼_수_있다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        connect(minji, junho);
        save(junho, "{\"nickname\":\"준호\",\"parts\":{\"body\":\"MALE\",\"hair\":\"SHORT\"},\"colors\":{\"hairColor\":\"#6E4533\"}}")
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/characters/partner").header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts.body").value("MALE"))
                .andExpect(jsonPath("$.parts.hair").value("SHORT"))
                .andExpect(jsonPath("$.colors.hairColor").value("#6E4533"));
    }

    @Test
    void 연결_전에는_상대_캐릭터가_없다() throws Exception {
        mockMvc.perform(get("/api/characters/partner").header("Authorization", bearer(newUser())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PARTNER_NOT_CONNECTED"));
    }

    @Test
    void 상대_정보_응답에는_머리와_피부색이_더_이상_없다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        connect(minji, junho);

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.partner", not(hasKey("hair"))))
                .andExpect(jsonPath("$.partner", not(hasKey("skin"))));
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "character-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private ResultActions mine(User user) throws Exception {
        return mockMvc.perform(get("/api/characters/me").header("Authorization", bearer(user)));
    }

    private ResultActions save(User user, String json) throws Exception {
        return mockMvc.perform(put("/api/characters/me")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private void connect(User owner, User joiner) throws Exception {
        String body = mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(owner)))
                .andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"code\":\"") + 8;
        String code = body.substring(i, body.indexOf('"', i));
        mockMvc.perform(post("/api/couples/connect")
                        .header("Authorization", bearer(joiner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk());
    }
}
