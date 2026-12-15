# Official Home hero recovery note

## Recovery point

The screenshot in `reference.png` identifies the Home page's dark, rounded 3D hollow-connector cluster (`#home-hero-visual-container`), not the later cinematic tunnel. The exact code and tracked assets before any requested future changes are in commit **`a28459bd6229a4aed4cc0032d81cb4d440c6f247`**. This commit is reachable from `origin/master` as of this note. Git history is the authoritative full backup; the image is a visual reference, not a motion recording.

Before changing this section, inspect `git status` and record any later accepted work. To recover after an experiment, compare first:

```sh
git diff a28459bd6229a4aed4cc0032d81cb4d440c6f247 -- src/components/home/HeroCrossesStage.tsx src/components/home/NativeHeroScene.ts src/components/home/NativeHeroShaders.ts src/components/home/HollowCrossGeometry.ts src/lib/home-native-physics.ts src/lib/home-hero-tilt.ts
```

Restore only the files or hunks actually changed by the experiment, rather than resetting the repository or overwriting unrelated improvements. For example, after reviewing the diff and preserving any desired later edits:

```sh
git restore --source=a28459bd6229a4aed4cc0032d81cb4d440c6f247 -- src/components/home/HeroCrossesStage.tsx src/components/home/NativeHeroScene.ts src/components/home/NativeHeroShaders.ts src/components/home/HollowCrossGeometry.ts src/lib/home-native-physics.ts src/lib/home-hero-tilt.ts
```

If a future change also touches shared integration, layout, styles, package versions, asset routing, or assets, review and restore the relevant parts of those files from the same commit too. A full-file restore of shared code can undo unrelated work: inspect its diff and use selective hunks where necessary. Never reset the whole branch merely to revert this section.

## Baseline architecture and behavior

- `src/components/home/HomePageView.tsx`: embeds the stage in the Home hero with the headline and scroll cue; surrounding layout must remain intact.
- `src/components/home/HeroCrossesStage.tsx`: React lifecycle, single RAF/visible-time owner, intersection/visibility/store gating, pointer and keyboard handlers, responsive switching, accessible controls and static fallback. Pauses when hidden, offscreen, menu/reel/transition blocks it; reduced motion freezes the scene. WebGL failure/loss falls back to a static SVG.
- `src/components/home/NativeHeroScene.ts`, `NativeHeroShaders.ts`, `HollowCrossGeometry.ts`: Three.js renderer, hollow geometry fallback, native matcap/neighbor shading, background, camera, glass passes and resource disposal. The actual high/low geometry and EXR matcaps are loaded asynchronously. Software rendering gets a bounded rendering/clock policy, not a claim of physical-GPU fidelity.
- `src/lib/home-native-physics.ts`: deterministic seed `balloonBody-25`, 24 desktop bodies (including two glass) / 22 mobile bodies, bounded 1/60 physics integration, spherical contacts, gravity/drag, ray interaction and activation impulse. Desktop pointer movement displaces bodies; pointer leave/cancel releases them. Click or Enter/Space cycles the accent and triggers an impulse, with click sound through the existing sound engine. Palette begins blue `#061dfb`, then lime `#adff00`, red `#f6000e`, violet `#7e09f5`, gold `#ffc000`.
- `src/lib/home-hero-tilt.ts`: optional, permission-aware mobile-only device orientation tilt, calibration and smoothing. `src/lib/home-motion.ts` supplies the shared render pixel budget. `src/lib/lusion-buf-loader.ts`, `src/lib/audio.ts`, `src/lib/store.ts`, `src/app/globals.css`, and `src/app/assets/[...path]/route.ts` are shared dependencies; preserve their other consumers.
- Do not replace or alter the Home autoplay music `public/sites/jithin/audio/lofi-bgm.m4a` as part of a hero experiment.

## Tracked source assets (SHA-256 at recovery point)

These paths are tracked in Git. Runtime `/assets/` URLs resolve through the asset route / media bundle. If they are changed later, restore the affected files from the recovery commit, respecting existing licensing and asset conventions.

| File | SHA-256 |
| --- | --- |
| `media-bundle/models/home/cross.buf` | `948be63d94e36ee324ebfedfe9ede698f3142b1d1ee4d7ddf1b9039e9accdecc` |
| `media-bundle/models/home/cross_ld.buf` | `844075336e90b920aaafce20c2d5bdb225ff7b489b86a5ce662287458922df93` |
| `media-bundle/textures/home/matcap.exr` | `6d77703194542ea4ceadf8454ef212fb426179a6b43d03ee038c16fcb39395cd` |
| `media-bundle/textures/home/matcap_ld.exr` | `f2a923cef101cb3cedec75697edb34eb7f226a6bd11bddadd465d7e785ff39e6` |
| `public/assets/textures/LDR_RGB1_0.png` | `11ad7fa715ae19f6e18e9ad2065622d79a2acceb31e56f7cb1837d764e97acec` |

## Verification after restoring

Run `npm run check`, `node scripts/test-home-motion.mjs`, and `node scripts/test-home-hero-tilt.mjs`. With the app running on port 3004, use `scripts/validate-home-native-hero.mjs`, `scripts/validate-home-hero-colors.mjs`, and `scripts/validate-home-hero-tilt.mjs` with the repository's browser prerequisites and any required `BASE_URL`. Inspect desktop and mobile visual appearance, pointer interaction, activation, reduced motion, fallback, and actual-device orientation separately. Existing browser tests and a screenshot alone do not prove real-device GPU or motion fidelity. These commands are listed as future recovery checks, not newly certified by this note.
