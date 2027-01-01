#!/usr/bin/env node
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:3004';
const browser=await launchMotionBrowser();
const groups=[
 ['主なプロジェクト',['KOMOREBI (Under construction) — 日本観光Androidアプリ','Kotlin / Jetpack Compose / Google Places API / OpenStreetMap','PromptForge — AIプロンプトエンジニアリング・プラットフォーム','Japanese LLM Benchmark Suite — 日本語LLM評価基盤','Xray-Excell','Animated Login — React / TypeScript / SVGアニメーション']],
 ['職務経歴',['2025.04—現在','独立 AIフルスタック・プロダクトエンジニア（日本）','2021.01—2024.05','業務オペレーションアナリスト、CADD Corner（インド）','2019.11—2020.11','オペレーションアソシエイト、ITILITE（インド）']],
];
try {
 for(const [width,height] of [[1440,900],[768,900],[390,844],[320,700]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/about',{waitUntil:'domcontentloaded',timeout:120000});
  const record=page.locator('.about-work-record');
  assert.equal(await record.getAttribute('lang'),'ja');
  await page.evaluate(async()=>{await document.fonts.load('400 16px JithinExperienceJapanese','職務・制作実績 日本語技術経歴');});
  assert.equal(await page.evaluate(()=>document.fonts.check('400 16px JithinExperienceJapanese','職務・制作実績 日本語技術経歴')),true);
  assert.ok((await record.evaluate(e=>getComputedStyle(e).fontFamily)).includes('JithinExperienceJapanese'));
  const fontResponse=await page.request.get(base+'/assets/fonts/NotoSansJP-Experience-Regular-v2.woff2');
  assert.equal(fontResponse.status(),200);
  assert.equal(await record.locator('h2').getAttribute('aria-label'),'職務・制作実績');
  assert.equal(await record.locator('.about-experience-group').count(),2);
  for(const [heading,entries] of groups){
   const group=record.locator('.about-experience-group').filter({has:page.getByRole('heading',{name:heading,exact:true})});
   assert.equal(await group.count(),1);
   const text=await group.innerText();for(const entry of entries)assert.ok(text.includes(entry),entry);
  }
  assert.equal(await record.locator('.about-source-count').count(),8);
  assert.equal(await record.locator('.about-source-count').filter({hasText:'001'}).count(),5);
  assert.equal(await record.getByText('AWARDS',{exact:true}).count(),0);
  assert.equal(await record.getByRole('heading',{name:'技術スキル',exact:true}).count(),0);
  assert.equal(await page.locator('.about-source-articles a').count(),0);
  const education=page.locator('.about-education-record');
  assert.equal(await education.count(),2);
  const school=education.nth(0),language=education.nth(1);
  assert.equal(await school.locator('h2').getAttribute('aria-label'),'学歴');
  assert.equal(await language.locator('h2').getAttribute('aria-label'),'語学');
  for(const text of ['2025.04—2027.03','宮崎情報ビジネス専門学校 日本語課程','2027年3月修了予定','2018','マドラス大学 コンピュータ応用学士（BCA）卒業'])assert.ok((await school.innerText()).includes(text),text);
  for(const text of ['英語 — 流暢','ヒンディー語 / マラヤーラム語 — 母語','日本語 — 日常会話レベル','JLPT N2 2026年12月受験、結果待ち'])assert.ok((await language.innerText()).includes(text),text);
  assert.equal(await language.locator('.about-source-count').filter({hasText:'001'}).count(),3);
  assert.equal(await page.locator('.about-source-talks li').count(),0);
  const repositories=page.locator('.about-source-repositories li');
  const names=['Animated-login','Japanese-LLM-Benchmark-Suite','KOMOREBI','LAYERA','Luna-AI','Luna-AI-v5','Prompt-Forge','Shopper-reply-drafter','Silent-Fleet','Tokyo-Concept','Tokyo-Station-3D','Trail-Forge','Xray-Excel'];
  assert.equal(await repositories.count(),names.length);
  const underConstruction=new Set(['LAYERA','Shopper-reply-drafter','Tokyo-Concept','Trail-Forge','KOMOREBI','Tokyo-Station-3D']);
  for(let i=0;i<names.length;i++){
   const link=repositories.nth(i).locator('a');
   assert.equal(await link.innerText(),names[i]);
   assert.equal(await repositories.nth(i).innerText(),names[i]+(underConstruction.has(names[i])?' (under construction)':''));
   assert.equal(await link.getAttribute('href'),`https://github.com/Jithin-J-Nair/${names[i]}`);
  }
  const badRepos=await page.locator('.about-source-repositories').evaluate(e=>[...e.querySelectorAll('li,a')].filter(n=>{const r=n.getBoundingClientRect();return r.left < -1 || r.right>innerWidth+1 || n.scrollWidth>n.clientWidth+2}).map(n=>n.textContent));
  assert.deepEqual(badRepos,[]);
  const metrics=await record.evaluate(e=>({overflow:document.documentElement.scrollWidth>innerWidth+1, bad:[...e.querySelectorAll('li,h2,h3,.about-experience-detail,.about-source-count')].filter(n=>{const r=n.getBoundingClientRect();return r.left < -1 || r.right>innerWidth+1 || n.scrollWidth>n.clientWidth+2}).map(n=>n.textContent)}));
  assert.equal(metrics.overflow,false);assert.deepEqual(metrics.bad,[]);
  for(const section of await education.all()){
   const bad=await section.evaluate(e=>[...e.querySelectorAll('li,h2,.about-experience-detail,.about-source-count')].filter(n=>{const r=n.getBoundingClientRect();return r.left < -1 || r.right>innerWidth+1 || n.scrollWidth>n.clientWidth+2}).map(n=>n.textContent));
   assert.deepEqual(bad,[]);
  }
  await record.scrollIntoViewIfNeeded();await page.screenshot({path:`temp/about-review/experience-${width}.png`,timeout:120000});
  assert.deepEqual(errors,[]);console.log(`PASS About Japanese experience ${width}px content and responsive bounds`);await page.close();
 }
} finally {await browser.close();}
