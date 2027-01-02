/** Shared, allocation-free motion math. Rendering and DOM ownership stay with their components. */
// Give the opening title time to be read while retaining the downstream flight pacing.
export const GOAL_CINEMATIC_SECONDS = 23;
export const UHD_PIXEL_BUDGET = 3840 * 2160;
export const clampMotion = (value: number) => Math.max(0, Math.min(1, value));

/** Full UHD at 3840×2160; avoid accidentally allocating 8K buffers on a 2× UHD screen. */
export function homeRenderDpr(width: number, height: number, deviceDpr: number): number {
  return Math.min(Math.max(0.25, deviceDpr || 1), 2, Math.sqrt(UHD_PIXEL_BUDGET / Math.max(1, width * height)));
}

/** Faster gravity-led fall: stronger entry descent, smooth acceleration, and an exact 0→1 endpoint. */
export function acceleratedFall(progress: number): number {
  const t = clampMotion(progress);
  return 0.65 * t + 0.26 * t * t + 0.09 * t * t * t;
}

/** Keep high-density phone canvases bounded without changing desktop quality.
 * The CSS size is unchanged; this only limits the WebGL drawing buffer. */
export function responsiveRenderDpr(width: number, height: number, deviceDpr: number): number {
  const native = homeRenderDpr(width, height, deviceDpr);
  return width <= 812 ? Math.min(native, 1.25, Math.sqrt(800000 / Math.max(1, width * height))) : native;
}

export interface MotionSpring { value: number; velocity: number }

/** Exact critically damped spring integration, independent of the display refresh rate. */
export function stepMotionSpring(spring: MotionSpring, target: number, delta: number, frequency = 13): void {
  const dt = Math.max(0, Math.min(delta, 0.1));
  const error = spring.value - target;
  const impulse = spring.velocity + frequency * error;
  const decay = Math.exp(-frequency * dt);
  spring.value = target + (error + impulse * dt) * decay;
  spring.velocity = (spring.velocity - frequency * impulse * dt) * decay;
  if (Math.abs(spring.value - target) < 0.0001 && Math.abs(spring.velocity) < 0.0001) {
    spring.value = target;
    spring.velocity = 0;
  }
}

export function motionEase(progress: number): number {
  const t = clampMotion(progress);
  return t * t * (3 - 2 * t);
}

/** One continuous flight coordinate; the glass approach must not freeze at tunnel progress 1. */
export function blueFlightDistance(tunnel: number, shatter: number): number {
  const travel = clampMotion((tunnel - 0.815) / 0.185) + 0.24 * clampMotion(shatter);
  return 22 * (0.28 * travel + 0.72 * travel * travel);
}

/** The native 81-neighbour field/FFT is expensive on CPU rasterizers. Bound only
 * software motion pixels; physical GPUs and static/reduced-motion inspection keep native quality. */
export function cinematicRenderDpr(width: number, height: number, deviceDpr: number, software: boolean, reduced: boolean): number {
  const native = responsiveRenderDpr(width, height, deviceDpr);
  return software && !reduced ? Math.min(native, Math.sqrt(640 * 400 / Math.max(1, width * height))) : native;
}

/** Advance only by visible, unpaused elapsed time. Interpolation limits must not slow this clock. */
export function advanceCinematicProgress(progress: number, elapsedSeconds: number): number {
  const current = Number.isFinite(progress) ? clampMotion(progress) : 0;
  const elapsed = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  return clampMotion(current + elapsed / GOAL_CINEMATIC_SECONDS);
}
