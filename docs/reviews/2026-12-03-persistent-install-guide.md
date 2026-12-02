# 설치 안내 상시 표시 — 구현·검증 기록

- 기준: origin/main ac3c85da, 브랜치 codex/persistent-install-guide. 미커밋 구현.
- 범위: main.tsx의 배너 연결, AppInstallBanner.tsx/css, 격리된 브라우저 시험 페이지.
- 배포·커밋·push 없음. 기존 작업 디렉터리 변경 없음.
- 테스트용 Firebase 환경값으로 frontend npm run build 성공. 기존 chunk 크기 및 dynamic import 경고 발생.
- 로컬 브라우저에서 수동 안내 펼침, 360px 배치, 모의 beforeinstallprompt 취소 후 안내 유지, 모의 appinstalled 후 숨김 확인.
- 실제 OS 설치 및 설치 앱 실행은 미검증. 일반 브라우저 탭에서는 기존 설치 여부를 항상 알아낼 수 없으므로 이미 설치한 경우 홈 화면 아이콘 실행 안내도 제공.
- git diff --check 통과.

## 독립 검토 실행 원문

2026-12-03 KST. 대상 HEAD ac3c85da 위 미커밋 변경. 검토 승인 없음.

첫 실행은 CLI 인수 해석 오류로 검토 시작되지 않음. 질문 원문:

> 독립 코드 검토만 하세요. 파일 수정 금지. 대상은 /private/tmp/haru-persistent-install-guide/frontend/src/app/components/AppInstallBanner.tsx 와 .css, frontend/src/main.tsx 의 배너 추가입니다. 파일을 읽을 도구가 없으면 검토 불가라고만 답하세요. 요구: 설치 전 상시 강조 안내, 설치 완료 또는 앱 실행 때 숨김, 브라우저별 수동 설치 안내. 버그와 회귀를 근거로 검토하고 승인/수정 후 승인/재설계 중 판정. 실제 변경 규모와 멈춤 조건도 확인.

결과 원문:

```text
"독립 코드 검토만 하세요. 파일 수정 금지…" was read as a value of --tools, not as a prompt · put a prompt before --tools or after --
```

두 번째 실행 질문 원문:

> 독립 코드 검토만 하세요. 파일 수정 금지. Read 도구로 /private/tmp/haru-persistent-install-guide/frontend/src/app/components/AppInstallBanner.tsx 와 AppInstallBanner.css, /private/tmp/haru-persistent-install-guide/frontend/src/main.tsx 를 읽으세요. 요구: 설치 전 상시 강조 안내, 설치 완료 또는 앱 실행 때 숨김, 브라우저별 수동 설치 안내. 버그와 회귀를 근거로 검토하고 승인/수정 후 승인/재설계 중 판정. 실제 변경 규모와 멈춤 조건도 확인. 도구 접근 불가면 검토 불가라고 보고.

결과 원문:

```text
Failed to authenticate. API Error: 401 OAuth access token has expired. Re-authenticate to continue.
```

두 실행에서 공통 출력된 설정 경고는 기존 로컬 Claude 설정의 Bash grep wildcard 규칙에 관한 것으로, 이 작업에서 설정을 수정하지 않았음.

## 상태 대조

- GitHub #465는 설정 화면 Android 설치 절차 안내이며 이번 상시 배너와 별개. 기존 병합 근거 보존.
- 관련 PR 검색 및 Slack 개발 채널 설치 기록 검색 수행. 이번 변경의 PR/배포/Slack 게시 없음.
- Codex PR 검토 및 Claude 독립 승인 미충족. 운영 완료 판정 보류.
