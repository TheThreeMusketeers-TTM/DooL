package com.dool.domain.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 푸시를 받을 기기. 한 기기에서 다른 계정으로 로그인하면 주인이 바뀐다 */
@Entity
@Table(name = "push_tokens", indexes = @Index(columnList = "user_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PushToken {

    public static final int TOKEN_MAX = 200;

    @Id
    @Column(length = TOKEN_MAX)
    private String token;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    public PushToken(String token, Long userId) {
        this.token = token;
        this.userId = userId;
    }
}
