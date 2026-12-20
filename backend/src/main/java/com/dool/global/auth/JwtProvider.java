package com.dool.global.auth;

import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 로그인 토큰(JWT)을 만들고 확인한다.
 * 토큰 안에는 회원 번호만 담는다. 로그인 API(DL-32, DL-33)가 createAccessToken으로 토큰을 발급한다.
 */
@Component
public class JwtProvider {

    private static final int MIN_SECRET_LENGTH = 32;

    private final SecretKey key;
    private final long accessTokenValidityMillis;

    public JwtProvider(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.access-token-validity-seconds}") long accessTokenValiditySeconds) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_LENGTH) {
            throw new IllegalArgumentException("jwt.secret은 32자 이상이어야 한다");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.accessTokenValidityMillis = accessTokenValiditySeconds * 1000;
    }

    public String createAccessToken(Long userId) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(userId))
                .issuedAt(now)
                .expiration(new Date(now.getTime() + accessTokenValidityMillis))
                .signWith(key)
                .compact();
    }

    /** 토큰이 맞으면 회원 번호를 돌려준다. 만료됐거나 잘못된 토큰이면 BusinessException */
    public Long getUserId(String token) {
        try {
            String subject = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload()
                    .getSubject();
            return Long.valueOf(subject);
        } catch (ExpiredJwtException e) {
            throw new BusinessException(ErrorCode.EXPIRED_TOKEN);
        } catch (JwtException | IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_TOKEN);
        }
    }
}
