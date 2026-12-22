package com.dool.global.error;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력값을 확인해 주세요"),

    // 로그인 토큰
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "로그인이 필요해요"),
    INVALID_TOKEN(HttpStatus.UNAUTHORIZED, "로그인 정보가 올바르지 않아요"),
    EXPIRED_TOKEN(HttpStatus.UNAUTHORIZED, "로그인이 만료됐어요. 다시 로그인해 주세요"),

    // 회원
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "회원 정보를 찾을 수 없어요"),

    // 이메일 가입·로그인
    EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT, "이미 가입된 이메일이에요"),
    INVALID_PASSWORD_FORMAT(HttpStatus.BAD_REQUEST, "비밀번호는 영문과 숫자를 섞어 8자 이상으로 만들어 주세요"),
    REQUIRED_TERMS_NOT_AGREED(HttpStatus.BAD_REQUEST, "필수 약관에 동의해 주세요"),
    LOGIN_FAILED(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 맞지 않아요"),

    // 캐릭터
    ITEM_NOT_AVAILABLE(HttpStatus.FORBIDDEN, "가지고 있지 않은 아이템이에요"),
    PARTNER_NOT_CONNECTED(HttpStatus.NOT_FOUND, "아직 연결된 상대가 없어요"),

    // 커플 연결
    INVITE_CODE_NOT_FOUND(HttpStatus.NOT_FOUND, "없는 초대 코드예요. 코드를 다시 확인해 주세요"),
    INVITE_CODE_EXPIRED(HttpStatus.BAD_REQUEST, "만료된 초대 코드예요. 상대에게 새 코드를 받아 주세요"),
    INVITE_CODE_ALREADY_USED(HttpStatus.CONFLICT, "이미 사용된 초대 코드예요"),
    CANNOT_CONNECT_SELF(HttpStatus.BAD_REQUEST, "내 코드로는 연결할 수 없어요"),
    ALREADY_COUPLED(HttpStatus.CONFLICT, "이미 커플로 연결돼 있어요"),
    PARTNER_ALREADY_COUPLED(HttpStatus.CONFLICT, "상대가 이미 다른 사람과 연결돼 있어요"),

    // 디데이
    NOT_COUPLED(HttpStatus.NOT_FOUND, "아직 커플로 연결되지 않았어요"),
    START_DATE_IN_FUTURE(HttpStatus.BAD_REQUEST, "사귄 날은 오늘보다 뒤일 수 없어요"),

    // 1일 1문답
    NO_QUESTION_LEFT(HttpStatus.NOT_FOUND, "준비된 질문을 모두 받았어요. 새 질문을 기다려 주세요"),
    COUPLE_QUESTION_NOT_FOUND(HttpStatus.NOT_FOUND, "질문을 찾을 수 없어요"),
    ANSWER_NOT_FOUND(HttpStatus.NOT_FOUND, "답을 찾을 수 없어요"),
    ALREADY_ANSWERED(HttpStatus.CONFLICT, "이미 답한 질문이에요. 답을 고치려면 수정해 주세요"),
    NOT_MY_ANSWER(HttpStatus.FORBIDDEN, "내 답만 고칠 수 있어요"),

    // 공유 캘린더
    CALENDAR_EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "일정을 찾을 수 없어요"),
    NOT_MY_PERSONAL_EVENT(HttpStatus.FORBIDDEN, "상대방의 개인 일정은 수정하거나 삭제할 수 없어요");

    private final HttpStatus status;
    private final String message;
}
