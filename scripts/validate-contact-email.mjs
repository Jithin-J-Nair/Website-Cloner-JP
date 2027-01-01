#!/usr/bin/env node
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const base=process.env.BASE_URL || 'http://127.0.0.1:3004';
const browser=await launchMotionBrowser();
try {
 for (const route of ['/','/about','/projects','/projects/oryzo_ai','/contact','/work']) {
  const page=await browser.newPage({viewport:{width:1300,height:900},reducedMotion:'reduce'});
  await page.goto(`${base}${route}`,{waitUntil:'networkidle',timeout:120000});
  const links=await page.locator('a[href^="mailto:"]').evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  assert.ok(links.length>0,`No mail links on ${route}`);
  assert.ok(links.every(link=>['mailto:jithinnairjp@gmail.com','mailto:jithinnair529@gmail.com'].includes(link.split('?')[0])),`${route}: ${links}`);
  if (route !== '/projects/oryzo_ai') {
  for(const id of ['#footer-enquires-link','#footer-business-link']) assert.equal(await page.locator(id).getAttribute('href'),'mailto:jithinnair529@gmail.com');
  assert.deepEqual(await page.locator('#footer-contact-socials a').evaluateAll(a=>a.map(x=>[x.textContent.trim(),x.getAttribute('href')])),[['GitHub','https://github.com/Jithin-J-Nair'],['Instagram','https://www.instagram.com/jithin.nair.jp/'],['Linkedin','https://www.linkedin.com/in/jithin-j-nair/']]);
  }
  if (route !== '/projects/oryzo_ai') {
   assert.match(await page.locator('#footer-contact-address').innerText(),/Miyazaki city,\s*Miyazaki, Japan/);
   assert.match(await page.locator('#footer-bottom-copyright').innerText(),/©2027 Jithin, All rights reserved\./);
   assert.equal(await page.locator('#footer-bottom-labs').count(),0);
  }
  if(route==='/') {
   await page.locator('#footer-newsletter-form').evaluate(form=>form.requestSubmit());
   assert.match(await page.locator('#footer-newsletter-feedback-message').innerText(),/valid email/);
   await page.locator('#footer-newsletter-input-field').fill('reader@example.com');
   await page.locator('#footer-newsletter-form').evaluate(form=>form.requestSubmit());
   assert.match(await page.locator('#footer-newsletter-feedback-message').innerText(),/email app should open/);
   assert.equal(await page.locator('#header-menu-newsletter-form').count(),0);
  }
  console.log(`PASS ${route}: email links and footer`);
  await page.close();
 }
} finally {await browser.close();}
