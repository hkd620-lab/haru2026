# 날짜 의존 시험 수정

Codex P2 원문: https://github.com/hkd620-lab/haru2026/pull/475#discussion_r4780048076

운영 구현 변경 없음. 브라우저 스크립트 실행 전에 Date.now를 2026-12-03으로 고정. 12/11 00:00 KST 직전/직후의 서비스 내 공지 표시/숨김을 별도 검증하고, 기존 시험은 사전고지 기간의 고정 시계로 복귀.

```text

> @figma/my-make-file@0.0.1 test:visit-statistics
> node test/visitStatistics.browser.cjs

PASS: 320/390/1280 layout, 30 rows, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds
```
