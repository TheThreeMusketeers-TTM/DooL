package com.dool.domain.qna.controller;

import com.dool.domain.qna.dto.AnswerRequest;
import com.dool.domain.qna.dto.PokeResponse;
import com.dool.domain.qna.dto.QuestionDetailResponse;
import com.dool.domain.qna.dto.ReplyRequest;
import com.dool.domain.qna.dto.ReplyResponse;
import com.dool.domain.qna.dto.TodayQuestionResponse;
import com.dool.domain.qna.service.AnswerService;
import com.dool.domain.qna.service.PokeService;
import com.dool.domain.qna.service.ReplyService;
import com.dool.domain.qna.service.TodayQuestionService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/qna")
@RequiredArgsConstructor
public class QnaController {

    private final TodayQuestionService todayQuestionService;
    private final AnswerService answerService;
    private final ReplyService replyService;
    private final PokeService pokeService;

    /** 답 하나에 달린 답글들 */
    @GetMapping("/answers/{answerId}/replies")
    public List<ReplyResponse> getReplies(@LoginUserId Long userId, @PathVariable Long answerId) {
        return replyService.getReplies(userId, answerId);
    }

    /** 답글 달기. 둘 다 답한 뒤에만, 최대 120자 */
    @PostMapping("/answers/{answerId}/replies")
    @ResponseStatus(HttpStatus.CREATED)
    public ReplyResponse writeReply(@LoginUserId Long userId, @PathVariable Long answerId,
            @Valid @RequestBody ReplyRequest request) {
        return replyService.write(userId, answerId, request);
    }

    /** 콕 찌르기. 내가 답했고 상대는 아직 안 답했을 때, 하루 3번까지 */
    @PostMapping("/questions/{coupleQuestionId}/pokes")
    @ResponseStatus(HttpStatus.CREATED)
    public PokeResponse poke(@LoginUserId Long userId, @PathVariable Long coupleQuestionId) {
        return pokeService.poke(userId, coupleQuestionId);
    }

    /** 오늘의 질문과 두 사람의 답 상태. 둘 다 답할 때까지 같은 질문이 남는다 (자물쇠 규칙) */
    @GetMapping("/today")
    public TodayQuestionResponse getToday(@LoginUserId Long userId) {
        return todayQuestionService.getToday(userId);
    }

    /** 질문 하나와 두 사람의 답. 상대 답 내용은 둘 다 답했을 때만 들어 있다 */
    @GetMapping("/questions/{coupleQuestionId}")
    public QuestionDetailResponse getQuestion(@LoginUserId Long userId, @PathVariable Long coupleQuestionId) {
        return answerService.getQuestion(userId, coupleQuestionId);
    }

    /** 내 답 쓰기 */
    @PostMapping("/questions/{coupleQuestionId}/answers")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionDetailResponse write(@LoginUserId Long userId, @PathVariable Long coupleQuestionId,
            @Valid @RequestBody AnswerRequest request) {
        return answerService.write(userId, coupleQuestionId, request);
    }

    /** 내 답 고치기 */
    @PatchMapping("/answers/{answerId}")
    public QuestionDetailResponse edit(@LoginUserId Long userId, @PathVariable Long answerId,
            @Valid @RequestBody AnswerRequest request) {
        return answerService.edit(userId, answerId, request);
    }
}
