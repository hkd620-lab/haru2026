import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DevConsoleTools, DEV_TOOL_GROUPS } from '../src/app/components/DevConsoleTools.tsx';
import fs from 'node:fs';
const render = (canUseAiLibrary) => renderToStaticMarkup(React.createElement(DevConsoleTools, { canUseAiLibrary, haruLawPendingCount: 3, onOpen() {} }));
test('functional groups contain every existing tool once, preserving ledger navigation state', () => {
 const tools=DEV_TOOL_GROUPS.flatMap(g=>g.tools);
 assert.equal(tools.length,13);
 assert.equal(new Set(tools.map(t=>t.label)).size,13);
 assert.equal(tools.find(t=>t.label==='하루모아뷰 통계').path,'https://haru-moaview.fleecyfeast.chatgpt.site/admin/analytics');
 assert.equal(tools.find(t=>t.label==='보조장부 작성').state.format,'HARU보조장부');
 assert.equal(tools.find(t=>t.label==='보조장부 목록').state.filterFormat,'HARU보조장부');
});
test('AI library access stays restricted; moderation count survives the new layout', () => {
 assert.equal(render(false).includes('하루AI지식창고'),false);
 assert.equal(render(true).includes('하루AI지식창고'),true);
 assert.match(render(false),/검수 대기 3건/);
 for(const group of DEV_TOOL_GROUPS) assert.match(render(false),new RegExp('id="dev-'+group.id+'"'));
});
test('developer gate and special AI-only branch remain in the protected page',()=>{
 const s=fs.readFileSync(new URL('../src/app/pages/DevConsolePage.tsx',import.meta.url),'utf8');
 assert.match(s,/if \(!user \|\| \(!isDeveloper && !canUseAiLibrary\)\) return null/);
 assert.match(s,/if \(canUseAiLibrary && !isDeveloper\)/);
 assert.match(s,/window\.open\(tool\.path, '_blank', 'noopener,noreferrer'\)/);
 assert.match(s,/window\.confirm\(/);
 assert.match(s,/<details/);
});
