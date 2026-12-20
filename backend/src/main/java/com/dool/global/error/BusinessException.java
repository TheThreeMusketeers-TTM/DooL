package com.dool.global.error;

import lombok.Getter;

/** 앱이 의도해서 내는 오류. ErrorCode에 맞는 상태 코드와 문구로 응답한다 */
@Getter
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    public BusinessException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }
}
