/** Original procedural composition for this repository; MIT, no sampled media.
 * D minor / Bb / F / C, 96 BPM, four bars (10 seconds). Five phase-coherent
 * stereo stems. Periodic pad phases + zero-ended note envelopes make loop seams
 * continuous. Generated only after sound opt-in; no requests or decoder formats.
 */
import { STEM_NAMES, type StemName } from "./journey-audio-state";
export const SCORE_SECONDS = 10;
export const SCORE_SAMPLE_RATE = 24000;
const ROOTS = [146.8324, 116.5409, 174.6141, 130.8128];
const TRIADS = [[0, 3, 7, 14], [0, 4, 7, 12], [0, 4, 7, 14], [0, 4, 7, 12]];
const TAU = Math.PI * 2;
const envelope = (t: number, length: number) => t <= 0 || t >= length ? 0 : Math.min(1, t / 0.018) * Math.pow(1 - t / length, 2);
export function createScore(ctx: BaseAudioContext): Map<StemName, AudioBuffer> {
  const result = new Map<StemName, AudioBuffer>();
  const n = SCORE_SECONDS * SCORE_SAMPLE_RATE;
  for (const name of STEM_NAMES) {
    const buffer = ctx.createBuffer(2, n, SCORE_SAMPLE_RATE);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < n; i++) {
        const t = i / SCORE_SAMPLE_RATE;
        const bar = Math.min(3, Math.floor(t / 2.5));
        const root = ROOTS[bar];
        const beat = t / 0.625;
        const step = Math.floor(beat * (name === "prism" ? 4 : 2));
        const age = t - step * (name === "prism" ? 0.15625 : 0.3125);
        let value = 0;
        if (name === "orbit" || name === "resolve") {
          // Quantize oscillations to integer loop periods, ensuring exact periodicity.
          const tones = name === "orbit" ? [146.8, 220, 293.6, 329.6] : [174.6, 220, 261.6, 349.2];
          for (let k = 0; k < tones.length; k++) {
            const hz = Math.round((tones[k] + channel * 0.2) * SCORE_SECONDS) / SCORE_SECONDS;
            value += Math.sin(TAU * hz * t + k * 0.4) * (0.026 + 0.014 * Math.cos(TAU * t / 10 + k));
          }
        } else if (name === "bass") {
          const hz = root / 2;
          value = (Math.sin(TAU * hz * age) + 0.16 * Math.sin(TAU * hz * 2 * age)) * envelope(age, 0.30) * 0.25;
          const kickAge = t % 0.625;
          value += Math.sin(TAU * (48 * kickAge + 4 * (1 - Math.exp(-kickAge * 30)))) * envelope(kickAge, 0.19) * 0.12;
        } else {
          const note = TRIADS[bar][(step + (name === "prism" ? channel : 0)) % 4];
          const hz = root * Math.pow(2, note / 12) * (name === "prism" ? 2 : 1);
          value = (Math.sin(TAU * hz * age) + 0.22 * Math.sin(TAU * hz * 3 * age)) * envelope(age, name === "prism" ? 0.15 : 0.30) * (name === "prism" ? 0.12 : 0.16);
        }
        data[i] = value;
      }
    }
    result.set(name, buffer);
  }
  return result;
}
/** Rising glass-stress whoosh as the monitor appears after the blue corridor.
 * Plays once on forward entry into the glass stage; fracture is the impact.
 */
export function createGlassTension(ctx: BaseAudioContext): AudioBuffer {
  const duration = 0.55;
  const rate = SCORE_SAMPLE_RATE;
  const n = Math.round(duration * rate);
  const buffer = ctx.createBuffer(2, n, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  let seedL = 4091;
  let seedR = 7331;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    seedL = (Math.imul(seedL, 1664525) + 1013904223) | 0;
    seedR = (Math.imul(seedR, 1664525) + 1013904223) | 0;
    const nl = seedL / 2147483648;
    const nr = seedR / 2147483648;
    const rise = Math.pow(t / duration, 1.35);
    const gate = Math.min(1, t / 0.04) * Math.max(0, 1 - (t - 0.42) / 0.13);
    const hiss = (nl * 0.55 + nr * 0.45) * rise * 0.16;
    const tone =
      Math.sin(TAU * (920 + 2400 * rise) * t) * 0.07 * rise +
      Math.sin(TAU * (1480 + 3100 * rise) * t) * 0.045 * rise;
    const grit = (nl - nr) * rise * 0.05;
    left[i] = (hiss + tone + grit) * gate;
    right[i] = (hiss * 0.92 + tone * 1.05 - grit) * gate;
  }
  return buffer;
}

/** Original cinematic glass shatter after vortex → blue → monitor reveal.
 * Layered impact body, plate crack, cascading crystalline shards, and short
 * room air. Authored substitute — not a recording of the reference effect.
 * Duration locked at 0.95s (journey-audio unit contract).
 */
export function createFracture(ctx: BaseAudioContext): AudioBuffer {
  const duration = 0.95;
  const rate = SCORE_SAMPLE_RATE;
  const n = Math.round(duration * rate);
  const buffer = ctx.createBuffer(2, n, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  // Secondary shard strikes after the main pane failure (time, pan −1..1, Hz, amp).
  const shards = [
    [0.016, -0.72, 4820, 0.24], [0.038, 0.58, 6180, 0.20], [0.062, -0.38, 3940, 0.17],
    [0.091, 0.82, 7340, 0.15], [0.124, -0.88, 5410, 0.13], [0.168, 0.28, 8860, 0.11],
    [0.218, -0.48, 4560, 0.09], [0.295, 0.66, 6520, 0.07], [0.390, -0.22, 5180, 0.05],
    [0.520, 0.42, 7760, 0.035],
  ] as const;
  const modes = [780, 1240, 1860, 2480, 3120, 4210, 5680, 7340];
  let seedL = 1827;
  let seedR = 2545;
  const noise = (side: "l" | "r") => {
    if (side === "l") {
      seedL = (Math.imul(seedL, 1664525) + 1013904223) | 0;
      return seedL / 2147483648;
    }
    seedR = (Math.imul(seedR, 1664525) + 1013904223) | 0;
    return seedR / 2147483648;
  };
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const nl = noise("l");
    const nr = noise("r");
    // A — pane body thud (pitch-falling sub + mid punch)
    const thudEnv = Math.min(1, t / 0.002) * Math.exp(-t * 26);
    const thud =
      Math.sin(TAU * (38 + 110 * Math.exp(-t * 42)) * t) * 0.58 * thudEnv +
      Math.sin(TAU * 86 * t) * 0.20 * thudEnv;
    // B — broadband crack transient
    const crackEnv = Math.min(1, t / 0.0012) * Math.exp(-t * 24);
    const crackL = nl * crackEnv * 0.62;
    const crackR = nr * crackEnv * 0.62;
    // C — inharmonic glass plate modes (stereo detune)
    let modeL = 0;
    let modeR = 0;
    for (let m = 0; m < modes.length; m++) {
      const amp = (0.09 / (1 + m * 0.32)) * Math.min(1, t / 0.002) * Math.exp(-t * (4.2 + m * 1.7));
      modeL += Math.sin(TAU * (modes[m] + 9) * t) * amp;
      modeR += Math.sin(TAU * (modes[m] - 7) * t) * amp;
    }
    // D — cascading shard tinkles with stereo scatter
    let shardL = 0;
    let shardR = 0;
    for (const [at, pan, hz, amp] of shards) {
      const age = t - at;
      if (age < 0 || age > 0.38) continue;
      const env = Math.min(1, age / 0.001) * Math.exp(-age * 17);
      const tone =
        Math.sin(TAU * hz * age) * 0.55 +
        Math.sin(TAU * hz * 1.51 * age) * 0.28 +
        Math.sin(TAU * hz * 2.19 * age) * 0.12;
      const grit = (age < 0.01 ? Math.min(1, age / 0.001) * Math.exp(-age * 90) : 0) * (pan < 0 ? nl : nr) * 0.4;
      const sample = (tone + grit) * env * amp;
      shardL += sample * (0.4 + (1 - pan) * 0.5);
      shardR += sample * (0.4 + (1 + pan) * 0.5);
    }
    // E — short room air after the break
    const air = (1 - Math.exp(-t * 35)) * Math.exp(-t * 3.1) * 0.045;
    const gate = t < 0.84 ? 1 : Math.max(0, 1 - (t - 0.84) / 0.11);
    left[i] = (thud + crackL + modeL + shardL + nl * air) * gate;
    right[i] = (thud + crackR + modeR + shardR + nr * air) * gate;
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  if (peak > 1e-6) {
    const scale = 0.92 / peak;
    for (let i = 0; i < n; i++) {
      left[i] *= scale;
      right[i] *= scale;
    }
  }
  return buffer;
}

/** Non-tonal air for the shaft entry and transition.  The prior sampled
 * composites and fallback sine sweep could introduce bell-like pitches.
 * This bounded, deterministic filtered-noise envelope has no oscillator. */
export function createVortexAir(ctx: BaseAudioContext, transition = false): AudioBuffer {
  const duration = transition ? 0.72 : 1.5;
  const rate = SCORE_SAMPLE_RATE;
  const count = Math.round(duration * rate);
  const buffer = ctx.createBuffer(2, count, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let seed = 5701 + channel * 3191, low = 0, body = 0;
    for (let i = 0; i < count; i++) {
      const t = i / rate, progress = t / duration;
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const noise = seed / 2147483648;
      const openness = transition ? 0.12 * (1 - progress) + 0.02 : 0.025 + 0.10 * Math.sin(Math.PI * progress);
      low += openness * (noise - low);
      body += 0.008 * (low - body);
      const attack = Math.min(1, t / (transition ? 0.018 : 0.22));
      const release = Math.min(1, (duration - t) / (transition ? 0.48 : 0.55));
      data[i] = (low * 0.32 + body * 0.45) * attack * release;
    }
  }
  return buffer;
}

/** White-flash bang at the vortex → corridor hinge (tunnel ≈ .785). */
export function createVortexFlash(ctx: BaseAudioContext): AudioBuffer {
  const duration = 0.42;
  const rate = SCORE_SAMPLE_RATE;
  const n = Math.round(duration * rate);
  const buffer = ctx.createBuffer(2, n, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  let seed = 991;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const noise = seed / 2147483648;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 14);
    const sweep = Math.sin(TAU * (180 + 4200 * Math.exp(-t * 18)) * t) * 0.22 * env;
    const air = noise * Math.exp(-t * 9) * 0.35 * env;
    const side = Math.sin(TAU * 2400 * t) * Math.exp(-t * 20) * 0.08;
    left[i] = sweep + air + side;
    right[i] = sweep + air * 0.92 - side;
  }
  return buffer;
}

/** Metallic rush as the blue corridor opens after the flash. */
export function createBlueRush(ctx: BaseAudioContext): AudioBuffer {
  const duration = 0.62;
  const rate = SCORE_SAMPLE_RATE;
  const n = Math.round(duration * rate);
  const buffer = ctx.createBuffer(2, n, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  let seedL = 1201;
  let seedR = 3407;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    seedL = (Math.imul(seedL, 1664525) + 1013904223) | 0;
    seedR = (Math.imul(seedR, 1664525) + 1013904223) | 0;
    const nl = seedL / 2147483648;
    const nr = seedR / 2147483648;
    const rise = Math.min(1, t / 0.08);
    const fall = Math.exp(-Math.max(0, t - 0.12) * 5.5);
    const gate = rise * fall;
    const tone =
      Math.sin(TAU * (660 + 900 * t) * t) * 0.08 +
      Math.sin(TAU * (990 + 1400 * t) * t) * 0.05;
    left[i] = (nl * 0.22 + tone) * gate;
    right[i] = (nr * 0.22 + tone * 1.05) * gate;
  }
  return buffer;
}

/** About lunar void bed (12s loop). Deep pads only — no insect/nature shimmer. */
export function createAboutBed(ctx: BaseAudioContext): AudioBuffer {
  const seconds = 12;
  const n = seconds * SCORE_SAMPLE_RATE;
  const buffer = ctx.createBuffer(2, n, SCORE_SAMPLE_RATE);
  // Sub/low only: moon crater air, not a forest bed.
  const tones = [55, 73.42, 96.15, 110, 146.83];
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < n; i++) {
      const t = i / SCORE_SAMPLE_RATE;
      let value = 0;
      for (let k = 0; k < tones.length; k++) {
        const hz = Math.round((tones[k] + channel * 0.12) * seconds) / seconds;
        value += Math.sin(TAU * hz * t + k * 0.55) * (0.022 + 0.008 * Math.cos(TAU * t / seconds + k));
      }
      data[i] = value;
    }
  }
  return buffer;
}

/** Seamless grain pour loop for the About contact hold interaction. */
export function createPourGrain(ctx: BaseAudioContext): AudioBuffer {
  const duration = 0.8;
  const rate = SCORE_SAMPLE_RATE;
  const n = Math.round(duration * rate);
  const buffer = ctx.createBuffer(2, n, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  let seedL = 5779;
  let seedR = 8831;
  // One-pole highpass state so the loop isn't muddy
  let hpL = 0;
  let hpR = 0;
  for (let i = 0; i < n; i++) {
    seedL = (Math.imul(seedL, 1664525) + 1013904223) | 0;
    seedR = (Math.imul(seedR, 1664525) + 1013904223) | 0;
    const nl = seedL / 2147483648;
    const nr = seedR / 2147483648;
    hpL += 0.18 * (nl - hpL);
    hpR += 0.18 * (nr - hpR);
    const brightL = nl - hpL;
    const brightR = nr - hpR;
    // Soft periodic tick so pour feels like falling mass, not static hiss
    const tick = Math.pow(Math.max(0, Math.sin(TAU * (i / n) * 17)), 24) * 0.35;
    left[i] = brightL * 0.22 + brightL * tick * 0.15;
    right[i] = brightR * 0.22 + brightR * tick * 0.15;
  }
  // Crossfade seam for loop continuity
  const fade = Math.min(256, Math.floor(n / 8));
  for (let i = 0; i < fade; i++) {
    const w = i / fade;
    const a = left[i];
    const b = left[n - fade + i];
    left[i] = b * (1 - w) + a * w;
    left[n - fade + i] = a * (1 - w) + b * w;
    const ar = right[i];
    const br = right[n - fade + i];
    right[i] = br * (1 - w) + ar * w;
    right[n - fade + i] = ar * (1 - w) + br * w;
  }
  return buffer;
}

/** Liquid hover voices — tiny high plink for tool chips. */
export function createLiquidTick(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.round(0.05 * SCORE_SAMPLE_RATE);
  const buffer = ctx.createBuffer(1, n, SCORE_SAMPLE_RATE);
  const data = buffer.getChannelData(0);
  const hz = 1280;
  for (let i = 0; i < n; i++) {
    const t = i / SCORE_SAMPLE_RATE;
    const env = Math.min(1, t / 0.0012) * Math.exp(-t * 85);
    data[i] = Math.sin(TAU * hz * t) * env * 0.2 + Math.sin(TAU * hz * 2.1 * t) * env * 0.04;
  }
  return buffer;
}

/** Liquid hover — deep double plop for case-study / ai-card. */
export function createLiquidBubble(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.round(0.14 * SCORE_SAMPLE_RATE);
  const buffer = ctx.createBuffer(1, n, SCORE_SAMPLE_RATE);
  const data = buffer.getChannelData(0);
  const plop = (age: number, hz: number, amp: number) => {
    if (age < 0 || age > 0.08) return 0;
    const env = Math.min(1, age / 0.002) * Math.exp(-age * 42);
    return Math.sin(TAU * (hz + 40 * Math.exp(-age * 50)) * age) * env * amp;
  };
  for (let i = 0; i < n; i++) {
    const t = i / SCORE_SAMPLE_RATE;
    data[i] = plop(t, 260, 0.34) + plop(t - 0.045, 245, 0.26);
  }
  return buffer;
}

/** Liquid hover — single drip for anchors / buttons. */
export function createLiquidDrop(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.round(0.08 * SCORE_SAMPLE_RATE);
  const buffer = ctx.createBuffer(1, n, SCORE_SAMPLE_RATE);
  const data = buffer.getChannelData(0);
  const hz = 720;
  for (let i = 0; i < n; i++) {
    const t = i / SCORE_SAMPLE_RATE;
    const env = Math.min(1, t / 0.0015) * Math.exp(-t * 55);
    data[i] =
      Math.sin(TAU * (hz + 90 * Math.exp(-t * 60)) * t) * env * 0.28 +
      Math.sin(TAU * hz * 2 * t) * env * 0.05;
  }
  return buffer;
}

/** Soft UI click confirm (not a hover voice). */
export function createUiClick(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.round(0.07 * SCORE_SAMPLE_RATE);
  const buffer = ctx.createBuffer(1, n, SCORE_SAMPLE_RATE);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const t = i / SCORE_SAMPLE_RATE;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 48);
    data[i] =
      Math.sin(TAU * 210 * t) * env * 0.32 +
      Math.sin(TAU * 420 * t) * env * 0.08;
  }
  return buffer;
}
