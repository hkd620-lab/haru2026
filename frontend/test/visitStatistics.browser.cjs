// Isolated browser integration: real components/router, synthetic auth and callable transport.
const { build } = require('esbuild');
const { createServer } = require('node:http');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const puppeteer = require('../../functions/node_modules/puppeteer');
(async () => {
  const root = path.resolve(__dirname, '..');
  const admin = 'naver_lGu8c7z0B13JzA5ZCn_sTu4fD7VcN3dydtnt0t5PZ-8';
  const bundle = await build({ stdin: { contents: `
    import React, { StrictMode, useEffect } from 'react';
    import {createRoot} from 'react-dom/client';
    import {MemoryRouter, useNavigate, useLocation} from 'react-router';
    import {VisitStatsNotice} from './src/app/components/VisitStatsNotice';
    import {VisitTracker} from './src/app/components/VisitTracker';
    import {VisitStatistics} from './src/app/components/VisitStatistics';
    Object.defineProperty(crypto,'randomUUID',{value:undefined});
    window.uid='${admin}'; window.calls=[]; window.fail=false;window.verified=true;window.providers=[];window.viewError=null;
    window.stats={collectionStartsAt:'2026-12-01T00:00:00+09:00',today:{accounts:15,views:20},week:{accounts:25,views:50},total:{accounts:30,views:100},startedAt:'2026-12-01T15:00:00Z',checkedAt:'2026-12-03T03:00:00Z',days:Array.from({length:30},(_,i)=>({date:new Date(Date.UTC(2026,10,4+i)).toISOString().slice(0,10),accounts:15,views:20}))};
    const root=createRoot(document.getElementById('root'));
    function Screen(){window.navigate=useNavigate();const {pathname}=useLocation();useEffect(()=>{if(pathname==='/redirect')window.navigate('/v2',{replace:true})},[pathname]); return <><VisitStatsNotice/><VisitTracker/><VisitStatistics/></>}
    window.render=()=>root.render(<StrictMode><MemoryRouter initialEntries={['/v2']}><Screen/></MemoryRouter></StrictMode>);
    window.render();`, resolveDir: root, loader: 'tsx' }, bundle: true, write: false, format: 'iife', jsx: 'automatic', plugins: [{ name:'mock-transport', setup(b) {
      b.onResolve({filter:/contexts\/AuthContext$/},()=>({path:'auth',namespace:'mock'}));
      b.onResolve({filter:/config\/firebase$/},()=>({path:'config',namespace:'mock'}));
      b.onResolve({filter:/^firebase\/functions$/},()=>({path:'calls',namespace:'mock'}));
      b.onLoad({filter:/.*/,namespace:'mock'},({path:p})=>({contents:p==='auth'?`export const useAuth=()=>({user:window.uid?{uid:window.uid,emailVerified:window.verified,providerIds:window.providers}:null,loading:false});`:p==='config'?`export const functions={};export const auth={get currentUser(){return window.uid?{uid:window.uid}:null}};`:`export const httpsCallable=(_,name)=>async data=>{window.calls.push({name,data});if(name==='getVisitStatistics'){if(window.fail)throw Error('offline');return {data:window.stats}}if(window.viewError)throw {code:window.viewError};return {data:{recorded:true}}};`,loader:'js'}));
    }}] });
  const assets=path.join(root,'dist/assets');
  const css = readdirSync(assets).filter(f=>f.endsWith('.css')).map(f=>readFileSync(path.join(assets,f),'utf8')).join('\n');
  const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(`<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><div id="root"></div><script>${bundle.outputFiles[0].text}</script>`)});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try {
    browser=await puppeteer.launch({headless:true,...(process.env.PUPPETEER_EXECUTABLE_PATH?{executablePath:process.env.PUPPETEER_EXECUTABLE_PATH}:{})});
    const page=await browser.newPage();
    await page.evaluateOnNewDocument(()=>{window.__visitTestNow=Date.parse('2026-12-03T03:00:00Z');Date.now=()=>window.__visitTestNow});
    await page.goto(`http://127.0.0.1:${server.address().port}`,{waitUntil:'networkidle0'});
    await page.waitForSelector('table');
    assert.equal(await page.$eval('[aria-label="방문 통계 사전 공지"] a', e=>e.getAttribute('href')),'/privacy#visit-statistics');
    for(const width of [320,390,1280]){
      await page.setViewport({width,height:900});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `overflow at ${width}`);
      assert((await page.$eval('body',e=>e.innerText)).includes('방문 계정 15개'));
    }
    assert.equal(await page.$$eval('tbody tr',r=>r.length),30);
    await page.evaluate(()=>{__visitTestNow=Date.parse('2026-12-10T14:59:59.999Z');render()});
    await page.waitForSelector('[aria-label="방문 통계 사전 공지"]');
    await page.evaluate(()=>{__visitTestNow=Date.parse('2026-12-10T15:00:00Z');render()});
    await page.waitForFunction(()=>!document.querySelector('[aria-label="방문 통계 사전 공지"]'));
    await page.evaluate(()=>{__visitTestNow=Date.parse('2026-12-03T03:00:00Z');render()});
    await page.waitForSelector('[aria-label="방문 통계 사전 공지"]');
    assert((await page.$eval('body',e=>e.innerText)).includes('집계 전'));
    const count=()=>page.evaluate(()=>calls.filter(c=>c.name==='recordServiceView').length);
    assert.equal(await count(),1,'StrictMode dedupe');
    await page.evaluate(()=>{render();document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('online'));});
    await new Promise(r=>setTimeout(r,150)); assert.equal(await count(),1,'rerender/token/visibility dedupe');
    await page.evaluate(()=>navigate('/records'));
    await page.waitForFunction(()=>calls.filter(c=>c.name==='recordServiceView').length===2);
    await page.evaluate(()=>navigate('/v2'));
    await page.waitForFunction(()=>calls.filter(c=>c.name==='recordServiceView').length===3);
    await page.evaluate(()=>navigate('/redirect'));
    await page.waitForFunction(()=>calls.filter(c=>c.name==='recordServiceView').length===4);
    assert.equal(await count(),4,'redirect intermediate screen skipped');
    await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});navigate('/hidden-screen');});
    await new Promise(r=>setTimeout(r,100)); assert.equal(await count(),4,'background request excluded');
    await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
    await page.waitForFunction(()=>calls.filter(c=>c.name==='recordServiceView').length===5);
    await page.evaluate(()=>{stats.collectionStartsAt='2026-12-11T00:00:00+09:00';stats.startedAt=null;document.querySelector('button').click()});
    await page.waitForFunction(()=>document.body.innerText.includes('개인정보 안내 사전고지 기간입니다'));
    assert((await page.$eval('body',e=>e.innerText)).includes('2026. 12. 11.'));
    await page.evaluate(()=>{fail=true;document.querySelector('button').click()});
    await page.waitForSelector('[role=alert]');
    await page.evaluate(()=>{uid='ordinary';render()});
    await page.waitForFunction(()=>!document.querySelector('[aria-label="방문 통계"]'));
    const reads=await page.evaluate(()=>calls.filter(c=>c.name==='getVisitStatistics').length);
    const beforeUnverified = await count();
    await page.evaluate(()=>{uid='unverified';providers=['password'];verified=false;render()});
    await new Promise(r=>setTimeout(r,100)); assert.equal(await count(),beforeUnverified,'unverified excluded');
    await page.evaluate(()=>{uid='retry-test';providers=[];verified=true;viewError='functions/not-found';render()});
    await page.waitForFunction(()=>calls.some(c=>c.name==='recordServiceView'&&typeof c.data.ageMs==='number'));
    await new Promise(r=>setTimeout(r,400));
    const beforeRetry = await count();
    await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    await new Promise(r=>setTimeout(r,100));assert.equal(await count(),beforeRetry,'permanent errors stop retries');
    await page.evaluate(()=>{const interval=window.setInterval;window.setInterval=(fn,ms)=>interval(fn,ms===30000?10:ms);uid='transient';viewError='functions/unavailable';render()});
    await page.waitForFunction(()=>calls.filter(c=>c.name==='recordServiceView').length>=5);
    await new Promise(r=>setTimeout(r,500));
    const afterTransient=await count();assert.equal(afterTransient,beforeRetry+5,'transient retry limited to five');
    await new Promise(r=>setTimeout(r,100));assert.equal(await count(),afterTransient);
    await page.evaluate(()=>{uid='no-crypto';viewError=null;Object.defineProperty(crypto,'getRandomValues',{value:undefined});render()});
    await new Promise(r=>setTimeout(r,100));assert.equal(await count(),afterTransient,'missing crypto does not crash service');
    await page.evaluate(()=>{uid=null;render()});
    await new Promise(r=>setTimeout(r,100));
    assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='getVisitStatistics').length),reads);
    console.log('PASS: 320/390/1280 layout, 30 rows, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds');
  } finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
