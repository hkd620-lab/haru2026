# Codex P2 반영

원문: https://github.com/hkd620-lab/haru2026/pull/475#discussion_r4780037217 (review6163848770, 대상12784d99)

브라우저 실행 경로의 macOS 하드코딩을 제거. PUPPETEER_EXECUTABLE_PATH가 지정되면 사용하고, 없으면 Puppeteer의 기본 브라우저 탐색을 그대로 사용한다. Mac 로컬 명령은 PUPPETEER_EXECUTABLE_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:visit-statistics --prefix frontend. 운영 코드 변경 없음.

시험 출력 원문:

```text

> @figma/my-make-file@0.0.1 test:visit-statistics
> node test/visitStatistics.browser.cjs

PASS: 320/390/1280 layout, 30 rows, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds
```
