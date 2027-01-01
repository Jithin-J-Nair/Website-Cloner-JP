# About recognition: vector title and screen paint reconstruction

## Scope and authority

This change is restricted to the About recognition act and its narrow asset endpoint. The praised hero and contact/CTA implementations are unchanged. The old Awards-only scroll effect in `AboutPageView` is removed because recognition now owns both graphics and editorial motion; it does not replace the route's native scroll manager.

Sources inspected before implementation:

- `public/videos/Lusion-about.mp4`: frames at 23, 24, 24.5, 25, 25.5, 26, 27, 28 and 29 seconds. The recorded browser viewport is cropped to 1720 × 912 before resizing for inspection.
- Archived `quangminh1212/Design_Lusion.co` About HTML, Git blob `9d417b887caf9772b42799b7d7c41c84e8547d04`, path `about/index.html`. This contains the literal title path and three recognition marks.
- Archived `_astro/hoisted.CUO_IjfL.js`, blob `0c57277a2102a61f761357ce2cd432d035cd0a13`: `AboutAwardSection`, `titleVert`, `titleFrag`, `ScreenPaint` and `ScrollDomRange`.
- Archived `_astro/about.CNa9RfUh.css`: recognition layout, responsive metrics and link hovers.

This is an archive/video-based reconstruction, not a fresh live-site browser inspection. Inspection downloads and comparison captures are ignored scratch files under `temp/`; the archived application bundle is not executed.

## Differences identified first

| Previous implementation | Reference behavior | Replacement |
| --- | --- | --- |
| Platform-font text with a CSS text stroke | A single six-row SVG title rendered as triangulated faces and curved boundary capsules | Literal title artwork, triangulated with Three's SVG loader; only boundary edges instanced |
| Small radial mask and coloured drop shadows following the current cursor | Advected screen-space paint with velocity, curl and two dissipating weights; colour persists after pointer movement | Quarter-resolution ping-pong paint, eighth-resolution blurred feedback, original gradient texture and source-shaped hue/face/edge shading |
| Only outlined letters highlighted | Both faces and outlines receive the moving iridescent highlight | Separate fill and boundary submissions, preserving dark counters and anti-aliased edges |
| One vertical monument transform plus a competing page-level horizontal effect | Each title row moves horizontally at a different scroll interval | Source `floor(y*6)/6` row timing, 1.5 title scale and half-width displacement |
| 50% content column; 37%/63% award table; arbitrary row padding | 44vw content inset, 15vw organisation column, 2em/4em gaps, 3em header space and 10vh category gaps | Source-derived dimensions, full-width rules and responsive content inset removal |
| No effective character/word reveal targets | Reversible heading-character, number, word, icon and rule animation | Shared-clock native-inspired expo reveals, per-word offsets, alternating icon rotation and back-out scaling |
| Articles used a trailing arrow | Arrow enters from the left as the title shifts right | Pointer and keyboard-focus arrow/title motion |

The effect is not a free-floating particle emitter. Adding a particle cloud here would be another departure from the authority.

## Implementation and assets

- `AboutRecognitionPaint.ts`: two paint targets plus two low-resolution blur targets; swept-segment input, curl/advection, distinct decay rates; vector fill and instanced outline shaders. A safe denominator handles stationary/initial pointer segments. The renderer explicitly disables premultiplied alpha and clears after binding each data target: neutral velocity must remain `(0.5, 0.5, 0, 0)`, not be premultiplied to zero or display-colour converted. All render targets, geometry, materials and the gradient are disposed with the owner.
- `AboutRecognitionMotion.ts`: header characters, counts, words, rules and marks, driven by the same clock. Re-entry resets reveal times. Mobile suppresses character/word displacement, as in the archive.
- `AboutRecognition.tsx`: sole recognition RAF; lazy GPU creation when intersecting; scroll, pointer, resize, visibility, menu/reel blocking and context restoration. Touch is not captured or treated as mouse paint. No nested scroller is introduced. A failed GPU/asset initialization leaves the static vector and semantic content available; its editorial clock sleeps after settling.
- `public/sites/lusion/about/award-title.svg`: original static path artwork with a dark fill and thin outline for no-GPU/reduced-motion fallback. No scripts, external resources, text nodes or font binaries. This is the reference's vector illustration, not an enabled commercial font.
- `AboutRecognitionMarks.tsx`: the three small mark paths from that same About HTML.
- `/about/scene/award_gradient.png`: one added allowlist entry for the existing `media-bundle/textures/award_gradient.png`; no change to global inspection flags, font policy or filesystem confinement.

Reduced motion uses the static vector, semantic table and visible typography without an animated WebGL canvas. GPU loss exposes the same fallback until restoration. Normal animation stops offscreen, behind menu/reel overlays and when the document is hidden. Initialization that finishes after unmount disposes its texture instead of creating a renderer.

## Verification

Executed before production rebuild:

- `npm run lint`, `npm run typecheck`, `git diff --check`.
- `node scripts/test-about-recognition.mjs`: reconciles 58 awards, three secure article links and five talks; asserts vector artwork, native layout metrics, scoped styles and removal of competing/fake foil ownership. The old tests requiring the inaccurate ellipse mask were replaced, not retained as a parity claim.
- `node scripts/test-about-recognition-engine.mjs`: actual boundary extraction (no triangle diagonals; inner letter counters retained); staggered and reversible characters/words/rules, cleanup and reduced/mobile typography.
- `CHROMIUM_MULTIPROCESS=1 BASE_URL=http://127.0.0.1:3004 node scripts/test-about-recognition-browser.mjs`: passed at 1720 × 912, 1568 × 1230 and 390 × 844. Actual visible chromatic pixel changes after a sweep over a solid vector stroke, row scroll progression, keyboard links, hidden/menu/offscreen sleep, GPU loss/fallback/restoration, reduced-motion cleanup, no horizontal overflow or browser/shader errors. The gesture endpoint is derived from the SVG path, rather than assuming a viewport-height percentage lands on a letter rather than its counter.
- Existing CTA physics/geometry and accessible About-copy tests passed unchanged.

Production verification commands (run against port 3003 with the committed build identifier):

```
EXPECTED_BUILD_SHA=$(git rev-parse HEAD) CHROMIUM_MULTIPROCESS=1 node scripts/test-about-recognition-browser.mjs
EXPECTED_BUILD_SHA=$(git rev-parse HEAD) CHROMIUM_MULTIPROCESS=1 node scripts/test-about-contact-browser.mjs
EXPECTED_BUILD_SHA=$(git rev-parse HEAD) CHROMIUM_MULTIPROCESS=1 node scripts/test-about-video-reconstruction.mjs
```

Captures are under `temp/awards-reconstruction/checked/` and the production capture directory supplied through `AWARDS_CAPTURES`. Tests validate functionality and visible rendering, not exact video parity. Chromium uses SwiftShader and mobile viewport/touch emulation; this is not physical-device or hardware-GPU performance certification.

## Remaining fidelity limits

The title artwork and source layout dimensions are available, but the editorial fonts remain the permitted substitutes. The local paint uses separable Gaussian feedback and hash dithering rather than the source's shared blur/bicubic/blue-noise infrastructure. Decay is time-adjusted to avoid refresh-rate dependence. Pointer histories, timestamps and random/dither phases are not synchronized with the recording. Consequently this substantially replaces the incorrect technique but does not establish exact frame-by-frame or stochastic parity.

### Custom title alignment follow-up

The current custom artwork says “MAKING COMPLEX THINGS WORK.” in four rows, unlike the archived six-row artwork. Samples from the supplied About recording at 23–29 seconds show oversized background rows moving across the document behind awards, articles and talks. The old 150%-width layout and half-viewport translation applied that six-row treatment to the custom four-row text, clipping entire words, and its fallback used a different horizontal origin. The title now fits each word within the viewport throughout a smaller, staggered horizontal movement; its four bands follow the actual recognition-section height, including tall/mobile layouts. The static fallback uses the same section bounds. This is an intentional readability adaptation of the reference motion, not a claim that the custom wording or exact geometry matches the recording.

`test-about-recognition-browser.mjs` now derives its paint gesture from the actual custom SVG and checks every row's horizontal range. Browser checks passed at 1720×912, 1568×1230 and 390×844, including paint, reduced motion, keyboard links and context recovery; they do not establish physical-device GPU performance.

### Proportions and scroll correction

On further review, the previous fit-to-viewport treatment compressed the custom vector horizontally and moved the words too little compared with the 23–29 second reference sequence. Each row now uses one uniform scale for both axes, with a larger viewport-relative size and staggered right-to-left travel. As in the recording, parts of oversized words can extend beyond the viewport during travel; each row is centred at its own midpoint rather than sharing a left edge. The section-height bands cap the size on narrow or unusually short layouts without distorting glyphs. Reduced-motion/WebGL fallback uses four individually centred static SVG rows generated from the same existing outlines. Wording remains the user-selected “MAKING COMPLEX THINGS WORK.” rather than the source's six-row phrase.

The GPU/paint, scrolling, reduced-motion, context-loss, link and overflow checks passed in Chromium/SwiftShader at 1720×912, 1568×1230 and 390×844. These are functional checks, not a frame-matched parity or real-device performance certification.

### Complete-word visibility

The oversized treatment could clip the first or last letter of the user-selected words. Each row now keeps its original glyph proportions, caps its scale using that word's actual outline width, and limits its right-to-left travel to the available horizontal margin. The static fallback uses the same centred outlines within the viewport. Thus the user-selected wording remains fully legible throughout its horizontal scroll motion, rather than reproducing the reference's intentional cropping. The browser regression checks the bounds at five points in each row's travel, alongside GPU paint, mobile and fallback behavior.

### Larger lettering with visible leading letters

Per the follow-up request, restored the prior larger, undistorted type scale instead of shrinking each word to fit. Right-to-left movement is constrained at the left edge using each word's outline width, keeping its leading letter visible; the trailing edge may extend offscreen at this scale. The reduced-motion fallback is also large and left-aligned. The browser regression checks the leading edge at five points along each word's travel and passed at 1720×912, 1568×1230 and 390×844 in Chromium/SwiftShader.

### Per-row scroll movement repair

The prior left-edge clamp could pin wide rows, so the leading letters remained visible but the words barely moved. Each row's phase is now computed from that band's actual position in the viewport. As it crosses the viewport, its leading edge moves continuously from 37.5% to 2.5% of the viewport width; reversing scroll reverses the same motion. The initial letters stay visible, while the large word's trailing edge may remain offscreen. Reduced-motion and WebGL fallback remain static. The browser regression now checks all four actual GPU phase uniforms at two in-view scroll positions and on reversal, as well as the leading-edge constraint. It passed at 1720×912, 1568×1230 and 390×844 in Chromium/SwiftShader; hardware behavior remains unverified.

### Japanese work and project record

The first recognition record now presents the user-supplied Japanese project list, technical skills and employment history in place of the reference's award claims and count. The subsequent articles, talks and animated background remain in place. Text is marked `lang="ja"` and lays out in normal page flow on desktop and mobile.

`public/assets/fonts/NotoSansJP-Experience-Regular-v2.woff2` is a local 400-weight subset of the SIL-OFL Noto Sans JP variable font from Google Fonts (`google/fonts`, blob `cdd8f083c1f5928ff3361f8cda4d3fc9462cbe89`). The license is already included at `public/assets/fonts/OFL-NotoSansJP.txt`. The subset covers all characters in the record; it prevents missing Japanese glyphs on devices or browsers without Japanese system fonts. It is scoped only to this record.

`test-about-experience-browser.mjs` checks the supplied content, font load, articles/talks retention and layout bounds at 1440, 768, 390 and 320 pixels. The recognition GPU/lifecycle suite also passed at 1720×912, 1568×1230 and 390×844 in Chromium/SwiftShader.

### Education and language record

The Articles record was replaced with the user-supplied Japanese education and language entries. The existing work record, Talks section and animated title remain in place. The scoped Noto Sans JP subset was regenerated with the added characters and given a new URL to avoid stale caches. `test-about-experience-browser.mjs` checks the exact supplied entries, preserved Talks, font load and layout bounds at 1440, 768, 390 and 320 pixels. The GPU/scroll/fallback regression also passed at 1720×912, 1568×1230 and 390×844 in Chromium/SwiftShader.
