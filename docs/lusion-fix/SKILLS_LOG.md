# Skills Log — Phase S (cursor/lusion-fix-d16c)

Install method: `git clone --depth 1` into `/tmp/skills/{threejs,emil,taste,uiux}` (npx skills not required; clones used as source of truth).

Dial settings (taste-skill): MOTION=high; variance/density matched to official reference frames (not redesign).

---

## CloudAI-X/threejs-skills

**Clone SHA:** recorded at install time under `/tmp/skills/threejs`  
**Read:** `threejs-postprocessing/SKILL.md`, `threejs-performance/SKILL.md`, `threejs-materials/SKILL.md`, `threejs-shaders/SKILL.md` (skim), `threejs-lighting/SKILL.md` (skim)

| # | Rule (paraphrase) | Applied |
|---|---|---|
| 1 | Composer replaces `renderer.render`; end with OutputPass for tone mapping | `GoalTunnelSection.tsx` composer stack (~610–643): RenderPass → UnrealBloom → GoalReferenceBloom → OutputPass → overlay |
| 2 | Bloom needs HDR emissive content above threshold | `GoalReferenceShaders.ts` blackFragment edgeGlint + raised emissive; bloom amount/halo in GoalTunnelSection |
| 3 | Cap `pixelRatio` (performance) | Existing `cinematicRenderDpr` / renderer clamp; ShaderAnimation `maxDpr` |
| 4 | Dispose geometries/materials/textures on teardown | TesseractCorridor.dispose; GoalTunnelSection disposables; ShaderAnimation cleanup |
| 5 | One renderer / one rAF per canvas; pause off-screen | ShaderAnimation IntersectionObserver + visibilityState; GoalTunnel band sleep |
| 6 | Instancing for repeated geometry | Tesseract InstancedMesh edges/nodes; captured world instancing |
| 7 | MeshPhysicalMaterial transmission is expensive — budget instances | TesseractCorridor: transmission only on 3 nearest non-mobile pink cells |
| 8 | Prefer reading installed three APIs over inventing flags | Verified `three@0.186` EffectComposer/Pass paths in node_modules |

---

## emilkowalski/skills

**Read:** `review-animations/SKILL.md`, `animate/SKILL.md`, `animation-vocabulary/SKILL.md` (skim), `emil-design-eng/SKILL.md` (skim)

| # | Rule (paraphrase) | Applied |
|---|---|---|
| 1 | Entering UI uses ease-out, not ease-in | TransitionProvider open/close `cubic-bezier(0.22, 1, 0.36, 1)` (existing) |
| 2 | Sub-300ms for frequent UI; cinematic scroll has no fixed duration | Click-open 520/620 ms justified as rare page transition; tunnel remains scroll-scrubbed |
| 3 | Interruptible motion | TransitionProvider blocks double-navigate while phase ≠ idle |
| 4 | Reduced motion: shorter/no decorative motion | TransitionProvider 150 ms crossfade; ShaderAnimation still frame; GlowCard `--spread: 0` |
| 5 | review-animations gate on diff | Findings: pointer parallax + flight roll are continuous (OK for cinematic); GlowCard no longer uses hover-only opacity (always tracks pointer) — fixed |

---

## Leonxlnx/taste-skill (design-taste-frontend + related)

**Read:** `skills/taste-skill/SKILL.md` house rules

| # | Rule (paraphrase) | Applied / why not |
|---|---|---|
| 1 | Every visual renders; no empty ground | Monitor alpha fix so stand no longer punches through empty torso; tunnel ring restored |
| 2 | Do not redesign away from reference | Official frames outrank taste dials — kept Lusion language |
| 3 | Motion high for tech/software scenes | Flight FOV/roll/shake + bloom speed blur |
| 4 | Quiet micro-interactions on chrome | GlowCard pointer border only |
| 5 | redesign-existing-projects: improve craft without new brand | Surgical captured-path fixes, not a new site |

---

## nextlevelbuilder/ui-ux-pro-max

**Read:** `/tmp/skills/uiux/.claude/skills/ui-ux-pro-max/SKILL.md`

| # | Rule (paraphrase) | Applied |
|---|---|---|
| 1 | Touch targets ≥ 44px | Playback/tilt controls already `min-h-11` |
| 2 | Focus-visible states | GlowCard `:focus-visible` / `:focus-within` outline |
| 3 | Reduced motion | Honored in GlowCard CSS, TransitionProvider, GoalTunnel |
| 4 | Keyboard / status for overlays | TransitionProvider `role="status"` (existing) |
| 5 | Contrast on dark/light chrome | Unchanged Lusion tokens; no purple-on-white redesign |

### UX checklist (quick)

- [x] Hover/focus on GlowCard surfaces  
- [x] Reduced motion: glow hue drift off; transition crossfade  
- [x] Touch scroll not blocked (`touchAction: none` removed in GlowCard)  
- [x] Overlay focus restore path present in TransitionProvider  

---

## Precedence note

Official `reference/side-by-side/*` frames beat skill aesthetics. Skills improved craft (bloom, glints, flight feel, monitor alpha, GlowCard) without changing the design language.
