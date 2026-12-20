# DooL

커플이 함께 쓰는 픽셀 캐릭터 앱. 두 사람의 캐릭터와 펫이 사는 방을 꾸미고, 같이 공부하고, 편지를 주고받는다.
앱은 React Native(Expo 예정), 서버는 Spring Boot로 만든다.

## 폴더 구조

| 폴더 | 내용 |
|---|---|
| `backend/` | Spring Boot 4 · Java 17 · Gradle · JPA · MariaDB |
| `frontend/` | 앱. Expo(React Native) · JavaScript. 스프라이트는 `src/assets/sprites/`, 팔레트는 `src/pixel/palette.js`, 앱 아이콘·스플래시는 `assets/` |
| `tools/dot-studio/` | 스프라이트를 찍고 저장하는 브라우저 도트 편집기 (Node.js 18+) |
| `design/` | 로컬 디자인 작업물. `.gitignore`로 깃에서 빠져 있으니 코드에서 참조하지 말 것 |

## 실행 명령

```bash
# 백엔드 (backend 폴더에서)
docker compose up -d          # 로컬 MariaDB, 호스트 포트 3307
./gradlew bootRun             # Windows: gradlew.bat bootRun
./gradlew test                # DB 없이 H2 메모리 DB로 돈다

# 앱 (frontend 폴더에서)
npm install
npx expo start               # Expo Go 앱으로 QR 코드를 찍어서 실행
npx expo install <패키지>     # 패키지는 npm install 대신 이걸로 (SDK 버전에 맞춰 줌)

# 도트 공방 (저장소 루트에서)
node tools/dot-studio/server.cjs   # http://127.0.0.1:5179
```

- 서버 상태 확인은 `GET /actuator/health` 하나만 쓴다. 따로 헬스체크 컨트롤러를 만들지 않는다.
- 로컬 DB는 3306이 아니라 **3307**이다. 개발자 PC에 MySQL이 3306을 쓰고 있는 경우가 있어서 옮겼다.
- DB 접속 정보는 `application.yml`이 환경 변수(`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JPA_DDL_AUTO`, `PORT`)로 읽는다. 비밀 값을 파일에 커밋하지 않는다.

## 백엔드 규칙

- 패키지: `com.dool.domain.<기능>`(controller · service · repository · entity · dto), 공통은 `com.dool.global`
- 시각은 모두 한국 시간(Asia/Seoul) 기준
- `spring.jpa.open-in-view`는 꺼 두었다

## 픽셀 스프라이트 규칙

- 캐릭터 레이어는 24×32, 펫은 20×20, 배경 투명, 1배 크기 PNG
- 레이어 순서(아래 → 위): `body` → `shoes` → `bottom` → `outfit` → `hair` → `accessory`
- 원피스는 `outfit` 레이어에 `DRESS_`로 시작하는 이름으로 그린다. 원피스를 입으면 하의는 그리지 않는다
- 사용자가 색을 고르는 부분(머리, 의상 등)은 `palette.js`의 **기준색**으로 칠한다. 런타임에 기준색만 사용자 색으로 바뀐다
- 파일명은 영문 대문자 · 숫자 · `_`만 쓴다 (예: `hair/LONG_HAIR.png`)
- 확대할 때는 반드시 nearest(픽셀 그대로) 방식으로 그린다. 부드럽게 보간하면 도트가 뭉개진다

## 작업 흐름: Linear + GitHub

이슈는 Linear(팀 **DooL**, 키 `DL`)에서 관리하고, 코드는 GitHub `TheThreeMusketeers-TTM/DooL`에 올린다.
Claude는 Linear 커넥터로 이슈를 읽고 만들 수 있다. 작업을 시작하기 전에 해당 이슈를 읽고 그 범위 안에서만 작업한다.

### 이슈
- **프로젝트(Epic)를 만들고 그 아래에 이슈를 만든다.** 이슈는 반드시 프로젝트 아래에 넣는다
  - 프로젝트 이름: `[Epic N] 이름` (예: `[Epic 0] 초기 환경 세팅`)
  - 이슈 제목: `[Issue N-M] 이름` (예: `[Issue 0-1] 프로젝트 파일 생성`)
- 이슈 하나 = 하루 이틀 안에 끝낼 수 있는 일. 더 크면 나눈다
- 라벨은 **Type 1개 + Area 1개**
  - Type: `Feature` / `Bug` / `Refactor` / `Chore` / `Docs` / `Test`
  - Area: `Frontend` / `Backend` / `Infra`
- **Assignee(담당자)를 꼭 지정한다.** Linear에서 지정하면 동기화된 깃허브 이슈에도 같은 사람이 붙는다. 누가 맡을지 모르면 만들기 전에 물어본다
- 이슈 본문은 팀 양식(작업 목표 / 상세 작업 내용 체크리스트 / 제약 사항 / 관련 문서)을 따른다

### 브랜치
- `dev`에서 따서 만든다. 형식: `타입/DL-<이슈번호>` (예: `feat/DL-12`, `fix/DL-15`, `chore/DL-5`)
- 브랜치 타입은 커밋 타입과 같은 단어를 쓴다: `feat` / `fix` / `refactor` / `chore` / `docs` / `test`
- 이슈 번호가 이름에 있어야 Linear와 자동으로 연결된다. Linear가 제안하는 한글 섞인 브랜치 이름은 쓰지 않는다

### 커밋
- 형식: `타입: 설명 (DL-<이슈번호>)`
  - `feat: 인벤토리 슬롯 프리팹 추가 (DL-12)`
  - `fix: 저장 시 null 참조 수정 (DL-15)`
- 타입: `feat` 기능 / `fix` 버그 / `refactor` 구조 개선 / `chore` 설정·기타 / `docs` 문서 / `test` 테스트 코드
- 설명은 한국어로 쓴다

### PR
- 대상 브랜치는 `dev`
- 제목: `[DL-<이슈번호>] 설명` (예: `[DL-12] 인벤토리 슬롯 UI 구현`)
- **Assignee는 PR을 올리는 사람**으로 지정한다 (`gh pr create ... --assignee @me`)
- **라벨은 연결된 Linear 이슈와 같은 Type 1개 + Area 1개**를 단다 (`gh pr create ... --label Feature,Frontend`)
- 본문은 `.github/pull_request_template.md`를 채운다
- 본문 첫 줄은 `Closes #<깃허브 이슈 번호>`. `DL-<번호>`가 아니라 **깃허브 이슈 번호**를 쓴다
  - Linear 이슈마다 깃허브 이슈가 동기화돼 있다. 번호는 Linear 이슈의 첨부(attachments)에 있는 깃허브 이슈 링크에서 찾는다 (예: DL-5 ↔ #2)
  - 머지되면 깃허브 이슈가 닫히고, 동기화된 Linear 이슈도 Done이 된다. 브랜치 이름과 PR 제목의 `DL-<번호>`로도 Linear에 연결된다
- Push 전에 `dev`를 pull 받는다

### 머지
- `main`에 직접 push하지 않는다 (브랜치 보호)
- 기능 브랜치 → `dev`: **Squash merge** (PR 하나 = 커밋 하나)
- `dev` → `main`: 일반 머지
- 머지는 사람이 한다. Claude는 PR까지만 만든다
