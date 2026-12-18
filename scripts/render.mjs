// Renders data/court.json into assets/court-day.svg and assets/court-night.svg,
// in the manner of a Daumier lithograph: sepia paper, crosshatched ink, red wax.
// No external fonts or images, so the SVGs work inside GitHub's <img>.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const court = JSON.parse(await readFile(new URL("data/court.json", root)));
const TZ = process.env.COURT_TZ || "Asia/Kolkata";

const W = 1280;
const H = 900;
const SERIF = "Georgia, 'Times New Roman', Times, serif";
const MONO = "'Courier New', Courier, monospace";

// ---------- helpers ----------
const esc = (s) =>
  String(s ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const bytesOf = (str) => [...createHash("sha256").update(str).digest()];
const shaBytes = (sha) => (/^[0-9a-f]{40}$/.test(sha) ? sha.match(/../g).map((h) => parseInt(h, 16)) : bytesOf(sha));
const fmt = (n) => n.toLocaleString("en-US");
const r1 = (n) => Math.round(n * 10) / 10;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

// ---------- the facts of the case ----------
const jury = court.commits.slice(0, 12);
const weekAgo = new Date(court.generatedAt).getTime() - 7 * 864e5;
const week = court.commits.filter((c) => new Date(c.date).getTime() > weekAgo && c.additions != null);
const added = week.reduce((s, c) => s + c.additions, 0);
const deleted = week.reduce((s, c) => s + c.deletions, 0);

const prs = court.prs;
const open = prs.filter((p) => p.state === "OPEN");
const merged = prs.filter((p) => p.state === "MERGED").sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
const struck = prs.filter((p) => p.state === "CLOSED");

const orgCount = new Map();
for (const p of prs) if (p.state !== "CLOSED") orgCount.set(p.org, (orgCount.get(p.org) || 0) + 1);
const benchOrgs = [...orgCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([o]) => o);

// Whoever last reviewed one of your PRs holds the gavel.
let gavel = null;
for (const p of prs) {
  for (const r of p.reviewers) if (!gavel || r.at > gavel.at) gavel = { ...r, org: p.org, repo: p.repo, number: p.number };
}
if (gavel && !benchOrgs.includes(gavel.org)) benchOrgs[benchOrgs.length - 1] = gavel.org;

const stage = (p) =>
  p.reviewDecision === "APPROVED"
    ? "Awaiting Assent"
    : p.reviewDecision === "CHANGES_REQUESTED"
      ? "Returned with Amendments"
      : "In Committee";

const last = court.commits[0];
const lastDate = last ? new Date(last.date) : new Date(court.generatedAt);
const clockParts = Object.fromEntries(
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false, day: "numeric", month: "short", year: "numeric" })
    .formatToParts(lastDate)
    .map((p) => [p.type, p.value]),
);
const hh = +clockParts.hour % 24;
const mm = +clockParts.minute;

// ---------- palettes ----------
const PALETTE = {
  day: {
    paper: "#ece0c4", paper2: "#dccaa2", wall: "#d8c59c", ink: "#2b2016", soft: "#6d5939",
    wax: "#a32a1e", gold: "#94701e", wig: "#f3ead6", glow: "#ffe2a0", stone: "#cdbb93",
  },
  night: {
    paper: "#1b1610", paper2: "#100d09", wall: "#211a12", ink: "#cdb88e", soft: "#6f5f43",
    wax: "#c84630", gold: "#e0ae4e", wig: "#3a3224", glow: "#ffb54d", stone: "#2a2218",
  },
};

function render(mode) {
  const P = PALETTE[mode];
  const night = mode === "night";
  const out = [];
  const add = (s) => out.push(s);

  // ---------- defs ----------
  const hatch = (id, angle, gap, w, color, op) =>
    `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><line x1="0" y1="0" x2="0" y2="${gap}" stroke="${color}" stroke-width="${w}" stroke-opacity="${op}"/></pattern>`;
  add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">In the Court of Open Source: ${esc(court.login)}</title>
<desc id="d">A courtroom drawn from live GitHub data: ${jury.length} jurors for the latest commits, ${open.length} pending bills, ${merged.length} statutes, ${court.followers.count} in the public gallery.</desc>
<defs>
${hatch("h1", 45, 5, 0.8, P.ink, 0.55)}
${hatch("h2", -45, 5, 0.8, P.ink, 0.55)}
${hatch("h3", 45, 3, 0.9, P.ink, 0.8)}
${hatch("h4", -45, 3, 0.9, P.ink, 0.8)}
${hatch("hv", 0, 7, 0.7, P.ink, 0.35)}
${hatch("hh", 90, 6, 0.6, P.ink, 0.3)}
${hatch("hw", 30, 9, 0.6, P.ink, 0.22)}
<pattern id="cross" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="url(#h1)"/><rect width="6" height="6" fill="url(#h2)"/></pattern>
<pattern id="dense" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="url(#h3)"/><rect width="3" height="3" fill="url(#h4)"/></pattern>
<filter id="grain" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 ${night ? 0.8 : 0.17}  0 0 0 0 ${night ? 0.7 : 0.12}  0 0 0 0 ${night ? 0.5 : 0.08}  0 0 0 ${night ? 0.09 : 0.16} 0"/>
</filter>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3"/>
  <feDisplacementMap in="SourceGraphic" scale="2.2"/>
</filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<radialGradient id="vignette" cx="50%" cy="45%" r="75%"><stop offset="55%" stop-color="${P.paper2}" stop-opacity="0"/><stop offset="100%" stop-color="${night ? "#000" : P.soft}" stop-opacity="${night ? 0.85 : 0.45}"/></radialGradient>
<radialGradient id="candle" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${P.glow}" stop-opacity="0.55"/><stop offset="45%" stop-color="${P.glow}" stop-opacity="0.16"/><stop offset="100%" stop-color="${P.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0%" stop-color="${P.glow}" stop-opacity="0.55"/><stop offset="100%" stop-color="${P.glow}" stop-opacity="0"/></linearGradient>
<clipPath id="tape"><rect x="196" y="590" width="1000" height="26"/></clipPath>
</defs>
<style>
  text { font-family: ${SERIF}; fill: ${P.ink}; }
  .mono { font-family: ${MONO}; }
  .caps { letter-spacing: 2px; }
  .ink { stroke: ${P.ink}; stroke-linecap: round; stroke-linejoin: round; }
  ${night ? `.flame { animation: flick 1.3s ease-in-out infinite alternate; }
  .flame.b { animation-duration: 0.9s; animation-delay: -0.4s; }
  .flame.c { animation-duration: 1.7s; animation-delay: -1s; }
  @keyframes flick { 0% { opacity: 1; } 35% { opacity: 0.72; } 60% { opacity: 0.95; } 100% { opacity: 0.6; } }
  .ghost { animation: haunt 6s ease-in-out infinite alternate; }
  @keyframes haunt { from { opacity: 0.16; } to { opacity: 0.32; } }
  .lit { animation: lamp 3s ease-in-out infinite alternate; }
  @keyframes lamp { from { opacity: 0.85; } to { opacity: 1; } }` : `.mote { animation: drift 9s linear infinite; }
  @keyframes drift { from { opacity: 0; } 30% { opacity: 0.8; } to { opacity: 0; } }`}
  .cursor { animation: blink 1s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0; } }
</style>`);

  // ---------- room ----------
  add(`<rect width="${W}" height="${H}" fill="${P.paper}"/>`);
  add(`<rect x="70" y="72" width="${W - 140}" height="510" fill="${P.wall}"/>`);
  add(`<rect x="70" y="72" width="${W - 140}" height="510" fill="url(#hv)"/>`);
  // wainscot panels
  for (let x = 90; x < W - 90; x += 110) {
    add(`<rect x="${x}" y="440" width="96" height="130" fill="none" class="ink" stroke-width="1" stroke-opacity="0.5"/>`);
    add(`<rect x="${x + 6}" y="446" width="84" height="118" fill="url(#hw)" class="ink" stroke-width="0.6" stroke-opacity="0.35"/>`);
  }
  // floor
  add(`<rect x="0" y="582" width="${W}" height="${H - 582}" fill="${P.paper2}"/>`);
  add(`<rect x="0" y="582" width="${W}" height="${H - 582}" fill="url(#hh)"/>`);

  // tall window behind the bench (day) or dark glass (night)
  add(`<g filter="url(#rough)">
  <path d="M560,250 L560,130 Q640,62 720,130 L720,250 Z" fill="${night ? "#0b0907" : P.glow}" fill-opacity="${night ? 1 : 0.55}" class="ink" stroke-width="2"/>
  <path d="M640,82 L640,250 M560,170 L720,170 M560,210 L720,210" class="ink" stroke-width="1.4" fill="none"/>
  ${night ? `<circle cx="690" cy="118" r="9" fill="${P.ink}" fill-opacity="0.5"/><circle cx="694" cy="115" r="8" fill="#0b0907"/>` : ""}
</g>`);
  if (!night) {
    add(`<path d="M560,250 L720,250 L860,580 L380,580 Z" fill="url(#beam)" opacity="0.45"/>`);
    for (let i = 0; i < 9; i++) {
      const b = bytesOf("mote" + i);
      add(`<circle class="mote" style="animation-delay:-${b[0] % 9}s" cx="${470 + (b[1] % 320)}" cy="${300 + (b[2] % 240)}" r="1.4" fill="${P.ink}" fill-opacity="0.5"/>`);
    }
  }

  // ---------- frieze ----------
  add(`<rect x="0" y="0" width="${W}" height="72" fill="${P.stone}"/>
<rect x="0" y="0" width="${W}" height="72" fill="url(#h2)" opacity="0.35"/>
<line x1="0" y1="10" x2="${W}" y2="10" class="ink" stroke-width="1"/><line x1="0" y1="62" x2="${W}" y2="62" class="ink" stroke-width="1"/>
<line x1="0" y1="72" x2="${W}" y2="72" class="ink" stroke-width="2.5"/>`);
  const latin = "PROGRAMMATA · PROPRIETARIA · INIURIA · SUNT";
  add(`<text x="${W / 2 + 1.2}" y="48.2" text-anchor="middle" font-size="25" letter-spacing="7" font-weight="bold" style="fill:${night ? "#000" : "#fff8e6"};fill-opacity:0.6">${latin}</text>
<text x="${W / 2}" y="47" text-anchor="middle" font-size="25" letter-spacing="7" font-weight="bold" style="fill:${P.soft}">${latin}</text>`);

  // columns
  for (const cx of [35, W - 35]) {
    add(`<g filter="url(#rough)"><rect x="${cx - 26}" y="72" width="52" height="510" fill="${P.stone}" class="ink" stroke-width="1.6"/>
${[0, 1, 2, 3].map((i) => `<line x1="${cx - 15 + i * 10}" y1="86" x2="${cx - 15 + i * 10}" y2="566" class="ink" stroke-width="0.9" stroke-opacity="0.6"/>`).join("")}
<rect x="${cx - 32}" y="72" width="64" height="14" fill="${P.stone}" class="ink" stroke-width="1.4"/><rect x="${cx - 32}" y="566" width="64" height="16" fill="${P.stone}" class="ink" stroke-width="1.4"/>
<rect x="${cx - 26}" y="86" width="12" height="480" fill="url(#h1)" opacity="0.8"/></g>`);
  }

  // ---------- clock ----------
  {
    const cx = 210, cy = 150, r = 44;
    const ha = ((hh % 12) + mm / 60) * 30, ma = mm * 6;
    const hand = (a, len, w) => `<line x1="${cx}" y1="${cy}" x2="${r1(cx + len * Math.sin((a * Math.PI) / 180))}" y2="${r1(cy - len * Math.cos((a * Math.PI) / 180))}" class="ink" stroke-width="${w}"/>`;
    add(`<g filter="url(#rough)"><circle cx="${cx}" cy="${cy}" r="${r + 8}" fill="${P.soft}" fill-opacity="0.35" class="ink" stroke-width="2"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="${night ? P.stone : P.wig}" class="ink" stroke-width="1.5"/>
${ROMAN.map((n, i) => {
  const a = ((i + 1) * 30 * Math.PI) / 180;
  return `<text x="${r1(cx + 34 * Math.sin(a))}" y="${r1(cy - 34 * Math.cos(a) + 3.5)}" font-size="9" text-anchor="middle">${n}</text>`;
}).join("")}
${hand(ha, 22, 3)}${hand(ma, 32, 1.8)}<circle cx="${cx}" cy="${cy}" r="3" fill="${P.wax}"/></g>
<text x="${cx}" y="${cy + 70}" text-anchor="middle" font-size="11" font-style="italic">stopped at the last push</text>
<text x="${cx}" y="${cy + 85}" text-anchor="middle" font-size="11" class="mono">${esc(clockParts.hour)}:${esc(clockParts.minute)} IST · ${esc(clockParts.day)} ${esc(clockParts.month)} ${esc(clockParts.year)}</text>`);
  }

  // ---------- figures ----------
  // A caricature drawn from a hash. Origin is the base of the neck; it faces left (-1) or right (1).
  function figure(b, { face = 1, aye = true, judge = false, robe = "url(#cross)", tint = null, gavelArm = false, hat = null, whisper = false, title = "" }) {
    const rx = 9 + (b[0] % 4), ry = 11 + (b[1] % 3);
    const hx = 0, hy = -ry - 6;
    const noseLen = 4 + (b[2] % 9);
    const noseDrop = 2 + (b[3] % 4);
    const lean = judge ? 0 : aye ? 7 * face : -6 * face;
    const g = [];
    if (title) g.push(`<title>${esc(title)}</title>`);
    // robe
    const sw = 16 + (b[6] % 5);
    const robeD = `M${-sw},-2 Q0,${-10 - (b[7] % 4)} ${sw},-2 L${sw + 8},60 L${-sw - 8},60 Z`;
    g.push(`<path d="${robeD}" fill="${P.paper}" class="ink" stroke-width="1.6"/>`);
    if (tint) g.push(`<path d="${robeD}" fill="${tint}" fill-opacity="${night ? 0.35 : 0.28}"/>`);
    g.push(`<path d="${robeD}" fill="${robe}"/>`);
    if (judge) g.push(`<path d="M-6,-4 L0,10 L6,-4" fill="${P.wig}" class="ink" stroke-width="1.2"/><path d="M-4,2 L-1,14 M4,2 L1,14" class="ink" stroke-width="1.4"/>`);
    else g.push(`<path d="M-5,-3 L0,6 L5,-3" fill="${P.paper}" class="ink" stroke-width="1"/>`);
    // arms
    if (gavelArm) {
      g.push(`<g><path d="M${face * 10},4 Q${face * 26},-6 ${face * 28},-26" fill="none" class="ink" stroke-width="7" stroke-opacity="0.9"/>
<g><animateTransform attributeName="transform" type="rotate" values="0 ${face * 28} -26;${face * 22} ${face * 28} -26;0 ${face * 28} -26" keyTimes="0;0.15;1" dur="2.4s" repeatCount="indefinite"/>
<line x1="${face * 28}" y1="-26" x2="${face * 30}" y2="-46" class="ink" stroke-width="2.4"/><rect x="${face * 30 - 9}" y="-54" width="18" height="10" rx="2" fill="${P.soft}" class="ink" stroke-width="1.6"/></g></g>`);
    } else if (judge) {
      // judges keep their hands folded on the bench
    } else if (aye) {
      g.push(`<path d="M${face * 12},6 Q${face * 24},-4 ${face * 22},-22" fill="none" class="ink" stroke-width="5"/><circle cx="${face * 22}" cy="-25" r="3.6" fill="${P.wig}" class="ink" stroke-width="1.2"/><line x1="${face * 22}" y1="-28" x2="${face * 22}" y2="-34" class="ink" stroke-width="1.6"/>`);
    } else {
      g.push(`<path d="M${-sw + 4},16 Q0,22 ${sw - 4},14" fill="none" class="ink" stroke-width="7" stroke-opacity="0.85"/><path d="M${-sw + 4},16 Q0,22 ${sw - 4},14" fill="none" stroke="${P.paper}" stroke-width="3"/>`);
    }
    // head
    const head = [];
    head.push(`<ellipse cx="${hx}" cy="${hy}" rx="${rx}" ry="${ry}" fill="${P.wig}" class="ink" stroke-width="1.6"/>`);
    head.push(`<path d="M${hx - face * rx * 0.2},${hy + 2} q${-face * 4},${ry * 0.6} ${-face * rx * 0.6},${ry * 0.6}" fill="none" class="ink" stroke-width="0.8" stroke-opacity="0.6"/>`);
    head.push(`<ellipse cx="${hx - face * rx * 0.25}" cy="${hy + 2}" rx="${rx * 0.55}" ry="${ry * 0.7}" fill="url(#h1)" opacity="0.55"/>`);
    // nose: Daumier is generous here
    const nx = hx + face * rx * 0.75;
    head.push(`<path d="M${nx},${hy - 4} Q${nx + face * noseLen},${hy + noseDrop - 1} ${nx + face * (noseLen - 2)},${hy + noseDrop + 3} Q${nx + face * 2},${hy + noseDrop + 4} ${nx - face},${hy + 3}" fill="${P.wig}" class="ink" stroke-width="1.4"/>`);
    head.push(`<circle cx="${hx + face * rx * 0.35}" cy="${hy - 3}" r="1.3" fill="${P.ink}"/>`);
    head.push(`<path d="M${hx + face * rx * 0.1},${hy - 7 - (b[8] % 3)} l${face * 6},${aye ? -1 : 2}" class="ink" stroke-width="1.5"/>`);
    const mouthY = hy + ry * 0.62;
    head.push(`<path d="M${hx + face * rx * 0.25},${mouthY} q${face * 3},${aye ? 2 : -2} ${face * 6},0" fill="none" class="ink" stroke-width="1.2"/>`);
    if (b[4] % 3 === 0) head.push(`<path d="M${hx - rx * 0.5},${hy + ry * 0.92} q${rx * 0.5},5 ${rx},0" fill="none" class="ink" stroke-width="1"/>`);
    if (judge) {
      // barrister's wig: crown and side rolls
      head.push(`<path d="M${hx - rx - 2},${hy - ry * 0.35} Q${hx - rx},${hy - ry - 5} ${hx},${hy - ry - 4} Q${hx + rx},${hy - ry - 5} ${hx + rx + 2},${hy - ry * 0.35} Q${hx},${hy - ry * 0.75} ${hx - rx - 2},${hy - ry * 0.35} Z" fill="${P.wig}" class="ink" stroke-width="1.4"/>`);
      for (let k = 0; k < 3; k++) {
        head.push(`<ellipse cx="${hx - face * (rx + 1)}" cy="${hy + 4 + k * 6}" rx="4" ry="3" fill="${P.wig}" class="ink" stroke-width="1.1"/>`);
      }
      head.push(`<path d="M${hx - rx},${hy - ry * 0.4} Q${hx},${hy - ry * 0.9} ${hx + rx},${hy - ry * 0.4}" fill="none" class="ink" stroke-width="0.8"/>`);
    } else if (hat === "top" || (!hat && b[5] % 4 === 0)) {
      head.push(`<rect x="${hx - rx * 0.8}" y="${hy - ry - 18}" width="${rx * 1.6}" height="16" fill="${P.ink}"/><rect x="${hx - rx - 4}" y="${hy - ry - 3}" width="${2 * rx + 8}" height="3" rx="1.5" fill="${P.ink}"/>`);
    } else if (b[5] % 4 === 1) {
      head.push(`<path d="M${hx - rx},${hy - 2} Q${hx - rx * 0.6},${hy - ry - 6} ${hx + face * rx * 0.2},${hy - ry - 1}" fill="none" class="ink" stroke-width="2.4"/>`);
    } else if (b[5] % 4 === 2) {
      for (let k = 0; k < 5; k++) head.push(`<circle cx="${hx - rx + k * (rx / 2)}" cy="${hy - ry + 1 + (k % 2) * 2}" r="3" fill="${P.soft}" class="ink" stroke-width="0.9"/>`);
    } else {
      head.push(`<path d="M${hx - 3},${hy - ry} q2,-6 5,-2 M${hx + 1},${hy - ry} q3,-5 5,0" fill="none" class="ink" stroke-width="1"/>`);
    }
    const anim = whisper
      ? `<animateTransform attributeName="transform" type="rotate" values="0 0 0;${face * 5} 0 0;0 0 0" dur="${3 + (b[9] % 4)}s" begin="-${b[10] % 5}s" repeatCount="indefinite"/>`
      : "";
    g.push(`<g>${anim}${head.join("")}</g>`);
    return `<g transform="rotate(${lean})">${g.join("")}</g>`;
  }

  // ---------- bench and judges ----------
  {
    const bx = 400, bw = 480, top = 292;
    const n = Math.max(benchOrgs.length, 1);
    const step = bw / n;
    const judges = [];
    benchOrgs.forEach((org, i) => {
      const x = r1(bx + step * (i + 0.5));
      const face = x < 640 ? 1 : -1;
      const holds = gavel && gavel.org === org;
      judges.push(`<g transform="translate(${x},${top - 12}) scale(1.7)">${figure(bytesOf("judge:" + org), { face, judge: true, robe: "url(#dense)", gavelArm: holds, title: holds ? `${org}, holding the gavel (${gavel.login})` : org })}</g>`);
    });
    add(`<g filter="url(#rough)" ${night ? 'class="ghost"' : ""}>${judges.join("")}</g>`);
    // the bench itself
    add(`<g filter="url(#rough)"><rect x="${bx - 20}" y="${top}" width="${bw + 40}" height="150" fill="${P.soft}" class="ink" stroke-width="2"/>
<rect x="${bx - 20}" y="${top}" width="${bw + 40}" height="150" fill="url(#cross)" opacity="0.7"/>
<rect x="${bx - 28}" y="${top - 10}" width="${bw + 56}" height="12" fill="${P.paper2}" class="ink" stroke-width="2"/></g>`);
    benchOrgs.forEach((org, i) => {
      const x = r1(bx + step * (i + 0.5));
      const pw = Math.min(step - 10, Math.max(54, org.length * 6.4 + 12));
      add(`<rect x="${r1(x - pw / 2)}" y="${top + 16}" width="${r1(pw)}" height="20" fill="${P.wig}" class="ink" stroke-width="1.2"/>
<text x="${x}" y="${top + 30}" text-anchor="middle" font-size="10.5" font-weight="bold">${esc(trunc(org, Math.floor(pw / 6.2)))}</text>`);
    });
    // crest
    add(`<g transform="translate(640,${top + 92})" filter="url(#rough)"><circle r="34" fill="${P.paper2}" class="ink" stroke-width="2"/><circle r="27" fill="none" class="ink" stroke-width="0.8"/>
<path d="M0,-18 L0,16 M-18,-10 L18,-10 M-18,-10 l-7,14 h14 z M18,-10 l-7,14 h14 z M-8,16 h16" fill="none" class="ink" stroke-width="1.6"/>
</g>`);
    if (gavel) {
      add(`<text x="640" y="${top + 54}" text-anchor="middle" font-size="11" font-style="italic" style="fill:${night ? P.ink : P.paper}">the gavel: ${esc(gavel.login)} (${esc(gavel.repo)}#${gavel.number})</text>`);
    }
  }

  // ---------- jury box ----------
  {
    const x0 = 92, y0 = 300, bw = 280;
    add(`<text x="${x0 + bw / 2}" y="${y0 + 18}" text-anchor="middle" font-size="13" class="caps" font-weight="bold">THE JURY</text>
<text x="${x0 + bw / 2}" y="${y0 + 32}" text-anchor="middle" font-size="10" font-style="italic">twelve good commits and true</text>`);
    const seat = (c, i, row) => {
      const b = shaBytes(c.sha);
      const x = x0 + 26 + (i % 6) * 46 + (row ? 0 : 20);
      const y = row ? 452 : 402;
      const aye = (c.additions ?? 1) >= (c.deletions ?? 0);
      const repoB = bytesOf(c.repo);
      const tint = `hsl(${repoB[0] * 1.41 | 0},${night ? 45 : 55}%,${night ? 55 : 42}%)`;
      return `<g transform="translate(${x},${y}) scale(0.9)" ${night ? 'class="ghost"' : ""} style="${night ? `animation-delay:-${b[11] % 6}s` : ""}">${figure(b, { face: 1, aye, tint, robe: b[12] % 2 ? "url(#h1)" : "url(#cross)", whisper: true, title: `${ROMAN[i]}: ${c.repo} ${c.sha.slice(0, 7)}: ${c.message}` })}</g>`;
    };
    // back row first (jurors VII..XII), then front row (I..VI) so the front overlaps
    add(`<g filter="url(#rough)"><rect x="${x0}" y="350" width="${bw}" height="90" fill="${P.soft}" fill-opacity="0.35" class="ink" stroke-width="1.2"/></g>`);
    add(jury.slice(6, 12).map((c, i) => seat(c, i + 6, 0)).join(""));
    add(`<g filter="url(#rough)"><rect x="${x0 - 6}" y="434" width="${bw + 12}" height="10" fill="${P.paper2}" class="ink" stroke-width="1.6"/></g>`);
    add(jury.slice(0, 6).map((c, i) => seat(c, i, 1)).join(""));
    add(`<g filter="url(#rough)"><rect x="${x0}" y="478" width="${bw}" height="96" fill="${P.soft}" class="ink" stroke-width="2"/><rect x="${x0}" y="478" width="${bw}" height="96" fill="url(#cross)" opacity="0.6"/><rect x="${x0 - 8}" y="472" width="${bw + 16}" height="10" fill="${P.paper2}" class="ink" stroke-width="2"/></g>`);
    // the jury roll on the rail: numeral, sha, aye/nay
    jury.forEach((c, i) => {
      const col = i % 6, row = Math.floor(i / 6);
      const x = x0 + 8 + col * 45.5, y = 494 + row * 38;
      const aye = (c.additions ?? 1) >= (c.deletions ?? 0);
      add(`<rect x="${x}" y="${y}" width="41" height="32" rx="2" fill="${P.wig}" class="ink" stroke-width="0.9"/>
<text x="${x + 20.5}" y="${y + 11}" text-anchor="middle" font-size="9" font-weight="bold">${ROMAN[i]} · ${aye ? "aye" : "nay"}</text>
<text x="${x + 20.5}" y="${y + 21}" text-anchor="middle" font-size="7.6" class="mono">${esc(c.sha.slice(0, 7))}</text>
<text x="${x + 20.5}" y="${y + 29}" text-anchor="middle" font-size="6.4" font-style="italic">${c.additions != null ? `+${c.additions} −${c.deletions}` : ""}</text>`);
    });
  }

  // ---------- clerk's table and the scales ----------
  {
    const px = 640, py = 440;
    const tot = added + deleted;
    const tilt = tot ? Math.max(-16, Math.min(16, ((deleted - added) / tot) * 16)) : 0;
    const L = 82;
    const rad = (tilt * Math.PI) / 180;
    const lx = px - L * Math.cos(rad), ly = py - L * Math.sin(rad);
    const rx_ = px + L * Math.cos(rad), ry_ = py + L * Math.sin(rad);
    const pan = (x, y, label, sub) => `<line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x - 22)}" y2="${r1(y + 40)}" class="ink" stroke-width="1"/><line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x + 22)}" y2="${r1(y + 40)}" class="ink" stroke-width="1"/>
<path d="M${r1(x - 28)},${r1(y + 40)} Q${r1(x)},${r1(y + 58)} ${r1(x + 28)},${r1(y + 40)} Z" fill="${P.gold}" fill-opacity="0.75" class="ink" stroke-width="1.4"/>
<text x="${r1(x)}" y="${r1(y + 72)}" text-anchor="middle" font-size="12" font-weight="bold" class="mono">${label}</text><text x="${r1(x)}" y="${r1(y + 84)}" text-anchor="middle" font-size="9" font-style="italic">${sub}</text>`;
    add(`<g filter="url(#rough)"><rect x="500" y="560" width="280" height="20" fill="${P.soft}" class="ink" stroke-width="1.6"/><rect x="500" y="560" width="280" height="20" fill="url(#h2)"/>
<path d="M${px - 22},560 L${px - 8},${py} L${px + 8},${py} L${px + 22},560 Z" fill="${P.gold}" fill-opacity="0.6" class="ink" stroke-width="1.4"/></g>
<g><animateTransform attributeName="transform" type="rotate" values="-1.2 ${px} ${py};1.2 ${px} ${py};-1.2 ${px} ${py}" dur="5s" repeatCount="indefinite"/>
<line x1="${r1(lx)}" y1="${r1(ly)}" x2="${r1(rx_)}" y2="${r1(ry_)}" class="ink" stroke-width="3.4"/>
${pan(lx, ly, `+${fmt(added)}`, "added")}${pan(rx_, ry_, `−${fmt(deleted)}`, "deleted")}</g>
<circle cx="${px}" cy="${py}" r="5" fill="${P.wax}" class="ink" stroke-width="1.2"/>
<text x="${px}" y="575" text-anchor="middle" font-size="10" font-style="italic" style="fill:${night ? P.ink : P.paper}">the week in the balance</text>`);
  }

  // ---------- docket board ----------
  {
    const x = 940, y = 96, w = 248, h = 300;
    add(`<g filter="url(#rough)"><rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="${h + 16}" fill="${P.soft}" class="ink" stroke-width="2"/><rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="${h + 16}" fill="url(#cross)" opacity="0.8"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${night ? "#2a2116" : P.wig}" class="ink" stroke-width="1.2"/></g>`);
    const lit = night ? `class="lit" filter="url(#glow)" style="fill:${P.glow}"` : "";
    const litFill = night ? P.glow : P.ink;
    add(`<text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" font-size="14" font-weight="bold" letter-spacing="3" ${lit}>DOCKET</text>
<text x="${x + w / 2}" y="${y + 36}" text-anchor="middle" font-size="9.5" font-style="italic" style="fill:${litFill}">pending bills before the courts</text>
<line x1="${x + 14}" y1="${y + 44}" x2="${x + w - 14}" y2="${y + 44}" stroke="${litFill}" stroke-width="0.8"/>`);
    let yy = y + 62;
    for (const p of open.slice(0, 5)) {
      add(`<text x="${x + 12}" y="${yy}" font-size="10.5" font-weight="bold" style="fill:${litFill}" ${night ? 'class="lit"' : ""}>Bill ${p.number} · ${esc(trunc(p.repo, 26))}</text>
<text x="${x + 12}" y="${yy + 13}" font-size="9.5" font-style="italic" style="fill:${night ? P.ink : P.wax}">${esc(stage(p))}</text>
<text x="${x + 12}" y="${yy + 25}" font-size="9" style="fill:${litFill}" opacity="0.85">${esc(trunc(p.title, 44))}</text>`);
      yy += 38;
    }
    if (open.length > 5) { add(`<text x="${x + 12}" y="${yy - 4}" font-size="9" font-style="italic" style="fill:${litFill}">and ${open.length - 5} more on the cause list</text>`); yy += 10; }
    if (struck.length) {
      yy = Math.max(yy + 4, y + h - 34);
      for (const p of struck.slice(0, 2)) {
        const t = `${p.repo}#${p.number}`;
        add(`<text x="${x + 12}" y="${yy}" font-size="9.5" class="mono" style="fill:${litFill}" opacity="0.6">${esc(trunc(t, 34))}</text>
<line x1="${x + 10}" y1="${yy - 3}" x2="${x + 14 + Math.min(t.length, 34) * 5.75}" y2="${yy - 4}" stroke="${P.wax}" stroke-width="2"/>`);
        yy += 14;
      }
      add(`<text x="${x + w - 10}" y="${y + h - 4}" text-anchor="end" font-size="8.5" font-style="italic" style="fill:${P.wax}">struck down</text>`);
    }
  }

  // ---------- statute shelf ----------
  {
    const x = 940, y = 426, w = 248;
    add(`<text x="${x + w / 2}" y="${y - 2}" text-anchor="middle" font-size="11" class="caps" font-weight="bold">STATUTES AT LARGE · ${merged.length}</text>`);
    const spines = merged.slice(0, 34).reverse();
    const perShelf = 18;
    for (let s = 0; s < Math.min(2, Math.ceil(spines.length / perShelf)); s++) {
      const sy = y + 74 + s * 82;
      add(`<rect x="${x - 6}" y="${sy}" width="${w + 12}" height="7" fill="${P.soft}" class="ink" stroke-width="1.4"/>`);
    }
    spines.forEach((p, i) => {
      const s = Math.floor(i / perShelf), k = i % perShelf;
      const b = bytesOf(p.repo + p.number);
      const sw = 13, sh = 52 + (b[0] % 14);
      const sx = x + 1 + k * 13.7, sy = y + 74 + s * 82 - sh;
      const leather = `hsl(${(bytesOf(p.org)[0] % 40) + (night ? 10 : 0)},${night ? 30 : 45}%,${night ? 22 : 28}%)`;
      add(`<g><title>${esc(`${p.repo}#${p.number}: ${p.title}`)}</title><rect x="${r1(sx)}" y="${sy}" width="${sw}" height="${sh}" fill="${leather}" class="ink" stroke-width="0.9"/>
<rect x="${r1(sx)}" y="${sy}" width="${sw}" height="${sh}" fill="url(#h1)" opacity="0.5"/>
<line x1="${r1(sx)}" y1="${sy + 6}" x2="${r1(sx + sw)}" y2="${sy + 6}" stroke="${P.gold}" stroke-width="1.2"/><line x1="${r1(sx)}" y1="${sy + sh - 6}" x2="${r1(sx + sw)}" y2="${sy + sh - 6}" stroke="${P.gold}" stroke-width="1.2"/>
<text transform="translate(${r1(sx + 9.3)},${sy + sh - 10}) rotate(-90)" font-size="7" style="fill:${P.gold}" font-weight="bold">${esc(trunc(`${p.name} ${p.number}`, Math.floor((sh - 18) / 4.3)))}</text></g>`);
    });
    if (merged.length > 34) add(`<text x="${x + w}" y="${y + 172}" text-anchor="end" font-size="9" font-style="italic">and ${merged.length - 34} older volumes in the cellar</text>`);
  }

  // ---------- stenograph tape ----------
  {
    const line = jury.map((c, i) => `${ROMAN[i]}. ${c.repo.split("/")[1]}@${c.sha.slice(0, 7)}: ${c.message}`).join("   ·   ") + "   ·   ";
    const cw = 7.2; // Courier at 12px
    const len = Math.round(line.length * cw);
    add(`<g filter="url(#rough)"><rect x="88" y="588" width="1110" height="30" fill="${P.wig}" class="ink" stroke-width="1.4"/>
<rect x="88" y="588" width="104" height="30" fill="${P.ink}"/></g>
<text x="140" y="607" text-anchor="middle" font-size="10.5" class="caps" font-weight="bold" style="fill:${P.paper}">STENOGRAPH</text>
<g clip-path="url(#tape)"><g><animateTransform attributeName="transform" type="translate" from="0 0" to="${-len} 0" dur="${Math.round(len / 45)}s" repeatCount="indefinite"/>
<text x="200" y="607" font-size="12" class="mono" xml:space="preserve" textLength="${len}" lengthAdjust="spacingAndGlyphs">${esc(line)}</text>
<text x="${200 + len}" y="607" font-size="12" class="mono" xml:space="preserve" textLength="${len}" lengthAdjust="spacingAndGlyphs">${esc(line)}</text></g></g>
<rect x="1186" y="594" width="7" height="18" fill="${P.ink}" class="cursor"/>`);
  }

  // ---------- exhibits ----------
  {
    const ex = court.exhibits || [];
    ex.slice(0, 3).forEach((e, i) => {
      const x = 96 + i * 150, y = 650;
      const letter = String.fromCharCode(65 + i);
      add(`<g transform="rotate(${-3 + i * 2} ${x + 60} ${y + 40})"><title>${esc(`Exhibit ${letter}: ${e.id}, ${e.severity}: ${e.summary}`)}</title><g filter="url(#rough)">
<path d="M${x},${y + 8} L${x + 128},${y + 4} L${x + 132},${y + 76} L${x + 4},${y + 80} Z" fill="${P.wig}" fill-opacity="${night ? 0.5 : 0.8}" class="ink" stroke-width="1.4"/>
<path d="M${x + 2},${y + 18} L${x + 129},${y + 14}" class="ink" stroke-width="2.2"/>
<path d="M${x},${y + 8} L${x + 128},${y + 4} L${x + 132},${y + 76} L${x + 4},${y + 80} Z" fill="url(#hw)"/></g>
<text x="${x + 10}" y="${y + 34}" font-size="10" font-weight="bold" class="caps">EXHIBIT ${letter}</text>
<text x="${x + 10}" y="${y + 48}" font-size="8.6" class="mono">${esc(e.id.slice(0, 14))}</text>
<text x="${x + 10}" y="${y + 61}" font-size="8.6" font-style="italic">${esc(trunc(e.repo, 22))}</text>
<g transform="translate(${x + 106},${y + 58})"><path d="M0,-17 C10,-17 17,-9 16,1 C17,10 9,17 0,16 C-10,17 -17,9 -16,0 C-17,-10 -9,-16 0,-17 Z" fill="${P.wax}" class="ink" stroke-width="1"/>
<circle r="10" fill="none" stroke="${night ? "#000" : "#fff"}" stroke-opacity="0.35" stroke-width="1"/><text y="3.4" text-anchor="middle" font-size="7.5" font-weight="bold" style="fill:#fff3e0">${esc(String(e.severity || "").toUpperCase().slice(0, 4))}</text></g></g>`);
    });
    add(`<text x="${96}" y="${752}" font-size="9.5" font-style="italic">sealed and entered into evidence</text>`);
  }

  // ---------- title cartouche ----------
  add(`<g filter="url(#rough)"><path d="M470,652 h340 l18,26 l-18,26 h-340 l-18,-26 Z" fill="${P.wig}" fill-opacity="${night ? 0.25 : 0.9}" class="ink" stroke-width="1.8"/></g>
<text x="640" y="676" text-anchor="middle" font-size="17" font-weight="bold" letter-spacing="3">IN THE COURT OF OPEN SOURCE</text>
<text x="640" y="694" text-anchor="middle" font-size="10.5" font-style="italic">counsel: ${esc(court.login)} · sitting of ${esc(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(court.generatedAt)))}</text>`);

  // ---------- counsel at the podium ----------
  {
    const x = 1110, y = 700;
    add(`<g transform="translate(${x},${y}) scale(1.25)" filter="url(#rough)">${figure(bytesOf("counsel:" + court.login), { face: -1, aye: true, robe: "url(#dense)", hat: "none", title: `counsel for the defence: ${court.login}` })}</g>
<g filter="url(#rough)"><path d="M1060,722 L1150,722 L1140,786 L1070,786 Z" fill="${P.soft}" class="ink" stroke-width="1.8"/><path d="M1060,722 L1150,722 L1140,786 L1070,786 Z" fill="url(#cross)" opacity="0.7"/>
<rect x="1052" y="714" width="106" height="10" fill="${P.paper2}" class="ink" stroke-width="1.6"/></g>
<text x="1105" y="748" text-anchor="middle" font-size="9" class="caps" style="fill:${night ? P.ink : P.paper}">COUNSEL</text>
<text x="1105" y="764" text-anchor="middle" font-size="10" font-weight="bold" style="fill:${night ? P.ink : P.paper}">${esc(court.login)}</text>`);
  }

  // ---------- candles (night) ----------
  if (night) {
    const candles = [[392, 282, ""], [888, 282, "b"], [530, 560, "c"], [1176, 96, "b"], [760, 560, ""]];
    for (const [cx, cy, k] of candles) {
      add(`<circle cx="${cx}" cy="${cy - 16}" r="70" fill="url(#candle)" class="flame ${k}"/>
<rect x="${cx - 4}" y="${cy - 14}" width="8" height="16" fill="#e8dcc0" class="ink" stroke-width="0.8"/>
<ellipse cx="${cx}" cy="${cy - 20}" rx="3.2" ry="6.5" fill="${P.glow}" class="flame ${k}" filter="url(#glow)"/>`);
    }
  }

  // ---------- public gallery ----------
  {
    const gy = 800;
    add(`<rect x="0" y="${gy - 10}" width="${W}" height="${H - gy + 10}" fill="${P.paper2}"/>
<rect x="0" y="${gy - 10}" width="${W}" height="8" fill="${P.soft}" class="ink" stroke-width="1.5"/>`);
    for (let x = 14; x < W; x += 26) add(`<path d="M${x},${gy - 2} q-6,14 0,26 q6,12 0,22" fill="none" class="ink" stroke-width="1.2" stroke-opacity="0.6"/>`);
    const n = court.followers.count;
    const SIL = night ? "#050403" : P.ink, RIM = night ? P.soft : "none";
    const shown = Math.min(n, 60);
    const spacing = Math.min(110, (W - 120) / Math.max(shown, 1));
    const start = W / 2 - (spacing * (shown - 1)) / 2;
    for (let i = 0; i < shown; i++) {
      const b = bytesOf("follower:" + (court.followers.logins[i] || i));
      const x = r1(start + i * spacing + ((b[0] % 9) - 4));
      const s = 0.85 + (b[1] % 30) / 100;
      const y = H + 6;
      const hatOn = b[2] % 3 === 0;
      add(`<g transform="translate(${x},${y}) scale(${s})" opacity="${night ? 0.9 : 1}"><path d="M-34,0 Q-32,-34 0,-38 Q32,-34 34,0 Z" fill="${SIL}" stroke="${RIM}"/>
<ellipse cx="0" cy="-54" rx="${14 + (b[3] % 4)}" ry="17" fill="${SIL}" stroke="${RIM}"/>
${hatOn ? `<rect x="-12" y="-92" width="24" height="26" fill="${SIL}"/><rect x="-20" y="-68" width="40" height="5" rx="2" fill="${SIL}"/>` : ""}
${b[4] % 4 === 1 ? `<ellipse cx="${b[5] % 2 ? 13 : -13}" cy="-54" rx="3" ry="5" fill="${SIL}"/>` : ""}</g>`);
    }
    add(`<text x="${W - 18}" y="${gy + 22}" text-anchor="end" font-size="11" class="caps" font-weight="bold">PUBLIC GALLERY · ${n}</text>`);
  }

  // ---------- paper, vignette, border ----------
  add(`<rect width="${W}" height="${H}" fill="url(#vignette)" pointer-events="none"/>
<rect width="${W}" height="${H}" filter="url(#grain)" pointer-events="none"/>
<rect x="4" y="4" width="${W - 8}" height="${H - 8}" fill="none" class="ink" stroke-width="3"/>
<text x="${W - 14}" y="${H - 10}" text-anchor="end" font-size="8.5" font-style="italic" opacity="0.7" style="fill:${P.paper}">drawn from live GitHub data · ${esc(court.generatedAt.slice(0, 16).replace("T", " "))} UTC</text>
</svg>`);
  return out.join("\n");
}

await writeFile(new URL("assets/court-day.svg", root), render("day"));
await writeFile(new URL("assets/court-night.svg", root), render("night"));

// ---------- the law report, between markers in README.md ----------
const year = (d) => new Date(d).getUTCFullYear();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const mdEsc = (s) => String(s).replace(/([\\`*_[\]<>|])/g, "\\$1");
let holdings = {};
try {
  holdings = JSON.parse(await readFile(new URL("data/holdings.json", root)));
} catch {}

const report = [];
report.push(`#### Cause list`);
report.push("");
if (open.length) {
  report.push(`| Bill | Court | Stage |`);
  report.push(`|---|---|---|`);
  for (const p of open) report.push(`| [No. ${p.number}](${p.url}): ${mdEsc(p.title)} | ${mdEsc(p.repo)} | ${stage(p)} |`);
} else report.push(`*No bills pending. The court is quiet.*`);
report.push("");
report.push(`#### Reported judgments`);
report.push("");
for (const p of merged) {
  const held = holdings[`${p.repo}#${p.number}`];
  report.push(`- *In re ${mdEsc(cap(p.name))}*, [No. ${p.number}](${p.url}) (${year(p.mergedAt)}). ${held ? `*Held:* ${held}` : `*Ordered:* ${mdEsc(p.title.replace(/\.$/, ""))}.`}`);
}
if (struck.length) {
  report.push("");
  report.push(`<details><summary>Struck down (${struck.length})</summary>\n`);
  for (const p of struck) report.push(`- ~~[${mdEsc(p.repo)}#${p.number}](${p.url}): ${mdEsc(p.title)}~~`);
  report.push(`\n</details>`);
}
report.push("");
report.push(`#### Statute book`);
report.push("");
for (const r of court.pinned) {
  const longTitle = (r.description || "").trim().split(/(?<=\.)\s/)[0].replace(/\s*\.$/, "").trim();
  report.push(`- **[The ${mdEsc(r.name)} Act, ${year(r.createdAt)}](${r.url}).**${longTitle ? ` ${mdEsc(longTitle)}.` : ""}`);
}
if ((court.exhibits || []).length) {
  report.push("");
  report.push(`#### Exhibits`);
  report.push("");
  court.exhibits.forEach((e, i) => {
    report.push(`- **Exhibit ${String.fromCharCode(65 + i)}**, [${e.id}](${e.url}) (${e.severity}): ${mdEsc(e.summary)}${e.fix ? `. Fixed in [${e.fix.label}](${e.fix.url})` : ""}.`);
  });
}

const readmeUrl = new URL("README.md", root);
const readme = await readFile(readmeUrl, "utf8");
const START = "<!-- COURT:START -->", END = "<!-- COURT:END -->";
const a = readme.indexOf(START), b = readme.indexOf(END);
if (a < 0 || b < a) throw new Error("README.md is missing the COURT markers");
await writeFile(readmeUrl, readme.slice(0, a + START.length) + "\n" + report.join("\n") + "\n" + readme.slice(b));
console.log(`rendered: ${jury.length} jurors, ${benchOrgs.length} judges, ${open.length} bills, ${merged.length} statutes, +${added}/-${deleted} this week`);
