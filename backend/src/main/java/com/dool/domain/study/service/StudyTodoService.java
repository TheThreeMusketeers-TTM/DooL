package com.dool.domain.study.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.study.dto.TodoListResponse;
import com.dool.domain.study.entity.StudyTodo;
import com.dool.domain.study.repository.StudyTodoRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StudyTodoService {

    static final int PER_DAY_MAX = 30;

    private final StudyTodoRepository studyTodoRepository;
    private final CoupleRepository coupleRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public TodoListResponse getToday(Long userId) {
        Couple couple = findCouple(userId);
        LocalDate today = LocalDate.now(clock);
        return new TodoListResponse(today, itemsOf(userId, today),
                itemsOf(couple.partnerOf(userId).getId(), today));
    }

    @Transactional
    public TodoListResponse.Item add(Long userId, String rawContent) {
        Couple couple = findCouple(userId);
        String content = rawContent == null ? "" : rawContent.trim();
        LocalDateTime now = LocalDateTime.now(clock);
        if (content.isEmpty() || content.length() > StudyTodo.CONTENT_MAX
                || studyTodoRepository.countByUserIdAndTodoDate(userId, now.toLocalDate()) >= PER_DAY_MAX) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        User me = couple.partnerOf(couple.partnerOf(userId).getId());
        return TodoListResponse.Item.of(studyTodoRepository.save(StudyTodo.of(me, content, now)));
    }

    @Transactional
    public TodoListResponse.Item check(Long userId, Long todoId, boolean done) {
        StudyTodo todo = findMine(userId, todoId);
        todo.check(done);
        return TodoListResponse.Item.of(todo);
    }

    @Transactional
    public void delete(Long userId, Long todoId) {
        studyTodoRepository.delete(findMine(userId, todoId));
    }

    private List<TodoListResponse.Item> itemsOf(Long userId, LocalDate day) {
        return studyTodoRepository.findByUserIdAndTodoDateOrderById(userId, day).stream()
                .map(TodoListResponse.Item::of)
                .toList();
    }

    /** 상대 것은 없는 것처럼 답한다 */
    private StudyTodo findMine(Long userId, Long todoId) {
        return studyTodoRepository.findByIdAndUserId(todoId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.STUDY_TODO_NOT_FOUND));
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }
}
