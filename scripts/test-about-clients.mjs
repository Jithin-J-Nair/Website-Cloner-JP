import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const page = fs.readFileSync("src/components/pages/AboutPageView.tsx", "utf8");
const css = fs.readFileSync("src/app/globals.css", "utf8");

// Live About clients band is a 3-row program-icon marquee (not the retired brand SVG carousel).
assert.match(page, /const programIconRows = \[/);
assert.equal(
  [...page.matchAll(/\["[^"]+",\s*"[^"]+\.svg"\]/g)].length,
  35,
  "About program wall keeps the 35-icon source set across three rows",
);
assert.match(
  page,
  /function ClientLogoTile\(\{ name, file \}: \{ name: string; file: string \}\)/,
  "tiles receive program names and bundled SVG filenames",
);
assert.match(
  page,
  /src=\{`\/assets\/Program%20icons\/\$\{file\}`\} alt=\{name\} width=\{128\} height=\{128\} loading="lazy" decoding="async"/,
  "program artwork is lazily loaded with an explicit accessible label",
);
assert.doesNotMatch(page, /about-client-wordmark/, "the retired text-only fallback is not rendered");
assert.match(page, /programIconRows\.map/);
assert.match(page, /about-client-marquee-track/);
assert.match(page, /new IntersectionObserver/, "marquee work is observed on entry and exit");
assert.match(page, /classList\.toggle\("is-in-view", entry\.isIntersecting\)/, "visibility controls play state");
assert.match(
  css,
  /\.about-client-logo-art\s*\{[\s\S]*?height:\s*calc\(100% - 1rem\)[\s\S]*?object-fit:\s*contain/,
  "source artwork scales inside the responsive logo tile",
);
assert.match(css, /\.about-client-marquee:hover \.about-client-logo-art/, "hover enhancement targets actual brand artwork");
assert.match(css, /animation-play-state:\s*paused/);
assert.match(css, /\.about-client-marquee\.is-in-view \.about-client-marquee-track\s*\{\s*animation-play-state:\s*running;/);
assert.match(page, /role="list"/, "each marquee row is exposed as a semantic list");
assert.match(page, /role="listitem"/, "each brand has a list-item relationship");
assert.match(page, /aria-hidden=\{copy > 0 \? true : undefined\}/, "duplicated marquee row is hidden from assistive technology");
assert.match(css, /@keyframes about-client-marquee/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(css, /about-client-marquee-set\[aria-hidden="true"\]\s*\{\s*display:\s*none;/);
assert.doesNotMatch(css, /about-client-wordmark/, "obsolete text-only wordmark styling is removed");

const files = [...page.matchAll(/\["[^"]+",\s*"([^"]+\.svg)"\]/g)].map((match) => match[1]);
assert.equal(new Set(files).size, files.length, "each program icon file is used once in the authored rows");
for (const file of files) {
  const asset = path.join("public", "assets", "Program icons", file);
  assert.ok(fs.existsSync(asset), `verified local program SVG is staged: ${file}`);
}

console.log(
  "PASS About program-icon client wall: 35 verified SVGs across 3 rows; responsive sizing, semantic list, duplicate hiding, marquee lifecycle and reduced-motion behavior.",
);
