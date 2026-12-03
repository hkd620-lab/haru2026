# 에세이 안내 문구 단축

요구: 약은 원문 복원 / 강은 원문 중심 창작 3/5만 안내. 제목 에세이 약/강, 본문 핵심 한 줄로 단축. 약강 선택 버튼 설명도 같은 문구. 일반 안내와 버튼동작·매선택안내 유지.

변경: frontend/src/app/components/PolishStrengthSelect.tsx, 기존 frontend/test/polishStrengthGuide.test.mjs의 문구 기대값만 갱신. 신규 기능·AI·Functions·경로·리전·환경변수·인증·결제 변경 없음.

검증: frontend node --import tsx --test test/polishStrengthGuide.test.mjs test/formatPolishRequest.test.mjs test/polishCommentOptOut.test.mjs test/sayuEditPolishSource.test.mjs 39/39 통과. frontend npm run build 성공(검증용 Firebase 환경값). git diff --check 통과.

CC 검토 실행은 5시간 사용한도 초과로 실패, 승인 아님. 원문 cc1.md. 초안PR 후 Codex 검토·CI 확인. 미병합·미배포.
