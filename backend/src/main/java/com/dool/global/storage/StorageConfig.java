package com.dool.global.storage;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.web.server.MimeMappings;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.server.servlet.ConfigurableServletWebServerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 서버 폴더에 저장한 파일을 {urlPrefix}/** 주소(기본 /files/**)로 열어 준다.
 * /api 밖이라 토큰 없이 열린다(앱의 Image·영상 재생기에서 헤더를 붙이기 번거로워서). 대신 파일 이름이 UUID라 추측할 수 없다.
 * S3로 바꾸면 S3 주소로 바로 열리므로 이 주소는 쓰지 않는다.
 */
@Configuration
@EnableConfigurationProperties(StorageProperties.class)
@RequiredArgsConstructor
public class StorageConfig implements WebMvcConfigurer {

    private static final String LOCAL = "local";

    private final StorageProperties properties;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        if (!isLocal()) {
            return;
        }
        String location = LocalFileStorage.rootOf(properties).toUri().toString(); // 예: file:///C:/.../uploads/
        registry.addResourceHandler(pathPattern())
                .addResourceLocations(location.endsWith("/") ? location : location + "/");
    }

    /** 서버 기본 목록에 없는 확장자(heic, heif)는 octet-stream으로 나가서, 파일을 열 때 쓰는 Content-Type을 서버에 알려 준다 */
    @Bean
    public WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> uploadMimeMappings() {
        return factory -> {
            MimeMappings mappings = new MimeMappings();
            for (FileFormat format : FileFormat.values()) {
                mappings.add(format.savedExtension(), format.contentType());
            }
            factory.addMimeMappings(mappings);
        };
    }

    /** 브라우저가 파일 내용을 보고 형식을 짐작하지 않게 한다 (사진인 척한 HTML 실행 방지) */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        if (!isLocal()) {
            return;
        }
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                response.setHeader("X-Content-Type-Options", "nosniff");
                return true;
            }
        }).addPathPatterns(pathPattern());
    }

    private boolean isLocal() {
        return properties.type() == null || LOCAL.equals(properties.type());
    }

    private String pathPattern() {
        return LocalFileStorage.trimTrailingSlash(properties.urlPrefix()) + "/**";
    }
}
