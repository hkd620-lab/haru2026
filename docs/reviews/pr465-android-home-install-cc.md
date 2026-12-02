## PR #465 Claude Code 독립 검토

- 대상: 64c7a9dfccea5476a0e3d665a53025ea47ef048f
- 시각: 2026-12-02 KST
- 요청: HARU2026 안드로이드 홈 화면 추가 안내 독립 검토. HEAD 64c7a9df, 기준 14f150dd. diff와 관련 설정·알림 로직을 읽고 Android Chrome 탐지, standalone, iOS 및 푸시 회귀, 테스트, 보안과 멈춤 조건을 점검해 승인/수정 후 승인/재설계 판정을 한국어로 주세요. 공식 Chrome 문구, 관련 테스트 44개, 웹 빌드가 확인됐고 사용자가 배포를 승인했습니다. 읽기 전용으로 파일과 GitHub는 변경하지 마세요.

## 판정: **승인** (차단 이슈 없음. 아래 비차단 개선 2건은 기장에게 후속으로 전달)

검토 범위는 `14f150dd..64c7a9df`의 4개 파일(+46/−2)입니다. 브랜치는 `codex/android-home-install-guide`, 작업 트리는 clean입니다. 파일과 GitHub는 변경하지 않았습니다.

### 1. Android Chrome 탐지 — 적절
`frontend/src/app/services/pushDevice.ts:23-26`
```ts
return /\bAndroid\b/i.test(userAgent) && /\bChrome\//i.test(userAgent)
  && !/;\s*wv\b|\b(?:SamsungBrowser|EdgA|OPR|YaBrowser|Vivaldi|DuckDuckGo|GSA)\//i.test(userAgent);
```
- 일반 Chrome, 축소된 UA(`Android 10; K`), 태블릿 UA(`Mobile` 없음)는 모두 true입니다.
- WebView(`; wv`)는 제외됩니다. 그래서 카카오톡이나 네이버앱 같은 인앱 브라우저 대부분이 걸러집니다.
- 정규식이 고정 패턴이라 ReDoS 위험은 없습니다.
- **비차단①:** 국내 점유율이 있는 네이버 **Whale**(`Whale/`)은 제외 목록에 없어 Chrome으로 판정됩니다. Whale은 메뉴 위치가 달라 ⋮ 안내가 맞지 않습니다. Miui·Huawei 브라우저도 같은 경우입니다. UA를 직접 대조해 내린 판단이고, 실행 확인은 권한 승인이 나지 않아 못 했습니다. 후속으로 `Whale|MiuiBrowser|HuaweiBrowser`를 제외 목록과 테스트 케이스에 추가할 것을 권합니다. 이번 배포를 막을 수준은 아닙니다. 잘못 판정돼도 안내 문구 한 블록이 보이는 정도입니다.

### 2. standalone 판정 — 적절
- `vite.config.ts:50`이 `display: 'standalone'`이고 `display_override`가 없어, 설치된 WebAPK에서는 `(display-mode: standalone)`이 매칭되고 안내가 숨겨집니다.
- 기존 `visibilitychange` 재확인(`SettingsPage.tsx:406-410`)이 그대로 적용되어 상태 갱신 경로도 문제없습니다.
- 참고: '바로가기 만들기'(설치 아님)로 만든 아이콘은 Chrome 탭에서 열리므로 안내가 다시 보입니다. 이 경우 안내가 보이는 것이 맞는 동작입니다.

### 3. iOS·푸시 회귀 — 없음
- `resolveDevicePushStatus`, `describeDevicePushStatus`, `registerDeviceForPush`는 변경되지 않았습니다. iOS `needs-install` 분기도 그대로입니다.
- iOS Chrome(`CriOS`)과 iPad는 `Android` 토큰이 없어 false입니다.
- 새 필드 `isAndroidChrome`은 인터페이스, 실제 생성처(`notificationService.ts:103`), 예외 폴백(`SettingsPage.tsx:402`), 테스트 헬퍼에 모두 반영되어 있습니다. 다른 생성처는 없습니다(grep 확인).
- 안내 블록은 `notificationEnabled` 조건 밖에 있어 알림을 끈 상태에서도 보입니다. 홈 화면 추가는 알림과 별개인 안내라서 의도에 맞다고 봅니다.

### 4. 테스트
- 신규 테스트는 양성 1건, 음성 6건(X11, Samsung, Edge, WebView, Firefox, 빈 문자열)을 확인하고, `needs-permission` 판정이 그대로인지도 확인합니다. 범위가 적절합니다.
- 테스트 44개 통과와 웹 빌드는 기장의 확인 결과를 따랐습니다. 이번 검토에서 직접 다시 실행하지는 못했습니다(실행 권한 미승인).
- **비차단②:** Whale 제외를 반영할 때 그 UA 케이스를 테스트에도 함께 추가할 것을 권합니다.

### 5. 보안 · 저장 경로 · 멈춤 조건
- 보안: UA는 브라우저 안에서만 읽고 저장하거나 전송하지 않습니다. 문구는 정적 텍스트라 주입 경로가 없습니다.
- Firestore 경로, Functions, 리전은 변경되지 않았습니다. 포도 로고와 아이콘도 그대로입니다.
- 멈춤 조건(모델 변경, 커밋 메시지와 실제 변경의 불일치, 대규모 작업)에는 해당하지 않습니다. 커밋 메시지 "안드로이드 홈 화면 추가 안내"와 실제 변경이 일치합니다. 소규모 UI 변경이며, 배포는 이미 승인된 범위에서 진행하면 됩니다.

### Slack 기록용 확정 요약
> [CC 독립검토] 안드로이드 홈 화면 추가 안내(64c7a9df, 기준 14f150dd) — **승인**. 탐지, standalone, iOS·푸시 회귀, 보안, 경로 모두 이상 없고 멈춤 조건에 해당하지 않음. 비차단 후속: Whale·Miui·Huawei UA 제외와 테스트 추가 권장. 테스트·빌드는 기장의 확인 결과를 인용했고, CC가 다시 실행하지는 않음.

Slack에는 게시하지 않았습니다. 필요하면 위 요약을 그대로 쓰시면 됩니다.
