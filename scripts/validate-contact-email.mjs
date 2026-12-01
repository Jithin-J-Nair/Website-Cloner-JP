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
  assert.ok(links.every(link=>link.split('?')[0]==='mailto:jithinnairjp@gmail.com'),`${route}: ${links}`);
  if (route !== '/projects/oryzo_ai') {
   assert.match(await page.locator('#footer-contact-address').innerText(),/Miyazaki city,\s*Miyazaki, Japan/);
   assert.match(await page.locator('#footer-bottom-copyright').innerText(),/©2026 Jithin, All rights reserved\./);
   assert.equal(await page.locator('#footer-bottom-labs').count(),0);
  }
  if(route==='/') {
   await page.locator('#footer-newsletter-form').evaluate(form=>form.requestSubmit());
   assert.match(await page.locator('#footer-newsletter-feedback-message').innerText(),/valid email/);
   await page.locator('#footer-newsletter-input-field').fill('reader@example.com');
   await page.locator('#footer-newsletter-form').evaluate(form=>form.requestSubmit());
   assert.match(await page.locator('#footer-newsletter-feedback-message').innerText(),/email app should open/);
   await page.locator('#header-menu-newsletter-form').evaluate(form=>form.requestSubmit());
   assert.match(await page.locator('#header-menu-newsletter-feedback-message').innerText(),/valid email/);
  }
  console.log(`PASS ${route}: email links and footer`);
  await page.close();
 }
} finally {await browser.close();}
