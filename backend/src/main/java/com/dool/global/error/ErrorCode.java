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

    // 비밀번호 찾기
    INVALID_RESET_CODE(HttpStatus.BAD_REQUEST, "인증 코드가 맞지 않아요"),
    RESET_CODE_EXPIRED(HttpStatus.BAD_REQUEST, "인증 코드 시간이 지났어요. 새 코드를 받아 주세요"),
    RESET_CODE_LOCKED(HttpStatus.TOO_MANY_REQUESTS, "인증 코드를 여러 번 틀렸어요. 새 코드를 받아 주세요"),
    RESET_CODE_SEND_LIMIT(HttpStatus.TOO_MANY_REQUESTS, "인증 코드는 1분에 한 번, 하루 5번까지 보낼 수 있어요"),
    INVALID_RESET_TOKEN(HttpStatus.BAD_REQUEST, "비밀번호를 바꿀 수 있는 시간이 지났어요. 처음부터 다시 해 주세요"),
    MAIL_NOT_CONFIGURED(HttpStatus.SERVICE_UNAVAILABLE, "지금은 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요"),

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

    // 답글 · 콕 찌르기
    REPLY_BEFORE_BOTH_ANSWERED(HttpStatus.CONFLICT, "둘 다 답한 뒤에 답글을 달 수 있어요"),
    POKE_NEEDS_MY_ANSWER(HttpStatus.CONFLICT, "내가 먼저 답해야 콕 찌를 수 있어요"),
    PARTNER_ALREADY_ANSWERED(HttpStatus.CONFLICT, "상대가 이미 답했어요"),
    POKE_LIMIT_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "콕 찌르기는 하루 3번까지예요"),

    // 상점
    ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "없는 아이템이에요"),
    ITEM_NOT_ON_SALE(HttpStatus.CONFLICT, "지금은 팔지 않는 아이템이에요"),
    ITEM_ALREADY_OWNED(HttpStatus.CONFLICT, "이미 가지고 있는 아이템이에요"),
    NOT_ENOUGH_COINS(HttpStatus.CONFLICT, "코인이 모자라요"),

    // 꾸미기
    FURNITURE_OUT_OF_ROOM(HttpStatus.BAD_REQUEST, "가구가 방 밖으로 나갔어요"),

    // 펫
    STROKE_LIMIT_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "오늘 쓰다듬기를 모두 했어요"),
    NO_SNACK(HttpStatus.CONFLICT, "간식이 없어요"),
    PET_ROOM_FULL(HttpStatus.CONFLICT, "독립시킬 펫을 골라 주세요"),
    PET_NOT_GROWN(HttpStatus.CONFLICT, "펫이 다 자란 뒤에 새 알을 데려올 수 있어요"),
    SNACK_LIMIT_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "오늘 간식을 모두 줬어요"),
    PET_IS_EGG(HttpStatus.CONFLICT, "아직 알이에요. 알이 깬 뒤에 해 주세요"),

    // 공부방
    STUDY_TODO_NOT_FOUND(HttpStatus.NOT_FOUND, "할 일을 찾을 수 없어요"),

    // 편지
    LETTER_NOT_FOUND(HttpStatus.NOT_FOUND, "편지를 찾을 수 없어요"),

    // 알림
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "알림을 찾을 수 없어요"),

    // 공유 캘린더
    CALENDAR_EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "일정을 찾을 수 없어요"),
    NOT_MY_PERSONAL_EVENT(HttpStatus.FORBIDDEN, "상대방의 개인 일정은 수정하거나 삭제할 수 없어요"),

    // 여행 지도
    TRAVEL_LOG_NOT_FOUND(HttpStatus.NOT_FOUND, "여행 기록을 찾을 수 없어요"),
    NOT_MY_TRAVEL_LOG(HttpStatus.FORBIDDEN, "내가 작성한 여행 기록만 수정하거나 삭제할 수 있어요"),
    INVALID_IMAGE_URL(HttpStatus.BAD_REQUEST, "업로드한 사진 주소가 아니에요. 사진을 먼저 올려 주세요"),
    TRAVEL_PHOTO_NOT_FOUND(HttpStatus.NOT_FOUND, "여행 사진을 찾을 수 없어요"),
    TRAVEL_PHOTO_REGION_MISMATCH(HttpStatus.BAD_REQUEST, "이 지역에 등록된 사진만 대표 사진으로 고를 수 있어요"),

    // 파일 업로드
    FILE_EMPTY(HttpStatus.BAD_REQUEST, "올릴 파일을 골라 주세요"),
    FILE_TOO_LARGE(HttpStatus.CONTENT_TOO_LARGE, "파일이 너무 커요"),
    UNSUPPORTED_FILE_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "올릴 수 없는 파일 형식이에요"),
    FILE_UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "파일을 저장하지 못했어요. 잠시 후 다시 시도해 주세요"),

    // 타임랩스
    INVALID_CLIP_SECONDS(HttpStatus.BAD_REQUEST, "클립은 10초까지 올릴 수 있어요"),
    INVALID_VIDEO_URL(HttpStatus.BAD_REQUEST, "업로드한 영상 주소가 아니에요. 영상을 먼저 올려 주세요"),
    NO_WEEKLY_CLIPS(HttpStatus.NOT_FOUND, "이번 주에 찍은 클립이 아직 없어요"),
    VIDEO_MAKER_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "지금은 영상을 만들 수 없어요. 잠시 후 다시 시도해 주세요"),

    // 소셜 로그인
    INVALID_SOCIAL_TOKEN(HttpStatus.UNAUTHORIZED, "로그인 정보를 확인하지 못했어요. 다시 로그인해 주세요"),
    SOCIAL_PROVIDER_ERROR(HttpStatus.BAD_GATEWAY, "로그인 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요"),
    SOCIAL_LOGIN_NOT_CONFIGURED(HttpStatus.SERVICE_UNAVAILABLE, "지금은 이 방법으로 로그인할 수 없어요"),

    // 마이페이지
    QNA_BOOK_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 연도의 문답 책을 찾을 수 없어요"),
    INVALID_WITHDRAW_CONFIRM(HttpStatus.BAD_REQUEST, "탈퇴 확인 문구가 일치하지 않아요"),
    INVALID_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "현재 비밀번호가 맞지 않아요"),
    PASSWORD_CHANGE_NOT_SUPPORTED(HttpStatus.BAD_REQUEST, "소셜 로그인 계정은 비밀번호를 변경할 수 없어요"),
    SAME_AS_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "현재 비밀번호와 다른 비밀번호로 입력해 주세요");

    private final HttpStatus status;
    private final String message;
}
