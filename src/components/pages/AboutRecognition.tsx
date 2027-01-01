"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useStudioStore } from "@/lib/store";
import { createAboutRecognitionMotion } from "@/components/three/AboutRecognitionMotion";
import { createAboutRecognitionPaint } from "@/components/three/AboutRecognitionPaint";

declare global {
  interface Window {
    __enableRecognitionProbe?: boolean;
    __recognitionProbe?: () => { frames: number; pending: boolean; state: string; edges: number; progress: number; phases: number[]; time: number; pointer: boolean };
  }
}

function Characters({ text }: { text: string }) {
  return <>{[...text].map((char, i) => <span key={i} data-recognition-char aria-hidden="true">{char}</span>)}</>;
}
// Public repositories owned by the portfolio's GitHub account (snapshot).
const githubRepositories = [
  "Animated-login", "Japanese-LLM-Benchmark-Suite", "KOMOREBI",
  "LAYERA", "Luna-AI", "Luna-AI-v5", "Prompt-Forge", "Shopper-reply-drafter",
  "Silent-Fleet", "Tokyo-Concept", "Tokyo-Station-3D", "Trail-Forge",
  "Xray-Excel",
] as const;
const repositoriesUnderConstruction = new Set<string>([
  "LAYERA", "Shopper-reply-drafter", "Tokyo-Concept", "Trail-Forge", "KOMOREBI", "Tokyo-Station-3D",
]);

const experienceGroups = [
  {
    heading: "主なプロジェクト",
    entries: [
      { label: "001", description: "KOMOREBI (Under construction) — 日本観光Androidアプリ", detail: "Kotlin / Jetpack Compose / Google Places API / OpenStreetMap" },
      { label: "001", description: "PromptForge — AIプロンプトエンジニアリング・プラットフォーム" },
      { label: "001", description: "Japanese LLM Benchmark Suite — 日本語LLM評価基盤" },
      { label: "001", description: "Xray-Excell" },
      { label: "001", description: "Animated Login — React / TypeScript / SVGアニメーション" },
    ],
  },
  {
    heading: "職務経歴",
    entries: [
      { label: "2025.04—現在", description: "独立 AIフルスタック・プロダクトエンジニア（日本）" },
      { label: "2021.01—2024.05", description: "業務オペレーションアナリスト、CADD Corner（インド）" },
      { label: "2019.11—2020.11", description: "オペレーションアソシエイト、ITILITE（インド）" },
    ],
  },
] as const;

const educationSections = [
  {
    heading: "学歴",
    entries: [
      { label: "2025.04—2027.03", description: "宮崎情報ビジネス専門学校 日本語課程", detail: "2027年3月修了予定" },
      { label: "2018", description: "マドラス大学 コンピュータ応用学士（BCA）卒業" },
    ],
  },
  {
    heading: "語学",
    entries: [
      { label: "001", description: "英語 — 流暢" },
      { label: "001", description: "ヒンディー語 / マラヤーラム語 — 母語" },
      { label: "001", description: "日本語 — 日常会話レベル", detail: "JLPT N2 2026年12月受験、結果待ち" },
    ],
  },
] as const;

/** The vector title, swept paint and reversible editorial reveals share ONE
 * visible-section RAF. The accessible table never depends on GPU availability. */
export function AboutRecognition() {
  const root = useRef<HTMLElement>(null), hostRef = useRef<HTMLDivElement>(null);
  const reduced = useStudioStore(s => s.reducedMotion);
  useEffect(() => {
    const section = root.current, host = hostRef.current;
    if (!section || !host) return;
    const motion = createAboutRecognitionMotion(section, reduced), abort = new AbortController();
    let renderer: THREE.WebGLRenderer | undefined, paint: ReturnType<typeof createAboutRecognitionPaint> | undefined;
    let canvas: HTMLCanvasElement | undefined, initializing = false, disposed = false, visible = false, lost = false;
    let raf = 0, frames = 0, previous = 0, width = 1, height = 1, needsStill = true;
    let motionUntil = performance.now() + 1500;
    const pointer = { x: 0, y: 0, active: false };
    const blocked = () => { const s = useStudioStore.getState(); return s.menuOpen || s.reelOpen; };
    const cancel = () => { cancelAnimationFrame(raf); raf = 0; previous = 0; pointer.active = false; };
    const frame = (now: number) => {
      raf = 0;
      if (disposed || !visible || lost || document.hidden || blocked()) return;
      const dt = previous ? Math.min(.1, (now - previous) / 1000) : 1 / 60; previous = now;
      const rect = section.getBoundingClientRect(), canvasTop = canvas?.getBoundingClientRect().top || 0;
      // The following light expertise act inverts the title during its handoff.
      const capability = document.getElementById("about-capability")?.getBoundingClientRect();
      const invert = reduced || !capability ? 0 : Math.max(0, Math.min(1, (height - capability.top) / (height + capability.height) * 8));
      paint?.update(dt, rect.top - canvasTop, rect.height, scrollY, { ...pointer, y: pointer.y - canvasTop }, reduced, invert, rect.top);
      motion.update(reduced ? 1.5 : dt); frames++; needsStill = false;
      if (paint) section.dataset.recognitionState = "ready";
      if (!reduced && (paint || section.dataset.recognitionState !== "unavailable" || now < motionUntil)) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!disposed && visible && !lost && !document.hidden && !blocked() && !raf && (!reduced || needsStill)) raf = requestAnimationFrame(frame);
    };
    const resize = () => {
      if (disposed || lost) return;
      width = section.clientWidth; height = innerHeight;
      if (renderer && canvas && paint) {
        const gl = renderer.getContext(), debug = gl.getExtension("WEBGL_debug_renderer_info");
        const software = /swiftshader|llvmpipe|software/i.test(debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "");
        const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt((software ? 1200000 : 2200000) / (width * height)));
        renderer.setPixelRatio(dpr); renderer.setSize(width, height, false); paint.resize(width, height, dpr);
      }
      needsStill = true; wake();
    };
    const onLost = (e: Event) => { e.preventDefault(); lost = true; cancel(); section.dataset.recognitionState = "lost"; };
    const onRestored = () => { if (disposed) return; lost = false; renderer?.resetState(); resize(); };
    const initialize = async () => {
      if (initializing || reduced || disposed) return;
      initializing = true; section.dataset.recognitionState = "loading";
      let gradient: THREE.Texture | undefined;
      try {
        // Await both even on failure so an in-flight texture cannot leak.
        const [vectorResult, textureResult] = await Promise.allSettled([
          fetch("/sites/jithin/recognition-title.svg", { signal: abort.signal }).then(response => {
            if (!response.ok) throw new Error("Recognition vector unavailable"); return response.text();
          }),
          new THREE.TextureLoader().loadAsync("/about/scene/award_gradient.png"),
        ]);
        if (textureResult.status === "fulfilled") gradient = textureResult.value;
        if (disposed || vectorResult.status !== "fulfilled" || !gradient) {
          gradient?.dispose(); if (!disposed) section.dataset.recognitionState = "unavailable"; return;
        }
        canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: false, antialias: true, powerPreference: "high-performance" });
        renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
        paint = createAboutRecognitionPaint(renderer, vectorResult.value, gradient);
        canvas.addEventListener("webglcontextlost", onLost); canvas.addEventListener("webglcontextrestored", onRestored);
        host.append(canvas); resize();
      } catch {
        gradient?.dispose(); renderer?.dispose(); renderer = undefined;
        if (!disposed) section.dataset.recognitionState = "unavailable";
      }
    };
    const onScroll = () => { motionUntil = performance.now() + 1500; needsStill = true; wake(); };
    const onPointer = (e: PointerEvent) => {
      if (reduced || e.pointerType === "touch" || blocked()) return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; wake();
    };
    const leave = () => { pointer.active = false; };
    const onVisibility = () => { if (document.hidden) cancel(); else { needsStill = true; wake(); } };
    const io = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) { void initialize(); motionUntil = performance.now() + 1500; needsStill = true; wake(); } else { cancel(); motion.reset(); }
    }); io.observe(section);
    const ro = new ResizeObserver(resize); ro.observe(section);
    const unsubscribe = useStudioStore.subscribe(() => { if (blocked()) cancel(); else { needsStill = true; wake(); } });
    section.addEventListener("pointermove", onPointer, { passive: true }); section.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("blur", leave); document.addEventListener("visibilitychange", onVisibility);
    void document.fonts.ready.then(resize); resize();
    const probe = () => ({ frames, pending: !!raf, state: section.dataset.recognitionState || (reduced ? "reduced" : "idle"),
      edges: paint?.edgeCount || 0, progress: paint?.uniforms.uScrollRatio.value || 0, phases: paint?.uniforms.uRowPhases.value.toArray() ?? [], time: paint?.uniforms.uTime.value || 0, pointer: pointer.active });
    if (window.__enableRecognitionProbe) window.__recognitionProbe = probe;
    return () => {
      disposed = true; abort.abort(); cancel(); io.disconnect(); ro.disconnect(); unsubscribe(); motion.dispose();
      section.removeEventListener("pointermove", onPointer); section.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", resize); window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas?.removeEventListener("webglcontextlost", onLost); canvas?.removeEventListener("webglcontextrestored", onRestored);
      paint?.dispose(); renderer?.dispose(); canvas?.remove(); delete section.dataset.recognitionState;
      if (window.__recognitionProbe === probe) delete window.__recognitionProbe;
    };
  }, [reduced]);
  return (
    <section ref={root} id="about-award" className="about-source-recognition">
      <div className="about-source-monument" aria-hidden="true">
        {/* Individually centred vector rows keep the static fallback proportionate. */}
        <div className="about-recognition-static">
          {["making", "complex", "things", "work"].map(word => (
            <div key={word}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/sites/jithin/recognition-${word}.svg`} alt="" width="1440" height="312.5" />
            </div>
          ))}
        </div>
        <div ref={hostRef} className="about-recognition-paint" />
      </div>
      <div id="about-recognition-window" role="region" aria-label="職務・制作実績、学歴、語学、GitHubリポジトリ" tabIndex={0}>
        <section className="about-source-record about-experience-record about-work-record" aria-labelledby="about-experience-record-title" lang="ja">
          <div className="about-recognition-header" data-recognition-header>
            <h2 id="about-experience-record-title" aria-label="職務・制作実績"><Characters text="職務・制作実績" /></h2>
          </div>
          <div className="about-source-record-data">
            {experienceGroups.map(group => <div className="about-experience-group" key={group.heading} data-recognition-item>
              <span className="about-recognition-line" aria-hidden="true" />
              <h3>{group.heading}</h3>
              <ul>{group.entries.map(entry => <li key={entry.description}>
                <span className="about-source-count">{entry.label}</span>
                <span className="about-experience-description">
                  <span>{entry.description}</span>
                  {"detail" in entry && <span className="about-experience-detail">{entry.detail}</span>}
                </span>
              </li>)}</ul>
            </div>)}
          </div>
        </section>
        {educationSections.map((section, index) => <section key={section.heading} className="about-source-record about-experience-record about-education-record" aria-labelledby={`about-education-${index}`} lang="ja">
          <div className="about-recognition-header" data-recognition-header>
            <h2 id={`about-education-${index}`} aria-label={section.heading}><Characters text={section.heading} /></h2>
          </div>
          <div className="about-source-record-data">
            <div className="about-experience-group about-education-group" data-recognition-item>
              <span className="about-recognition-line" aria-hidden="true" />
              <ul>{section.entries.map(entry => <li key={entry.description}>
                <span className="about-source-count">{entry.label}</span>
                <span className="about-experience-description">
                  <span>{entry.description}</span>
                  {"detail" in entry && <span className="about-experience-detail">{entry.detail}</span>}
                </span>
              </li>)}</ul>
            </div>
          </div>
        </section>)}
        <section className="about-source-record" aria-labelledby="about-github-record-title">
          <div className="about-recognition-header" data-recognition-header>
            <h2 id="about-github-record-title" aria-label="GITHUB REPOSITORIES"><Characters text="GITHUB REPOSITORIES" /></h2>
          </div>
          <div className="about-source-record-data about-source-repositories" data-recognition-item>
            <span className="about-recognition-line" aria-hidden="true" />
            <ul>{githubRepositories.map(name => <li key={name}>
              <a href={`https://github.com/Jithin-J-Nair/${name}`} target="_blank" rel="noopener noreferrer">{name}</a>{repositoriesUnderConstruction.has(name) && " (under construction)"}
            </li>)}</ul>
          </div>
        </section>
      </div>
    </section>
  );
}
