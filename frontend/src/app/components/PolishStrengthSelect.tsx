import { useEffect, useId, useRef } from 'react';
import { toast } from 'sonner';

export type PolishStrength = 'WEAK' | 'STRONG';
const GUIDE_STORAGE_KEY = 'haru-polish-restore-guide-hidden';

export function PolishStrengthSelect({ onChange, disabled = false, essay = false }: {
  onChange: (value: PolishStrength) => void;
  disabled?: boolean;
  essay?: boolean;
}) {
  const toastId = useId();
  const pending = useRef(false);
  const current = useRef({ onChange, disabled });

  useEffect(() => {
    current.current = { onChange, disabled };
  }, [onChange, disabled]);

  useEffect(() => () => {
    if (pending.current) toast.dismiss(toastId);
    pending.current = false;
  }, [disabled, toastId]);

  function polish(strength: PolishStrength = 'STRONG') {
    if (disabled) return;
    if (pending.current) return;

    let hideGuide = false;
    try {
      hideGuide = window.localStorage.getItem(GUIDE_STORAGE_KEY) === '1';
    } catch { /* 저장소를 사용할 수 없어도 안내는 표시한다. */ }
    if (hideGuide && !essay) {
      onChange(strength);
      return;
    }

    pending.current = true;
    const closeGuide = () => {
      pending.current = false;
      toast.dismiss(toastId);
    };
    toast.custom(() => (
      <div className="w-[min(92vw,420px)] rounded-xl border border-[#bfd1e8] bg-white p-4 text-left shadow-xl">
        <p className="text-base font-bold text-[#1A3C6E]">{essay ? (strength === 'WEAK' ? '에세이 약 · 원문 복원' : '에세이 강 · 창작 3/5') : '원문을 살려 다듬기'}</p>
        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {essay && strength === 'STRONG'
            ? '원문의 사건·인물·핵심 뜻을 지키며 창작 수준 5 중 3으로 묘사와 문장 전개, 비유와 성찰을 보완해요. 새로운 사건이나 개인 경험을 사실처럼 만들지 않아요.'
            : (essay ? '현재 일기의 강 다듬기처럼 원문 내용을 늘리지 않고 오타와 거친 문장을 자연스럽게 복원해요. 인물과 행동의 관계, 숫자와 부정 표현은 유지해요.' : '원문 내용을 늘리지 않고 오타와 거친 문장을 자연스럽게 복원해요. 인물과 행동의 관계, 숫자와 부정 표현은 유지해요.')} 결과를 확인하고 필요한 부분을 수정한 뒤 저장해 주세요.
        </p>
        {!essay && <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-[#374151]">
          <input
            type="checkbox"
            className="h-4 w-4"
            onChange={(event) => {
              try {
                if (event.target.checked) window.localStorage.setItem(GUIDE_STORAGE_KEY, '1');
                else window.localStorage.removeItem(GUIDE_STORAGE_KEY);
              } catch { /* 저장소를 사용할 수 없으면 다음에 다시 안내한다. */ }
            }}
          />
          이 안내 다시 보지 않기
        </label>}
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={closeGuide} className="min-h-9 rounded-lg border border-[#93a9c2] px-4 text-sm font-semibold text-[#1A3C6E]">닫기</button>
          <button type="button" onClick={() => {
            if (!pending.current) return;
            closeGuide();
            if (!current.current.disabled) current.current.onChange(strength);
          }} className="min-h-9 rounded-lg bg-[#1A3C6E] px-4 text-sm font-semibold text-white">다듬기</button>
        </div>
      </div>
    ), {
      id: toastId,
      duration: Infinity,
      position: 'top-center',
      dismissible: false,
    });
  }

  if (essay) return (
    <fieldset disabled={disabled} className="my-4 border-0 p-0">
      <legend className="mb-2 font-semibold text-[#1A3C6E]">에세이 다듬기 방식</legend>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={disabled} onClick={() => polish('WEAK')} className="min-h-11 rounded-lg border border-[#93a9c2] p-3 text-left text-[#1A3C6E] disabled:opacity-50">
          <strong className="block">약</strong><span className="text-sm">원문 내용 그대로, 문장 복원</span>
        </button>
        <button type="button" disabled={disabled} onClick={() => polish('STRONG')} className="min-h-11 rounded-lg border border-[#93a9c2] p-3 text-left text-[#1A3C6E] disabled:opacity-50">
          <strong className="block">강</strong><span className="text-sm">원문 중심, 창작 3/5</span>
        </button>
      </div>
    </fieldset>
  );

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => polish()}
      className="min-h-11 rounded-lg bg-[#1A3C6E] px-5 py-3 font-semibold text-white disabled:opacity-50"
    >
      ✨ 다듬기
    </button>
  );
}
