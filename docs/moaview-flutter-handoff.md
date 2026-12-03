# 하루모아뷰 Flutter 재생 연결

사용자 요청: 별도 Flutter 앱에서 영상찾기 결과를 선택하고 클래식 TV·스튜디오·시네마 중 선택한 재생 화면으로 감상.

독립 영상찾기를 `?player=harumoaview&draft=검색초안`으로 열면 초안만 채우고 기존 AI 검색 동의 절차를 유지한다. 자동 AI 검색이나 새 인증 경로를 만들지 않는다. 보관함·지난 검색·검색 조건 이동에도 player 표식을 보존한다.

검색 결과·보관함에 앱 복귀 링크를 제공한다. 대상은 고정 스킴 `harumoaview://play`, 매개변수는 검증한 YouTube ID `v`와 공개 제목 `title`뿐이다. HARU/Firebase/전용 세션 토큰은 포함하지 않는다. 앱이 없는 일반 검색에는 이 버튼을 표시하지 않는다.

HARU 원본 페이지에서는 기본값 false라 기존 동작을 유지한다. Functions·Firestore·Rules·쿼터·모델은 변경하지 않는다. 배포는 Hosting 두 대상만 해당한다.
