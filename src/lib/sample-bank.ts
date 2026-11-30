/** Royalty-free sample bank for journey + About (Mixkit License).
 * Loaded only after sound opt-in. Procedural buffers remain the sync fallback.
 * Cache-bust query so browsers do not keep the leaky lunar2 breakthrough asset.
 */
export const SAMPLE_URLS = {
  aboutBed: "/sites/jithin/audio/about-bed.ogg?v=restore3",
  pourGrain: "/sites/jithin/audio/pour-grain.ogg?v=restore3",
  glassShatter: "/sites/jithin/audio/glass-shatter-xl.ogg?v=restore3",
  glassStress: "/sites/jithin/audio/glass-stress.ogg?v=restore3",
  vortexWhoosh: "/sites/jithin/audio/vortex-whoosh.ogg?v=restore3",
  vortexBreakthrough: "/sites/jithin/audio/vortex-breakthrough.ogg?v=restore3",
  blueRush: "/sites/jithin/audio/blue-rush.ogg?v=restore3",
  uiClick: "/sites/jithin/audio/ui-click.ogg?v=restore3",
} as const;

/** Default home/site bed — user-supplied lofi loop (m4a primary, ogg fallback). */
export const LOFI_BGM_URL = "/sites/jithin/audio/lofi-bgm.m4a?v=2";
export const LOFI_BGM_FALLBACK_URL = "/sites/jithin/audio/lofi-bgm.ogg?v=2";

export type SampleId = keyof typeof SAMPLE_URLS;

export async function loadSampleBank(
  ctx: BaseAudioContext,
  fetchImpl: typeof fetch = fetch,
): Promise<Partial<Record<SampleId, AudioBuffer>>> {
  const entries = await Promise.all(
    (Object.keys(SAMPLE_URLS) as SampleId[]).map(async (id) => {
      try {
        const response = await fetchImpl(SAMPLE_URLS[id]);
        if (!response.ok) return [id, null] as const;
        const raw = await response.arrayBuffer();
        const buffer = await ctx.decodeAudioData(raw.slice(0));
        return [id, buffer] as const;
      } catch {
        return [id, null] as const;
      }
    }),
  );
  const out: Partial<Record<SampleId, AudioBuffer>> = {};
  for (const [id, buffer] of entries) if (buffer) out[id] = buffer;
  return out;
}
