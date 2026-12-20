package com.dool.domain.character.dto;

import jakarta.validation.constraints.Size;
import java.util.Map;

/** 보낸 내용으로 통째로 바뀐다. 비워 둔 부위는 기본 아이템, 보내지 않은 색은 기본색이 된다. nickname은 없으면 그대로 둔다 */
public record SaveCharacterRequest(
        @Size(max = 8) String nickname,
        Map<String, String> parts,
        Map<String, String> colors) {
}
