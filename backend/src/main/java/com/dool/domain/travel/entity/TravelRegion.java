package com.dool.domain.travel.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 대한민국 17개 행정구역(시·도) + 울릉도·독도(총 19개 지역).
 * 프론트 도트 퍼즐 맵(frontend/src/utils/koreaMap.js)의 지역 코드와 1:1로 대응한다.
 */
@Getter
@RequiredArgsConstructor
public enum TravelRegion {

    SEOUL("서울특별시", "서울"),
    INCHEON("인천광역시", "인천"),
    GYEONGGI("경기도", "경기"),
    GANGWON("강원특별자치도", "강원"),
    CHUNGNAM("충청남도", "충남"),
    SEJONG("세종특별자치시", "세종"),
    DAEJEON("대전광역시", "대전"),
    CHUNGBUK("충청북도", "충북"),
    JEONBUK("전북특별자치도", "전북"),
    GWANGJU("광주광역시", "광주"),
    JEONNAM("전라남도", "전남"),
    GYEONGBUK("경상북도", "경북"),
    DAEGU("대구광역시", "대구"),
    ULSAN("울산광역시", "울산"),
    GYEONGNAM("경상남도", "경남"),
    BUSAN("부산광역시", "부산"),
    JEJU("제주특별자치도", "제주"),
    ULLEUNG("울릉도", "울릉"),
    DOKDO("독도", "독도");

    private final String displayName;
    private final String shortName;
}
