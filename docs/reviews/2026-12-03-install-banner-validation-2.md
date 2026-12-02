# 설치 안내 보완 검증

- 기준: codex/persistent-install-guide, ac3c85da 위 미커밋 변경.
- 초기 기록은 당시의 고정 배너 구현을 설명한다. 이후 CC 1·2차 지적에 따라 일반 문서 흐름 배치, 인쇄 제외, 480px 이하 축소, 설치 이력 저장, 이벤트 조기 수신 및 구형 iOS 보호를 적용했다.
- 최종 `npm run build`: 시험용 Firebase 값으로 성공. 기존 번들 크기·dynamic import 경고 유지.
- `node --import tsx --test test/appInstallState.test.mjs`: 3건 통과. 설치 생명주기·저장소 차단, addListener만 있는 구형 media query, matchMedia 예외를 확인했다.
- 로컬 브라우저 실제 360×740 viewport: 안내 배치, 취소 후 유지, 모의 설치 완료 후 숨김 및 새로고침 후 숨김 유지 확인. 실기기 OS 설치 시험은 아니다.
- CSS에 `no-print` 및 `@media print` display:none!important 적용. CC는 복제 화면에서 스크롤 후 기존 경고가 가려지지 않음을 확인했다. 실제 인쇄 출력·전체 앱 통합·모든 브라우저 실기기 시험은 미실행.
- 기장의 `npx tsc --noEmit` 시도는 npm 캐시 EPERM으로 실패했으며 타입 검사 통과로 계산하지 않는다. CC의 별도 타입 검사 결과는 독립 검토 원문을 따른다. 캐시 권한은 변경하지 않았다.
- 원본 작업 폴더는 보존. 변경은 `/private/tmp/haru-persistent-install-guide` 별도 worktree에만 있다. node_modules는 기존 의존성에 대한 임시 링크로 커밋 대상에서 제외한다.
- 커밋·push·PR·병합·운영 배포 없음. 최종 GitHub Codex PR 검토와 CI는 아직 없으며 운영 완료 판정이 아니다.
