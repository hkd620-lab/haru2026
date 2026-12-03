# 함수 배포 직후 읽기 검증

- getVisitStatistics: ACTIVE, nodejs22, asia-northeast3, revision getvisitstatistics-00002-lac, 최신 트래픽100%. 환경값과 secret 연결 동일. 소스 ceba0ea336e1039e4036c6b6bb69a2c298adea89. functions-deployment-proof.json 참조.
- 2026-12-03T08:17:55Z: recordServiceView/getVisitStatistics 비로그인 POST 각각401 UNAUTHENTICATED, 로그인 필요 문구 일치.
- 2026-12-03T08:20:33Z: 운영 Firestore privateVisitStats/v1 GET404. 집계 시작 전 합계 문서 생성 없음. 삭제·쓰기 없이 확인.
- 배포 후 재생성된 범위 밖 tracked lib3개는 이번 전용 worktree HEAD 내용으로 복원. 시험용 node_modules 링크2개 제거. 기준 작업본 보존.
- 현재 소스와 최신 CC/Codex 검토 대상 ceba0ea3은 동일. 이 뒤 커밋은 docs/reviews 신규 파일 추가만 예정. 최종HEAD CI 통과 확인 후 main 병합.
