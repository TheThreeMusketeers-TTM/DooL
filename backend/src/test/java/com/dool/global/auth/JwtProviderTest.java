package com.dool.global.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import org.junit.jupiter.api.Test;

class JwtProviderTest {

    private static final String SECRET = "dool-test-secret-key-for-unit-tests-0123456789";

    @Test
    void 토큰을_만들고_회원_번호를_꺼낸다() {
        JwtProvider provider = new JwtProvider(SECRET, 3600);

        String token = provider.createAccessToken(7L);

        assertThat(provider.getUserId(token)).isEqualTo(7L);
    }

    @Test
    void 만료된_토큰은_EXPIRED_TOKEN() {
        JwtProvider provider = new JwtProvider(SECRET, -10);
        String token = provider.createAccessToken(7L);

        assertThatThrownBy(() -> provider.getUserId(token))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.EXPIRED_TOKEN);
    }

    @Test
    void 다른_키로_만든_토큰은_INVALID_TOKEN() {
        JwtProvider other = new JwtProvider("another-secret-key-for-unit-tests-9876543210", 3600);
        String token = other.createAccessToken(7L);
        JwtProvider provider = new JwtProvider(SECRET, 3600);

        assertThatThrownBy(() -> provider.getUserId(token))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_TOKEN);
    }

    @Test
    void 토큰_모양이_아니면_INVALID_TOKEN() {
        JwtProvider provider = new JwtProvider(SECRET, 3600);

        assertThatThrownBy(() -> provider.getUserId("not-a-token"))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_TOKEN);
    }

    @Test
    void 키가_32자보다_짧으면_시작하지_않는다() {
        assertThatThrownBy(() -> new JwtProvider("short", 3600))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
