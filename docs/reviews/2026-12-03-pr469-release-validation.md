# PR #469 최종 검증 및 승인 범위

- 작업 브랜치: `codex-persistent-install-guide-20261203`. 원격의 기존 `codex` 브랜치와 이름 충돌로 초기 `codex/persistent-install-guide`에서 이름만 변경했다.
- 코드 검토 기준: `e6fb50f27c5327d8a0a302aa2955661dd2127a70`. CC 6차 승인과 Codex 4차 지적 없음. 이전 검토의 지적·승인·정정 원문은 1~6차 파일에 보존한다. 이것은 코드 검토 조건이며 운영 E2E 완료 판정은 아니다.
- 허대표님이 대화에서 커밋·PR·필수 검토·CI 통과 후 main 병합·웹 배포를 승인했다. Hosting만 대상이며 Functions·Rules 배포는 없다.
- 마지막 코드 수정 후 시험용 Firebase 환경값으로 `frontend npm run build` 성공. `node --import tsx --test test/appInstallState.test.mjs` 3건 통과. 타입 검사는 CC 원문에서 오류 0건으로 확인했다.
- e6fb50f2 PR CI [46996939862](https://github.com/hkd620-lab/haru2026/actions/runs/46996939862): build_and_preview·Deploy Preview 성공. 기록 추가 커밋 후 최종 HEAD CI는 병합 전에 다시 확인한다.
- 초기 validation-2 등은 작성 당시의 로컬 상태를 기록한 역사 자료다. 현재 상태는 이 새 기록과 후속 배포 증거를 따른다. 기존 기록은 수정하지 않았다.

## 실제 앱·컴포넌트 로컬 브라우저 확인

- 실제 앱 랜딩·로그인 화면 360×740: 강조 안내와 설치 방법 표시 확인. 시험용 환경값이며 로그인·결제·운영 기록 쓰기 없음.
- 설치 모의 시험: 취소 후 유지, 수락 후 숨김, 새로고침 후 숨김 유지.
- 실제 `MergeViewerPage`와 합성 기록: 360px 펼친 안내 하단252.5px/뷰어 상단308.5px, 겹침·가로 넘침 없음. 스크롤 뒤 배너 하단-0.5px/뷰어 top56px/높이 변수0.
- 실제 `PageHeaderActions`: 펼침 안내 하단252.5px/버튼 top264.5px, 스크롤 뒤 top12px/높이 변수0.
- 마지막 빌드의 실제 `/terms`: 360px 펼친 안내 하단252.5px/닫기 버튼 top268.5px, 겹침 없음. 개인정보·환불·사업자정보는 동일한 1줄 위치 수정이며 CC 6차가 4곳의 지적 해결을 확인했다.
- 로컬 Vite가 파일 변경을 감지하지 못한 경우 서버를 재시작해 최신 소스로 다시 검증했다. 모의 OS 이벤트나 로컬 UI 시험을 실기기 OS 설치 성공으로 취급하지 않는다.

## 남은 범위

일반 브라우저 탭에서 기존 설치 여부를 완전히 알아낼 수 없는 한계, iOS 홈 화면 앱과 Safari 저장소 분리, 브라우저 간 저장소 분리는 유지된다. 새 상태 시험의 CI 연결과 스크롤 시 같은 CSS 값 재기록 생략은 후속 개선이며 이번 동작을 막는 지적은 아니다. 운영 반영·폴더폰 시험 결과는 별도로 확인한다.

## CLI 검토 시도 보충 기록

초기 문서에 보존된 두 번의 CLI 실행 외에, 데스크톱 CC로 전환하기 직전 다음 재시도도 인증 오류로 검토가 실행되지 않았다. 질문 원문:

> 독립 검토 요청. 파일 수정 금지. 이전 검토는 CLI 인수 오류와 OAuth 401로 실행되지 않았으며 승인이나 지적은 없었습니다. Read로 /private/tmp/haru-persistent-install-guide/frontend/src/app/components/AppInstallBanner.tsx 와 AppInstallBanner.css, /private/tmp/haru-persistent-install-guide/frontend/src/main.tsx, /private/tmp/haru-persistent-install-guide/frontend/test/install-banner-preview/preview.tsx 를 확인하세요. 요구는 설치 전 상시 강조 안내, 취소 후 유지, 설치 완료 또는 앱 실행 때 숨김, 브라우저별 설치 방법 안내입니다. 빌드 통과 및 360px 배치와 모의 설치 취소/완료 시험 통과. 실제 OS 설치는 미검증. 기준 HEAD ac3c85da 위 미커밋 변경. 기능 버그, 회귀, 요구 미충족을 근거와 파일 위치로 검토하세요. 일반 탭의 설치 감지 한계도 평가하세요. 변경 규모와 멈춤 조건, 승인/수정 후 승인/재설계 판정을 명시하세요. 읽기 불가면 검토 불가라고 하세요.

결과 원문: `Failed to authenticate. API Error: 401 OAuth access token has expired. Re-authenticate to continue.` 이후 정상 동작하는 데스크톱 CC 새 세션으로 1~6차 검토를 수행했다. 자격 증명·권한은 변경하지 않았다.
