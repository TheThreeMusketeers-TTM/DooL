package com.dool.domain.study.dto;

import com.dool.domain.study.entity.StudyTodo;
import java.time.LocalDate;
import java.util.List;

/** 오늘 할 일. partner 것은 보기만 한다 */
public record TodoListResponse(LocalDate today, List<Item> me, List<Item> partner) {

    public record Item(Long id, String content, boolean done) {

        public static Item of(StudyTodo todo) {
            return new Item(todo.getId(), todo.getContent(), todo.isDone());
        }
    }
}
