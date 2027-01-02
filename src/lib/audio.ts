"use client";

import { crossesFracture, IDLE_JOURNEY, journeyMix, LOFI_QUIET_STAGES, STEM_NAMES, type JourneyAudioInput, type JourneyMix, type JourneyStage } from "./journey-audio-state";
import {
  createAboutBed, createBlueRush, createFracture, createGlassTension, createLiquidBubble,
  createLiquidDrop, createLiquidTick, createPourGrain, createScore, createUiClick, createVortexAir,
} from "./journey-score";
import { LOFI_BGM_FALLBACK_URL, LOFI_BGM_URL, TUNNEL_MUSIC_URL, loadSampleBank, type SampleId } from "./sample-bank";

const ABOUT_MUSIC_START_SECONDS = 18;

type AudioStatus = "off" | "starting" | "on" | "suspended" | "unavailable";
type Ramp = { from: number; to: number; start: number; end: number };
const STAGE_RANK: Record<JourneyStage, number> = {
  home: 0, "black-title": 1, solar: 2, tesseract: 3, "white-transition": 4,
  blue: 5, glass: 6, fracture: 7, contact: 8,
};
const defaultContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  const Constructor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Constructor ? new Constructor() : null;
};

/** One document-level audio owner. After opt-in, loads royalty-free Mixkit samples
 * (not Lusion proprietary assets). Procedural buffers stay as sync fallback.
 * Scene update() only hands off coordinates; graph work coalesces off-render.
 */
export class JourneySoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private effects: GainNode | null = null;
  private stageFilter: BiquadFilterNode | null = null;
  private holdFilter: BiquadFilterNode | null = null;
  private nodes: AudioNode[] = [];
  private stems: { source: AudioBufferSourceNode; gain: GainNode; at: number }[] = [];
  private voices = new Map<AudioScheduledSourceNode, GainNode>();
  private score: ReturnType<typeof createScore> | null = null;
  private fracture: AudioBuffer | null = null;
  private glassTension: AudioBuffer | null = null;
  private vortexEnter: AudioBuffer | null = null;
  private vortexFlash: AudioBuffer | null = null;
  private blueRush: AudioBuffer | null = null;
  private aboutBed: AudioBuffer | null = null;
  private aboutSampleReady = false;
  private pourGrain: AudioBuffer | null = null;
  private liquidTick: AudioBuffer | null = null;
  private liquidBubble: AudioBuffer | null = null;
  private liquidDrop: AudioBuffer | null = null;
  private uiClick: AudioBuffer | null = null;
  private aboutGain: GainNode | null = null;
  private pourGain: GainNode | null = null;
  private lofiGain: GainNode | null = null;
  private aboutSource: AudioBufferSourceNode | null = null;
  private pourSource: AudioBufferSourceNode | null = null;
  private lofiSource: AudioBufferSourceNode | null = null;
  private lofiBuffer: AudioBuffer | null = null;
  private tunnelBuffer: AudioBuffer | null = null;
  private tunnelSource: AudioBufferSourceNode | null = null;
  private tunnelGain: GainNode | null = null;
  private tunnelOffset = 0;
  private tunnelStartedAt = 0;
  private tunnelLoadEpoch: number | null = null;
  private lofiLoadEpoch: number | null = null;
  private lofiFailed = false;
  private inlineReelAudible = false;
  private unlockListeners: (() => void) | null = null;
  private ramps = new WeakMap<AudioParam, Ramp>();
  private requested = false;
  private hidden = false;
  private held = false;
  private overlayPaused = false;
  private status: AudioStatus = "off";
  private error: string | null = null;
  private epoch = 0;
  private owners = 0;
  private owner: symbol | null = null;
  private aboutOwner: symbol | null = null;
  private aboutActive = false;
  private aboutDepth = 0;
  private aboutLofi = false;
  private pouring = false;
  private latest: JourneyAudioInput = { ...IDLE_JOURNEY };
  private previous: JourneyAudioInput | null = null;
  private pending = false;
  private fracturePending = false;
  /** Audio-clock deadline: duck the looping score under the glass impact. */
  private duckUntil = 0;
  private mix: JourneyMix = journeyMix(IDLE_JOURNEY);
  private listeners = new Set<() => void>();
  private cleanListeners: (() => void) | null = null;
  private contextCreations = 0;
  private fractureEvents = 0;
  private samplesLoaded = false;
  private sampleLoadEpoch = 0;
  private events: { at: number; type: string; stage: string }[] = [];

  constructor(private readonly makeContext: () => AudioContext | null = defaultContext) {}

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  public getStatus = (): AudioStatus => {
    if (this.status === "on" && !this.aboutActive && (this.mix.stage === "home" || this.mix.stage === "black-title") && !this.lofiSource) {
      return this.lofiFailed ? "unavailable" : "starting";
    }
    return this.status;
  };
  public isEnabled(): boolean { return this.requested; }
  /** The header should not animate as playing while autoplay or loading is pending. */
  public isAudible(): boolean {
    return this.requested && this.getStatus() === "on" && !this.hidden && !this.overlayPaused && !this.latest.paused;
  }
  public setInlineReelAudible(audible: boolean) {
    if (this.inlineReelAudible === audible) return;
    this.inlineReelAudible = audible;
    this.schedule(); this.notify();
  }
  public snapshot() {
    return { status: this.status, enabled: this.requested, error: this.error, stage: this.mix.stage,
      gains: [...this.mix.gains], cutoff: this.mix.cutoff, held: this.held, hidden: this.hidden,
      paused: this.latest.paused || this.overlayPaused, contextState: this.ctx?.state ?? "not-created",
      contextCreations: this.contextCreations, loops: this.stems.length, voices: this.voices.size,
      fractureEvents: this.fractureEvents, aboutActive: this.aboutActive, aboutDepth: this.aboutDepth, aboutLofi: this.aboutLofi,
      pouring: this.pouring, samplesLoaded: this.samplesLoaded, lofi: Boolean(this.lofiSource), inlineReelAudible: this.inlineReelAudible,
      input: { ...this.latest }, events: [...this.events] };
  }
  private notify() { for (const listener of this.listeners) listener(); }
  private record(type: string) {
    this.events.push({ at: this.ctx?.currentTime ?? 0, type, stage: this.mix.stage });
    if (this.events.length > 80) this.events.shift();
  }

  /** HUD lifecycle: listeners are registered once, including interrupted-gesture release.
   * Pointer-down is deliberately NOT bound: reference hold behavior is unverified.
   */
  public attach(): () => void {
    this.owners++;
    if (this.owners === 1 && typeof window !== "undefined") {
      this.hidden = document.visibilityState !== "visible";
      const release = () => this.setHeld(false);
      const visibility = () => {
        this.hidden = document.visibilityState !== "visible";
        release();
        this.fracturePending = false;
        this.safeApply();
        if (this.hidden) { this.stopVoices(); void this.ctx?.suspend().catch(() => {}); }
        else if (this.requested) this.resume(this.epoch);
      };
      const pagehide = () => { this.hidden = true; release(); this.safeApply(); this.stopVoices(); void this.ctx?.suspend().catch(() => {}); };
      document.addEventListener("visibilitychange", visibility);
      window.addEventListener("pageshow", visibility);
      window.addEventListener("pagehide", pagehide);
      for (const name of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) window.addEventListener(name, release);
      this.cleanListeners = () => {
        document.removeEventListener("visibilitychange", visibility);
        window.removeEventListener("pageshow", visibility);
        window.removeEventListener("pagehide", pagehide);
        for (const name of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) window.removeEventListener(name, release);
      };
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--this.owners === 0) {
        this.cleanListeners?.(); this.cleanListeners = null;
        this.setEnabled(false);
        this.stopSources();
        void this.ctx?.suspend().catch(() => {});
      }
    };
  }

  /** A generation-checked scene lease prevents late async/unmount writes from
   * clearing a newly mounted scene. This owns state, NOT a second timeline.
   */
  public acquireJourney() {
    const token = Symbol("goal-audio");
    this.owner = token; this.previous = null;
    return {
      update: (input: JourneyAudioInput) => {
        if (this.owner !== token) return;
        if (crossesFracture(this.previous, input) && this.requested && !this.hidden && !this.overlayPaused && this.ctx?.state === "running") this.fracturePending = true;
        // Never defer a fracture through pause, reverse, mute, fallback or skip.
        if (!input.active || input.paused || (this.previous && input.drop < this.previous.drop) || !input.fractureVisible) this.fracturePending = false;
        this.previous = input; this.latest = input;
        this.schedule();
      },
      release: () => {
        if (this.owner !== token) return;
        this.owner = null; this.previous = null; this.latest = { ...IDLE_JOURNEY };
        this.fracturePending = false; this.setHeld(false); this.schedule();
      },
    };
  }

  /** About-page lease: atmospheric bed + contact pour. Does not own scroll/render. */
  public acquireAbout() {
    const token = Symbol("about-audio");
    this.aboutOwner = token;
    this.aboutActive = true; this.aboutLofi = false;
    // About can be opened before a home gesture; keep trying to unlock audio.
    this.beginDefaultPlayback();
    // The About track may already be decoded and running silently on Home.
    // Restart it at the requested cue when entering About, not at page load.
    if (this.aboutSampleReady && this.aboutBed) this.restartAmbientLoops(this.aboutBed, null);
    this.schedule();
    return {
      update: (input: { depth: number; lofi?: boolean }) => {
        if (this.aboutOwner !== token) return;
        this.aboutActive = true;
        this.aboutDepth = Math.max(0, Math.min(1, input.depth));
        this.aboutLofi = input.lofi ?? false;
        this.schedule();
      },
      release: () => {
        if (this.aboutOwner !== token) return;
        this.aboutOwner = null; this.aboutActive = false; this.aboutDepth = 0; this.aboutLofi = false;
        this.pouring = false; this.schedule();
      },
    };
  }

  /** Contact glyph pour — only audible while the About lease is active. */
  public setPouring(pouring: boolean) {
    if (pouring === this.pouring) return;
    this.pouring = pouring;
    this.schedule();
  }
  private schedule() {
    if (this.pending) return;
    this.pending = true;
    queueMicrotask(() => { this.pending = false; this.safeApply(); });
  }

  /** Cancel/replace, never append a backlog of stage transitions. */
  private ramp(param: AudioParam, to: number, seconds = 0.09, notBefore = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime, old = this.ramps.get(param);
    if (old?.to === to) return;
    const from = old ? old.from + (old.to - old.from) * Math.max(0, Math.min(1, (now - old.start) / Math.max(0.001, old.end - old.start))) : param.value;
    param.cancelScheduledValues(now);
    const start = Math.max(now, notBefore);
    param.setValueAtTime(from, now);
    if (start > now) param.setValueAtTime(from, start);
    param.linearRampToValueAtTime(to, start + seconds);
    this.ramps.set(param, { from, to, start, end: start + seconds });
  }
  private clearGraph() {
    this.stopSources();
    for (const node of this.nodes) node.disconnect();
    this.nodes = [];
    this.master = this.music = this.effects = null;
    this.stageFilter = this.holdFilter = null;
    this.aboutGain = this.pourGain = this.lofiGain = null;
    this.ramps = new WeakMap();
  }
  private graph() {
    if (!this.ctx || this.master) return;
    const ctx = this.ctx, nodes: AudioNode[] = [];
    // Transactional allocation: a failed node factory must remain retryable.
    const keep = <T extends AudioNode>(node: T): T => { nodes.push(node); return node; };
    try {
      const master = keep(ctx.createGain()); master.gain.value = 0;
      const music = keep(ctx.createGain()), effects = keep(ctx.createGain());
      const about = keep(ctx.createGain()); about.gain.value = 0;
      const pour = keep(ctx.createGain()); pour.gain.value = 0;
      const lofi = keep(ctx.createGain()); lofi.gain.value = 0;
      const stage = keep(ctx.createBiquadFilter()); stage.type = "lowpass"; stage.Q.value = 0.55;
      const hold = keep(ctx.createBiquadFilter()); hold.type = "lowpass"; hold.Q.value = 0.65;
      const limiter = keep(ctx.createDynamicsCompressor());
      limiter.threshold.value = -12; limiter.knee.value = 12; limiter.ratio.value = 4;
      limiter.attack.value = 0.004; limiter.release.value = 0.20;
      stage.connect(hold); hold.connect(music); music.connect(master); effects.connect(master);
      about.connect(master); pour.connect(master); lofi.connect(master);
      master.connect(limiter); limiter.connect(ctx.destination);
      this.master = master; this.music = music; this.effects = effects;
      this.aboutGain = about; this.pourGain = pour; this.lofiGain = lofi;
      this.stageFilter = stage; this.holdFilter = hold; this.nodes = nodes;
    } catch (error) { for (const node of nodes) node.disconnect(); throw error; }
  }
  private startSources() {
    if (!this.ctx || !this.stageFilter || !this.aboutGain || !this.pourGain || !this.lofiGain || this.stems.length) return;
    this.score ??= createScore(this.ctx);
    // Sync procedural fallbacks first so SFX work before sample fetch settles.
    this.fracture ??= createFracture(this.ctx);
    this.glassTension ??= createGlassTension(this.ctx);
    this.vortexEnter ??= createVortexAir(this.ctx);
    this.vortexFlash ??= createVortexAir(this.ctx, true);
    this.blueRush ??= createBlueRush(this.ctx);
    this.aboutBed ??= createAboutBed(this.ctx);
    this.pourGrain ??= createPourGrain(this.ctx);
    this.liquidTick ??= createLiquidTick(this.ctx);
    this.liquidBubble ??= createLiquidBubble(this.ctx);
    this.liquidDrop ??= createLiquidDrop(this.ctx);
    this.uiClick ??= createUiClick(this.ctx);
    const at = this.ctx.currentTime + 0.025;
    for (const name of STEM_NAMES) {
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      this.stems.push({ source, gain, at });
      source.buffer = this.score.get(name)!; source.loop = true; gain.gain.value = 0;
      source.connect(gain); gain.connect(this.stageFilter); source.start(at);
    }
    const aboutSource = this.ctx.createBufferSource(), pourSource = this.ctx.createBufferSource();
    aboutSource.buffer = this.aboutBed; aboutSource.loop = true;
    const aboutOffset = this.aboutSampleReady && this.aboutBed.duration > ABOUT_MUSIC_START_SECONDS ? ABOUT_MUSIC_START_SECONDS : 0;
    aboutSource.loopStart = aboutOffset; aboutSource.connect(this.aboutGain); aboutSource.start(at, aboutOffset);
    pourSource.buffer = this.pourGrain; pourSource.loop = true; pourSource.connect(this.pourGain); pourSource.start(at);
    this.aboutSource = aboutSource; this.pourSource = pourSource;
    this.record("sources-started");
    void this.ensureLofi(this.epoch);
  }

  /** Home/site lofi loop — starts once and keeps running; ducking only changes gain. */
  private async ensureLofi(epoch: number) {
    if (!this.ctx || !this.lofiGain || this.lofiSource || this.lofiLoadEpoch === epoch) return;
    this.lofiLoadEpoch = epoch;
    this.lofiFailed = false;
    try {
      let buffer: AudioBuffer | null = null;
      for (const url of [LOFI_BGM_URL, LOFI_BGM_FALLBACK_URL]) {
        try {
          const response = await fetch(url);
          if (!response.ok || epoch !== this.epoch || !this.ctx || !this.lofiGain) continue;
          const raw = await response.arrayBuffer();
          if (epoch !== this.epoch || !this.ctx || !this.lofiGain || this.lofiSource) return;
          buffer = await this.ctx.decodeAudioData(raw.slice(0));
          if (buffer) break;
        } catch {
          // Try next candidate (m4a → ogg).
        }
      }
      if (!buffer) {
        if (epoch === this.epoch) { this.lofiFailed = true; this.notify(); }
        return;
      }
      if (epoch !== this.epoch || !this.ctx || !this.lofiGain || this.lofiSource) return;
      this.lofiBuffer = buffer;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer; source.loop = true;
      source.connect(this.lofiGain);
      source.start(this.ctx.currentTime + 0.02);
      this.lofiSource = source;
      this.record("lofi-started");
      this.schedule();
      this.notify();
    } catch {
      // Journey/About still work without the optional bed; expose retry state.
      if (epoch === this.epoch) { this.lofiFailed = true; this.notify(); }
    } finally {
      if (this.lofiLoadEpoch === epoch) this.lofiLoadEpoch = null;
    }
  }

  /** Decode independently of the other samples; an unavailable file keeps the existing score. */
  private async ensureTunnelMusic(epoch: number) {
    if (!this.ctx || this.tunnelBuffer || this.tunnelLoadEpoch === epoch) return;
    this.tunnelLoadEpoch = epoch;
    try {
      const response = await fetch(TUNNEL_MUSIC_URL);
      if (!response.ok || epoch !== this.epoch || !this.ctx) return;
      const data = await response.arrayBuffer();
      if (epoch !== this.epoch || !this.ctx) return;
      const buffer = await this.ctx.decodeAudioData(data.slice(0));
      if (epoch !== this.epoch || !this.ctx) return;
      this.tunnelBuffer = buffer;
      this.schedule();
    } catch {
      // The existing procedural tunnel score remains available as a fallback.
    } finally {
      if (this.tunnelLoadEpoch === epoch) this.tunnelLoadEpoch = null;
    }
  }

  private stopTunnelMusic(reset: boolean) {
    const source = this.tunnelSource, gain = this.tunnelGain;
    if (source && this.ctx && !reset) {
      this.tunnelOffset = Math.min(this.tunnelBuffer?.duration ?? 0, this.tunnelOffset + Math.max(0, this.ctx.currentTime - this.tunnelStartedAt));
    }
    this.tunnelSource = null; this.tunnelGain = null;
    if (source) { source.onended = null; try { source.stop(); } catch {} source.disconnect(); }
    gain?.disconnect();
    if (reset) this.tunnelOffset = 0;
  }

  /** Follows the existing scene lease and audio clock, without a second animation timeline. */
  private updateTunnelMusic(inTunnel: boolean, canPlay: boolean) {
    if (!inTunnel) { this.stopTunnelMusic(true); return; }
    if (!canPlay) { this.stopTunnelMusic(false); return; }
    if (this.tunnelSource || !this.ctx || !this.master || !this.tunnelBuffer || this.tunnelOffset >= this.tunnelBuffer.duration) return;
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = this.tunnelBuffer; gain.gain.value = 0.55;
    source.connect(gain); gain.connect(this.master);
    this.tunnelSource = source; this.tunnelGain = gain; this.tunnelStartedAt = this.ctx.currentTime;
    source.onended = () => {
      if (this.tunnelSource !== source) return;
      this.tunnelOffset = this.tunnelBuffer?.duration ?? 0;
      this.tunnelSource = null; this.tunnelGain = null;
      source.disconnect(); gain.disconnect();
    };
    source.start(this.tunnelStartedAt, this.tunnelOffset);
  }

  /**
   * Default website sound: try to start on load. If the browser blocks unmuted
   * autoplay, unlock on the next pointer/key gesture without restarting the loop.
   */
  public beginDefaultPlayback() {
    if (typeof window === "undefined") return;
    const start = () => { this.setEnabled(true); };
    start();
    if (this.ctx?.state === "running" && this.requested) return;
    if (this.unlockListeners) return;
    const unlock = (event: Event) => {
      // Let the sound button own its gesture. Otherwise pointerdown enables
      // audio just before the button's click handler immediately mutes it.
      if ((event.target as Element | null)?.closest?.("#header-right-sound-btn")) return;
      if (!this.requested) { this.unlockListeners?.(); this.unlockListeners = null; return; }
      start();
      this.unlockListeners?.();
      this.unlockListeners = null;
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    window.addEventListener("touchstart", unlock, true);
    this.unlockListeners = () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
    };
  }

  /** Prefer Mixkit royalty-free buffers once fetched; restart About/pour loops if replaced. */
  private async upgradeSamples(epoch: number) {
    if (!this.ctx || (this.samplesLoaded && this.aboutSampleReady)) return;
    const loadEpoch = ++this.sampleLoadEpoch;
    try {
      const bank = await loadSampleBank(this.ctx);
      if (epoch !== this.epoch || loadEpoch !== this.sampleLoadEpoch || !this.ctx) return;
      const take = (id: SampleId) => bank[id] ?? null;
      if (take("glassShatter")) this.fracture = take("glassShatter");
      if (take("glassStress")) this.glassTension = take("glassStress");
      // Keep the non-tonal shaft cues even when sampled effects load: the
      // bundled composites can contain pitched/chiming components.
      if (take("blueRush")) this.blueRush = take("blueRush");
      if (take("uiClick")) this.uiClick = take("uiClick");
      const about = take("aboutBed");
      const pour = take("pourGrain");
      if (about || pour) this.restartAmbientLoops(about, pour);
      this.samplesLoaded = Object.keys(bank).length > 0;
      if (this.samplesLoaded) { this.record("samples-loaded"); this.schedule(); this.notify(); }
    } catch {
      // Procedural fallbacks already running.
    }
  }

  private restartAmbientLoops(about: AudioBuffer | null, pour: AudioBuffer | null) {
    if (!this.ctx || !this.aboutGain || !this.pourGain) return;
    const at = this.ctx.currentTime + 0.02;
    if (about) {
      try { this.aboutSource?.stop(); } catch { /* already stopped */ }
      this.aboutSource?.disconnect();
      this.aboutBed = about;
      this.aboutSampleReady = true;
      const source = this.ctx.createBufferSource();
      const offset = about.duration > ABOUT_MUSIC_START_SECONDS ? ABOUT_MUSIC_START_SECONDS : 0;
      source.buffer = about; source.loop = true; source.loopStart = offset;
      source.connect(this.aboutGain); source.start(at, offset);
      this.aboutSource = source;
    }
    if (pour) {
      try { this.pourSource?.stop(); } catch { /* already stopped */ }
      this.pourSource?.disconnect();
      this.pourGrain = pour;
      const source = this.ctx.createBufferSource();
      source.buffer = pour; source.loop = true; source.connect(this.pourGain); source.start(at);
      this.pourSource = source;
    }
  }
  private resume(epoch: number) {
    if (!this.ctx || this.hidden) return;
    // resume() is called synchronously by the sound-button gesture on first use.
    try {
      void this.ctx.resume().then(() => {
        if (epoch !== this.epoch || !this.requested || this.hidden) return;
        this.graph(); this.startSources();
        // A mute/unlock can invalidate an in-flight fetch after stems have
        // started. Retry the default track even when those stems already exist.
        void this.ensureLofi(epoch);
        void this.ensureTunnelMusic(epoch);
        void this.upgradeSamples(epoch);
        this.status = this.ctx?.state === "running" ? "on" : "suspended";
        this.safeApply(); this.notify();
      }).catch((error: unknown) => this.fail(error, epoch));
    } catch (error) { this.fail(error, epoch); }
  }
  private fail(error: unknown, epoch: number) {
    if (epoch !== this.epoch) return;
    this.error = error instanceof Error ? error.message : "Audio unavailable";
    this.requested = false; this.status = "unavailable";
    if (this.master && this.ctx) { try { this.master.gain.cancelScheduledValues(this.ctx.currentTime); this.master.gain.setValueAtTime(0, this.ctx.currentTime); } catch {} }
    this.ramps = new WeakMap(); this.stopSources(); this.notify();
  }
  public setEnabled(next: boolean): boolean {
    const epoch = ++this.epoch;
    this.unlockListeners?.(); this.unlockListeners = null;
    this.fracturePending = false;
    this.requested = next;
    if (!next) {
      this.status = "off"; this.setHeld(false); this.stopVoices(0.02); this.safeApply(); this.notify(); return false;
    }
    try {
      if (!this.ctx || this.ctx.state === "closed") {
        if (this.ctx) { this.ctx.onstatechange = null; this.clearGraph(); }
        this.ctx = this.makeContext();
        if (!this.ctx) throw new Error("Web Audio is unavailable; the visual journey remains available.");
        this.contextCreations++;
        this.ctx.onstatechange = () => {
          if (!this.requested) return;
          this.status = this.ctx?.state === "running" ? "on" : "suspended";
          this.safeApply(); this.notify();
        };
      }
      this.error = null; this.lofiFailed = false; this.status = "starting"; this.graph();
      this.resume(epoch); this.notify();
      return true;
    } catch (error) { this.fail(error, epoch); return false; }
  }
  private safeApply() {
    try { this.apply(); } catch (error) { this.fail(error, this.epoch); }
  }
  private apply() {
    const mix = journeyMix(this.latest), from = this.mix.stage, changed = mix.stage !== from;
    this.mix = mix;
    if (changed) { this.record("stage"); this.notify(); }
    if (!this.ctx || !this.master || !this.music || !this.effects || !this.stageFilter || !this.holdFilter || !this.aboutGain || !this.pourGain || !this.lofiGain) return;
    const audible = this.requested && !this.hidden && this.ctx.state === "running";
    const now = this.ctx.currentTime;
    const ducked = now < this.duckUntil;
    // About lease always owns the atmospheric bed while that page is mounted.
    const onAbout = this.aboutActive;
    const lofiQuiet = !onAbout && LOFI_QUIET_STAGES.has(mix.stage);
    // Lofi keeps looping; gain only. Fully mute under About and vortex→glass.
    const lofiTarget = !audible || this.latest.paused || this.overlayPaused || this.inlineReelAudible || (onAbout && !this.aboutLofi) || lofiQuiet
      ? 0
      : 0.34;
    const musicTarget = this.latest.paused || this.overlayPaused || this.inlineReelAudible || onAbout ? 0 : (ducked ? mix.level * 0.06 : mix.level);
    const aboutLevel = audible && onAbout && !this.aboutLofi && this.aboutSampleReady && !this.overlayPaused ? 0.38 + this.aboutDepth * 0.24 : 0;
    const pourLevel = audible && onAbout && this.pouring && !this.overlayPaused ? 0.2 : 0;
    this.ramp(this.master.gain, audible ? 0.65 : 0, 0.035);
    this.ramp(this.music.gain, musicTarget, ducked ? 0.035 : 0.09);
    this.ramp(this.effects.gain, this.latest.paused || this.overlayPaused ? 0 : 0.65);
    this.ramp(this.aboutGain.gain, aboutLevel, 0.18);
    this.ramp(this.pourGain.gain, pourLevel, 0.08);
    this.ramp(this.lofiGain.gain, lofiTarget, lofiQuiet || onAbout ? 0.35 : 1.25);
    this.ramp(this.stageFilter.frequency, Math.round(mix.cutoff));
    this.ramp(this.holdFilter.frequency, this.held ? 650 : 11000, 0.12);
    // Do not play the synthesized journey bed over (or while loading) the
    // Home track: it sounds like an unintended hum when the file is delayed.
    const inTunnel = mix.stage === "tesseract" || mix.stage === "white-transition" || mix.stage === "blue";
    this.updateTunnelMusic(inTunnel, audible && !this.latest.paused && !this.overlayPaused && !this.inlineReelAudible && !onAbout);
    const preferLofiHome = !onAbout && (mix.stage === "home" || mix.stage === "black-title");
    this.stems.forEach((stem, i) => this.ramp(stem.gain.gain, onAbout || preferLofiHome || (inTunnel && this.tunnelBuffer) ? 0 : Math.round(mix.gains[i] * 100) / 100, 0.09, stem.at));
    const live = audible && !this.latest.paused && !this.overlayPaused && !onAbout;
    const forward = changed && STAGE_RANK[mix.stage] > STAGE_RANK[from];
    // Shaft entry: noise-only air, without the pitched sampled composite.
    if (forward && live && mix.stage === "tesseract" && this.vortexEnter) {
      this.record("vortex-enter");
      this.duckUntil = Math.max(this.duckUntil, now + 0.45);
      this.ramp(this.music.gain, mix.level * 0.12, 0.03);
      this.playTransient(this.vortexEnter, 0.85, true);
    }
    if (forward && live && mix.stage === "white-transition" && this.vortexFlash) {
      this.record("vortex-flash");
      // Noise-only breakthrough, without the previous tonal composite.
      this.duckUntil = Math.max(this.duckUntil, now + 0.7);
      this.ramp(this.music.gain, mix.level * 0.06, 0.02);
      this.playTransient(this.vortexFlash, 1.0, true);
    }
    // Forward entry into glass (after vortex/blue): rising stress before the shatter.
    if (
      changed && mix.stage === "glass" && (from === "blue" || from === "white-transition") &&
      live && this.glassTension
    ) {
      this.record("glass-tension");
      this.playTransient(this.glassTension, 0.7, true);
    }
    if (this.fracturePending && live && this.fracture) {
      this.fracturePending = false; this.fractureEvents++; this.record("fracture");
      // Hard duck under the XL shatter (impact + crack + debris) after the blue corridor.
      this.duckUntil = now + 1.15;
      this.ramp(this.music.gain, mix.level * 0.04, 0.02);
      this.playTransient(this.fracture, 1.0, true);
    }
  }
  /** Overlay/video ducking is independent of the current scene mix. */
  public setOverlayPaused(paused: boolean) {
    if (paused === this.overlayPaused) return;
    this.overlayPaused = paused; this.fracturePending = false;
    if (paused) this.stopVoices(0.02);
    this.schedule();
  }
  /** Reserved for a verified hold binding. Production never binds pointer-down
   * and this API never touches the visual motion rate. */
  public setHeld(held: boolean) { if (held === this.held) return; this.held = held; this.schedule(); }
  private stopVoices(fade = 0) {
    for (const [voice, gain] of this.voices) {
      if (fade && this.ctx?.state === "running") {
        const now = this.ctx.currentTime, current = gain.gain.value;
        gain.gain.cancelScheduledValues(now); gain.gain.setValueAtTime(current, now);
        gain.gain.linearRampToValueAtTime(0, now + fade);
        try { voice.stop(now + fade + 0.005); } catch {}
        // onended disconnects BOTH nodes. No timers or stale long-lived voices.
      } else {
        try { voice.stop(); } catch {}
        voice.onended = null; voice.disconnect(); gain.disconnect(); this.voices.delete(voice);
      }
    }
  }
  private stopSources() {
    this.stopTunnelMusic(true);
    this.stopVoices();
    for (const { source, gain } of this.stems) { try { source.stop(); } catch {} source.disconnect(); gain.disconnect(); }
    this.stems = [];
    for (const source of [this.aboutSource, this.pourSource, this.lofiSource]) {
      if (!source) continue;
      try { source.stop(); } catch {}
      source.disconnect();
    }
    this.aboutSource = this.pourSource = this.lofiSource = null;
  }
  private playTransient(buffer: AudioBuffer, level: number, important = false) {
    if (!this.ctx || !this.effects || !this.requested || this.hidden || this.latest.paused || this.overlayPaused) return;
    // Hover ticks share the voice pool; journey/About impacts must never be dropped.
    if (!important && this.voices.size >= 12) return;
    try {
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      source.buffer = buffer; gain.gain.value = level;
      source.connect(gain); gain.connect(this.effects); this.voices.set(source, gain);
      source.onended = () => { this.voices.delete(source); source.disconnect(); gain.disconnect(); };
      source.start();
    } catch (error) { this.fail(error, this.epoch); }
  }
  private tone(hz: number, duration: number, level: number) {
    if (!this.ctx || !this.effects || !this.requested || this.hidden || this.latest.paused || this.overlayPaused || this.voices.size >= 12) return;
    try {
      const ctx = this.ctx, source = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
      source.type = "sine"; source.frequency.value = hz;
      gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(level, now + 0.008); gain.gain.linearRampToValueAtTime(0, now + duration);
      source.connect(gain); gain.connect(this.effects); this.voices.set(source, gain);
      source.onended = () => { this.voices.delete(source); source.disconnect(); gain.disconnect(); };
      source.start(now); source.stop(now + duration + 0.01);
    } catch (error) { this.fail(error, this.epoch); }
  }
  /** Default a/button hover — single liquid drip (~620–820 Hz). */
  public playHover() { this.playHoverDrop(); }
  /** Tool-chip hover — tiny high plink (~1150–1400 Hz). */
  public playHoverTick() {
    if (this.liquidTick) this.playTransient(this.liquidTick, 0.32);
    else this.tone(1280, 0.04, 0.03);
  }
  /** Case-study / .ai-card hover — deep double plop (~230–290 Hz). */
  public playHoverBubble() {
    if (this.liquidBubble) this.playTransient(this.liquidBubble, 0.4);
    else this.tone(260, 0.07, 0.04);
  }
  /** Anchor/button hover — single drip. */
  public playHoverDrop() {
    if (this.liquidDrop) this.playTransient(this.liquidDrop, 0.34);
    else this.tone(720, 0.055, 0.032);
  }
  public playClick() {
    if (this.uiClick) this.playTransient(this.uiClick, 0.4);
    else this.tone(210, 0.07, 0.05);
  }
  public playChime(hz = 659.25, duration = 0.09) { this.tone(hz, duration, 0.05); }
  public playTransitionWhoosh() { this.tone(110, 0.32, 0.07); }
  /** Retained compatibility; no callers may overwrite the stage filter. */
  public modulateByVelocity(velocity: number) { void velocity; /* scene mix owns tonal state */ }
  public dispose() {
    this.epoch++; this.requested = false; this.cleanListeners?.(); this.cleanListeners = null; this.owners = 0;
    this.aboutOwner = null; this.aboutActive = false; this.aboutLofi = false; this.pouring = false;
    this.unlockListeners?.(); this.unlockListeners = null;
    this.clearGraph();
    if (this.ctx) { this.ctx.onstatechange = null; void this.ctx.close().catch(() => {}); }
    this.ctx = null; this.master = this.music = this.effects = null; this.stageFilter = this.holdFilter = null;
    this.aboutGain = this.pourGain = this.lofiGain = null;
    this.tunnelBuffer = null; this.tunnelLoadEpoch = null;
    this.score = null; this.fracture = null; this.glassTension = null; this.lofiBuffer = null;
    this.vortexEnter = this.vortexFlash = this.blueRush = this.aboutBed = this.pourGrain = null;
    this.liquidTick = this.liquidBubble = this.liquidDrop = this.uiClick = null;
    this.samplesLoaded = false; this.aboutSampleReady = false; this.sampleLoadEpoch++;
    this.duckUntil = 0;
    this.status = "off"; this.ramps = new WeakMap(); this.notify();
  }
}
export const soundEngine = new JourneySoundEngine();
