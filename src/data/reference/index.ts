/**
 * Runtime Lusion reference data.
 *
 * `lusion-ground-truth.json` remains the immutable September capture.
 * `current-live-projects.json` adds verified current archive content without
 * rewriting the historical capture, then assembles the active route/data lists.
 */
import { isComingSoonProjectId, projectPathForId } from "@/lib/project-slugs";
import { FOOTER_CONTACT_EMAIL } from "@/lib/contact-email";
import { getFeaturedSpecialById, getHomeComingSoonTitle } from "@/lib/home-coming-soon";
import groundTruthJson from "./lusion-ground-truth.json";
import currentLiveProjects from "./current-live-projects.json";

export type JithinGroundTruth = typeof groundTruthJson;
export type JithinProjectCard = JithinGroundTruth["projectsArchive"]["projects"][number];
export type JithinProjectDetail = JithinGroundTruth["projectDetails"][number];
export type JithinTeamMember = JithinGroundTruth["about"]["who"]["team"][number];
export type JithinCapabilityCard = JithinGroundTruth["about"]["capability"]["cards"][number];

const categoryOverrides = currentLiveProjects.categoryOverrides as Record<
  string,
  { categoriesText: string; categories: string[] }
>;
const applyCurrentCategories = <T extends { id: string; categoriesText: string; categories: string[] }>(project: T): T => {
  const override = categoryOverrides[project.id];
  return override ? { ...project, ...override } : project;
};

const cardEntries: Array<[string, JithinProjectCard]> = [
  ...groundTruthJson.projectsArchive.projects.map((project): [string, JithinProjectCard] => {
    const current = applyCurrentCategories(project);
    return [current.id, current];
  }),
  ...currentLiveProjects.projects.map((project): [string, JithinProjectCard] => {
    const current = applyCurrentCategories(project.card);
    return [current.id, current];
  })
];
const detailEntries: Array<[string, JithinProjectDetail]> = [
  ...groundTruthJson.projectDetails.map((project): [string, JithinProjectDetail] => {
    const current = applyCurrentCategories(project);
    return [current.id, current];
  }),
  ...currentLiveProjects.projects.map((project): [string, JithinProjectDetail] => {
    const current = applyCurrentCategories(project.detail);
    return [current.id, current];
  })
];

// Supplied opening film shows a charcoal Atlas page, unlike the older light
// capture. #181818 is an approximation of compressed film pixels, not a verified
// live CSS token. Keep the captures intact; apply one coherent runtime theme to
// the card fog, case/chrome, and previous project's incoming preview.
const atlasFilmTheme = { colorBg: "#181818", colorText: "#ffffff", colorHighlight: "#ffffff" };
const cardsById = new Map<string, JithinProjectCard>(cardEntries.map(([id, card]) => [id, id === "atlas_motion" ? { ...card, colorBg: atlasFilmTheme.colorBg, colorText: atlasFilmTheme.colorText } : card]));
const applyAtlasFilmTheme = <T extends { id: string; theme: { colorBg: string; colorText: string; colorHighlight: string } }>(project: T): T => project.id === "atlas_motion" ? { ...project, theme: { ...project.theme, ...atlasFilmTheme } } : project;
const detailsById = new Map<string, JithinProjectDetail>(detailEntries.map(([id, detail]) => [id, applyAtlasFilmTheme(detail)]));
const featuredIndexById = new Map<string, number>(
  currentLiveProjects.featuredOrder.map((id, index): [string, number] => [id, index + 1])
);

/** Prompt Forge replaced Oryzo binaries in-place; bust browser caches that still
 * hold the cork/controller/founder frames under the same `/assets/projects/oryzo_ai/*` URLs. */
const PROMPT_FORGE_ASSET_BUST = "promptforge-2";
const PROMPT_FORGE_README = "/sites/jithin/promptforge-readme.md";
function bustOryzoAssetUrl(src: string): string {
  if (!src.includes("/projects/oryzo_ai/")) return src;
  const [path, query = ""] = src.split("?");
  const params = new URLSearchParams(query);
  params.set("v", PROMPT_FORGE_ASSET_BUST);
  return `${path}?${params.toString()}`;
}
function applyPromptForgeCaseStudy(project: JithinProjectDetail): JithinProjectDetail {
  if (project.id !== "oryzo_ai") return project;
  const media = project.media.map((item) => {
    const next = { ...item } as Record<string, unknown>;
    if (typeof next.desktopSrc === "string") next.desktopSrc = bustOryzoAssetUrl(next.desktopSrc);
    if (typeof next.mobileSrc === "string") next.mobileSrc = bustOryzoAssetUrl(next.mobileSrc);
    return next;
  }) as JithinProjectDetail["media"];

  return {
    ...project,
    title: "Prompt Forge",
    categoriesText: "RESEARCH • STRATEGY • DESIGN • CODE • AUTOMATION",
    categories: ["Research", "Strategy", "Design", "Code", "Automation"],
    thumbnail: bustOryzoAssetUrl(project.thumbnail),
    depthMap: project.depthMap ? bustOryzoAssetUrl(project.depthMap) : project.depthMap,
    meta: {
      ...project.meta,
      title: "Jithin - Prompt Forge",
      description: "One lazy sentence in. One production-ready website build spec out.",
      ogTitle: "Jithin - Prompt Forge",
      ogDescription: "PromptForge turns a short website idea into a structured build specification.",
    },
    paragraphs: [
      {
        text: "One lazy sentence in. One production-ready website build spec out. PromptForge turns a simple website idea into a detailed, structured specification for designers, developers, or AI coding tools.",
        html: "One lazy sentence in. One production-ready website build spec out. PromptForge turns a simple website idea into a detailed, structured specification for designers, developers, or AI coding tools.",
        links: [],
      },
      {
        text: "Built as a full-stack Next.js app with a deterministic enhancement engine—no external LLM calls. It classifies a brief against industry profiles and assembles branding, design tokens, page layouts, components, SEO, accessibility, and backend considerations across Features, Architecture, and API Reference.",
        html: "Built as a full-stack Next.js app with a deterministic enhancement engine—no external LLM calls. It classifies a brief against industry profiles and assembles branding, design tokens, page layouts, components, SEO, accessibility, and backend considerations across <a href=\"/sites/jithin/promptforge-readme.md#features\">Features</a>, <a href=\"/sites/jithin/promptforge-readme.md#architecture\">Architecture</a>, and <a href=\"/sites/jithin/promptforge-readme.md#api-reference\">API Reference</a>.",
        links: [
          { label: "Features", href: `${PROMPT_FORGE_README}#features` },
          { label: "Architecture", href: `${PROMPT_FORGE_README}#architecture` },
          { label: "API Reference", href: `${PROMPT_FORGE_README}#api-reference` },
        ],
      },
    ],
    services: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "PostgreSQL",
      "Drizzle ORM",
    ],
    links: [
      { label: "Features", href: `${PROMPT_FORGE_README}#features` },
      { label: "Architecture", href: `${PROMPT_FORGE_README}#architecture` },
      { label: "API Reference", href: `${PROMPT_FORGE_README}#api-reference` },
      { label: "Security", href: `${PROMPT_FORGE_README}#security` },
    ],
    launchCta: {
      label: "Launch Project",
      href: "https://prompt-forge-eta-six.vercel.app/",
      isVimeoOverlay: false,
      vimeoId: null,
    },
    media,
  } as JithinProjectDetail;
}

const XRAY_EXCELL_ASSET_BUST = "xray-excell-1";
const XRAY_EXCELL_CATEGORIES_TEXT = "PRODUCT • DESIGN • ENGINEERING • AUDIT • AUTOMATION";
const XRAY_EXCELL_CATEGORIES = ["Product", "Design", "Engineering", "Audit", "Automation"];

const SILENT_FLEET_CATEGORIES_TEXT = "NASA HACKATON 2026";
const SILENT_FLEET_CATEGORIES = ["NASA HACKATON 2026"];
const SILENT_FLEET_ASSET_BUST = "silent-fleet-1";
const SILENT_FLEET_REPO = "https://github.com/Jithin-J-Nair/Silent-Fleet-";

const LUNA_CATEGORIES_TEXT = "AI AGENT • AI VOICE ASSISTANT • PERSONAL AI • DESKTOP ORACLE";
const LUNA_CATEGORIES = [
  "AI Agent",
  "AI Voice Assistant",
  "Personal AI",
  "Desktop Oracle",
];
const LUNA_TITLE = "LUNA v5 AI";
const LUNA_ASSET_BUST = "luna-2";
const LUNA_REPO = "https://github.com/Jithin-J-Nair/Luna-AI-v5";

function bustOakAssetUrl(src: string): string {
  if (!src.includes("/projects/of_the_oak/")) return src;
  const [path, query = ""] = src.split("?");
  const params = new URLSearchParams(query);
  params.set("v", LUNA_ASSET_BUST);
  return `${path}?${params.toString()}`;
}

function bustDevinAssetUrl(src: string): string {
  if (!src.includes("/projects/devin_ai/")) return src;
  const [path, query = ""] = src.split("?");
  const params = new URLSearchParams(query);
  params.set("v", SILENT_FLEET_ASSET_BUST);
  return `${path}?${params.toString()}`;
}

function bustAtlasAssetUrl(src: string): string {
  if (!src.includes("/projects/atlas_motion/")) return src;
  const [path, query = ""] = src.split("?");
  const params = new URLSearchParams(query);
  params.set("v", XRAY_EXCELL_ASSET_BUST);
  return `${path}?${params.toString()}`;
}

/** Supplied artwork is shared by the Porsche archive and featured cards only.
 * A neutral depth map avoids applying the old artwork's geometry to this image. */
function applyVenomArtwork<T extends JithinProjectCard>(project: T): T {
  if (project.id !== "porsche_dream_machine") return project;
  return {
    ...project,
    thumbnail: "/sites/jithin/venom-art.jpg",
    thumbnailWidth: 3840,
    thumbnailHeight: 2160,
    depthMap: "/sites/jithin/venom-art-depth.png",
    depthMapWidth: 2,
    depthMapHeight: 2,
  };
}

/** Featured/archive plate + subtitle for Xray:// Excell. */
function applyXrayExcellCard<T extends JithinProjectCard>(project: T): T {
  if (project.id !== "atlas_motion") return project;
  return {
    ...project,
    title: "Xray:// Excell",
    categoriesText: XRAY_EXCELL_CATEGORIES_TEXT,
    categories: XRAY_EXCELL_CATEGORIES,
    thumbnail: "/sites/jithin/xray-excell-featured.png",
    thumbnailWidth: 1440,
    thumbnailHeight: 900,
    depthMap: bustAtlasAssetUrl("/assets/projects/atlas_motion/home_depth.webp"),
    depthMapWidth: 720,
    depthMapHeight: 450,
  };
}

/** Featured/archive plate + subtitle for Silent Fleet (replaces Devin AI). */
function applySilentFleetCard<T extends JithinProjectCard>(project: T): T {
  if (project.id !== "devin_ai") return project;
  return {
    ...project,
    title: "Silent Fleet",
    categoriesText: SILENT_FLEET_CATEGORIES_TEXT,
    categories: SILENT_FLEET_CATEGORIES,
    thumbnail: "/sites/jithin/silent-fleet-featured.webp?v=2",
    thumbnailWidth: 1440,
    thumbnailHeight: 900,
    depthMap: "/sites/jithin/silent-fleet-depth.png?v=2",
    depthMapWidth: 1440,
    depthMapHeight: 900,
  };
}

/** Featured/archive plate + subtitle for Luna (replaces Of The Oak). */
function applyLunaCard<T extends JithinProjectCard>(project: T): T {
  if (project.id !== "of_the_oak") return project;
  return {
    ...project,
    title: LUNA_TITLE,
    categoriesText: LUNA_CATEGORIES_TEXT,
    categories: LUNA_CATEGORIES,
    // Letterboxed to card pt-[65%] aspect so object-cover cannot clip LUNA.
    thumbnail: "/sites/jithin/luna-featured.webp?v=2",
    thumbnailWidth: 1440,
    thumbnailHeight: 936,
    depthMap: "/sites/jithin/luna-depth.png?v=2",
    depthMapWidth: 1440,
    depthMapHeight: 936,
  };
}

/** Case-study media: bust URLs + force horizontal 1440×900 panels (Prompt Forge pattern). */
function applyXrayExcellCaseStudy(project: JithinProjectDetail): JithinProjectDetail {
  if (project.id !== "atlas_motion") return project;
  const media = project.media.map((item) => {
    const next = { ...item } as Record<string, unknown>;
    if (typeof next.desktopSrc === "string") next.desktopSrc = bustAtlasAssetUrl(next.desktopSrc);
    if (typeof next.mobileSrc === "string") next.mobileSrc = bustAtlasAssetUrl(next.mobileSrc);
    if ("declaredWidth" in next) {
      next.declaredWidth = 1440;
      next.declaredHeight = 900;
      next.actualWidth = 1440;
      next.actualHeight = 900;
    }
    if (next.type === "video") {
      next.durationSec = 4;
      next.fps = 30;
    }
    return next;
  }) as JithinProjectDetail["media"];

  const repo = "https://github.com/Jithin-J-Nair/Xray-Excell-Enterprise-Grade-Spreadsheet-Analysis-Auto-Fix-Engine";
  const readme = `${repo}#what-it-does`;

  return {
    ...project,
    title: "Xray:// Excell",
    categoriesText: XRAY_EXCELL_CATEGORIES_TEXT,
    categories: XRAY_EXCELL_CATEGORIES,
    thumbnail: bustAtlasAssetUrl("/assets/projects/atlas_motion/home.webp"),
    thumbnailWidth: 1440,
    thumbnailHeight: 900,
    depthMap: bustAtlasAssetUrl("/assets/projects/atlas_motion/home_depth.webp"),
    media,
    meta: {
      ...project.meta,
      title: "Jithin - Xray:// Excell",
      description: "X-RAY://EXCEL — Excel tangle finder for finance and operations teams.",
      ogTitle: "Jithin - Xray:// Excell",
      ogDescription: "Scan messy workbooks, preview every fix, keep what you accept, download a cleaned copy — originals never overwritten.",
      ogImage: bustAtlasAssetUrl("/assets/projects/atlas_motion/home.webp"),
    },
    paragraphs: [
      {
        text: "X-RAY://EXCEL is an Excel tangle finder for finance and operations teams. It scans messy workbooks for structural problems—circular refs, external links, volatile functions, full-width text, dates and numbers as text, and more—then lets you preview every proposed fix, keep only what you accept, and download a cleaned copy. The original file is never overwritten.",
        html: "X-RAY://EXCEL is an Excel tangle finder for finance and operations teams. It scans messy workbooks for structural problems—circular refs, external links, volatile functions, full-width text, dates and numbers as text, and more—then lets you preview every proposed fix, keep only what you accept, and download a cleaned copy. The original file is never overwritten.",
        links: [],
      },
      {
        text: "Built as a deterministic Next.js engine with a Japan hygiene pack, cross-file formula map, role check packs, and reversible audit logs. Same inputs always produce the same diffs and exports—structural analysis and safe auto-fixes, not a full Excel replacement or financial auditor.",
        html: "Built as a deterministic Next.js engine with a <a href=\"https://github.com/Jithin-J-Nair/Xray-Excell-Enterprise-Grade-Spreadsheet-Analysis-Auto-Fix-Engine#what-it-does\">Japan hygiene pack</a>, cross-file formula map, role check packs, and reversible audit logs. Same inputs always produce the same diffs and exports—structural analysis and safe auto-fixes, not a full Excel replacement or financial auditor.",
        links: [{ label: "Japan hygiene pack", href: readme }],
      },
    ],
    services: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "PostgreSQL",
      "Drizzle ORM",
    ],
    links: [
      { label: "GitHub", href: repo },
      { label: "What it does", href: `${repo}#what-it-does` },
      { label: "Architecture", href: `${repo}#architecture` },
      { label: "Fix tools", href: `${repo}#fix-tools-t001t013` },
    ],
    launchCta: {
      label: "Launch Project",
      href: repo,
      isVimeoOverlay: false,
      vimeoId: null,
    },
  } as JithinProjectDetail;
}

/** Case-study media + README copy for Silent Fleet (replaces Devin AI). */
function applySilentFleetCaseStudy(project: JithinProjectDetail): JithinProjectDetail {
  if (project.id !== "devin_ai") return project;
  const media = project.media.map((item) => {
    const next = { ...item } as Record<string, unknown>;
    if (typeof next.desktopSrc === "string") next.desktopSrc = bustDevinAssetUrl(next.desktopSrc);
    if (typeof next.mobileSrc === "string") next.mobileSrc = bustDevinAssetUrl(next.mobileSrc);
    if ("declaredWidth" in next) {
      next.declaredWidth = 1440;
      next.declaredHeight = 900;
      next.actualWidth = 1440;
      next.actualHeight = 900;
    }
    if (next.type === "video") {
      next.durationSec = 4;
      next.fps = 25;
      next.fullscreen = false;
    }
    return next;
  }) as JithinProjectDetail["media"];

  const overview = `${SILENT_FLEET_REPO}#-overview`;
  const features = `${SILENT_FLEET_REPO}#-features`;
  const architecture = `${SILENT_FLEET_REPO}#-architecture`;

  return {
    ...project,
    title: "Silent Fleet",
    categoriesText: SILENT_FLEET_CATEGORIES_TEXT,
    categories: SILENT_FLEET_CATEGORIES,
    thumbnail: bustDevinAssetUrl("/assets/projects/devin_ai/home.webp"),
    thumbnailWidth: 1440,
    thumbnailHeight: 900,
    depthMap: bustDevinAssetUrl("/assets/projects/devin_ai/home_depth.webp"),
    media,
    meta: {
      ...project.meta,
      title: "Jithin - Silent Fleet",
      description: "Abandoned but not Forgotten — NASA Space Apps 2026 discarded-equipment storytelling.",
      ogTitle: "Jithin - Silent Fleet",
      ogDescription: "They were built to listen, dig, and wander — then left behind. Hear them speak.",
      ogImage: bustDevinAssetUrl("/assets/projects/devin_ai/home.webp"),
    },
    paragraphs: [
      {
        text: "Abandoned but not Forgotten. Silent Fleet turns abandoned spacecraft into a scroll-driven story about the science they made possible—an interactive 3D continuum from the Moon to Mars and deep space for NASA Space Apps Challenge 2026.",
        html: "Abandoned but not Forgotten. Silent Fleet turns abandoned spacecraft into a scroll-driven story about the science they made possible—an interactive 3D continuum from the Moon to Mars and deep space for <a href=\"https://www.spaceappschallenge.org/2026/challenges/nasas-discarded-equipment-storytelling/?tab=details\">NASA Space Apps Challenge 2026</a>.",
        links: [
          {
            label: "NASA Space Apps Challenge 2026",
            href: "https://www.spaceappschallenge.org/2026/challenges/nasas-discarded-equipment-storytelling/?tab=details",
          },
        ],
      },
      {
        text: "Explore where selected hardware remains, open mission dossiers with sourced context and clearly labeled creative monologues, and browse a hardware shelf across Moon, Mars, and deep-space filters—built with React, Three.js, GSAP ScrollTrigger, and Lenis.",
        html: "Explore where selected hardware remains, open mission dossiers with sourced context and clearly labeled creative monologues, and browse a hardware shelf across Moon, Mars, and deep-space filters—built with React, Three.js, GSAP ScrollTrigger, and Lenis. See <a href=\"https://github.com/Jithin-J-Nair/Silent-Fleet-#-features\">Features</a> and <a href=\"https://github.com/Jithin-J-Nair/Silent-Fleet-#-architecture\">Architecture</a>.",
        links: [
          { label: "Features", href: features },
          { label: "Architecture", href: architecture },
        ],
      },
    ],
    services: [
      "React",
      "Vite",
      "Three.js",
      "GSAP",
      "Lenis",
      "WebGL",
    ],
    links: [
      { label: "GitHub", href: SILENT_FLEET_REPO },
      { label: "Overview", href: overview },
      { label: "Features", href: features },
      { label: "Architecture", href: architecture },
    ],
    launchCta: {
      label: "Launch Project",
      href: SILENT_FLEET_REPO,
      isVimeoOverlay: false,
      vimeoId: null,
    },
  } as JithinProjectDetail;
}

/** Case-study media + README copy for LUNA v5 AI (replaces Of The Oak). */
function applyLunaCaseStudy(project: JithinProjectDetail): JithinProjectDetail {
  if (project.id !== "of_the_oak") return project;

  const pipelineTextEn =
    "I engineered LUNA v5 as a voice-native desktop agent that sees your screen, drives your apps, and answers in your place—Gemini Live conversation, local long-term memory, and a Dedsec-grade command HUD unified in one listen–think–act loop.";
  const pipelineTextJa =
    "画面を見てアプリを動かし、あなたに代わって応える音声ネイティブなデスクトップエージェントとして、私は LUNA v5 を設計しました。Gemini Live によるリアルタイム対話、端末内の長期メモリ、Dedsec 級コマンド HUD を、聴取・思考・実行の一連のループとして統合しています。";
  const dedsecNoteEn =
    "* Dedsec — my personal codename for LUNA’s on-device security spine: every memory shard, mic frame, and plugin handshake stays sealed on this machine until I open the gate.";
  const dedsecNoteJa =
    "* Dedsec — 私が名付けた LUNA 専用の端末内セキュリティ骨格。メモリ断片・マイク映像・プラグイン接続のすべてを、私が開錠するまでこのマシンの中に封じます。";

  const media = project.media.map((item) => {
    const next = { ...item } as Record<string, unknown>;
    if (typeof next.desktopSrc === "string") next.desktopSrc = bustOakAssetUrl(next.desktopSrc);
    if (typeof next.mobileSrc === "string") next.mobileSrc = bustOakAssetUrl(next.mobileSrc);
    if (next.type === "text") {
      next.text = `${pipelineTextEn}\n\n${pipelineTextJa}\n\n\n${dedsecNoteEn}\n${dedsecNoteJa}`;
      next.fontSizeEm = 1.35;
    } else if ("declaredWidth" in next) {
      next.declaredWidth = 1440;
      next.declaredHeight = 900;
      next.actualWidth = 1440;
      next.actualHeight = 900;
    }
    if (next.type === "video") {
      next.durationSec = 4;
      next.fps = 25;
      next.fullscreen = false;
    }
    return next;
  }) as JithinProjectDetail["media"];

  const overview = `${LUNA_REPO}#luna`;
  const architecture = `${LUNA_REPO}#system-architecture`;
  const capabilities = `${LUNA_REPO}#core-capabilities`;

  return {
    ...project,
    title: LUNA_TITLE,
    categoriesText: LUNA_CATEGORIES_TEXT,
    categories: LUNA_CATEGORIES,
    thumbnail: bustOakAssetUrl("/assets/projects/of_the_oak/home.webp"),
    thumbnailWidth: 1440,
    thumbnailHeight: 900,
    depthMap: bustOakAssetUrl("/assets/projects/of_the_oak/home_depth.webp"),
    media,
    meta: {
      ...project.meta,
      title: `Jithin - ${LUNA_TITLE}`,
      description: "A voice-driven desktop AI that sees your screen, runs your apps, and answers for you.",
      ogTitle: `Jithin - ${LUNA_TITLE}`,
      ogDescription: "Watch. Operate. Send. Reply. Beside you — or as you.",
      ogImage: bustOakAssetUrl("/assets/projects/of_the_oak/home.webp"),
    },
    paragraphs: [
      {
        text: "LUNA is a desktop-first, voice-driven AI assistant built with Python and PyQt. It supports real-time conversation, background tasks, routines, local and remote model providers, and direct system automation—watch, operate, send, and reply beside you or as you.",
        html: "LUNA is a desktop-first, voice-driven AI assistant built with Python and PyQt. It supports real-time conversation, background tasks, routines, local and remote model providers, and direct system automation—<a href=\"https://github.com/Jithin-J-Nair/Luna-AI-v5#core-capabilities\">watch, operate, send, and reply</a> beside you or as you.",
        links: [{ label: "watch, operate, send, and reply", href: capabilities }],
      },
      {
        text: "Dedsec v5 / LUNA OS pairs Gemini Live voice with on-device memory, a plugin manager, and a command HUD—screen vision, app control, messaging, and continuous listen–think–speak sessions without shipping private facts off the machine.",
        html: "Dedsec v5 / LUNA OS pairs Gemini Live voice with on-device memory, a plugin manager, and a command HUD—screen vision, app control, messaging, and continuous listen–think–speak sessions without shipping private facts off the machine. See <a href=\"https://github.com/Jithin-J-Nair/Luna-AI-v5#system-architecture\">Architecture</a> and <a href=\"https://github.com/Jithin-J-Nair/Luna-AI-v5#core-capabilities\">Capabilities</a>.",
        links: [
          { label: "Architecture", href: architecture },
          { label: "Capabilities", href: capabilities },
        ],
      },
    ],
    services: [
      "Python",
      "PyQt",
      "Gemini Live",
      "Voice",
      "Desktop Automation",
      "Plugins",
    ],
    links: [
      { label: "GitHub", href: LUNA_REPO },
      { label: "Overview", href: overview },
      { label: "Architecture", href: architecture },
      { label: "Capabilities", href: capabilities },
    ],
    launchCta: {
      label: "Launch Project",
      href: LUNA_REPO,
      isVimeoOverlay: false,
      vimeoId: null,
    },
  } as JithinProjectDetail;
}

const archiveProjects = currentLiveProjects.archiveOrder.map((id) => {
  const project = cardsById.get(id);
  if (!project) throw new Error(`Missing current Jithin archive card: ${id}`);
  // Archive card for Oryzo keeps Prompt Forge stills (not the retired cork plate).
  if (id === "oryzo_ai") {
    return {
      ...project,
      title: "Prompt Forge",
      thumbnail: "/sites/jithin/promptforge-featured.png",
      thumbnailWidth: 1280,
      thumbnailHeight: 832,
      depthMap: "/sites/jithin/promptforge-depth.png",
      depthMapWidth: 1280,
      depthMapHeight: 832,
    };
  }
  return applyVenomArtwork(applyLunaCard(applySilentFleetCard(applyXrayExcellCard(project))));
}).map(project => ({
  ...project,
  ...(isComingSoonProjectId(project.id) ? {
    title: "Coming Soon",
    categoriesText: "Coming Soon",
    categories: [],
    thumbnail: "/sites/jithin/animated-login-coming-soon.png",
    thumbnailWidth: 1536,
    thumbnailHeight: 1024,
  } : {}),
  href: projectPathForId(project.id),
}));
const featuredProjects = currentLiveProjects.featuredOrder.map((id) => {
  const project = cardsById.get(id);
  if (!project) throw new Error(`Missing current Jithin featured card: ${id}`);
  // Home's first featured card uses the supplied image; the archive and
  // project detail keep their existing assets and all motion remains shared.
  if (id === "oryzo_ai") {
    return {
      ...project,
      title: "Prompt Forge",
      categoriesText: "RESEARCH • STRATEGY • DESIGN • CODE • AUTOMATION",
      categories: ["Research", "Strategy", "Design", "Code", "Automation"],
      thumbnail: "/sites/jithin/promptforge-featured.png",
      thumbnailWidth: 1280,
      thumbnailHeight: 832,
      depthMap: "/sites/jithin/promptforge-depth.png",
      depthMapWidth: 1280,
      depthMapHeight: 832,
    };
  }
  // Keep the Venom identity specific to Home; the archive and detail are unchanged.
  if (id === "porsche_dream_machine") {
    return {
      ...applyVenomArtwork(project),
      title: "Venom",
      categoriesText: "WEBGL · GLSL · VERLET PHYSICS · INTERACTIVE ANIMATION",
      categories: ["WebGL", "GLSL", "Verlet Physics", "Interactive Animation"],
    };
  }
  // Home-only placeholders open the shared animated-login preview.
  const comingSoonTitle = getHomeComingSoonTitle(id);
  if (comingSoonTitle) {
    return {
      ...project,
      title: comingSoonTitle,
      categoriesText: "Under construction",
      categories: ["Under construction"],
      thumbnail: "/sites/jithin/animated-login-coming-soon.png",
      thumbnailWidth: 1536,
      thumbnailHeight: 1024,
      depthMap: "/sites/jithin/venom-art-depth.png",
      depthMapWidth: 2,
      depthMapHeight: 2,
    };
  }
  // Home dashboard card; the archive card remains unchanged.
  if (id === "everswap") {
    return {
      ...project,
      title: "Japanese LLM Evaluation Dashboard",
      categoriesText: "AI · BENCHMARKING · EVALUATION · ANALYTICS",
      categories: ["AI", "Benchmarking", "Evaluation", "Analytics"],
      thumbnail: "/sites/jithin/everswap-home-dashboard.png",
      thumbnailWidth: 2889,
      thumbnailHeight: 1878,
      depthMap: "/sites/jithin/everswap-home-dashboard-depth.png",
      depthMapWidth: 2889,
      depthMapHeight: 1878,
    };
  }
  return applyVenomArtwork(applyLunaCard(applySilentFleetCard(applyXrayExcellCard(project))));
}).map(project => {
  const special = getFeaturedSpecialById(project.id);
  return { ...project, href: special ? `/projects/${special.slug}` : projectPathForId(project.id) };
});

/** The Japanese LLM screenshots replace only the Everswap detail gallery.
 * Dimensions are the originals so each screenshot stays uncropped. */
function applyJapaneseLlmGallery(project: JithinProjectDetail): JithinProjectDetail {
  if (project.id !== "everswap") return project;
  const dimensions = [
    [2549, 1878], [2549, 1352], [2549, 1352], [2535, 1336],
    [2549, 1352], [2549, 1352], [2549, 1352], [2549, 1352],
    [1180, 1033], [1180, 1015],
  ];
  const media = dimensions.map(([width, height], index) => {
    const src = `/sites/jithin/japanese-llm/${String(index + 1).padStart(2, "0")}.png`;
    return {
      index, type: "image" as const, basePath: src,
      desktopSrc: src, mobileSrc: src, hasDedicatedMobileVariant: false,
      declaredWidth: width, declaredHeight: height, actualWidth: width, actualHeight: height,
      fullscreen: false,
    };
  });
  const repository = "https://github.com/Jithin-J-Nair/Japanese-LLM-Benchmark-Suite";
  const title = "Japanese LLM Evaluation Dashboard";
  const description = "LLM-JP-Bench compares language models on five Japanese business tasks: keigo rewriting, email correction, summarization, translation, and OCR cleanup. Its reproducible sandbox uses seeded simulation and explainable, rule-based scoring; configured endpoints can also run real models. Results can be compared and exported for review.";
  return {
    ...project,
    title,
    categoriesText: "AI · BENCHMARKING · EVALUATION · ANALYTICS",
    categories: ["AI", "Benchmarking", "Evaluation", "Analytics"],
    thumbnail: "/sites/jithin/everswap-home-dashboard.png",
    thumbnailWidth: 2889,
    thumbnailHeight: 1878,
    meta: { ...project.meta, title: `Jithin - ${title}`, ogTitle: `Jithin - ${title}`, description, ogDescription: description, ogImage: "/sites/jithin/everswap-home-dashboard.png" },
    paragraphs: [{ text: description, html: description, links: [] }],
    services: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Recharts", "PostgreSQL", "Drizzle ORM"],
    links: [
      { label: "GitHub", href: repository },
      { label: "Architecture", href: `${repository}/blob/main/docs/architecture.md` },
      { label: "Evaluation", href: `${repository}/blob/main/docs/evaluation.md` },
      { label: "Models", href: `${repository}/blob/main/docs/models.md` },
      { label: "Tasks", href: `${repository}/blob/main/docs/tasks.md` },
    ],
    launchCta: { label: "Launch Project", href: "https://llm-jp-bench.vercel.app", isVimeoOverlay: false, vimeoId: null },
    media,
  } as JithinProjectDetail;
}

const projectDetails = currentLiveProjects.archiveOrder.map((id, index) => {
  const project = detailsById.get(id);
  const nextId = currentLiveProjects.archiveOrder[(index + 1) % currentLiveProjects.archiveOrder.length];
  const nextProject = detailsById.get(nextId);
  if (!project || !nextProject) {
    throw new Error(`Missing current Jithin project detail while assembling route: ${id}`);
  }
  const resolved = applyJapaneseLlmGallery(applyLunaCaseStudy(
    applySilentFleetCaseStudy(applyXrayExcellCaseStudy(applyPromptForgeCaseStudy(project)))
  ));
  const safeProject: JithinProjectDetail = isComingSoonProjectId(id) ? {
    ...resolved,
    title: "Coming Soon",
    meta: { ...resolved.meta, title: "Jithin - Coming Soon", ogTitle: "Jithin - Coming Soon", description: "This project is coming soon.", ogDescription: "This project is coming soon.", ogImage: "/sites/jithin/animated-login-coming-soon.png" },
    thumbnail: "/sites/jithin/animated-login-coming-soon.png",
    paragraphs: [{ text: "This project is coming soon.", html: "This project is coming soon.", links: [] }],
    categories: [], categoriesText: "Coming Soon", services: [], links: [], media: [],
    launchCta: { label: "", href: "", isVimeoOverlay: false, vimeoId: null },
  } : resolved;
  return {
    ...safeProject,
    route: projectPathForId(id),
    archiveIndex: index + 1,
    isFeatured: featuredIndexById.has(id),
    featuredIndex: featuredIndexById.get(id) ?? null,
    nextProject: {
      id: nextProject.id,
      href: projectPathForId(nextProject.id),
      title:
        isComingSoonProjectId(nextProject.id)
          ? "Coming Soon"
          : nextProject.id === "oryzo_ai"
          ? "Prompt Forge"
          : nextProject.id === "atlas_motion"
            ? "Xray:// Excell"
            : nextProject.id === "devin_ai"
              ? "Silent Fleet"
              : nextProject.id === "of_the_oak"
                ? LUNA_TITLE
                : nextProject.id === "everswap"
                  ? "Japanese LLM Evaluation Dashboard"
                  : nextProject.title,
      label: project.nextProject?.label ?? "NEXT PROJECT",
      colorBg: nextProject.theme.colorBg,
      colorText: nextProject.theme.colorText,
      shadow: nextProject.theme.shadow
    }
  };
});

const projectRoutes = projectDetails.map((project) => ({
  route: project.route,
  type: "project-detail",
  sourceHtml: project.sourceHtml,
  title: project.meta.title,
  projectId: project.id
}));
const routes = [
  ...groundTruthJson.routes.filter((route) => route.type !== "project-detail"),
  ...projectRoutes
];

// Rebrand only presentation copy. Keep internal IDs, captured asset paths,
// email addresses and the immutable reference files intact.
const brandedFields = new Set(["title", "ogTitle", "description", "ogDescription", "text", "html", "brandName", "copyright", "tagline", "mainReelTitle"]);
function rebrandCopy<T>(value: T, key = ""): T {
  if (typeof value === "string") {
    if (!brandedFields.has(key)) return value;
    return value.replace(/\bLUSION\b/g, "JITHIN").replace(/\bLusion\b/g, "Jithin").replace(/\blusion\b/g, "jithin") as T;
  }
  if (Array.isArray(value)) return value.map(item => rebrandCopy(item, key)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, rebrandCopy(item, name)])) as T;
  return value;
}

export const JITHIN_GROUND_TRUTH = rebrandCopy({
  ...groundTruthJson,
  globalChrome: {
    ...groundTruthJson.globalChrome,
    footer: {
      ...groundTruthJson.globalChrome.footer,
      addressLines: ["Miyazaki city,", "Miyazaki, Japan"],
      addressText: "Miyazaki city, Miyazaki, Japan",
      addressHref: "https://www.google.com/maps/search/?api=1&query=Miyazaki%20city%2C%20Miyazaki%2C%20Japan",
      socials: [
        { label: "GitHub", href: "https://github.com/Jithin-J-Nair", target: "_blank" },
        { label: "Instagram", href: "https://www.instagram.com/jithin.nair.jp/", target: "_blank" },
        { label: "Linkedin", href: "https://www.linkedin.com/in/jithin-j-nair/", target: "_blank" },
      ],
      enquiriesEmail: FOOTER_CONTACT_EMAIL,
      enquiriesHref: `mailto:${FOOTER_CONTACT_EMAIL}`,
      businessEmail: FOOTER_CONTACT_EMAIL,
      businessHref: `mailto:${FOOTER_CONTACT_EMAIL}`,
      copyright: "©2027 Jithin, All rights reserved."
    }
  },
  routeCount: routes.length,
  routes,
  home: {
    ...groundTruthJson.home,
    featured: {
      ...groundTruthJson.home.featured,
      count: featuredProjects.length,
      projects: featuredProjects
    }
  },
  projectsArchive: {
    ...groundTruthJson.projectsArchive,
    count: archiveProjects.length,
    displayedCount: String(archiveProjects.length),
    projects: archiveProjects
  },
  projectDetails
}) as JithinGroundTruth;

export const JITHIN_ROUTES = JITHIN_GROUND_TRUTH.routes;
export const JITHIN_TOKENS = JITHIN_GROUND_TRUTH.tokens;
export const JITHIN_GLOBAL_CHROME = JITHIN_GROUND_TRUTH.globalChrome;
export const JITHIN_HOME = JITHIN_GROUND_TRUTH.home;
export const JITHIN_ABOUT = JITHIN_GROUND_TRUTH.about;
export const JITHIN_PROJECTS_ARCHIVE = JITHIN_GROUND_TRUTH.projectsArchive;
export const JITHIN_PROJECT_DETAILS = JITHIN_GROUND_TRUTH.projectDetails;

export function getJithinProjectBySlug(slug: string): JithinProjectDetail | undefined {
  return JITHIN_PROJECT_DETAILS.find((project) => project.route === `/projects/${slug}`);
}
