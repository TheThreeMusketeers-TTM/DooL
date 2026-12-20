package com.dool.domain.auth.entity;

/** 가입할 때 받는 약관 */
public enum AgreementType {
    /** [필수] 이용약관 */
    TERMS(true),
    /** [필수] 개인정보 수집·이용 */
    PRIVACY(true),
    /** [선택] 마케팅 정보 수신 동의 */
    MARKETING(false);

    private final boolean required;

    AgreementType(boolean required) {
        this.required = required;
    }

    public boolean isRequired() {
        return required;
    }
}
