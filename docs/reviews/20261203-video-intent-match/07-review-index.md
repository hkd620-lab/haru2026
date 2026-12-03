# 영상찾기 제목·내용 단서 검색 강화

PR: https://github.com/hkd620-lab/haru2026/pull/474
검토 코드 HEAD: 4c39678ca262aca2a1436d1cf9966845ebf3768c

## 독립 검토 전체
1. [질문](01-claude-request.txt) / [결과 원문](02-claude-result.txt): ca211d9e, **수정 후 승인**. B1 무일치 근거 표시, B2 일반 검색 필터 확대.
2. [외부 Claude PR 검토 원문·링크](03-external-claude-comment.json): 동일 ca211d9e, 두 지적 보관. 요청은 이 작업자가 하지 않은 PR 댓글.
3. [재검토 질문](04-claude-rereview-request.txt) / [결과 원문](05-claude-rereview-result.txt): 4c39678c, **승인**. B1/B2 모두 4c39678c에서 해소. 이전 원문 전체와 반영 내역을 전달함.

## Codex 실행 전체
- 실행1: PR opened 자동 요청(요청 댓글 없음), 대상 ca211d9ee38365b404d255cb47cd1dec83ec2298. 시작2026-12-03T03:45:48.862843Z, 완료2026-12-03T03:48:16.654556Z. 지적 없음. 별도review ID 없음, 요약댓글 ID7366909746: https://github.com/hkd620-lab/haru2026/pull/474#issuecomment-7366909746 (현재 내용은 최신 실행으로 갱신됨).
- 실행2: 운영정책8.1에 따른 수동 재검토 요청 https://github.com/hkd620-lab/haru2026/pull/474#issuecomment-7367039305 (`@codex review`). 대상4c39678ca262aca2a1436d1cf9966845ebf3768c. 별도 시작시각은 확인 불가, 완료2026-12-03T03:54:44.312329Z. 결과댓글 ID7367065466: https://github.com/hkd620-lab/haru2026/pull/474#issuecomment-7367065466 . 지적 없음, 반영 커밋 없음. 요청시각·댓글 원문은 06 JSON의createdAt 보관.

## 검증
- Functions 검색·접근107개, 판정 전송15개, 프런트엔드16개 통과(기존1개 skipped), 정책 검사 통과.
- Functions TypeScript 빌드, HARU Vite 빌드, 독립 영상찾기 Vite 빌드·CSP 검증 모두 exit0.
- GitHub 검토코드HEAD의 build_and_preview·linux_x64_node22·Deploy Preview 성공(06 원문).
- 모의 테스트는 실제 모델 정확도 증거가 아님. 운영 E2E는 배포 후 수행.

## 배포 범위와 보존
HARU Hosting 자동 배포 및 독립 Hosting videoFinder 대상, 검색 함수 videoFinderSearch/videoFinderStandalone 두 개만 asia-northeast3 nodejs22에 배포. 기존 모델·검색 호출 한도·동의·Rules·저장 경로 유지. 일반 검색의 재생가능 필터 범위도 기존과 동일. 실제 영상·자막 다운로드 없음.

## 제한
후보 기반 검색이며 전체 YouTube를 완전 탐색하거나 영상 내용을 직접 보고 확정하지 않음. 일반 검색의 단어 점수는 후보 선별용일 뿐 의미 일치 증명이 아님. NFKC 발췌 위치/길이와 excerpt 표시의 사소한 한계는 검토 원문대로 남음.

Slack 기록용: 검색 강화 PR474, 수정 지적 B1/B2 해소 후 Codex 지적 없음·Claude 승인. 운영 확인 결과는 배포 후 별도 보관.
