# BaseLOG 인수인계 문서

앞선 대화를 볼 수 없는 AI나 개발자가 이 저장소만 받아서 이어 개발할 수 있게 정리한 문서입니다.

- **작성일**: 2026-12-31 (한국 시간)
- **기준 코드**: 이 저장소 `dev`의 `9d32d8f`(PR #206), `main`의 `ebd325c`(1.5.6), 문서 저장소 `main`의 `b8db2e8`
- **확인 표시**
  - **[실행]** 작성할 때 리눅스에서 직접 돌려 본 것
  - **[코드]** 코드, 설정, GitHub 기록과 대조한 것
  - **[기록]** 지난 작업 메모에만 있고 코드로는 확인할 수 없는 것
  - **미확인** 확인하지 못한 것. 사실로 믿지 말고 먼저 확인하세요
- 비밀번호와 키 값은 적지 않았습니다. 환경변수 이름만 있습니다.

## 0. 먼저 읽을 것

1. **윈도우에서는 줄바꿈 설정을 끄고 클론해야 합니다.** 그냥 클론하면 Docker 빌드가 깨집니다([3-1](#3-1-클론-줄바꿈-주의)).
2. **`main`에 머지하면 실제 사이트에 바로 배포됩니다.** 평소 작업은 `dev`로 PR을 올립니다([8장](#8-작업-규칙)).
3. **`dev`에 아직 배포하지 않은 변경(PR #206)이 있습니다**([5장](#5-하다-만-기능)).
4. **`scripts/make-test-accounts.sh`는 지금 고장 나 있습니다.** 테스트 계정은 다른 스크립트로 만듭니다([3-4](#3-4-테스트-계정과-글)).
5. **이 프로젝트에는 `CLAUDE.md`가 없습니다.** 규칙이 흩어져 있어 [8장](#8-작업-규칙)에 모았습니다.

### 민서 님과 일하는 방식

- 설명은 항상 한국어로, 개발 환경은 윈도우 기준으로 합니다.
- 확신할 수 없으면 만들지 말고 먼저 물어봅니다.
- "가능해?", "어때?"는 의견을 묻는 말입니다. 답만 하고, "해줘"나 "ㄱㄱ"를 받은 뒤에 작업합니다. [기록]
- 디자인을 바꿀 때는 캡처를 먼저 보여 주고 확인을 받은 뒤 머지합니다. [기록]
- "배포해줘"는 릴리스 노트 작성부터 `main` 머지까지 전부 해 달라는 뜻입니다. [기록]

## 1. 프로젝트 목적과 기술 스택

BaseLOG는 티스토리 같은 개인 블로그 서비스입니다. 블로그를 "둥지"라고 부르고, 글을 쓰고 친구와 나누며, 출석하면 새가 자라고 둥지를 꾸밀 수 있습니다. 세 사람이 공통 설계를 만든 뒤, 이 저장소의 구현과 운영은 민서 님이 혼자 맡고 있습니다.

- 사이트: https://baselog.java21.net (지금 접속되는지는 **미확인**. 마지막 배포는 2026-12-11 00:58에 성공했습니다 [코드])
- 코드: https://github.com/AIGJ006/BaseLOG (공개 저장소)
- 설계 문서: https://github.com/AIGJ006/BaseLOG_DOCS (공개 저장소)

| 영역 | 쓰는 것 [코드] |
|---|---|
| 백엔드 | Java 21, Spring Boot 4.1.1, Spring Security(세션, OAuth2), Data JPA, JdbcClient, Maven Wrapper |
| 데이터 | PostgreSQL 18(`pg_trgm`), Flyway V1~V24(테이블 31개), Redis 7 |
| 파일 | MinIO 호환 저장소(`pgsty/silo` 이미지) |
| 화면 | React 18, TypeScript 6, Vite 8, React Router 7 |
| AI | Gemini API(`gemini-flash-lite-latest`), 로컬 대체용 Ollama(`qwen2.5:1.5b`) |
| 시험 | JUnit 5, Testcontainers, ArchUnit, Vitest, Testing Library, Playwright |
| 배포 | Docker Compose, GitHub Actions, nginx, blue·green 무중단 배포 |

## 2. 폴더 구조

```
BaseLOG/
├─ backend/                  Spring Boot 앱
│  ├─ src/main/java/com/team/blog/   기능 모듈 13개 + shared
│  ├─ src/main/resources/
│  │  ├─ application.yml             공통 설정. 한도와 주기 같은 수치는 모두 여기
│  │  ├─ application-local.yml       로컬용
│  │  ├─ application-prod.yml        운영용
│  │  ├─ db/migration/               Flyway V1~V24
│  │  └─ policy/                     금칙어, 예약어, 흔한 비밀번호 목록
│  ├─ src/test/                      단위·통합 시험, API 계약 복사본(contracts/)
│  └─ Dockerfile                     화면 빌드 → 앱 빌드 → 실행 이미지
├─ frontend/
│  ├─ src/pages/                     주소별 화면
│  ├─ src/features/                  기능별 부품
│  ├─ src/components/                공통 부품
│  ├─ src/api/                       서버 호출
│  ├─ src/styles/tokens.css          색 토큰(라이트·다크 쌍)
│  ├─ src/features/site-news/        공지와 릴리스 노트(.md 파일)
│  └─ e2e/                           Playwright 시험
├─ deploy/                   운영 서버용 compose, nginx, 배포 스크립트, 안내
├─ scripts/                  테스트 계정·글, 저장소 준비 스크립트
├─ .github/workflows/        ci, deploy, release, sonar, diagnose, make-admin
└─ docker-compose.yml        로컬 실행용
```

**백엔드 모듈**: `account` `category` `discovery` `inquiry` `interaction` `media` `moderation` `nest` `notification` `post` `spellcheck` `stats` `tag`, 그리고 공통인 `shared`. 모듈 안은 대체로 `web` → `application` → `domain` 순서이고 외부 연결은 `infra`에 둡니다.

**문서 저장소에서 먼저 볼 것**

| 파일 | 내용 |
|---|---|
| `docs/52-feature-architecture.md` | 모듈별 역할, 테이블, API 목록 |
| `docs/53-erd-current.md` | 현재 DB 구조(V24) |
| `.specify/memory/constitution.md` | 프로젝트 원칙 8개 |
| `specs/001`~`031` | 기능별 스펙 |
| `README.md`의 "정해진 것" | 날짜별 결정 표 |

코드 주석의 `docs/NN`, `specs/NNN` 경로는 문서 저장소 기준입니다.

## 3. 윈도우에서 실행, 빌드, 테스트

> 아래 PowerShell 명령은 코드와 설정을 보고 윈도우용으로 옮긴 것이며, **윈도우 PC에서의 실제 실행은 전부 미확인**입니다. 리눅스에서 같은 작업을 돌려 본 결과는 [3-7](#3-7-작성할-때-확인한-결과)에 있습니다.

준비물: Git(Git Bash 포함), Docker Desktop. 코드를 고칠 때는 JDK 21과 Node.js 22도 필요합니다. 테스트 계정 스크립트에는 Python 3이 필요합니다.

### 3-1. 클론 (줄바꿈 주의)

```powershell
git clone -c core.autocrlf=input https://github.com/AIGJ006/BaseLOG.git
cd BaseLOG
git switch dev
```

`-c core.autocrlf=input`을 빼면 안 됩니다. 저장소에 `.gitattributes`가 없어서, Git for Windows에서 흔히 쓰는 `autocrlf=true`로 받으면 셸 스크립트가 CRLF로 바뀝니다. 리눅스에서 `autocrlf=true`로 클론해 재현했습니다. [실행]

- `backend/mvnw`: `/bin/sh^M: bad interpreter`로 Docker 빌드가 멈춥니다.
- `scripts/minio-init.sh`: `set: -: invalid option`으로 실패하고, 이 작업이 끝나야 뜨는 앱도 뜨지 않습니다.

이미 CRLF로 받았다면 새 폴더에 위 명령으로 다시 클론하는 편이 안전합니다.

### 3-2. 전체 실행 (Docker)

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
docker compose logs -f app
```

| 주소 | 내용 |
|---|---|
| http://localhost:8080 | 사이트 |
| http://localhost:8025 | Mailpit(가입 인증 메일 확인) |

- `.env.example`을 복사한 그대로도 기본 기능은 뜹니다. 소셜 로그인과 Gemini는 키를 넣어야 켜집니다.
- 쓰는 포트는 8080, 5432, 6379, 9000, 1025, 8025입니다. 겹치면 앱이 뜨지 않습니다. 확인: `Get-NetTCPConnection -LocalPort 8080`
- 처음에는 Ollama 모델(약 1GB)을 뒤에서 내려받습니다. 앱은 기다리지 않고 뜹니다.
- 끄기: `docker compose down`. **`-v`를 붙이면 로컬 DB와 사진까지 지워집니다.**

### 3-3. 환경변수

로컬은 `.env`, 운영은 GitHub Secrets와 Variables에 넣습니다. `.env`는 커밋되지 않습니다.

**로컬 `.env`** [코드]

| 구분 | 이름 |
|---|---|
| 필수 | `POSTGRES_PASSWORD` `STORAGE_ROOT_USER` `STORAGE_ROOT_PASSWORD` |
| DB 이름 | `POSTGRES_DB` `POSTGRES_USER` |
| Google 로그인 | `GOOGLE_CLIENT_ID` `GOOGLE_CLIENT_SECRET` |
| GitHub 로그인 | `GITHUB_CLIENT_ID` `GITHUB_CLIENT_SECRET` |
| AI | `GEMINI_API_KEY` `OLLAMA_MODEL` |
| 저장소 앱 키 | `BLOG_IMAGE_STORAGE_ACCESS_KEY` `BLOG_IMAGE_STORAGE_SECRET_KEY` (compose로 띄우면 비워도 됨) |
| 주소 | `BLOG_IMAGE_PUBLIC_BASE_URL` `BLOG_SITE_BASE_URL` `BLOG_SEO_DEFAULT_OG_IMAGE_URL` |
| 메일 | `SPRING_MAIL_HOST` `SPRING_MAIL_PORT` `BLOG_MAIL_FROM` `BLOG_MAIL_LINK_BASE_URL` |
| 약관 버전 | `BLOG_AGREEMENT_TERMS_VERSION` `BLOG_AGREEMENT_PRIVACY_VERSION` `BLOG_AGREEMENT_AI_VERSION` `BLOG_AGREEMENT_AI_EFFECTIVE_DATE` |
| 테스트 계정 | `TEST_ACCOUNT_PASSWORD` |

**운영 GitHub Secrets** [코드]. 실제로 채워져 있는지는 권한상 볼 수 없어 **미확인**이지만, 필수 값이 비면 배포가 건너뛰거나 실패하는데 마지막 배포는 성공했습니다.

| 구분 | 이름 |
|---|---|
| 서버 접속 | `SSH_ADDRESS` `SSH_PORT` `SSH_ID` `SSH_PASSWORD` |
| DB | `DB_ADDRESS` `DB_PORT` `DB_NAME` `DB_USERNAME` `DB_PASSWORD` `DB_SCHEMA` |
| 사이트 | `SITE_URL` `APP_PORT` (Variables에 넣어도 됨) |
| 저장소 | `STORAGE_ROOT_USER` `STORAGE_ROOT_PASSWORD` `BLOG_IMAGE_STORAGE_ACCESS_KEY` `BLOG_IMAGE_STORAGE_SECRET_KEY` |
| 메일 | `SPRING_MAIL_HOST` `SPRING_MAIL_PORT` `SPRING_MAIL_USERNAME` `SPRING_MAIL_PASSWORD` `BLOG_MAIL_FROM` |
| 로그인 | `GOOGLE_CLIENT_ID` `GOOGLE_CLIENT_SECRET` `OAUTH_GITHUB_CLIENT_ID` `OAUTH_GITHUB_CLIENT_SECRET` |
| AI·품질 | `GEMINI_API_KEY` `SONAR_TOKEN` `SONAR_HOST_URL`(선택) |
| Variables(선택) | `COMPOSE_PROFILES` `OLLAMA_ENABLED` `OLLAMA_MODEL` `BLOG_AI_TAG_SUGGEST_ENABLED` |

### 3-4. 테스트 계정과 글

`DEVELOPMENT.md`가 안내하는 `make-test-accounts.sh`는 가입에 이메일 코드가 필요해진 뒤(PR #119) 고쳐지지 않았습니다. 가입이 실패해도 "완료!"라고 나옵니다. [실행] 대신 **Git Bash**에서 아래처럼 합니다.

```bash
# 앱을 띄운 상태로, 저장소 루트에서. 비밀번호는 직접 정해서 .env의 TEST_ACCOUNT_PASSWORD에도 같은 값을 넣는다
read -rs E2E_PASSWORD && export E2E_PASSWORD
bash scripts/make-e2e-account.sh test1@example.com:tester1:admin test2@example.com:tester2
bash scripts/make-test-posts.sh
```

- 비밀번호는 8~16자에 대문자, 소문자, 숫자, 특수문자를 섞고, 이메일 앞부분을 넣지 않습니다.
- `:admin`을 붙이면 관리자가 됩니다.
- 계정 스크립트는 `python3` 명령을 씁니다. 윈도우 Git Bash에서 `python3`가 바로 잡히는지는 **미확인**입니다.

### 3-5. 코드를 고치면서 돌리기

**화면**: 앱을 8080에 띄워 둔 채로 실행합니다. http://localhost:5173 에서 저장하는 즉시 반영됩니다.

```powershell
cd frontend
npm ci
npm run dev
```

PowerShell이 `npm.ps1` 실행을 막으면 `npm.cmd`를 씁니다.

**백엔드**: 컨테이너로 확인하려면 `docker compose up -d --build app`이 가장 간단합니다. IntelliJ에서 직접 띄우려면 먼저 나머지만 켭니다.

```powershell
docker compose up -d --wait postgres redis minio mailpit
docker compose run --rm minio-init
```

그다음 `BlogApplication` 실행 설정에 환경변수를 넣습니다: `SPRING_PROFILES_ACTIVE=local`, `POSTGRES_PASSWORD`(`.env`와 같은 값), `SPRING_MAIL_HOST=localhost`, `BLOG_IMAGE_STORAGE_ACCESS_KEY`, `BLOG_IMAGE_STORAGE_SECRET_KEY`. 저장소 키 두 개는 앱이 뜨는 데 필요하고, `.env`에서 비워 뒀다면 `docker-compose.yml`의 `minio-init`에 적힌 로컬 기본값을 씁니다. IntelliJ 실행은 **미확인**입니다.

### 3-6. 빌드와 테스트

```powershell
# 화면
cd frontend
npm run lint
npm test
npm run build

# 백엔드. Docker Desktop이 켜져 있어야 한다
cd ..\backend
.\mvnw.cmd spotless:apply     # 코드 모양 맞추기
.\mvnw.cmd test               # 단위 시험만
.\mvnw.cmd verify             # 단위 + 통합 + 모듈 경계 + 코드 모양 검사
```

하나만 돌릴 때는 아래처럼 합니다. 리눅스의 `./mvnw`로는 같은 옵션이 동작했습니다. [실행]

```powershell
# 단위 시험 하나
.\mvnw.cmd test "-Dtest=ModuleBoundaryTest"
# 통합 시험 하나 (NoUnitTest는 단위 시험을 건너뛰려고 적는 없는 이름)
.\mvnw.cmd verify "-Dit.test=LikePurgeServiceIT" "-Dtest=NoUnitTest" "-Dsurefire.failIfNoSpecifiedTests=false"
```

**E2E(Playwright)**: `npx playwright install chromium`을 한 번 한 뒤 `npm run test:e2e`. 시험 회원과 환경변수가 많이 필요하므로 `.github/workflows/ci.yml`의 `e2e` 작업을 그대로 따라 하세요. 로그인 한도 같은 앱 설정도 거기 있습니다. 쓰던 DB에서는 트렌딩·알림 시험이 다른 데이터와 섞여 실패할 수 있으니 빈 DB가 좋습니다. [기록]

### 3-7. 작성할 때 확인한 결과

2026-12-31, 리눅스, `dev` `9d32d8f` 기준입니다.

| 항목 | 결과 |
|---|---|
| 화면 린트, 빌드 | 통과 |
| 화면 시험(Vitest) | 1,196개 통과 |
| 백엔드 단위 시험 | 914개 통과 |
| 백엔드 통합 시험 | 3,365개 중 실패 0, 건너뜀 55(성능·Ollama 시험 등 따로 켜야 도는 것 포함) |
| E2E(Playwright) | 68개 통과, 28개 건너뜀(PC·폰 한쪽에서만 도는 시험) |
| 앱 실행 | compose로 DB·Redis·저장소·메일을 띄우고 jar로 앱 실행, 첫 화면 200 |
| `docker compose up --build`로 앱 이미지 만들기 | **미확인**. 작성 환경에서 Maven 내려받기가 막혀 실패했습니다. 같은 Dockerfile을 쓰는 운영 배포는 2026-12-11에 성공했습니다 |
| `npm run format:check` | 실패. `frontend/public/google715d47dfd45c0603.html` 하나 때문이며 CI는 이 검사를 돌리지 않습니다 |

## 4. 완료한 기능

1.5.6까지 운영에 배포됐습니다. "스펙"은 문서 저장소 `specs/`의 번호입니다. 코드가 있는 것과 관련 시험 통과를 확인했고, 화면을 하나씩 눌러 보지는 않았습니다.

| 기능 | 내용 | 모듈 | 스펙 |
|---|---|---|---|
| 계정 | 이메일 6자리 코드 가입, Google·GitHub 로그인, 비밀번호 재설정, 프로필 | account | 001 |
| 글쓰기 | 마크다운, 3단계 자동 저장(브라우저 → Redis → DB), 본문 정화 | post | 002 |
| 사진·첨부 | 사진 직접 업로드, 첨부파일(글당 5개, 10MB), 글 썸네일 | media | 003, 018, 019 |
| 공개 범위 | 전체 공개, 친구 공개, 나만 보기. 볼 수 없는 글은 404 | post | 004, 020 |
| 읽기 | 홈, 둥지, 글 상세 | discovery | 005 |
| 내 둥지 관리 | 글, 카테고리, 통계, 휴지통(30일) | post, category, stats | 006, 017, 028 |
| 댓글·좋아요·조회수 | 답글, 비밀 댓글 포함 | interaction | 007, 009 |
| 태그 | 자동 완성, 태그별 글, AI 태그 추천 | tag | 008, 013 |
| 친구·피드 | 요청 후 수락. 처음 만든 팔로우를 대체 | account, discovery | 020 |
| 알림 | 화면 안 알림 | notification | 011 |
| 트렌딩·검색 | 인기 글, 글과 사람 검색, 사이트맵 | discovery | 012 |
| 신고·정지 | 신고 처리, 숨김, 회원 정지, 관리자 회원 목록 | moderation | 014, 026 |
| 탈퇴·복구 | 30일 유예 | account | 015 |
| 다크 모드·설정 | 시스템, 라이트, 다크 | frontend | 016, 027 |
| 새 키우기 | 출석, 포인트, 새 4단계, 장식, 사계절 배경 | nest | 021 |
| 맞춤법 검사 | 버튼을 누를 때만, 회원당 하루 30회 | spellcheck | 022 |
| 문의 | 회원 문의와 관리자 답변 | inquiry | 023 |
| 통계 | 관리자 통계, 둥지별 방문자 | stats | 024, 031 |
| 둥지 배너 | 사진 또는 색 | media, account | 025 |
| 고정 글 | 둥지당 최대 3개 | post | 029 |
| 공동 작업자 | 친구 최대 3명이 제목과 본문 수정 | post | 030 |
| 공지·업데이트 소식 | `.md` 파일로 작성 | frontend | 없음 |
| 검색 엔진 노출 | robots.txt, 화면별 메타, 구글·네이버 소유 확인 | discovery, shared | 없음 |

## 5. 하다 만 기능

| 항목 | 지금 상태 | 남은 것 |
|---|---|---|
| **PR #206** | `dev`에만 있고 배포 전입니다. 목록 화면을 새로 고쳐도 옛 목록이 보이던 버그 수정, [삭제] 글자 대비, PR마다 E2E 실행, 시험용 Redis 안정화가 들어 있습니다 [코드] | 다음 릴리스에 포함 |
| **약관·처리방침** | 이용약관에는 "초안", 처리방침에는 "자리 표시 문구"라는 안내가 사이트에 그대로 보입니다(`TermsPage.tsx`, `SettingsPage.tsx`, `PrivacyPage.tsx`) [코드] | 문구 확정, 안내 제거. 버전을 올리면 회원에게 다시 동의를 받게 됩니다 |
| **금칙어·흔한 비밀번호** | 임시 목록입니다. 금칙어 9개, 비밀번호 20개이고 파일에 `TODO(팀)`이 남아 있습니다 [코드] | 실제 목록으로 교체 |
| **둥지 방문자 수 보호** | 쿠키를 받지 않는 요청이 반복되면 방문자 수가 부풀 수 있습니다. PR #175에서 고치기로 답했지만 `BlogVisitRecordService`에 아직 없습니다 [코드] | IP 기준 보조 제한 추가 |
| **사진 기능 확인** | 스펙 003에 미완료 작업이 7개 있습니다. 서버 경유 업로드(T099, T100)는 쓰지 않기로 하고 코드를 지웠습니다 | 실제 아이폰·맥 사파리 확인(T091)이 실질적으로 남은 일 |

## 6. 남은 일 (우선순위 순)

순서는 작성자의 제안입니다. 1~3은 이어서 개발하는 데 바로 걸리는 일입니다.

1. **`.gitattributes` 추가**: `*.sh`와 `mvnw`를 `eol=lf`로, `*.cmd`를 `eol=crlf`로 고정해 윈도우 클론 문제를 없앱니다.
2. **`make-test-accounts.sh` 수정**: 가입 코드 흐름을 쓰는 `make-e2e-account.sh`를 부르게 바꾸고, `DEVELOPMENT.md` 안내도 `sh`에서 `bash`로 고칩니다.
3. **`dev`의 PR #206 릴리스**: 다음 버전은 1.5.7입니다. 절차는 [8-3](#8-3-릴리스와-배포)에 있습니다.
4. **운영 DB와 사진 백업 확인**: 저장소에는 백업 작업이 없습니다 [코드]. DB가 서버 안 컨테이너라 서버를 잃으면 데이터도 잃습니다. 서버에서 따로 백업하는지는 **미확인**입니다.
5. **약관·처리방침 확정**([5장](#5-하다-만-기능)).
6. **둥지 방문자 수 IP 제한**([5장](#5-하다-만-기능)).
7. **SonarQube 새 지적 8건 정리**: 2026-12-11 PR #206 분석 기준입니다. 자동 아침 점검은 Claude 예약 작업이라 구독이 끝나면 멈춥니다. 이후에는 Actions의 `sonar` 실행 로그에서 "신뢰성 문제·보안 핫스팟 목록" 단계를 직접 봅니다.
8. **금칙어·흔한 비밀번호 목록 교체**([5장](#5-하다-만-기능)).
9. **오래된 문서 고치기**: `README.md`의 "1.5.4까지 릴리스 17번"(실제 1.5.6, 19번)과 "평일 17:45 릴리스"(자동 준비는 꺼졌고 요청할 때만 함), `DEVELOPMENT.md`의 모듈 목록(`nest`, `stats`, `inquiry`, `spellcheck` 누락).
10. **GitHub Actions 버전 올리기**: Node.js 20용 액션이 지원 종료 경고를 냅니다. 지금은 Node.js 24로 강제 실행되어 동작합니다.
11. **사파리에서 사진 업로드 확인**([5장](#5-하다-만-기능)).

**민서 님이 정해야 할 것** [기록]: 약관 주소를 `/terms` 하나로 합칠지, 시험용 사이트를 따로 둘지.

## 7. 주요 결정, 실패한 시도, 알려진 버그

### 7-1. 주요 결정과 이유

| 결정 | 이유 |
|---|---|
| 앱 하나를 모듈로 나눔(모듈러 모놀리스) | 배포는 단순하게 두고 기능 사이 경계는 지키려고. `ModuleBoundaryTest`가 검사합니다 [코드] |
| JWT 대신 세션 쿠키 + CSRF 토큰 | 공통 설계 원칙. 화면과 API가 같은 도메인이고 세션은 Redis에 둡니다 [코드] |
| 볼 수 없는 글은 403이 아니라 404 | 비공개 글이 있다는 사실도 숨기려고 [코드] |
| DB는 추가만 함 | 무중단 배포 중 옛 앱과 새 앱이 같은 DB를 함께 쓰기 때문에 [코드] |
| 운영 DB를 서버 안 컨테이너로 | 발급받은 외부 DB(Crowfoot)가 `pg_trgm` 확장을 지원하지 않아서 [코드] |
| `main` 머지 때만 배포 | 한때 `dev` 머지로 배포했지만, 로컬에서 먼저 확인하려고 되돌림(PR #79 → #103) [코드] |
| 가입 전에 이메일 코드 확인 | 인증하지 않은 계정이 생기지 않게. 확인과 횟수 증가는 Redis Lua 하나로 처리 [코드] |
| 맞춤법 검사는 버튼을 누를 때만 | Gemini 무료 한도를 아끼려고 [코드] |
| 비공개·친구 공개 글은 Gemini로 보내지 않음 | 개인 글을 외부로 내보내지 않으려고. 운영 서버는 Ollama가 기본으로 꺼져 있습니다 [코드] |
| 팔로우를 친구로 바꿈 | 민서 님 요청(PR #76). 기존 팔로우 기록은 삭제됨 [코드] |
| PC는 창을 줄여도 배치를 유지 | 민서 님 요청. 좁은 화면 CSS는 `(pointer: coarse)`에서만 적용 [코드] |
| 홈만 한 줄 목록, 둥지·검색·태그는 카드 | 화면이 틀에 박힌 느낌이라는 의견으로 민서 님이 선택(PR #203) [기록] |

### 7-2. 시도했다가 실패하거나 되돌린 것

| 시도 | 결과와 교훈 |
|---|---|
| Crowfoot PostgreSQL로 운영 | V1의 `CREATE EXTENSION pg_trgm`에서 권한 오류. 서버 안 DB로 바꿈(PR #36) |
| Gemini 모델 이름 `gemini-flash-lite` | 없는 모델이라 404. 시험도 틀린 이름을 확인하고 있어 못 잡음. `gemini-flash-lite-latest`로 고침(PR #57) |
| `dev`를 head로 릴리스 PR 머지 | 머지 뒤 브랜치 자동 삭제가 켜져 있어 `dev`가 지워짐. 반드시 `release/vX.Y.Z`를 만들어 씀 |
| nginx가 앱 주소를 한 번만 찾게 둠 | 앱을 다시 만들면 옛 주소로 보냄. Docker DNS로 다시 찾게 함(PR #37) |
| 클라우드플레어 뒤에서 `$scheme` 사용 | `http`로 잡혀 구글 로그인이 `redirect_uri_mismatch`. 사이트 주소의 스킴으로 고정(PR #43) |
| edge를 `127.0.0.1`에만 열어 둠 | 서버 앞단 nginx가 바뀐 뒤 전체 502. 내부망 주소에도 열음(PR #190) |
| 환불 SQL을 배포 때 한 번만 실행 | 전환 중 옛 앱에서 산 것이 빠질 수 있음. 다음 배포에 같은 SQL을 한 번 더 넣음(V17, V20) |
| 긴 문자열에 복잡한 정규식 | 로그 가림과 맞춤법 입력 정리에서 스택 넘침. 정규식을 단순하게 바꿈 |
| 새 장식(안경, 모자, 소품) 여러 종류 | 새 단계마다 위치가 안 맞아 빼고 포인트를 환불함. 지금 있는 선글라스는 단계별 그림을 따로 씀 |
| 픽셀·레트로 전체 디자인 | 시안만 만들고 "가볍게 손보기"로 바꿈. 머지하지 않음 [기록] |
| SonarQube S107 정리(PR #186) | 매개변수를 9개에서 8개로 줄여도 기준(7개)을 넘어 의미가 없어 닫음 |

### 7-3. 알려진 버그와 주의점

- 윈도우 기본 설정으로 클론하면 실행되지 않습니다([3-1](#3-1-클론-줄바꿈-주의)). [실행]
- `make-test-accounts.sh`가 실패해도 성공처럼 보입니다([3-4](#3-4-테스트-계정과-글)). [실행]
- 운영 1.5.6에는 목록 화면을 새로 고쳐도 최대 30분 전 목록이 보일 수 있는 버그가 있습니다. `dev`에서는 고쳤습니다. [코드]
- Actions가 Maven 내려받기 실패(`repo.maven.apache.org`)로 가끔 멈춥니다. 실패한 작업만 다시 돌리면 됩니다. `dev`의 마지막 `sonar` 실행(2026-12-11)도 이 이유로 빨간색입니다. [코드]
- SonarQube의 `java:S2259` 지적은 대부분 `JdbcClient` 관련 오탐으로 판단해 고치지 않았습니다. [기록]
- 출석 요청 중에 다른 계정으로 바꿔 로그인하면 앞 계정의 출석 알림이 잠깐 보일 수 있습니다. 포인트는 맞게 들어가서 그대로 두기로 했습니다(PR #185). [코드]
- 서버 앞단 nginx와 도메인은 별도 서버 담당자가 관리합니다. 502가 나면 Actions의 `diagnose`를 실행해 우리 앱 문제인지 먼저 가립니다. [기록]
- `SONAR_TOKEN`은 만료일이 있습니다. 2026-12-11까지는 동작했고, 지금 유효한지는 **미확인**입니다.
- 2026-12-31(KST) `sonar` 실행이 두 번 모두 SonarQube 서버 접속 실패로 끝났습니다. 시험은 통과했고 분석만 못 했습니다. 서버가 꺼졌는지, 접속이 막혔는지, 지금 복구됐는지는 **미확인**입니다. 머지와 배포는 막지 않습니다. 계속 실패하면 서버 관리자(강사)에게 확인합니다. [코드]

## 8. 작업 규칙

### 8-1. `CLAUDE.md`에 대하여

이 저장소와 문서 저장소의 모든 브랜치와 기록을 찾아봤지만 `CLAUDE.md`도 `AGENTS.md`도 없었습니다. [코드] 민서 님 PC에만 있는 파일이 있는지는 **미확인**입니다. 아래는 실제로 규칙 역할을 하던 곳에서 모은 것입니다.

출처: 문서 저장소의 `constitution.md`, `.coderabbit.yaml`, PR 템플릿, `README.md`, 코드의 검사 시험, 지난 작업 메모.

### 8-2. 코드 규칙

**설계**
- 다른 모듈의 `infra`, `web`, `config`, 엔티티, 저장소를 직접 쓰지 않습니다. `application`의 공개 서비스와 포트, `domain`의 값 타입, `shared.event`의 이벤트로만 연결합니다.
- 권한은 화면에서 숨기는 것으로 끝내지 않고 서버 서비스에서 다시 검사합니다. 현재 사용자는 세션에서만 꺼냅니다.
- 본문 HTML은 서버 렌더러 하나만 만들고 허용 목록으로 정화합니다.
- 알림, AI, 조회수 같은 부가 기능이 실패해도 글쓰기와 읽기는 되어야 합니다.
- 한도와 주기 같은 수치는 `application.yml`에 둡니다.

**DB**
- 이미 배포된 Flyway 파일은 절대 고치지 않습니다. 새 번호(다음은 V25)로 추가합니다.
- 테이블과 nullable 칸을 추가만 합니다. 삭제나 이름 변경은 배포 중 옛 앱을 깨뜨립니다.
- 새 테이블을 만들면 `FlywayBaselineIntegrationTest`의 개수 상수도 고칩니다.

**API 오류**: 본문은 `{code, message, errors, details}`, `errors`는 항상 배열, 메시지 끝에 마침표 없음, 요청이 너무 잦으면 429 `TOO_MANY_REQUESTS`.

**화면**
- 색 값을 직접 쓰지 않습니다. `tokens.css`에 라이트·다크 쌍을 먼저 추가합니다. `noRawColors.test.ts`가 검사합니다.
- 좁은 화면용은 `@media (max-width: …) and (pointer: coarse)`로 씁니다.
- 문구는 한국어로, "블로그" 대신 "둥지", "발행" 대신 "등록"을 씁니다.
- 이모지 대신 `LineIcon`을 쓰고, 모서리는 2px입니다.
- AI 동의 문구를 바꾸면 `aiConsentText.ts`와 `application.yml`의 버전을 함께 올립니다.

**시험과 비밀값**
- 권한과 데이터 규칙은 H2가 아닌 실제 PostgreSQL(Testcontainers)로 시험합니다.
- 비밀값은 `.env`와 GitHub Secrets에만 둡니다. 저장소가 공개이므로 코드, 문서, 이슈, 로그에 남기지 않습니다.
- 운영에서 `blog.nest.dev-tools`를 켜지 않습니다. 포인트를 마음대로 넣을 수 있는 시험용 기능입니다.

**문서**: API 계약을 바꾸면 문서 저장소의 스펙과 `backend/src/test/resources/contracts/` 복사본을 함께 고칩니다. 새 기능은 스펙 → 계획 → 작업 목록 → 구현 순서로 진행해 왔습니다. 문서 저장소의 `.claude/skills/speckit-*`는 Claude용 명령이지만 내용은 일반 마크다운이라 다른 AI도 읽고 따라 할 수 있습니다.

### 8-3. 릴리스와 배포

**평소 작업**: `dev`에서 `feature/<이름>` → `dev`로 PR → CI 통과 → 머지. 서버에는 올라가지 않습니다. 브랜치 보호가 없어 CI가 실패해도 머지 단추가 눌리니 직접 확인해야 합니다. [코드]

**릴리스** (사이트에 배포됨)

1. `frontend/src/features/site-news/releases/vX.Y.Z.md`를 씁니다. 형식은 같은 기능 폴더의 `README.md`에 있습니다. 제목은 "BaseLOG (앞 버전) 배포 이후 수정사항"입니다.
2. `CHANGELOG.md` 맨 위에 요약을 더하고, `ReleasesPage.test.tsx`의 최신 버전 값을 고칩니다.
3. 이것을 `dev`에 머지한 뒤 `release/vX.Y.Z` 브랜치를 만들어 `main`으로 PR을 올립니다. **`dev`를 바로 head로 쓰지 않습니다.**
4. CI 통과 뒤 머지하면 `deploy`가 배포하고 `release`가 GitHub 릴리스를 만듭니다. `deploy` 성공을 꼭 확인합니다.

- 릴리스 노트에는 사용자에게 보이는 변화만 씁니다. 리팩터링, SonarQube, CodeRabbit 내용은 넣지 않습니다. 화면이 바뀐 항목에는 전후 캡처를 붙입니다. [기록]
- 급한 수정은 `main`에서 `hotfix/<이름>`을 만들어 `main`에 머지하고, 같은 변경을 `dev`에도 합칩니다.
- 되돌리기는 `main`에서 릴리스 머지를 revert하는 PR로 합니다. DB 변경은 되돌아가지 않습니다.
- 서버에서 `docker compose down -v`를 실행하면 운영 데이터가 지워집니다. 절대 쓰지 않습니다.
- 자세한 배포 설정은 [deploy/README.md](deploy/README.md)에 있습니다.

## 9. Claude 구독이 끝나면 멈추는 것

- **SonarQube 평일 08:00 점검**: Claude 예약 작업입니다. [6장](#6-남은-일-우선순위-순) 7번처럼 직접 확인합니다. 예약은 켜져 있지만 마지막 실행 기록은 2026-10-22입니다.
- **릴리스 준비 예약**: 2026-10-16부터 이미 꺼져 있습니다. [8-3](#8-3-릴리스와-배포) 절차를 직접 따릅니다.
- **Claude 프로젝트의 파일과 작업 메모**: 화면 캡처, 보고서, 포트폴리오 자료, 보안 핫스팟 판정 기록은 저장소에 없습니다. 필요하면 구독이 끝나기 전에 내려받으세요.

GitHub Actions(시험, 배포, 릴리스, SonarQube 분석)는 Claude와 별개로 동작합니다. CodeRabbit은 연결돼 있지만 별이 10개 미만인 저장소라 자동 리뷰를 하지 않는다고 안내합니다(PR #207). 필요하면 PR의 CodeRabbit 댓글에서 "Trigger review"를 체크합니다. [코드]
