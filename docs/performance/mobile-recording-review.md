# Mobile recording review

Input: `reference/WhatsApp Video 2027-01-03 at 12.04.18 AM.mp4` (45.52 s, 412×848, H.264, approximately 58.72 encoded frames/s). It is a single mobile session; no matching desktop recording, device model, browser performance trace, or thermal information was provided.

## Observations

- 0–16 s: native page scroll passes hero, reel and featured projects, then the turquoise goal ribbon. The recording does not exercise project navigation or the menu.
- 16–26 s: ribbon/tablet gives way to the astronaut emergence. The recorded image changes less regularly in this interval than during the earlier scroll.
- 26–40 s: the autonomous tunnel, blue corridor and shatter play; 40–45 s reaches the contact scene. The recording shows the whole sequence but cannot attribute stutters to an individual render pass.
- Diagnostic only: decoding a cropped 412×700 viewport, scaling to 206 pixels wide and applying FFmpeg `mpdecimate=hi=256:lo=128:frac=0.05` gave approximately 51.7 distinct encoded frames/s from 20–26 s versus 55.3 from 32–38 s. Compression, dynamic text, encoding, and the chosen threshold influence this estimate; it is **not** device FPS, dropped-frame telemetry, or proof of a bottleneck.

## Change and verification

The native cinematic bloom copied its already-RGBA8 composer input to another full-size RGBA8 texture every frame, even though the input is not overwritten until the final output. Read that input directly for the high pass and display instead. This removes one full-screen draw and one full-resolution color target in the native phase without changing the FFT, animation clock, DOM, or touch handling. At 412×848 and DPR 1.25, the removed color target would hold roughly 2.1 MiB before driver overhead. This is a bounded bandwidth/memory improvement, not a measured frame-rate gain.

`scripts/test-goal-bloom-pixels.mjs` compares pre-change and current pass output in the same SwiftShader WebGL context for square, wide and tall RGBA8 targets. `scripts/test-goal-sequence.mjs` verifies pass scheduling and no read/write alias. `scripts/validate-goal-sequence.mjs` exercises the integrated mobile reduced-motion scene, reverse and cleanup. Device GPU timing, normal-motion playback on hardware, thermal effects and desktop/mobile smoothness parity remain unverified; obtain traces and repeat the recording on the same phone and a desktop before asserting parity.

A normal-motion mobile run of `validate-goal-sequence.mjs` passed its autonomous playback sampling (231 sampled frames), then failed on its stale expectation of a removed “Pause cinematic” control. It is therefore not a passing end-to-end normal-motion test.
