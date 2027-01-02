import assert from 'node:assert/strict';
import sharp from 'sharp';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';

// Repeated fixed seeks stress recursive highlights. Software-rendered checks
// are not proof of device performance or exact reference-video parity.
const base = process.env.BASE_URL || 'http://127.0.0.1:3004';
const browser = await launchMotionBrowser();
try {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && /THREE|GLSL|Shader Error/.test(message.text())) errors.push(message.text()); });
    await page.addInitScript(() => {
      sessionStorage.setItem('jithin_booted_v1', '1');
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => raf(time => { if (!window.__portalTestFrozen) callback(time); });
    });
    await page.goto(base, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForFunction(() => window.__goalAstronautTelemetry?.pipelineReady && window.__goalAstronautTelemetry?.glbLoaded && window.__goalAstronautTelemetry?.sceneState.nativeWorldsReady, null, { timeout: 120000 });
    await page.evaluate(() => { window.__portalTestFrozen = true; });
    for (const ratio of [.1, .3, .7, .78, .8, .9]) {
      const actual = await page.evaluate(ratio => {
        const telemetry = window.__goalAstronautTelemetry, pixel = telemetry.scrollForTunnel(ratio);
        for (let i = 0; i < 8; i++) window.__jithinInspector.scrollManager.scrollToPixel(pixel, true);
        return { progress: telemetry.sceneState.tunnelProgress, format: telemetry.sceneState.sceneTargetFormat, clones: telemetry.sceneState.cloneReflections };
      }, ratio);
      assert.ok(Math.abs(actual.progress - ratio) < 1e-6);
      assert.equal(actual.format, 'rgba8');
      if (ratio === .3) assert.equal(actual.clones, 4);
      if (ratio === .9) assert.equal(actual.clones, 0);
      const image = await page.screenshot({ timeout: 120000 });
      const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let clipped = 0, sum = 0;
      for (let i = 0; i < data.length; i += 3) {
        const y = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2];
        sum += y; if (y > 245) clipped++;
      }
      const count = info.width * info.height, fraction = clipped / count, mean = sum / count;
      assert.ok(mean > 8, `portal ${viewport.width}/${ratio} is unexpectedly dark`);
      if (ratio === .78 || ratio === .8) assert.ok(fraction < .16, `portal ${viewport.width}/${ratio} whiteout ${(fraction * 100).toFixed(1)}%`);
      console.log(`PASS ${viewport.width}px portal ${ratio}: clipping ${(fraction * 100).toFixed(1)}%, mean ${mean.toFixed(1)}`);
    }
    // Exercise HDR/byte target recreation in both directions, including a
    // second tunnel entry. readPixels catches WebGL invalid-operation errors.
    await page.evaluate(() => { window.__goalPipelineProbe = renderer => { window.__portalGlError = renderer.getContext().getError(); }; });
    for (const [phase, ratio, format] of [['emergence', .5, 'hdr'], ['tunnel', .3, 'rgba8'], ['emergence', .5, 'hdr'], ['tunnel', .9, 'rgba8']]) {
      const observation = await page.evaluate(({ phase, ratio }) => {
        const t = window.__goalAstronautTelemetry;
        const pixel = phase === 'emergence' ? t.scrollForEmergence(ratio) : t.scrollForTunnel(ratio);
        window.__jithinInspector.scrollManager.scrollToPixel(pixel, true);
        return { format: t.sceneState.sceneTargetFormat, error: window.__portalGlError };
      }, { phase, ratio });
      assert.equal(observation.format, format); assert.equal(observation.error, 0);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally { await browser.close(); }
