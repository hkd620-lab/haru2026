# 방문 통계 달력 확장 검증

- 기준 main: 400f3840. 브랜치 codex/visit-statistics-calendar. 작업 위치 /private/tmp/haru-visit-statistics-calendar. 기준 작업본 미커밋 변경은 전후 상태 목록 동일, 수정하지 않음.
- PR #475: GitHub에서 MERGED, 소스 62e64035, 병합 173a0bb6 확인. Slack 개발 채널 2026-12-03 16:04:40 KST 기록과 대조. 기존 폴더폰 화면 확인은 사용자 제공 성공 근거로 보존.
- 사용자 승인 범위: 확장 구현·검증·CC 독립 검토. 이번 확장 main 병합·운영 배포 없음.
- 전체 가입 수: 현재 Firebase Auth 등록 계정 전체, 관리자·미인증·비활성·탈퇴 유예 포함. 최종 Auth 삭제 완료 계정 제외. 이메일/이름/UID 목록 반환 없음. Auth 실패 시 가입 수만 null, 방문 통계 유지. 수천 명 이상 규모에서는 매 조회마다 전체 Auth 페이지 순회 비용 및 동시 가입/삭제 중 시점 오차가 있음.
- 달력: 지정 월 전체 날짜, KST, 집계 전·미래 표시, 방문 없는 날 0. 날짜 상세 계정/조회. 기존 recent 30 days 응답 호환 보존.
- 로그인 유지: 초기 화면 진입, 날짜 변경 후 전경 복귀/online/사용자 조작에서 방문 전송. 타이머는 새 날짜 방문을 만들지 않음. 서버 계정별 일일 중복 제거·관리자 제외 유지.
- 집계 시작 기본값 2026-12-11 00:00 KST 유지, 소급·데이터 복원 없음. Rules, users/{uid}/records/{date}, asia-northeast3, 인증·결제 정책, 환경변수 변경 없음. functions/src/index.ts export diff 없음(배포용 export 추가/삭제 없음).

## 검증 결과

1. functions npm run build: 통과.
2. FIRESTORE_EMULATOR_HOST=127.0.0.1:8193 GCLOUD_PROJECT=demo-haru-calendar node --test functions/test/visitStats.emulator.test.cjs: 3/3 통과. 다기기/동시 중복·관리자 제외·권한·KST 자정·월/윤년/연말·입력 오류·계정 수 페이지 조회/실패·개인정보·탈퇴 정리 회귀 포함. Auth는 합성 페이지, Firestore는 demo 로컬 에뮬레이터.
3. frontend npm run build: demo Firebase 값으로 통과, 운영 연결 없음. 기존 청크 크기 및 Vite 플러그인 경고 유지.
4. node frontend/test/visitStatistics.browser.cjs: Chrome headless 통과. 실제 React 컴포넌트/라우터와 합성 인증/Callable 사용. 320/390/1280px 넘침 없음, 31칸, 날짜 상세/0, 집계 전/미래 비활성, 월 인자/이전·다음/실패 후 이전 결과 유지, 가입 수 오류 표시, StrictMode·redirect·재시도·UUID·로그인 유지 날짜 변경·idle 타이머 제외.
5. git diff --check: 통과. Functions 빌드가 재생성한 범위 밖 tracked lib 3개는 이번 작업본의 HEAD 내용으로 복원. 기존 작업본은 건드리지 않음. 테스트용 node_modules 심볼릭 링크 2개는 시험 후 제거함.
6. 운영 읽기 전용 확인: getVisitStatistics 리전 asia-northeast3, 서비스 계정 roles/editor 보유. Identity Toolkit config signIn.anonymous.enabled=false 확인. IAM·Auth 설정 쓰기 없음. 신규 Auth 호출의 실제 운영 revision 시험은 아직 없음.

## 실패와 수정 기록

- 최초 웹 build: Callable generic 구문 오타로 실패, 수정 후 재빌드 통과.
- 최초 Chrome: 샌드박스 실행 제한. 승인된 샌드박스 밖 실행으로 전환.
- 브라우저 fixture: 월 첫날 시작일에는 ‘집계 전’ 날짜가 없던 단언 수정. 월 이동 이후 fixture 월 복원 오류 수정. 최종 전체 브라우저 시험 통과.
- build와 CSS를 읽는 브라우저 시험 동시 실행 시 dist/assets 생성 전 읽기로 실패. 최종 시험은 빌드 완료 뒤 순차 실행해 통과.
- 첫 CC 결과 cc-result.txt: “수정 후 승인”. 수정 반영과 이전 원문 전체를 cc-request-2.md로 재전달. 결과 및 source manifest 별도 보존.

## 배포 범위와 복구

- 이번 작업의 배포 없음. 후속 승인 시 getVisitStatistics만 명시적 Functions 배포 후 Hosting 배포 필요. recordServiceView 서버 구현은 그대로이며 클라이언트 VisitTracker 변경은 Hosting에 포함.
- 배포 후 관리자 로그인으로 전체 가입 수·달력·상세 확인 필요. 12월 11일 전 실방문 수집 시험은 하지 않음. 시작일 이후 실제 계정의 다기기 중복/관리자 제외 동작은 운영 E2E 범위.
- 문제 시 이번 소스 커밋만 되돌리고 동일 대상 재배포. 통계 데이터 삭제·복원이나 Rules 변경은 필요 없음.
