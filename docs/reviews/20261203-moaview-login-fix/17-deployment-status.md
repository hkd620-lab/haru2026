# 로그인 연결 수정 배포 확인 — 2026-12-03 KST

PR478 병합400f3840d5d6fc55d44c874a0ba4d0f4e0fe089c, 병합2026-12-03T06:29:04Z. 최신검토코드cbfc0deb, CC조건없는승인14원문, Codex최종무지적10~11원문. 최종검토기록HEADb4f1f808 CI성공 https://github.com/hkd620-lab/haru2026/actions/runs/47050143155 . 코드기준이후변경전체가docs/reviews/아래새파일추가뿐임을필터없이확인했다.

HARU본사이트 Hosting자동배포 https://github.com/hkd620-lab/haru2026/actions/runs/47050370798 성공, 정확한HEAD400f3840. 독립영상찾기 haru2026-8abb8 hosting:videoFinder 배포성공. 운영 https://videos.haru2026.com 의4개JS자산과최종로컬빌드파일을바이트·SHA256으로대조해모두일치. 공개자산Last-Modified 2026-12-03T06:31:32Z. 증거 /private/tmp/moa-login-deployment-proof.json 및 /private/tmp/moa-login-hosting-deploy.log .

운영폴드전체E2E는아직완료하지못했다. 기존Fold4에설치된동일FlutterAPK 사용(재설치없음). ADB원격깨우기·앱시작·시험앱만강제종료후재시작을시도했으나스크린샷이검게표시되고dumpsys power에서Dozing,물리화면OFF를확인했다. 전역전원깨우기명령직후Awake여도물리화면OFF이며다시Dozing으로돌아갔다. 실제기기에서화면을켜잠금해제하도록사용자에게요청했으며답변을기다린다. 보안설정변경·권한확대·잠금우회·사용자데이터삭제없음.

배포완료와실기기운영검증완료를구분한다. 현재상태: 배포완료 / 폴드실제로그인→검색결과→앱복귀→3종재생추가E2E필요. 이전버전의모니터3종성공근거는보존하며이번배포E2E성공으로대체하지않는다.
