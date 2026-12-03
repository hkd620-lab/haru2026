# CC 운영 검토 지적 반영

- M1: accountDeletionClassification.test.js에 visitStatsRetention 모의 의존성을 등록. 실제 워커의 claim → 방문 정리 → Auth/users 순서, 방문 정리 실패 시 Auth/users/claim 보존 및 다음 실행 성공 시험 추가. test:account-deletion-completeness 9건 통과.
- M2: PrivacyPage 링크뿐 아니라 AppChrome에서 방문 통계 사전 공지(12/11 시행)를 표시하는 VisitStatsNotice 추가. 시행일 상단에도 사전고지/시행일을 병기. 운영 Hosting 배포 완료 시각을 확인하고 12/4 00:00 KST가 넘으면 시작일을 조정해야 함.
- M3: 최신main을 포함한 최종 PR HEAD에서만 함수3개 배포. 배포직전 ancestry/diff 확인은 아직 실행 전.
- CC 수정 후 승인 상한: 사용자에게 원문정책8.1과 동시 초기2건을 각각 셀 경우4회가 된다는 사실을 알리고 이번건 예외확인을 요청. 답변 전 운영 변경/병합/판정① 없음. 현재 작업은 지적수정/테스트/PR 확인만.
- 원격 codex ref와 경로충돌하여 원격 branch는 codex-account-visit-statistics. 로컬 branch는 codex/account-visit-statistics. 코드 SHA는 동일하게 확인.
- 초기 PR Linux 실패는 위 M1 import 모의 누락으로 인한 기존8개 시험 실패. 원문은 Actions run47037054384. 수정은 시험무력화/skip이 아니라 새 의존성 등록과 실패경로 검증추가.
- notice 추가 후 빌드와 브라우저 시험을 동시에 실행하여 dist/assets가 일시적으로 없어 ENOENT가 발생한 실행은 빌드종속성 순서를 잘못 처리한 시험 실행 오류. 빌드 완료 후 순서대로 다시 실행. 구현 실패를 숨기지 않고 이 기록에 남김.
