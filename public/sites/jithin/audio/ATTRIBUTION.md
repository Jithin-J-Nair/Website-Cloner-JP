# Audio attribution

Royalty-free Mixkit Sound Effects (Mixkit License — free for commercial / personal use; attribution appreciated but not required).

| File | Mixkit preview IDs used | Role |
|---|---|---|
| `about-bed.ogg` | `2465` + `2488` (layered, truncated, loudnorm) | Archived; replaced for About by user-supplied `media-bundle/audios/sub_clair-horror-suspense-647168.mp3` |
| `vortex-whoosh.ogg` | Mixkit whoosh bank | Archived; not used for shaft entry |
| `vortex-breakthrough.ogg` | `1489` + `1714` + `787` (pre-lunar2 composite) | Archived; not used for breakthrough |
| `blue-rush.ogg` | `1492` | Blue corridor entry |
| `glass-stress.ogg` | `164` (pre-lunar2) | Pre-shatter tension |
| `glass-shatter-xl.ogg` | `677` + `759` + `172` (earlier composite) | Monitor glass break |
| `pour-grain.ogg` | synthesized pink-noise dust | Contact pour (lunar dust, not sand beach) |
| `ui-click.ogg` | synthesized soft sines | Soft UI click confirm |
| *(procedural)* liquid tick / bubble / drop | Web Audio synth in `journey-score.ts` | Hover voices: chip plink, card plop, link drip |

Live `https://lusion.co/assets/audios/*` was inspected for structure only and is **not** bundled.

**v=lunar2:** replaced a mistaken Mixkit ambient that decoded as insect/nature chirps.

**v=restore3:** restored pre-lunar2 vortex breakthrough + glass stress (lunar2 breakthrough sounded like a pressurized glass leak on shaft entry); shaft entry now uses `vortex-whoosh.ogg`; About bed always wins while the About lease is active.

| File | Source | Role |
|---|---|---|
| `lofi-bgm.m4a` (primary) / `lofi-bgm.ogg` (fallback) | User-supplied `lofi-bgm.m4a` | Default home/site loop; autoplays on load; gain-ducks through vortex→glass, then fades back without restart |
The shaft-entry and breakthrough cues now use generated filtered noise rather than these archived composites.
