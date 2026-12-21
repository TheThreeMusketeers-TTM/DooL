package com.dool.domain.auth.dto;

/** 약관 동의. 보내지 않은 칸은 동의하지 않은 것으로 본다 */
public record AgreementsRequest(Boolean terms, Boolean privacy, Boolean marketing) {

    public boolean termsAgreed() {
        return Boolean.TRUE.equals(terms);
    }

    public boolean privacyAgreed() {
        return Boolean.TRUE.equals(privacy);
    }

    public boolean marketingAgreed() {
        return Boolean.TRUE.equals(marketing);
    }
}
