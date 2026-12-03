# 실제 연결 컴포넌트 로컬 UI 검사

검사대상ffbdb336 코드. 2026-12-03 KST15:06~15:08 Chrome CUA로검사. 임시fixture /private/tmp/moa-login-fixture, 로컬서버127.0.0.1:18878. 실제VideoFinderConnectPage 소스가져오고AuthContext는가짜테스트계정만사용. createStandaloneSession stub은호출되면에러를내므로네이티브경로가세션발급을호출하지않음을검사. 실제운영로그인·계정검사대신아님.

1. opener없는일반탭에서네이티브요청열기→현재계정계속→/video-finder?player=harumoaview&draft=밀양강 도달, 세션발급호출없음.
2. 가짜로그아웃상태→HARU로그인버튼→시험로그인완료→connect로복귀→계속→draft=양지,player보존.
3. 네이티브요청→취소→검증된https://videos.haru2026.com/?player=harumoaview&draft=밀양강 복귀. 확인화면과활성Continue가남지않음.

안내문구가네이티브로그인후창을닫고재시도하라고하여,실제동작에맞게로그인후이확인화면으로돌아온다고수정. 이문구후속변경은최신HEAD검토대상.

테스트19개pass+정책pass, HARU/독립빌드CSPpass. 최종문구반영후최종빌드재확인예정. CC검토는사용한도실패로승인아님. 배포·폴드운영전체E2E는검토게이트충족후수행예정.
