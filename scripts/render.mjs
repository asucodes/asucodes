// Draws assets/upstream-light.svg and assets/upstream-dark.svg from data/upstream.json
// and rewrites the README section between the UPSTREAM markers.
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const load = async (p, fallback) => {
  try {
    return JSON.parse(await readFile(new URL(p, root)));
  } catch {
    return fallback;
  }
};
const data = await load("data/upstream.json");
const config = await load("data/config.json", {});
const titles = await load("data/titles.json", {});
const advisories = data.advisories || [];

const WEEKS = config.weeks || 16;
const hide = new Set((config.hide || []).map((s) => s.toLowerCase()));
const now = new Date(data.generatedAt);
const start = new Date(now.getTime() - WEEKS * 7 * 864e5);

const prs = data.prs
  .filter((p) => !hide.has(p.repo.toLowerCase()))
  .map((p) => ({ ...p, when: new Date(p.state === "MERGED" ? p.mergedAt : p.state === "CLOSED" ? p.closedAt : p.createdAt) }));

const esc = (s) =>
  String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (n) => Math.round(n * 10) / 10;

// ---------- chart ----------
const THEME = {
  light: { text: "#1f2328", muted: "#59636e", rule: "#d1d9e0", faint: "#eff2f5", critical: "#cf222e", ring: "#ffffff" },
  dark: { text: "#f0f6fc", muted: "#9198a1", rule: "#3d444d", faint: "#21262d", critical: "#f85149", ring: "#0d1117" },
};
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";

const W = 880, PAD = 24, LABEL = 210, X0 = PAD + LABEL, X1 = W - PAD - 8;
const LANE = 30, TOP = 78;

const inWindow = prs.filter((p) => p.state === "OPEN" || p.when >= start);
const lanes = new Map();
for (const p of inWindow) {
  if (!lanes.has(p.repo)) lanes.set(p.repo, []);
  lanes.get(p.repo).push(p);
}
for (const a of advisories) if (!lanes.has(a.repo)) lanes.set(a.repo, []);
const laneList = [...lanes.entries()]
  .map(([repo, list]) => ({ repo, list: list.sort((a, b) => a.when - b.when), latest: Math.max(0, ...list.map((p) => +p.when)) }))
  .sort((a, b) => b.latest - a.latest)
  .slice(0, 10);

const x = (d) => r1(X0 + ((Math.max(+d, +start) - +start) / (+now - +start)) * (X1 - X0));
const H = TOP + laneList.length * LANE + 64;

const merged = inWindow.filter((p) => p.state === "MERGED").length;
const open = inWindow.filter((p) => p.state === "OPEN").length;
const projects = new Set(inWindow.map((p) => p.repo)).size;

function render(mode) {
  const T = THEME[mode];
  const o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">Upstream pull requests, last ${WEEKS} weeks</title>
<desc id="d">${merged} merged and ${open} in review across ${projects} projects. Full list below the image.</desc>
<style>text{font-family:${FONT};fill:${T.text}}.m{fill:${T.muted}}.mono{font-family:${MONO}}</style>`);

  // header
  o.push(`<text x="${PAD}" y="30" font-size="15" font-weight="600">Upstream work</text>
<text x="${PAD}" y="50" font-size="12" class="m">Pull requests to other people's projects, last ${WEEKS} weeks</text>
<text x="${W - PAD}" y="30" font-size="13" text-anchor="end"><tspan font-weight="600">${merged}</tspan><tspan class="m"> merged · </tspan><tspan font-weight="600">${open}</tspan><tspan class="m"> in review · </tspan><tspan font-weight="600">${projects}</tspan><tspan class="m"> projects</tspan></text>`);

  // month grid
  const axisY = TOP + laneList.length * LANE + 6;
  // a tick every other Monday, counted back from this week
  const m = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)));
  const ticks = [];
  for (; m > start; m.setUTCDate(m.getUTCDate() - 14)) ticks.push(new Date(m));
  for (const t of ticks) {
    const gx = x(t);
    if (X1 - gx < 70) continue;
    o.push(`<line x1="${gx}" y1="${TOP - 10}" x2="${gx}" y2="${axisY}" stroke="${T.faint}" stroke-width="1"/>
<text x="${gx}" y="${axisY + 16}" font-size="11" text-anchor="middle" class="m">${t.toLocaleString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</text>`);
  }
  o.push(`<line x1="${X1}" y1="${TOP - 10}" x2="${X1}" y2="${axisY}" stroke="${T.rule}" stroke-width="1" stroke-dasharray="2 3"/>
<text x="${X1}" y="${axisY + 16}" font-size="11" text-anchor="end" class="m">today</text>`);

  // lanes
  laneList.forEach((lane, i) => {
    const cy = TOP + i * LANE + LANE / 2 - 4;
    const [org, name] = lane.repo.split("/");
    o.push(`<text x="${PAD}" y="${cy + 4}" font-size="12.5"><tspan class="m">${esc(org)}/</tspan>${esc(name)}</text>
<line x1="${X0}" y1="${cy}" x2="${X1}" y2="${cy}" stroke="${T.rule}" stroke-width="1"/>`);
    // dodge marks that would overlap on the same day
    const pos = [];
    for (const p of lane.list) pos.push(Math.max(x(p.when), (pos.at(-1) ?? -Infinity) + 12));
    for (let k = pos.length - 1; k >= 0; k--) pos[k] = Math.min(pos[k], k === pos.length - 1 ? X1 : pos[k + 1] - 12);
    for (const [k, p] of lane.list.entries()) {
      const px = pos[k];
      const label = `${p.repo}#${p.number}: ${titles[`${p.repo}#${p.number}`] || p.title}`;
      if (p.state === "MERGED") o.push(`<circle cx="${px}" cy="${cy}" r="5" fill="${T.text}" stroke="${T.ring}" stroke-width="2"><title>${esc(label)} (merged)</title></circle>`);
      else if (p.state === "OPEN") o.push(`<circle cx="${px}" cy="${cy}" r="4.5" fill="${T.ring}" stroke="${T.text}" stroke-width="2"><title>${esc(label)} (in review)</title></circle>`);
      else o.push(`<path d="M${px - 4},${cy - 4}l8,8m0,-8l-8,8" stroke="${T.muted}" stroke-width="1.8" stroke-linecap="round"><title>${esc(label)} (closed)</title></path>`);
    }
    for (const a of advisories.filter((a) => a.repo === lane.repo)) {
      const ax = x(new Date(a.published));
      o.push(`<path d="M${ax},${cy - 15}l6,6l-6,6l-6,-6z" fill="${T.critical}" stroke="${T.ring}" stroke-width="1.5"><title>${esc(a.id)}</title></path>
<text x="${ax - 10}" y="${cy - 5}" font-size="11" text-anchor="end" style="fill:${T.critical}" font-weight="600">${esc(a.id.slice(0, 9))} · ${esc(a.severity)}${a.cvss ? ` ${a.cvss}` : ""}</text>`);
    }
  });

  // legend
  const ly = axisY + 40;
  o.push(`<g font-size="11.5">
<circle cx="${PAD + 5}" cy="${ly - 4}" r="5" fill="${T.text}"/><text x="${PAD + 16}" y="${ly}" class="m">merged</text>
<circle cx="${PAD + 85}" cy="${ly - 4}" r="4.5" fill="${T.ring}" stroke="${T.text}" stroke-width="2"/><text x="${PAD + 96}" y="${ly}" class="m">in review</text>
<path d="M${PAD + 175},${ly - 10}l6,6l-6,6l-6,-6z" fill="${T.critical}"/><text x="${PAD + 186}" y="${ly}" class="m">security advisory</text>
<text x="${W - PAD}" y="${ly}" text-anchor="end" class="m">updated ${esc(data.generatedAt.slice(0, 10))}</text></g>
</svg>`);
  return o.join("\n");
}

await writeFile(new URL("assets/upstream-light.svg", root), render("light"));
await writeFile(new URL("assets/upstream-dark.svg", root), render("dark"));

// ---------- README section ----------
const all = data.prs.filter((p) => !hide.has(p.repo.toLowerCase()));
const line = (p) => `- [${p.repo}#${p.number}](${p.url}): ${titles[`${p.repo}#${p.number}`] || p.title.replace(/`/g, "\\`")}`;
const sec = [];
sec.push(`### security advisories`, "");
for (const a of advisories) {
  const fix = a.fix ? `, fixed in [${a.fix}](https://github.com/${a.fix.replace("#", "/pull/")})` : "";
  sec.push(`- [${a.id}](${a.url}): ${a.summary} (${a.severity}${a.cvss ? `, CVSS ${a.cvss}` : ""}${fix})`);
}
sec.push("", "---", "", "### pull requests", "");
sec.push(`<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/upstream-dark.svg">
  <img src="assets/upstream-light.svg" width="100%" alt="Timeline of my upstream pull requests over the last ${WEEKS} weeks: ${merged} merged, ${open} in review across ${projects} projects">
</picture>`, "");
const inReview = all.filter((p) => p.state === "OPEN");
const done = all.filter((p) => p.state === "MERGED").sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
sec.push(`<details>\n<summary>merged (${done.length})</summary>\n`, ...done.map(line), `\n</details>\n`);
sec.push(`<details>\n<summary>in review (${inReview.length})</summary>\n`, ...inReview.map(line), `\n</details>`);

const readmeUrl = new URL("README.md", root);
const readme = await readFile(readmeUrl, "utf8");
const S = "<!-- UPSTREAM:START -->", E = "<!-- UPSTREAM:END -->";
const a = readme.indexOf(S), b = readme.indexOf(E);
if (a < 0 || b < a) throw new Error("README.md is missing the UPSTREAM markers");
await writeFile(readmeUrl, readme.slice(0, a + S.length) + "\n" + sec.join("\n") + "\n" + readme.slice(b));
console.log(`${merged} merged, ${open} in review, ${projects} projects, ${laneList.length} lanes`);
