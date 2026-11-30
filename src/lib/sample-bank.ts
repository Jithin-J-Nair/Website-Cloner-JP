/** Royalty-free sample bank for journey + About (Mixkit License).
 * Loaded only after sound opt-in. Procedural buffers remain the sync fallback.
 */
export const SAMPLE_URLS = {
  aboutBed: "/sites/jithin/audio/about-bed.ogg",
  pourGrain: "/sites/jithin/audio/pour-grain.ogg",
  glassShatter: "/sites/jithin/audio/glass-shatter-xl.ogg",
  glassStress: "/sites/jithin/audio/glass-stress.ogg",
  vortexBreakthrough: "/sites/jithin/audio/vortex-breakthrough.ogg",
  blueRush: "/sites/jithin/audio/blue-rush.ogg",
} as const;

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
