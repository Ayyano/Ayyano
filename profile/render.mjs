// Ayyano profile "website" renderer — zero dependencies.
// Reads profile/config.json + profile/data/github.json (written by fetch.mjs
// in the daily GitHub Action). If the data file is absent, clearly-labelled
// sample data is used so stats are never silently invented.
// Writes profile/cards/*.svg (light+dark), README.md and preview.html.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const cfg = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
let data = null;
try { data = JSON.parse(await readFile(new URL("./data/github.json", import.meta.url), "utf8")); } catch {}
const sample = !data;
if (sample) {
  const days = []; const start = new Date(Date.now() - 364 * 864e5);
  for (let i = 0; i < 365; i++) { const d = new Date(start.getTime() + i * 864e5); days.push({ date: d.toISOString().slice(0, 10), contributionCount: (i * 7) % 5 === 0 ? 0 : (i * 13) % 9 }); }
  data = { commits: 342, prs: 48, issues: 21, stars: 12, repos: 9, followers: 34,
    languages: { Python: 72000, Jupyter: 18000, HTML: 6000, CSS: 2500, Shell: 1500 }, days,
    totalContributions: days.reduce((a, d) => a + d.contributionCount, 0) };
}

// Palette (user-specified): sage #87A96B, brown #5A3E2B, orange #D5851F,
// cream white, purple text #3B0A6B, black #050505.
const THEMES = {
  light: { bg: "#FFF8EC", panel: "#FFFCF4", panel2: "#F7ECD7", ink: "#050505", purple: "#3B0A6B",
           sage: "#87A96B", brown: "#5A3E2B", orange: "#D5851F", muted: "#7A5C44", line: "#E9DCC4",
           sq: ["#F0E4CE", "#C9D6B8", "#87A96B", "#D5851F", "#3B0A6B"], onAccent: "#FFF8EC" },
  dark:  { bg: "#17100A", panel: "#211709", panel2: "#2B1D0E", ink: "#FFF8EC", purple: "#C9A6F2",
           sage: "#87A96B", brown: "#C9A27E", orange: "#D5851F", muted: "#C9B299", line: "#3D2A16",
           sq: ["#2B1D0E", "#4A5D3A", "#87A96B", "#D5851F", "#7B4DB5"], onAccent: "#FFF8EC" }
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SANS = "'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono',Consolas,'Courier New',monospace";

function svg(w, h, theme, inner) {
  const t = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<style>
text{font-family:${SANS}}
.mono{font-family:${MONO}}
@keyframes rise{0%{opacity:0;transform:translateY(16px)}100%{opacity:1;transform:none}}
@keyframes pop{0%{opacity:0;transform:scale(.5)}100%{opacity:1;transform:scale(1)}}
@keyframes draw{0%{stroke-dashoffset:900;opacity:1}100%{stroke-dashoffset:0;opacity:1}}
@keyframes floaty{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
.rise{animation:rise .9s ease-out 1 both}
.pop{transform-origin:center;transform-box:fill-box;animation:pop .7s ease-out 1 both}
.wave{stroke-dasharray:900;animation:draw 2.4s ease-out 1 both}
.floaty{animation:floaty 5s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important}}
</style>
<rect width="${w}" height="${h}" rx="20" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>
${inner}</svg>`;
}
const txt = (x, y, str, size, fill, delay = 0, anchor = "start", weight = 700, mono = false, ls = 0) =>
  `<text class="rise${mono ? " mono" : ""}" style="animation-delay:${delay}s" x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls ? ` letter-spacing="${ls}"` : ""}>${esc(str)}</text>`;
const sq = (x, y, s, fill, delay = 0) =>
  `<rect class="pop" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${s}" height="${s}" rx="${Math.max(2, s * 0.25)}" fill="${fill}"/>`;
const pill = (x, y, w, label, t, fill, fg, delay = 0, size = 16) =>
  `<g class="rise" style="animation-delay:${delay}s"><rect x="${x}" y="${y}" width="${w}" height="38" rx="19" fill="${fill}"/><text x="${x + w / 2}" y="${y + 25}" font-size="${size}" font-weight="700" fill="${fg}" text-anchor="middle">${esc(label)}</text></g>`;
const sampleTag = (t, x, y) => sample ? txt(x, y, "Sample data", 13, t.muted, 0.4, "end", 700, true) : "";
const eyebrow = (t, x, y, label, delay = 0.1) =>
  sq(x, y - 13, 14, t.orange, delay) + txt(x + 26, y, label, 16, t.brown, delay, "start", 700, true, 3);

// ---------- nav ----------
function nav(theme) {
  const t = THEMES[theme]; let s = "";
  s += `<rect x="44" y="24" width="44" height="44" rx="12" fill="${t.sage}"/>`;
  s += txt(66, 56, "A", 26, t.onAccent, 0.1, "middle", 800);
  s += txt(102, 57, "AYAN.", 28, t.purple, 0.15, "start", 800);
  const items = ["Home", "About", "Work", "Stack", "Stats"];
  items.forEach((label, i) => {
    const x = 430 + i * 108;
    if (i === 0) s += pill(x, 27, 92, label, t, t.purple === "#3B0A6B" ? t.purple : "#3B0A6B", t.onAccent, 0.2 + i * 0.08, 16);
    else s += txt(x + 46, 52, label, 17, t.ink, 0.2 + i * 0.08, "middle", 600);
  });
  s += pill(1052, 27, 184, "GitHub  ↗", t, t.orange, t.onAccent, 0.6, 17);
  return svg(1280, 92, theme, s);
}

// ---------- hero ----------
function hero(theme) {
  const t = THEMES[theme]; let s = "";
  // decorative squares top-right / bottom-left
  [[1150, 36, t.sage], [1196, 36, t.orange], [1150, 82, t.purple]]
    .forEach(([x, y, c], i) => s += sq(x, y, 34, c, 0.3 + i * 0.12));
  s += pill(56, 48, 420, "AI · FULL-STACK · PAKISTAN", t, t.panel2, t.brown, 0.1, 14);
  s += txt(56, 168, "Muhammad", 76, t.ink, 0.25, "start", 800);
  s += txt(56, 248, "Ayan Ali", 76, t.purple, 0.4, "start", 800);
  s += `<rect class="rise" style="animation-delay:.55s" x="58" y="268" width="180" height="8" rx="4" fill="${t.orange}"/>`;
  s += txt(56, 318, "AI + full-stack builder — healthcare AI,", 24, t.brown, 0.65, "start", 600);
  s += txt(56, 352, "khata tools & web products.", 24, t.brown, 0.75, "start", 600);
  s += txt(56, 392, "Pakistan   ·   @Ayyano   ·   37 public repos", 18, t.muted, 0.85, "start", 600);
  s += pill(56, 416, 248, "View NeuroPulse  →", t, t.orange, t.onAccent, 0.95, 17);
  s += `<g class="rise" style="animation-delay:1.05s"><rect x="320" y="416" width="196" height="38" rx="19" fill="none" stroke="${t.sage}" stroke-width="2.5"/><text x="418" y="441" font-size="17" font-weight="700" fill="${t.ink}" text-anchor="middle">Live App  ↗</text></g>`;
  // browser-window mockup (right)
  const bx = 700, by = 64, bw = 500, bh = 330;
  s += `<g class="rise" style="animation-delay:.5s"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="18" fill="${t.panel}" stroke="${t.line}" stroke-width="2"/>`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="46" rx="18" fill="${t.panel2}"/><rect x="${bx}" y="${by + 28}" width="${bw}" height="18" fill="${t.panel2}"/>`;
  [t.orange, t.sage, t.purple].forEach((c, i) => s += `<circle cx="${bx + 30 + i * 30}" cy="${by + 23}" r="8" fill="${c}"/>`);
  s += `<rect x="${bx + 130}" y="${by + 11}" width="330" height="24" rx="12" fill="${t.bg}"/>`;
  s += `<text class="mono" x="${bx + 148}" y="${by + 28}" font-size="13" fill="${t.muted}">neuropulse · stress monitor</text>`;
  s += `<text x="${bx + 34}" y="${by + 96}" font-size="21" font-weight="800" fill="${t.ink}">NeuroPulse Advance System</text>`;
  s += `<text x="${bx + 34}" y="${by + 124}" font-size="15" fill="${t.muted}">Held-out participants · leakage-free</text>`;
  // waveform
  let pts = ""; const wy = by + 196;
  for (let i = 0; i <= 40; i++) { const x = bx + 34 + i * 10.8; const y = wy - Math.abs(Math.sin(i * 0.9)) * 44 - (i % 7 === 0 ? 18 : 0); pts += `${x.toFixed(0)},${y.toFixed(0)} `; }
  s += `<polyline class="wave" points="${pts.trim()}" fill="none" stroke="${t.sage}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += `<line x1="${bx + 34}" y1="${wy + 14}" x2="${bx + bw - 34}" y2="${wy + 14}" stroke="${t.line}" stroke-width="2"/>`;
  const kpis = [["64.07%", "held-out acc."], ["0.438", "F1 score"], ["0.630", "ROC-AUC"]];
  kpis.forEach(([v, l], i) => {
    const x = bx + 34 + i * 150;
    s += `<rect x="${x}" y="${by + 240}" width="134" height="66" rx="12" fill="${t.panel2}"/>`;
    s += `<text x="${x + 16}" y="${by + 272}" font-size="24" font-weight="800" fill="${t.purple}">${v}</text>`;
    s += `<text x="${x + 16}" y="${by + 294}" font-size="13" fill="${t.muted}">${l}</text>`;
  });
  s += `</g>`;
  s += `<g class="floaty"><rect x="664" y="392" width="220" height="52" rx="14" fill="${t.sage}"/><text x="774" y="425" font-size="16" font-weight="800" fill="${t.onAccent}" text-anchor="middle">honest numbers ✓</text></g>`;
  return svg(1280, 486, theme, s);
}

// ---------- about ----------
function about(theme) {
  const t = THEMES[theme]; let s = "";
  s += eyebrow(t, 56, 62, "01 · ABOUT");
  s += txt(56, 116, "From khata apps to healthcare AI.", 36, t.ink, 0.2, "start", 800);
  const lines = [
    "37 public repos: HTML/CSS beginnings, khata & budgeting",
    "tools for Pakistani shops, TypeScript web apps, WhatsApp",
    "automation — and now leakage-aware healthcare AI. My",
    "teacher gave us a published stress-monitoring paper; I",
    "audited it for leakage and proved the extension honestly."
  ];
  lines.forEach((l, i) => s += txt(56, 162 + i * 32, l, 20, t.brown, 0.3 + i * 0.1, "start", 500));
  // honest numbers strip — regimes kept separate
  const regimes = [
    ["92.10%", "personalised", "within-participant"],
    ["74.19%", "paper-style", "random row split"],
    ["64.07%", "leakage-free", "held-out people · F1 0.438"]
  ];
  regimes.forEach(([v, a, b], i) => {
    const x = 56 + i * 208;
    s += `<g class="rise" style="animation-delay:${0.7 + i * 0.15}s"><rect x="${x}" y="348" width="192" height="104" rx="14" fill="${t.panel}" stroke="${t.line}" stroke-width="2"/>`;
    s += `<rect x="${x}" y="348" width="192" height="8" rx="4" fill="${[t.sage, t.orange, t.purple][i]}"/>`;
    s += `<text x="${x + 18}" y="398" font-size="30" font-weight="800" fill="${t.ink}">${v}</text>`;
    s += `<text x="${x + 18}" y="422" font-size="14" font-weight="700" fill="${t.brown}">${a}</text>`;
    s += `<text x="${x + 18}" y="442" font-size="12.5" fill="${t.muted}">${b}</text></g>`;
  });
  // git-log timeline (right)
  const tx = 760;
  s += `<rect class="rise" style="animation-delay:.45s" x="${tx}" y="48" width="464" height="404" rx="16" fill="${t.panel}" stroke="${t.line}" stroke-width="2"/>`;
  s += txt(tx + 28, 94, "$ git log --oneline", 17, t.purple, 0.5, "start", 700, true);
  s += `<line x1="${tx + 42}" y1="122" x2="${tx + 42}" y2="412" stroke="${t.sage}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>`;
  cfg.about.forEach((a, i) => {
    const y = 148 + i * 76;
    s += `<circle class="pop" style="animation-delay:${0.6 + i * 0.2}s" cx="${tx + 42}" cy="${y - 6}" r="10" fill="${[t.orange, t.sage, t.purple, t.brown][i % 4]}"/>`;
    const words = a.message.split(" "); const wrapped = []; let cur = "";
    for (const w of words) { if ((cur + " " + w).trim().length > 34) { wrapped.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
    if (cur) wrapped.push(cur);
    wrapped.slice(0, 2).forEach((l, li) => s += txt(tx + 68, y + li * 22, l, 15.5, t.ink, 0.65 + i * 0.2, "start", 600));
    s += txt(tx + 436, y, a.date, 13, t.muted, 0.75 + i * 0.2, "end", 600, true);
  });
  return svg(1280, 486, theme, s);
}

// ---------- work ----------
function heading(theme) {
  const t = THEMES[theme]; let s = eyebrow(t, 56, 56, "02 · SELECTED WORK");
  s += txt(56, 104, "Proof, not claims.", 36, t.ink, 0.2, "start", 800);
  s += txt(360, 104, "Healthcare AI · Finance & Khata · Web & Automation", 17, t.muted, 0.3, "start", 600);
  [t.sage, t.orange, t.purple].forEach((c, i) => s += sq(1130 + i * 40, 62, 28, c, 0.3 + i * 0.12));
  return svg(1280, 132, theme, s);
}
function project(p, theme, idx) {
  const t = THEMES[theme]; let s = "";
  s += `<rect x="0" y="0" width="630" height="10" fill="${[t.sage, t.orange, t.purple, t.brown][idx % 4]}"/>`;
  s += txt(40, 66, `0${idx + 1}`, 16, t.orange, 0.15, "start", 800, true);
  if (p.category) s += txt(84, 66, p.category, 13, t.brown, 0.18, "start", 700, true, 2);
  s += txt(590, 66, "↗", 26, t.muted, 0.2, "end", 700);
  const name = p.name.length > 34 ? p.name.slice(0, 34) + "…" : p.name;
  const nameSize = name.length > 28 ? 22 : name.length > 24 ? 24 : 27;
  s += txt(40, 106, name, nameSize, t.purple, 0.25, "start", 800);
  const words = p.description.split(" "); let line = "", y = 144;
  for (const w of words) { if ((line + " " + w).length > 54) { s += txt(40, y, line, 16.5, t.brown, 0.35, "start", 500); y += 26; line = w; if (y > 222) break; } else line = (line + " " + w).trim(); }
  if (line && y <= 222) s += txt(40, y, line, 16.5, t.brown, 0.4, "start", 500);
  s += `<circle class="pop" cx="50" cy="248" r="9" fill="${t.sage}"/>` + txt(70, 255, p.language === "Jupyter Notebook" ? "Jupyter" : p.language, 16, t.muted, 0.55, "start", 600);
  let tx = 196;
  p.tags.slice(0, 3).forEach((tag, i) => {
    const w = tag.length * 9.5 + 34;
    if (tx + w > 600) return;
    s += `<g class="rise" style="animation-delay:${0.6 + i * 0.12}s"><rect x="${tx}" y="230" width="${w}" height="36" rx="18" fill="${t.panel2}"/><text x="${tx + w / 2}" y="253" font-size="14" font-weight="700" fill="${t.brown}" text-anchor="middle">${esc(tag)}</text></g>`;
    tx += w + 14;
  });
  return svg(630, 292, theme, s);
}

// ---------- stack ----------
function stack(theme) {
  const t = THEMES[theme]; let s = eyebrow(t, 56, 60, "03 · STACK");
  s += txt(56, 108, "Tools I build with", 34, t.ink, 0.2, "start", 800);
  cfg.stack.slice(0, 16).forEach((name, i) => {
    const x = 56 + (i % 8) * 148, y = 140 + Math.floor(i / 8) * 140;
    const c = [t.sage, t.orange, t.purple, t.brown][i % 4];
    s += `<g class="pop" style="animation-delay:${0.2 + i * 0.07}s"><rect x="${x}" y="${y}" width="132" height="124" rx="16" fill="${t.panel}" stroke="${t.line}" stroke-width="2"/>`;
    s += `<rect x="${x + 38}" y="${y + 20}" width="56" height="56" rx="14" fill="${c}"/>`;
    s += `<text x="${x + 66}" y="${y + 58}" font-size="26" font-weight="800" fill="${t.onAccent}" text-anchor="middle">${esc(name[0])}</text>`;
    s += `<text x="${x + 66}" y="${y + 104}" font-size="14.5" font-weight="700" fill="${t.ink}" text-anchor="middle">${esc(name)}</text></g>`;
  });
  return svg(1280, 436, theme, s);
}

// ---------- stats / languages / streak ----------
function stats(theme) {
  const t = THEMES[theme]; let s = eyebrow(t, 40, 56, "04 · GITHUB STATS") + sampleTag(t, 590, 56);
  const rows = [["Commits", data.commits], ["PRs", data.prs], ["Issues", data.issues], ["Stars", data.stars], ["Repos", data.repos]];
  const max = Math.log10(Math.max(...rows.map(r => r[1]), 1) + 1);
  rows.forEach(([lab, v], i) => {
    const blocks = Math.max(1, Math.round(Math.log10(v + 1) / max * 6)); const x = 48 + i * 112;
    for (let b = 0; b < blocks; b++) s += sq(x + 10, 292 - (b + 1) * 28, 44, t.sq[Math.min(4, 1 + Math.floor(b / 2))], 0.2 + i * 0.12 + b * 0.08);
    s += txt(x + 32, 262 - blocks * 28, String(v), 21, t.ink, 0.5 + i * 0.12, "middle", 800);
    s += txt(x + 32, 326, lab, 15, t.muted, 0.55 + i * 0.12, "middle", 600);
  });
  return svg(630, 356, theme, s);
}
function languages(theme) {
  const t = THEMES[theme]; let s = eyebrow(t, 40, 56, "LANGUAGES") + sampleTag(t, 590, 56);
  const total = Object.values(data.languages).reduce((a, b) => a + b, 0) || 1;
  const entries = Object.entries(data.languages).sort((a, b) => b[1] - a[1]).slice(0, 6);
  entries.forEach(([name, size], i) => {
    const pct = Math.round(size / total * 100); const y = 96 + i * 42;
    s += sq(44, y - 16, 18, t.sq[Math.max(1, 4 - i)], 0.25 + i * 0.1);
    s += txt(76, y, name === "Jupyter Notebook" ? "Jupyter" : name, 17, t.ink, 0.3 + i * 0.1, "start", 600);
    s += `<rect class="rise" style="animation-delay:${0.35 + i * 0.1}s" x="300" y="${y - 15}" width="220" height="16" rx="8" fill="${t.panel2}"/>`;
    s += `<rect class="rise" style="animation-delay:${0.4 + i * 0.1}s" x="300" y="${y - 15}" width="${Math.max(10, pct * 2.2)}" height="16" rx="8" fill="${t.sq[Math.max(1, 4 - i)]}"/>`;
    s += txt(590, y, pct + "%", 16, t.brown, 0.45 + i * 0.1, "end", 800);
  });
  return svg(630, 356, theme, s);
}
function streaks(days) {
  const today = new Date().toISOString().slice(0, 10);
  const past = days.filter(d => d.date <= today);
  let best = 0, cur = 0;
  past.forEach(d => { if (d.contributionCount > 0) { cur++; if (cur > best) best = cur; } else cur = 0; });
  let i = past.length - 1;
  if (i >= 0 && past[i].contributionCount === 0) i--;
  let current = 0; for (; i >= 0; i--) { if (past[i].contributionCount > 0) current++; else break; }
  return { best, current };
}
function streak(theme) {
  const t = THEMES[theme]; const st = streaks(data.days);
  let s = eyebrow(t, 56, 58, "CONTRIBUTION STREAK") + sampleTag(t, 1224, 58);
  data.days.forEach((d, i) => {
    const x = 56 + Math.floor(i / 7) * 17, y = 92 + (i % 7) * 19;
    const lvl = d.contributionCount === 0 ? 0 : Math.min(4, 1 + Math.floor(d.contributionCount / 3));
    s += sq(x, y, 13, t.sq[lvl], 0.1 + Math.floor(i / 7) * 0.02);
  });
  const bx = 1010;
  s += `<line x1="982" y1="84" x2="982" y2="336" stroke="${t.line}" stroke-width="2"/>`;
  s += txt(bx, 138, String(data.totalContributions), 46, t.ink, 0.5, "start", 800);
  s += txt(bx, 168, "total contributions", 15, t.muted, 0.55, "start", 600);
  s += txt(bx, 228, st.current + (st.current === 1 ? " day" : " days"), 32, t.orange, 0.7, "start", 800);
  s += txt(bx, 256, "current streak", 15, t.muted, 0.75, "start", 600);
  s += txt(bx, 314, st.best + (st.best === 1 ? " day" : " days"), 32, t.sage, 0.9, "start", 800);
  s += txt(bx, 342, "longest streak", 15, t.muted, 0.95, "start", 600);
  return svg(1280, 368, theme, s);
}

// ---------- contact links + footer ----------
function linkBtn(l, theme, idx) {
  const t = THEMES[theme]; let s = "";
  const c = [t.orange, t.sage, t.purple][idx % 3];
  s += `<rect x="0" y="0" width="12" height="104" fill="${c}"/>`;
  s += txt(40, 62, l.label, 21, t.ink, 0.25, "start", 800);
  s += txt(376, 64, "↗", 26, c, 0.35, "middle", 800);
  return svg(413, 104, theme, s);
}
function footer(theme) {
  const t = THEMES[theme]; let s = "";
  s += `<rect width="1280" height="176" rx="20" fill="${theme === "light" ? "#3B0A6B" : "#2A0749"}"/>`;
  [t.sage, t.orange].forEach((c, i) => s += sq(1136 + i * 44, 34, 32, c, 0.3 + i * 0.15));
  s += txt(56, 74, "Let's build AI that proves its numbers.", 32, "#FFF8EC", 0.2, "start", 800);
  s += txt(56, 116, "Muhammad Ayan Ali  ·  co-contributor Umar Nasir  ·  supervisor Prof. Didar Hussain", 16.5, "#E4D5F5", 0.4, "start", 600);
  s += txt(56, 148, `© ${new Date().getFullYear()} Ayyano · Pakistan · github.com/Ayyano`, 14, "#BFA8DE", 0.55, "start", 600, true);
  return svg(1280, 176, theme, s);
}

// ---------- write cards + README ----------
await mkdir(new URL("./cards", import.meta.url), { recursive: true });
const V = 12;
const pic = (name, alt, width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg?v=${V}"><img alt="${alt}" src="profile/cards/${name}-light.svg?v=${V}" width="${width}"></picture>`;
let md = "";
const full = [["nav", nav, "AYAN. — navigation: Home, About, Work, Stack, Stats, GitHub"],
              ["header", hero, "Muhammad Ayan Ali — AI + full-stack builder from Pakistan, 37 public repos: healthcare AI, khata/finance tools, web apps and automation. NeuroPulse Advance System: 64.07% held-out accuracy, F1 0.438, ROC-AUC 0.630 (leakage-free)."],
              ["about", about, "About: from khata apps to healthcare AI — 37 public repos across finance tools, TypeScript web apps, WhatsApp automation and leakage-aware research. Honest numbers kept separate: 92.10% personalised, 74.19% paper-style, 64.07% leakage-free held-out."],
              ["projects-heading", heading, "Selected work — proof, not claims"]];
for (const [name, fn, alt] of full) {
  for (const theme of ["light", "dark"]) await writeFile(new URL(`./cards/${name}-${theme}.svg`, import.meta.url), fn(theme));
  md += (name === "header"
    ? `<a href="https://github.com/Ayyano/neuropulse-stress-monitor">${pic(name, alt, "100%")}</a>`
    : pic(name, alt, "100%")) + "\n";
}
for (let i = 0; i < cfg.projects.length; i++) {
  for (const theme of ["light", "dark"]) await writeFile(new URL(`./cards/project-${i}-${theme}.svg`, import.meta.url), project(cfg.projects[i], theme, i));
  md += `<a href="${cfg.projects[i].link}">${pic("project-" + i, cfg.projects[i].name + " — " + cfg.projects[i].description, "49%")}</a>\n`;
}
for (const [name, fn, alt, width] of [
  ["stack", stack, "Stack: " + cfg.stack.join(", "), "100%"],
  ["stats", stats, "GitHub stats", "49%"],
  ["languages", languages, "Top languages", "49%"],
  ["streak", streak, "Contribution streak, last year", "100%"]
]) {
  for (const theme of ["light", "dark"]) await writeFile(new URL(`./cards/${name}-${theme}.svg`, import.meta.url), fn(theme));
  md += pic(name, alt, width) + "\n";
}
for (let i = 0; i < cfg.links.length; i++) {
  for (const theme of ["light", "dark"]) await writeFile(new URL(`./cards/link-${i}-${theme}.svg`, import.meta.url), linkBtn(cfg.links[i], theme, i));
  md += `<a href="${cfg.links[i].url}">${pic("link-" + i, cfg.links[i].label, "32%")}</a> `;
}
md += "\n";
for (const theme of ["light", "dark"]) await writeFile(new URL(`./cards/footer-${theme}.svg`, import.meta.url), footer(theme));
md += pic("footer", "Let's build AI that proves its numbers. Muhammad Ayan Ali, co-contributor Umar Nasir, supervisor Prof. Didar Hussain.", "100%") + "\n";
await writeFile(new URL("README.md", root), md);
await writeFile(new URL("preview.html", root), `<!doctype html><meta charset="utf-8"><title>Profile preview</title>
<body style="font-family:sans-serif;background:#888"><h2>Light</h2><div style="width:896px;background:#fff;padding:16px">${md.replaceAll("-dark.svg", "-light.svg")}</div>
<h2>Dark</h2><div style="width:896px;background:#0d1117;padding:16px">${md.replace(/-light\.svg/g, "-dark.svg")}</div></body>`);
console.log("Rendered website cards + README.md + preview.html", sample ? "(sample data)" : "(real data)");
