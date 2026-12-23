package com.dool.global.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.jayway.jsonpath.JsonPath;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.web.server.MimeMappings;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.server.servlet.ConfigurableServletWebServerFactory;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** 사진·영상 업로드와 저장된 파일 열기 (DL-50). 테스트 한도: 사진 1KB, 영상 2KB */
@SpringBootTest
class FileUploadApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();

    private static final byte[] JPEG = withHeader(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0}, 100);
    private static final byte[] PNG = withHeader(new byte[] {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'}, 100);
    private static final byte[] HEIC = withHeader(ftyp("heic"), 100);
    private static final byte[] MP4 = withHeader(ftyp("isom"), 200);
    private static final byte[] MOV = withHeader(ftyp("qt  "), 200);

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private StorageProperties storageProperties;

    private MockMvc mockMvc;
    private String token;
    private User user;
    private final List<Path> savedFiles = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        user = userRepository.save(User.ofSocial(Provider.KAKAO, "upload-" + SEQ.incrementAndGet(), null));
        token = jwtProvider.createAccessToken(user.getId());
    }

    @AfterEach
    void tearDown() throws IOException {
        for (Path path : savedFiles) {
            Files.deleteIfExists(path);
        }
        userRepository.delete(user);
    }

    @Test
    void 사진을_올리면_랜덤_이름으로_저장하고_주소를_준다() throws Exception {
        String url = uploadOk("/api/files/images", "내 사진.JPG", "image/jpeg", JPEG, "IMAGE");

        assertThat(url).matches("/files/images/\\d{4}/\\d{2}/[0-9a-f-]{36}\\.jpg");
        assertThat(url).doesNotContain("내 사진");
        assertThat(Files.readAllBytes(saved(url))).isEqualTo(JPEG);
    }

    @Test
    void 같은_파일을_두_번_올려도_이름이_겹치지_않는다() throws Exception {
        String first = uploadOk("/api/files/images", "a.png", "image/png", PNG, "IMAGE");
        String second = uploadOk("/api/files/images", "a.png", "image/png", PNG, "IMAGE");

        assertThat(first).isNotEqualTo(second);
    }

    @Test
    void jpeg_확장자는_jpg로_맞춰_저장한다() throws Exception {
        String url = uploadOk("/api/files/images", "photo.jpeg", "image/jpeg", JPEG, "IMAGE");

        assertThat(url).endsWith(".jpg");
    }

    @Test
    void 아이폰_HEIC_사진은_Content_Type이_octet_stream이어도_올라간다() throws Exception {
        String url = uploadOk("/api/files/images", "IMG_0001.HEIC", "application/octet-stream", HEIC, "IMAGE");

        assertThat(url).endsWith(".heic");
    }

    @Test
    void 영상_mp4와_mov를_올릴_수_있다() throws Exception {
        String mp4 = uploadOk("/api/files/videos", "clip.mp4", "video/mp4", MP4, "VIDEO");
        String mov = uploadOk("/api/files/videos", "clip.MOV", "video/quicktime", MOV, "VIDEO");

        assertThat(mp4).matches("/files/videos/\\d{4}/\\d{2}/[0-9a-f-]{36}\\.mp4");
        assertThat(mov).endsWith(".mov");
    }

    @Test
    void 저장된_파일은_토큰_없이_주소로_열_수_있다() throws Exception {
        String url = uploadOk("/api/files/images", "a.png", "image/png", PNG, "IMAGE");

        mockMvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(PNG));
    }

    @Test
    void mov는_video_quicktime으로_열린다() throws Exception {
        String mov = uploadOk("/api/files/videos", "clip.mov", "video/quicktime", MOV, "VIDEO");

        mockMvc.perform(get(mov)).andExpect(header().string("Content-Type", "video/quicktime"));
    }

    /** MockMvc는 실제 서버(Tomcat)를 띄우지 않아서, 서버에 넘기는 확장자 목록을 직접 확인한다 */
    @Test
    @SuppressWarnings("unchecked")
    void 서버에_HEIC_HEIF_Content_Type을_등록한다() {
        ConfigurableServletWebServerFactory factory = mock(ConfigurableServletWebServerFactory.class);
        ArgumentCaptor<MimeMappings> captor = ArgumentCaptor.forClass(MimeMappings.class);

        context.getBean("uploadMimeMappings", WebServerFactoryCustomizer.class).customize(factory);

        verify(factory).addMimeMappings(captor.capture());
        assertThat(captor.getValue().get("heic")).isEqualTo("image/heic");
        assertThat(captor.getValue().get("heif")).isEqualTo("image/heif");
    }

    @Test
    void 없는_파일_주소는_404() throws Exception {
        mockMvc.perform(get("/files/images/2026/12/00000000-0000-0000-0000-000000000000.jpg"))
                .andExpect(status().isNotFound());
    }

    @Test
    void 사진_한도를_넘으면_413_FILE_TOO_LARGE() throws Exception {
        byte[] big = withHeader(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}, 1025);

        upload("/api/files/images", "big.jpg", "image/jpeg", big)
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));
    }

    @Test
    void 영상_한도를_넘으면_413_FILE_TOO_LARGE() throws Exception {
        byte[] big = withHeader(ftyp("isom"), 2049);

        upload("/api/files/videos", "big.mp4", "video/mp4", big)
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));
    }

    @Test
    void 허용하지_않는_확장자는_415_UNSUPPORTED_FILE_TYPE() throws Exception {
        upload("/api/files/images", "anim.gif", "image/gif", "GIF89a".getBytes(StandardCharsets.US_ASCII))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_FILE_TYPE"));
        upload("/api/files/images", "run.exe", "application/octet-stream", JPEG)
                .andExpect(status().isUnsupportedMediaType());
        upload("/api/files/images", "noext", "image/jpeg", JPEG)
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void 확장자만_바꾼_파일은_415() throws Exception {
        byte[] html = "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8);

        upload("/api/files/images", "fake.jpg", "image/jpeg", html)
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_FILE_TYPE"));
    }

    @Test
    void 사진_칸에_영상을_올리면_415() throws Exception {
        upload("/api/files/images", "clip.mp4", "video/mp4", MP4)
                .andExpect(status().isUnsupportedMediaType());
        upload("/api/files/videos", "a.jpg", "image/jpeg", JPEG)
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void Content_Type이_종류와_다르면_415() throws Exception {
        upload("/api/files/images", "a.jpg", "text/html", JPEG)
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void 빈_파일은_400_FILE_EMPTY() throws Exception {
        upload("/api/files/images", "empty.jpg", "image/jpeg", new byte[0])
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FILE_EMPTY"));
    }

    @Test
    void file_칸이_없으면_400_FILE_EMPTY() throws Exception {
        mockMvc.perform(multipart("/api/files/images")
                        .file(new MockMultipartFile("other", "a.jpg", "image/jpeg", JPEG))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FILE_EMPTY"));
    }

    @Test
    void 토큰이_없으면_401() throws Exception {
        mockMvc.perform(multipart("/api/files/images")
                        .file(new MockMultipartFile("file", "a.jpg", "image/jpeg", JPEG)))
                .andExpect(status().isUnauthorized());
    }

    private String uploadOk(String path, String filename, String contentType, byte[] bytes, String type)
            throws Exception {
        String body = upload(path, filename, contentType, bytes)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value(type))
                .andExpect(jsonPath("$.size").value(bytes.length))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        String url = JsonPath.read(body, "$.url");
        savedFiles.add(saved(url));
        return url;
    }

    private ResultActions upload(String path, String filename, String contentType, byte[] bytes) throws Exception {
        return mockMvc.perform(multipart(path)
                .file(new MockMultipartFile("file", filename, contentType, bytes))
                .header("Authorization", "Bearer " + token));
    }

    /** 주소 /files/images/... → 실제 저장 경로 */
    private Path saved(String url) {
        String key = url.substring(storageProperties.urlPrefix().length() + 1);
        return LocalFileStorage.rootOf(storageProperties).resolve(key);
    }

    private static byte[] ftyp(String brand) {
        byte[] header = new byte[12];
        header[3] = 0x18;
        System.arraycopy("ftyp".getBytes(StandardCharsets.US_ASCII), 0, header, 4, 4);
        System.arraycopy(brand.getBytes(StandardCharsets.US_ASCII), 0, header, 8, 4);
        return header;
    }

    /** 시그니처로 시작하고 전체 길이가 size인 가짜 파일 */
    private static byte[] withHeader(byte[] header, int size) {
        byte[] bytes = new byte[size];
        System.arraycopy(header, 0, bytes, 0, header.length);
        return bytes;
    }
}
