# 방문 통계 운영 마무리

사용자 2026-12-03 승인: 남은 작업 완료, 검토 통과 후 PR 생성·병합·운영 배포. 테스트 계정 없음(이전 확인), 관리자만 제외.

기존 a13676bb는 로컬 구현이며 운영 미배포. 최신 main 8f6f21a5를 통합. 원본 작업 폴더의 미커밋 변경은 건드리지 않음.

## 확정한 처리

- 개인정보처리방침 제15조의 7일 사전고지를 지키도록 12/3 안내, 12/11 00:00 KST부터 서버 집계. VISIT_STATS_COLLECTION_START 기본값 2026-12-11T00:00:00+09:00. 이전에는 통계 문서를 생성하지 않음. API와 관리자 화면에 시작 예정일 안내.
- 기존 탈퇴 신청/취소/30일 유예/kill switch/결제 정책 유지. pending_deletion/삭제중/존재하지 않는 user 문서는 서버 트랜잭션에서 방문 제외.
- 기존 최종 삭제 워커의 claim 이후, Auth/users 삭제 이전에 가명 계정·요청 영수증·일별 중복 자료·속도 제한 자료 정리. 실패하면 기존 워커 재시도에 맡기며 Auth/users를 먼저 없애지 않음. 운영 삭제 워커를 수동 호출하거나 kill switch를 변경하지 않음.
- 숫자 집계는 보존. 최종 탈퇴는 30일 유예 뒤이므로 마지막 방문은 7일 unique 범위 밖. 재가입은 새 계정 이용으로 집계 가능.
- TTL 그룹은 이 기능 전용 visitViewReceipts(4일), visitRateLimits(2일), visitDailyAccounts(3일). 일반 events/limits/accounts 그룹에 TTL을 적용하지 않음. 만료 후 실제 물리적 삭제는 Firestore 비동기 처리이며 즉시라고 주장하지 않음.
- users/{uid}/records/{date}, Functions asia-northeast3, Firestore Rules 그대로.

## 배포 순서

1. 코드/테스트 보안 확인 → 로컬 커밋 → draft PR → 최신 HEAD CI + Codex 리뷰 + CC 독립 승인.
2. 전용 3개 TTL 정책만 활성화하고 상태 실측.
3. haru2026-8abb8 / asia-northeast3의 recordServiceView, getVisitStatistics, executeScheduledDeletion 세 함수만 배포(기존 삭제 워커에 가명 정리 연동 필요).
4. PR 수동 병합 → main Hosting 자동 배포 → 배포 SHA/Functions revision/runtime/traffic/TTL 상태 확인.
5. 운영 인증 제한/예정일·집계 전 무수집/PC·폰 UI 확인. 사전고지 기간이므로 운영에서 가짜 방문을 만들거나 게이트를 앞당기지 않음. 12/11 이후의 실제 집계 결과는 지금 확인했다고 주장하지 않음.

## 실패/되돌리기

- 병합 전에 Functions 또는 TTL 검증 실패 시 Hosting 병합하지 않음.
- Hosting 문제는 이 기능 PR을 되돌리는 별도 revert로 이전 프론트 복귀. 이전 통계 숫자나 사용자의 기록 삭제는 하지 않음.
- 서버 신규 수집은 VISIT_STATS_COLLECTION_START를 미래로 유지하여 중지할 수 있음. 파라미터 변경은 함수 재배포 필요.
- 가명 삭제 연동은 실제 삭제 작업의 보호장치이므로 무조건 제거하지 않으며 이전 코드로 되돌릴 때 보존 자료 영향을 재검토.

## 독립 검토 이력

이전 작업의 모든 CC 원문은 ../2026-12-03-visit-statistics 아래 보존. 이전 최종 판정은 코드 단계 조건부 승인(시험 출력 갱신 조건 충족), 운영 투입 미승인. 이 작업은 운영에 필요한 남은 구현과 사용자 배포 승인에 따른 후속 검토이며 이전 판정을 숨기거나 승인으로 바꾸지 않음.

## 공식 근거

- Firestore TTL은 컬렉션 그룹 단위: https://firebase.google.com/docs/firestore/ttl
- 지정 그룹 TTL 활성화 명령: https://docs.cloud.google.com/sdk/gcloud/reference/firestore/fields/ttls/update
