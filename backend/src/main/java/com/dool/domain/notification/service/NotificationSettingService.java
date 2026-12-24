package com.dool.domain.notification.service;

import com.dool.domain.notification.dto.NotificationSettingsDto;
import com.dool.domain.notification.entity.NotificationSetting;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.entity.NotificationTypeSetting;
import com.dool.domain.notification.entity.PushToken;
import com.dool.domain.notification.repository.NotificationSettingRepository;
import com.dool.domain.notification.repository.NotificationTypeSettingRepository;
import com.dool.domain.notification.repository.PushTokenRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.util.EnumMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 기기 등록과 푸시 설정. 설정은 푸시에만 적용하고 앱 안의 알림 목록에는 항상 쌓인다 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationSettingService {

    private final NotificationSettingRepository settingRepository;
    private final NotificationTypeSettingRepository typeSettingRepository;
    private final PushTokenRepository pushTokenRepository;

    @Transactional
    public void register(Long userId, String token) {
        pushTokenRepository.save(new PushToken(checked(token), userId));
    }

    /** 내 기기가 아니면 그대로 둔다 */
    @Transactional
    public void unregister(Long userId, String token) {
        pushTokenRepository.findById(checked(token))
                .filter(saved -> saved.getUserId().equals(userId))
                .ifPresent(pushTokenRepository::delete);
    }

    public NotificationSettingsDto get(Long userId) {
        NotificationSetting setting = settingRepository.findById(userId)
                .orElseGet(() -> new NotificationSetting(userId, true, null, null));
        Map<NotificationType, Boolean> types = new EnumMap<>(NotificationType.class);
        for (NotificationType type : NotificationType.values()) {
            types.put(type, true);
        }
        typeSettingRepository.findByUserId(userId).forEach(t -> types.put(t.getType(), t.isPushOn()));
        return new NotificationSettingsDto(setting.isPushOn(), setting.getQuietStart(), setting.getQuietEnd(), types);
    }

    /** types에 없는 종류는 바꾸지 않는다. 방해 금지는 시작과 끝을 함께 넣거나 함께 비운다 */
    @Transactional
    public NotificationSettingsDto change(Long userId, NotificationSettingsDto request) {
        if (request.pushOn() == null || (request.quietStart() == null) != (request.quietEnd() == null)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        settingRepository.save(
                new NotificationSetting(userId, request.pushOn(), request.quietStart(), request.quietEnd()));
        if (request.types() != null) {
            request.types().forEach((type, on) -> {
                if (on == null) {
                    throw new BusinessException(ErrorCode.INVALID_INPUT);
                }
                typeSettingRepository.save(new NotificationTypeSetting(userId, type, on));
            });
        }
        return get(userId);
    }

    private static String checked(String token) {
        if (token == null || token.length() > PushToken.TOKEN_MAX
                || !token.matches("Expo(nent)?PushToken\\[[^\\]]+\\]")) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return token;
    }
}
