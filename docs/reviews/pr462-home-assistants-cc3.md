## Claude Code 독립 검토 3회차

- 대상: e5bbcb7a9c616a3018c5c5299c8119355be89dd1
- 요청: PR #462 읽기 전용 독립 재검토 3회차, HEAD e5bbcb7a. docs/reviews/pr462-home-assistants-cc1.md 및 cc2.md의 이전 판정을 읽고 git diff 2fae3785..e5bbcb7a를 확인하세요. 추천에서 열 때에만 추천 문구, 내 비서와 전체 목록에서는 목록 문구가 표시되게 수정했습니다. 전자소송 첫 이용 및 기한 안내는 두 경로에 남겼습니다. 사용자가 홈 변경 및 통과 시 운영 배포를 명시 승인했습니다. 승인/수정 후 승인/재설계 판정을 한국어로 주세요. 파일과 GitHub는 수정하지 마세요.
- 별도로 PR에 게시된 [2fae378 Claude Code 재검토 원문](https://github.com/hkd620-lab/haru2026/pull/462#issuecomment-7292649058).

## 판정: 승인 (CC 독립 재검토 3회차)

**대상:** PR #462 HEAD `e5bbcb7a`. 로컬과 PR의 HEAD가 같고 병합 충돌은 없습니다.

2회차 차단 1건이 해소됐고 새로 막을 코드 문제는 없습니다. 아래 **병합 전 절차**가 남아 있어, 이 승인만으로 판정①이 완성되지는 않습니다. 이번은 '수정 후 승인'이 아니므로 누적은 2회 그대로입니다.

### 2회차 차단 해소 확인

```tsx
// HomePageV2.tsx:617-620
const [agentPreview, setAgentPreview] = useState<{ agent: Agent; featured?: boolean } | null>(null);
const previewAgent = agentPreview?.agent;
const featuredAssistant = FEATURED_ASSISTANTS.find(({ path }) => path === previewAgent?.path);
const featuredPreview = agentPreview?.featured ? featuredAssistant : undefined;
// :1351 추천 카드
setAgentPreview({ agent, featured: true })
// :1395 내 비서·전체 보기 카드
setAgentPreview({ agent: a })
```

| 연 곳 | 소개 창 제목·질문·설명 | 전자소송 기한 안내 |
|---|---|---|
| 추천 카드 | 추천 문구(카드와 같음) | 표시 |
| 내 비서·전체 보기 | 비서 이름(`label`), `HOME_ASSISTANT_NEEDS`, `sub` | 표시 |

- **문구 섞임 없음:** 비서와 진입 경로를 한 상태에 담아 매번 통째로 바꿉니다. 추천 카드를 닫고 목록 카드를 열어도 이전 추천 문구가 남지 않습니다.
- **안내 범위:** `detail`은 전자소송에만 있어 다른 비서에는 나오지 않습니다.
- **상태 이름 변경:** 이 파일에 `setPreviewAgent` 호출이 남아 있지 않습니다. 닫기와 이용하기는 새 상태를 쓰고, 담기·빼기는 새 상태에서 얻은 `previewAgent`로 판단합니다.
- **유지된 것:** 추천 카드는 `visibleAgents` 안에서만 비서를 찾습니다. 소개 창의 이동 경로, `from: '/v2'`, 스크롤 초기화, 선택 저장 키도 그대로입니다.
- **변경 범위:** main 대비 코드 변경은 `HomePageV2.tsx` 1개입니다. 인증, Firestore, Functions, 결제 변경은 없고 `git diff --check`도 통과했습니다.

### 작업 규모와 멈춤 조건

코드 양은 소규모지만 홈화면 변경이라 멈춤 조건에 해당합니다. 홈 변경과 통과 시 운영 배포에 대한 허대표님의 명시 승인을 이번 요청으로 전달받았으므로 **이 PR 범위에서는 해소**로 봅니다. 판정 기록에 승인 근거를 함께 적어 주세요.

### 병합 전 필수 절차 (8.1절)

1. **CI:** 확인 시점에 `e5bbcb7a`의 `build_and_preview`가 진행 중이었습니다. 검토 기록을 추가하면 그 최종 HEAD에서도 통과해야 합니다.
2. **Codex:** `e5bbcb7a` 재검토는 요청만 있고(06:39 KST) 결과가 없습니다. `2fae3785`의 통과로 대신할 수 없습니다.
3. **빌드 로그:** `e5bbcb7a` 댓글에는 테스트 6건 통과만 있고 명령과 빌드 결과가 없습니다. 이 HEAD에서 `npm run build`와 테스트를 실행한 명령·결과를 PR에 남겨 주세요.
4. **검토 기록:** 아래를 `docs/reviews/`에 **새 파일로 추가**해 주세요. 기존 파일은 고치지 않습니다.
   - 이번 3회차의 질문과 결과 원문
   - Codex의 `2fae3785` 실행과 `e5bbcb7a` 실행에 대한 보조 색인. 기존 색인에는 `0ad759d8` 실행 2건만 있습니다.
   - PR 댓글로 올라온 별도 Claude Code 재검토(`2fae378`, 06:36 KST). 저장소 기록에 없으므로, 모든 검토 실행을 남기는 규칙에 따라 포함해야 합니다. 이 검토는 같은 문구 불일치를 '경미'로 봤고, 이번 수정으로 그 지적도 해소됐습니다.
5. **추가 후 확인:** `git diff --name-status e5bbcb7a..HEAD`의 모든 항목이 `docs/reviews/` 아래의 `A`인지 확인합니다.

### 막지 않는 남은 사항

- **[하] 이름 차이:** 추천은 '전자소송비서'·'하루건강관리', 목록은 '전자소송연습비서'·'HARU건강관리'입니다. 카드와 소개 창은 각각 일치하므로 후속 정리로 충분합니다.
- **[하] 자동 테스트:** 진입 경로별 문구를 검사하는 테스트가 이번 diff에 없습니다. 배포 후 두 경로에서 전자소송을 한 번씩 열어 확인해 주세요. 320·390px 확인도 권장합니다.
- **[하] PR 본문:** 고정 추천 의도와 최신 검증 결과가 빠져 있습니다.

### 검증 한계

이번 검토는 **정적 검토**입니다. 타입 검사는 권한 문제로 실행하지 못했고, 빌드·테스트·브라우저 확인은 하지 않았습니다. 테스트 6건 통과는 기장 보고입니다.

파일과 GitHub는 수정하지 않았습니다.
