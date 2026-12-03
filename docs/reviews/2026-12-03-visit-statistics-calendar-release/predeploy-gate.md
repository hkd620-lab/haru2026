# 방문 통계 달력 확장 배포 전 검토 게이트

- 사용자 2026-12-03 이번 확장 배포·마무리 승인. PR #484 base main, branch codex-visit-statistics-calendar. 원격 codex 브랜치 때문에 최초 slash 브랜치 이름 충돌, 로컬 이름만 변경 후 원격 ceba0ea336e1039e4036c6b6bb69a2c298adea89 직접 확인.
- 최신 검토 대상 코드 ceba0ea336e1039e4036c6b6bb69a2c298adea89. CC 3차 코드 판정 원문 cc-result-3.txt: “코드는 승인합니다.” 규모 중규모·멈춤 조건 없음. 기존 1·2차 원문은 이전 디렉터리에 보존하며 3차 요청에도 전체 제공.
- Codex 1차 P2는 ceba0ea3으로 수정, 2차 완료·지적0·미해결0. 각 원문/요청링크/시각/결과ID·반영SHA는 codex-run-1-index.md 및 codex-run-2-index.md.
- 코드 ceba0ea3 CI: build_and_preview SUCCESS, Deploy Preview SUCCESS, run 47063977694. 최종 문서 기록 커밋 뒤 CI 다시 확인 필요.
- 필수 로컬 검증: Functions 빌드/에뮬레이터3건 통과(Functions 소스 caa652d6 이후 diff 없음); 최신 웹 빌드 통과; Chrome 전체 시험 아래 PASS. exports는 functions/src/index.ts diff 없음. Rules·Firestore 핵심경로·리전·결제/인증정책·환경변수 변경 없음.

```text
PASS: 320/390/1280 layout, 31 calendar cells, retained login day rollover/activity/idle, typing-outage recovery, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds
```

- 배포 스크립트 CC 3차에서 옛 기준 CODE=caa652d6 지적, 현재 CODE=ceba0ea3로 확인하고 추가 functions/firebase.json 동일성 assert를 넣음. 별도 독립 CC 4차: “이전에 필수로 지적한 사항은 해소됐고, 이 스크립트로 배포를 진행해도 됩니다”. 원문 cc-deploy-result-4.txt. 소스코드 재설계나 배포 정책 예외 아님.
- 설치 firebase-tools15.16.0의 prepare.js:92와 projectConfig.js:147에서 configDir 지원 직접 확인. 함수의 현재 env는 비출력 메모리에서 보존, 임시0700/0600 파일·배포 후 exact 비교. 시작일 12/11 00시 KST 사전·사후 검증. 다른 함수·TTL·Rules 배포 없음.
- getVisitStatistics 단일 함수를 먼저 올리고 하위호환 확인 후 main 병합→Hosting 자동배포. 배포 proof에 직전 revision 저장. 오류 때에만 정확한 직전 revision으로 트래픽 복구하며 데이터 삭제나 임의 기본값 변경은 하지 않음.
- 운영 사용자 Chrome은 관리자 세션이 없어 로그인 화면까지 확인됨. 로그인 완료 후 확장 관리자 화면의 가입 수·달력·상세 확인이 남음. 이 사유로 서비스 전체 운영 E2E 완료라고 단정하지 않음.
