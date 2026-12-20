package com.dool.domain.character.dto;

import java.util.Map;

/** 캐릭터 모습. 앱의 character 데이터와 같은 모양이다. 입지 않은 부위와 저장하지 않은 색은 없다 */
public record CharacterResponse(Map<String, String> parts, Map<String, String> colors) {
}
