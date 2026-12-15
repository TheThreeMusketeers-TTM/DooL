# DooL 백엔드

Spring Boot 4 · Java 17 · Gradle · JPA · MariaDB

## 실행

1. 로컬 DB 띄우기 (Docker 필요)

   ```bash
   cd backend
   docker compose up -d
   ```

2. 서버 실행

   ```bash
   ./gradlew bootRun        # Windows: gradlew.bat bootRun
   ```

3. 확인: http://localhost:8080/actuator/health → `{"status":"UP"}` (DB 연결까지 확인)

테스트는 DB 없이 메모리 DB(H2)로 돕니다.

```bash
./gradlew test
```

## 설정

`src/main/resources/application.yml`은 아래 환경 변수를 읽고, 없으면 로컬 기본값을 씁니다.
비밀 값은 커밋하지 말고 환경 변수나 `.env`(깃에서 제외됨)로 넣어주세요.

| 변수 | 기본값 |
|---|---|
| `DB_URL` | `jdbc:mariadb://localhost:3307/dool` |
| `DB_USERNAME` | `dool` |
| `DB_PASSWORD` | `dool` |
| `JPA_DDL_AUTO` | `none` |
| `PORT` | `8080` |

## 패키지 구조

```
com.dool
├── domain/      기능별 패키지 (user, couple, pet, study ...)
│   └── <기능>/  controller · service · repository · entity · dto
└── global/      공통 설정, 예외 처리
```
