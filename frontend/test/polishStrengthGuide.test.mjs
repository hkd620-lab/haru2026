import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { transform } from 'esbuild';
import { test } from 'node:test';

const source = readFileSync(new URL('../src/app/components/PolishStrengthSelect.tsx', import.meta.url), 'utf8');
const { code } = await transform(source, { loader: 'tsx', format: 'cjs', jsx: 'automatic' });

function find(node, predicate) {
  if (Array.isArray(node)) return node.map(child => find(child, predicate)).find(Boolean);
  if (node == null) return undefined;
  if (predicate(node)) return node;
  return find(node.props?.children, predicate);
}

function fixture({ storageUnavailable = false } = {}) {
  const data = new Map();
  const choices = [];
  const toasts = [];
  const dismissed = [];
  const cleanups = [];
  const jsx = (type, props) => ({ type, props });
  const storage = {
    getItem: key => {
      if (storageUnavailable) throw new Error('blocked');
      return data.get(key) ?? null;
    },
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const toast = {
    custom: (render, options) => toasts.push({ render, options }),
    dismiss: id => dismissed.push(id),
  };
  const module = { exports: {} };
  let nextId = 0;
  vm.runInNewContext(code, {
    module, exports: module.exports, window: { localStorage: storage },
    require: id => {
      if (id === 'react') return {
        useEffect: callback => cleanups.push(callback()),
        useId: () => `strength-${++nextId}`,
        useRef: current => ({ current }),
      };
      if (id === 'sonner') return { toast };
      if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx };
      throw new Error(`unexpected import: ${id}`);
    },
  });
  function mount(disabled = false, essay = false) {
    const component = module.exports.PolishStrengthSelect({ onChange: choice => choices.push(choice), disabled, essay });
    assert.equal(component.type, essay ? 'fieldset' : 'button');
    if (!essay) assert.equal(component.props.children.trim(), '✨ 다듬기');
    assert.equal(component.props.disabled, disabled);
    return label => find(component, node => node.type === 'button' && (String(node.props.children).includes(label) || node.props.children?.[0]?.props?.children === label))
      .props.onClick();
  }
  const unmount = () => cleanups.splice(0).forEach(cleanup => cleanup?.());
  const guide = (label) => find(toasts.at(-1).render(), node => node.type === 'button' && node.props.children === label);
  const check = checked => find(toasts.at(-1).render(), node => node.type === 'input').props.onChange({ target: { checked } });
  return { data, toasts, dismissed, choices, mount, unmount, guide, check };
}

test('다듬기 버튼 하나로 안내를 확인한 뒤 한 번 실행된다', () => {
  const f = fixture();
  const click = f.mount();
  assert.equal(f.toasts.length, 0);
  click('다듬기');
  click('다듬기');
  assert.deepEqual(f.choices, []);
  assert.equal(f.toasts.length, 1);
  assert.equal(f.toasts[0].options.duration, Infinity);
  assert.ok(find(f.toasts[0].render(), node => typeof node === 'string' && node.includes('원문 내용을 늘리지 않고')));
  const confirm = f.guide('다듬기');
  confirm.props.onClick();
  confirm.props.onClick();
  assert.deepEqual(f.choices, ['STRONG']);
});

test('닫으면 취소되고 다시 보지 않기를 선택하면 다음 화면에서도 안내를 건너뛴다', () => {
  const f = fixture();
  const click = f.mount();
  click('다듬기');
  f.guide('닫기').props.onClick();
  assert.deepEqual(f.choices, []);
  click('다듬기');
  assert.equal(f.toasts.length, 2);
  f.check(true);
  f.check(false);
  assert.equal(f.data.size, 0);
  f.check(true);
  f.guide('다듬기').props.onClick();
  assert.deepEqual(f.choices, ['STRONG']);
  f.unmount();
  f.mount()('다듬기');
  assert.equal(f.toasts.length, 2);
  assert.deepEqual(f.choices, ['STRONG', 'STRONG']);
});

test('선택 화면이 사라지면 안내와 실행 대기가 취소된다', () => {
  const f = fixture();
  f.mount()('다듬기');
  const confirm = f.guide('다듬기');
  const { id } = f.toasts[0].options;
  f.unmount();
  assert.deepEqual(f.dismissed, [id]);
  confirm.props.onClick();
  assert.deepEqual(f.choices, []);
});

test('저장소가 차단돼도 다듬기 안내에서 진행할 수 있고 비활성 상태에서는 실행되지 않는다', () => {
  const f = fixture({ storageUnavailable: true });
  f.mount(true)('다듬기');
  assert.equal(f.toasts.length, 0);
  f.mount()('다듬기');
  assert.equal(f.toasts.length, 1);
  f.guide('다듬기').props.onClick();
  assert.deepEqual(f.choices, ['STRONG']);
});


test('에세이만 약·강을 선택하고 선택할 때마다 복원/창작 3/5 차이를 안내한다', () => {
 const f = fixture();
 f.data.set('haru-polish-strong-guide-hidden', '1');
 f.data.set('haru-polish-restore-guide-hidden', '1');
 const click = f.mount(false, true);
 click('약');
 assert.ok(find(f.toasts.at(-1).render(), n=>typeof n==='string' && n.includes('현재 일기의 강 다듬기처럼')));
 assert.deepEqual(f.choices, []);
 f.guide('다듬기').props.onClick();
 assert.deepEqual(f.choices, ['WEAK']);
 click('강');
 assert.ok(find(f.toasts.at(-1).render(), n=>typeof n==='string' && n.includes('창작 수준 5 중 3')));
 f.guide('다듬기').props.onClick();
 assert.deepEqual(f.choices, ['WEAK','STRONG']);
});
