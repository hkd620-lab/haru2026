# 최종 검증 보충 (2026-12-03)

최신 검토 대상 HEAD d86fbf86a857184490d31703995ea5ecc98e5b98. 이후 변경은 새 검토 기록 추가만 허용.

- CC4 원문 판정: **판정: 승인.** cc4.md에 질문/결과 원문과 부모 프로세스가 기록한 시작·완료시각 보존. 출력 말미 임시 파일을 만들지 않았다는 말은 검토 자식 세션에 관한 설명이며 부모가 question/result/start/end를 기록했음을 구분한다.
- Codex 최신 대상 완료/지적없음. codex-index3-completion.md 참조. 수정후승인은 cc1·cc2·cc3 총3회이며 cc4는 승인. 별도 d7 중간검토도 cc-external-d7.md에 보존.
- 최종 Functions 관련 **221/221**, 프론트 관련 **39/39**, Functions/웹 빌드 성공. 웹 로컬 빌드는 검증용 Firebase 환경값. 최신219라는 이전 문서는 당시 검증값이며 현재221로 이 보충 파일에서 갱신한다.
- 명령: npm run build --prefix functions; node --test functions/test/polishContent.test.js functions/test/polishRestoration.test.js functions/test/aiGateway.test.js; frontend에서 node --import tsx --test test/formatPolishRequest.test.mjs test/polishCommentOptOut.test.mjs test/polishStrengthGuide.test.mjs test/sayuEditPolishSource.test.mjs; frontend npm run build.
- Functions export 목록 origin/main 대조 추가/삭제0. Firestore 경로·리전 asia-northeast3·환경변수·결제·인증·API/모델/라우팅 정책 변경 없음. 배포 대상은 polishContent 단일 함수이며 배포승인 전 실행하지 않는다.
- CI d86fbf86: Hosting PR build47037644498 / Functions Linux47037644732 / Deploy Preview 모두 성공. 추가 검토기록 커밋의 최종CI는 PR에서 재확인.

## 공개된 한계
인물 문단은 이전 전체동결0회 대신 정상본문1회 실행·기존 월사용량 반영, 별도2차 AI검증 없음. 원문복원 의도는 같지만 일기도 restore-v1로 실행한다. 조사를 생략한 인물 메모나 단독 주제형 맨이름, 일반명사 속 관계어, ㅁ 받침 명사의 비교는 정상 복원이 원문 보존될 수 있다. 사용량은 정상1회 반영된다. 붙여 쓴 정말미안했다류는 부정 오탐이 남아 드물게 새 부정을 놓칠 수 있다. 모든 의미변조 차단을 보증하지 않는다. 장문/PDF 실제 E2E는 미검증. 잎말림 모호성, PREMIUM 다문단 강1회 원문보존 결과를 성공으로 주장하지 않는다.

## 현재 상태
초안 PR #473, 미병합·미배포. 이번 수정의 운영 폴더폰/S21 확인 미실행. 승인 후 polishContent 먼저, 이어서 main 병합/Hosting, 두 기기에서 일반단일버튼·에세이약강과항상안내 확인 필요. 기존 사용자 기록을 시험으로 저장하지 않는다.
