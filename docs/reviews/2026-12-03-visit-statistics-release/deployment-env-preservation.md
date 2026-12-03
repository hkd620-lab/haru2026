# 배포 환경 보존

Firebase CLI prepare.js는 dotenv/해석된 파라미터가 있으면 기존 함수 env를 자동 병합하지 않는다. 새 통계 파라미터 때문에 기존 삭제 함수의 사용자 env가 없어지지 않도록 두 묶음으로 배포한다.

- 신규 recordServiceView/getVisitStatistics: 통계 파라미터2개만 있는 전용 임시 configDir 사용. 다른 기능의 기존 사용자 env/비밀값을 복제하지 않음.
- 기존 executeScheduledDeletion: 현재 함수의 사용자 env를 출력 없이 메모리로 읽고 예약/플랫폼 내장값을 제외한 기존 값을 같은 함수에 보존. 통계 공개 파라미터를 함께 둔다. 배포 후 기존 사용자 env 값이 정확히 보존됐는지 메모리 비교. 새 통계 함수에는 그 기존 값이 없는지도 비교.
- 임시 env/config는 /private/tmp의 0700 임시 디렉터리/0600 파일로 만들고 작업 종료 시 해당 임시 복사본만 정리한다. 코드/Git/PR/Slack/보관 로그에 값은 남기지 않음. 출력은 대상 함수명/리비전/검증 boolean으로 한정.
- 소스는 동일한 최종 PR HEAD, 대상 haru2026-8abb8 / asia-northeast3 고정. 새 함수2개 → 기존 워커1개만 명시적으로 배포. 기존 kill switch/스케줄/데이터 직접 실행·변경 없음.
- API 또는 보존 비교 실패 시 병합하지 않고 오류를 보고. 없는 값을 임의로 채우거나 비밀값을 회전하지 않음.
- TTL과 expireAt 인덱스 예외도 기능전용3개 그룹에만 개별 적용. 다른 Firestore 인덱스·Rules 일괄 배포 없음.
