# Execution log — cursor/lusion-fix-d16c

## Decisions

1. **Base branch:** Continued from `master` (current Lusion reconstruction) rather than stale `arena/c8775c5f` (only docs/harness ahead; master is ~486 commits ahead). Feature branch: `cursor/lusion-fix-d16c`.
2. **Captured path wins over full D3/D5 rewrite:** `test-home-motion.mjs` forbids `ShaderPass` / `buildVortexHypercubeLattice` in GoalTunnelSection. HIGH defects fixed surgically on the captured worlds; TesseractCorridor is an additive layer.
3. **D-01 monitor legs:** Force `nativeDisplayAlpha=1` and overlay astronaut as soon as `tOutPull > 0.02` or shatter starts.
4. **Cinematic finish without ShaderPass:** Folded radial speed blur + CA + vignette/grain into `GoalReferenceBloomPass` display composite.
5. **GlowCard:** Replaced divergent spotlight-card implementation with Addendum B2 glow-card CSS + shared pointer controller.
6. **Skills:** Cloned into `/tmp/skills/*`; proof in `SKILLS_LOG.md`. Official frames outrank taste rules.
7. **Official still frames:** `reference/official/` and `reference/current-build/` are empty in this checkout; used `reference/side-by-side/` as visual authority.

## Commits

- `0c3c92d` — Tesseract corridor + GoalTunnel D1/D2/D5/D6 surgical fixes
- follow-up — bloom finish, shaders, GlowCard, SKILLS_LOG, `__pipeline`
