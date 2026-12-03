# CC 운영 마무리 독립 검토 요청

요청 시각 2026-12-03T04:39:49.527171+00:00, 대상 HEAD 12784d99d22a3c1d79baffbab05591636d8e1492, 브랜치 codex/account-visit-statistics. 파일 수정 금지, 읽기 전용 검토.

현재 사용자 승인: 방문 통계 남은 작업 마무리 후 검토 통과 시 PR 생성·병합·운영 배포. 테스트 계정 없음은 사용자 확인. 기장이 구현, CC는 독립 검토.

이전 동일 작업의 검토 원문 ../2026-12-03-visit-statistics/cc-result.txt, cc-result-2.txt, cc-followup-result.txt, cc-final-result.txt를 반드시 읽으세요. 초기 수정 후 승인 2회(동일 코드에 동시 독립 요청), 재검토 수정 후 승인 1회, 최종 코드 단계 조건부 승인(C1 최신 stdout 첨부) 이력을 숨기지 않습니다. 당시 운영은 미승인이었습니다. 최신 구현의 남은 버그나 재설계 필요 여부를 정직하게 판정하세요. 변경이 필요하다면 기존 3회 상한과 멈춤 조건도 함께 보고하세요.

이번 반영: 기존 개인정보처리방침 제15조 7일 사전고지에 따라 PrivacyPage 공지12/3, 실제 서버 집계12/11 00:00KST 시작, 시작 전 no-write. pending_deletion/삭제중/없는user는 서버 tx에서 제외. 기존30일 최종삭제워커 claim 뒤 Auth/users 삭제 전에 가명계정·receipt·daily·limit 삭제, 실패시 기존 워커재시도 유지. 숫자합계만 보존. TTL은 기능전용 visitViewReceipts4일/visitRateLimits2일/visitDailyAccounts3일 그룹만, 일반 events/limits에 TTL 안검. Rules/records경로/region/결제/인증정책 변경없음. 계정삭제기능의 kill switch/일정/유예 변경안함, 워커 수동실행 안함.

전체코드 visitStats.ts/Core/Retention, VisitTracker/VisitStatistics, accountDeletion.ts 변경, PrivacyPage, firestore.indexes.json, 두 테스트 및 accountDeletionCompleteness.policy를 확인하세요. plan.md와 local-validation.json의 명령·출력(에뮬레이터3건/권한/삭제270건+타계정보존/중복/KST/noticegate/PC폰/빌드)을 보세요. 실제 PR은 최신원격 main 대비입니다. 비밀값·개인정보를 출력하지 마세요. DB/환경변수/자격증명을 읽지 마세요.

판정은 승인 / 수정 후 승인 / 재설계 중 명시하세요. 작업 규모, 보안/회귀/검증누락, 미해결 필수사항 유무, 현재 승인 범위상 병합·목표 함수3개와 전용 TTL3개·Hosting 배포 진행 가능 여부를 근거와 함께 써주세요. 실제 운영 미배포를 완료로 판정하지 마세요. 결과는 stdout으로 반환(기장이 원문 보존).
