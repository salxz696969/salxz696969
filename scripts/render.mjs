// Draws the README's cards (assets/*.svg) in the portfolio's look: its
// colours, Quicksand and DM Mono, dark and light variants.
//
//   node scripts/render.mjs [path to the portfolio checkout]
//
// Brand logos come from the portfolio's simple-icons and UI icons from its
// lucide-react, so nothing is installed here.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import zlib from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const portfolio =
  process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(root, "..", "portfolio", "Portfolio");
const modules = join(portfolio, "node_modules");

const si = await import(pathToFileURL(join(modules, "simple-icons", "index.mjs")).href);

/** A Lucide icon's shapes, read from lucide-react's data without loading React. */
function lucide(name) {
  const src = readFileSync(join(modules, "lucide-react", "dist", "esm", "icons", `${name}.mjs`), "utf8");
  const data = src.match(/const __iconData = (\{[\s\S]*?\n\});/)[1];
  const shapes = Function(`return ${data}`)().node;
  return shapes
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([k]) => k !== "key")
        .map(([k, v]) => `${k}="${v}"`)
        .join(" ");
      return `<${tag} ${a}/>`;
    })
    .join("");
}

// ---- Tokens (src/styles/globals.css, Azure accent) ----

const THEMES = {
  dark: {
    bg: "#0b0f10",
    panel: "rgb(0 15 46 / 0.55)",
    sunk: "#06152e",
    text: "#e0ebf1",
    muted: "#9eb2bc",
    muted2: "#69818e",
    accent: "#52c2ff",
    accentDim: "#1ca8fa",
    button: "#0a74d1",
    fill: "#1f2124",
    line: "rgb(130 150 155 / 0.2)",
    lineStrong: "rgb(82 194 255 / 0.38)",
    term: "rgb(74 222 128)",
    shell: "#eef4ff",
    mark: "#ffffff",
  },
  light: {
    bg: "#dff2fc",
    panel: "#ffffff",
    sunk: "#06152e",
    text: "#112029",
    muted: "#475d6b",
    muted2: "#5a6d79",
    accent: "#0a6fc4",
    accentDim: "#075aa3",
    button: "#0a74d1",
    fill: "#ffffff",
    line: "rgb(15 30 40 / 0.12)",
    lineStrong: "rgb(10 111 196 / 0.38)",
    term: "rgb(21 128 61)",
    shell: "#eef4ff",
    mark: "#0b1216",
  },
};

// ---- Fonts, embedded so the cards look the same everywhere ----

const font = (file) => readFileSync(join(root, "fonts", file)).toString("base64");
const FONTS = {
  sans: `@font-face{font-family:Quicksand;font-weight:300 700;src:url(data:font/woff2;base64,${font("Quicksand.woff2")}) format("woff2")}`,
  mono:
    `@font-face{font-family:"DM Mono";font-weight:400;src:url(data:font/woff2;base64,${font("DMMono-Regular.woff2")}) format("woff2")}` +
    `@font-face{font-family:"DM Mono";font-weight:500;src:url(data:font/woff2;base64,${font("DMMono-Medium.woff2")}) format("woff2")}`,
};
const SANS = `Quicksand, "Segoe UI", system-ui, sans-serif`;
const MONO = `"DM Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg({ w, h, label, fonts, body }) {
  const css = fonts.map((f) => FONTS[f]).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">` +
    `<title>${esc(label)}</title><style>${css}.s{font-family:${SANS}}.m{font-family:${MONO}}</style>` +
    body +
    `</svg>\n`
  );
}

const out = (name, content) => {
  const file = join(root, "assets", name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

// ---- Brand logos (as the portfolio's lib/icons.ts) ----

const LIGHT_MARKS = new Set(["angular", "express", "github", "json", "modelcontextprotocol", "nextdotjs", "opencode", "prisma"]);
const CODEX = "M3.6 6.3 5 4.9l6.1 6.1L5 17.1l-1.4-1.4 4.7-4.7zM11.5 16.5h9v2h-9z";

function logo(slug, t) {
  if (slug === "codex") return { path: CODEX, color: t.mark };
  const key = "si" + slug[0].toUpperCase() + slug.slice(1);
  const icon = si[key];
  if (!icon) throw new Error(`No simple-icons logo "${slug}"`);
  if (LIGHT_MARKS.has(slug)) return { path: icon.path, color: t.mark };
  // A logo too dark for the dark panels (SQLite's navy) takes the white mark.
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(icon.hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { path: icon.path, color: t === THEMES.dark && lum < 0.2 ? t.mark : `#${icon.hex}` };
}

// ---- Hero: the first screen, with the robot ----

function hero(t, mode) {
  const W = 880;
  const H = 340;
  const label = "Hi, I'm Sao Visal. Software Developer, AI Developer Intern at CamCyber, Phnom Penh, Cambodia.";
  // The robot: shell, screen and two eyes that blink.
  const cx = 700;
  const headY = 118;
  const eye = (x) =>
    `<rect x="${x - 11}" y="${headY + 46}" width="22" height="42" rx="11" fill="${t.accent}">` +
    `<animate attributeName="height" values="42;42;4;42;42" keyTimes="0;0.9;0.94;0.98;1" dur="4.5s" repeatCount="indefinite"/>` +
    `<animate attributeName="y" values="${headY + 46};${headY + 46};${headY + 65};${headY + 46};${headY + 46}" keyTimes="0;0.9;0.94;0.98;1" dur="4.5s" repeatCount="indefinite"/>` +
    `</rect>`;
  const shellStroke = mode === "light" ? ` stroke="rgb(15 30 40 / 0.14)" stroke-width="1.5"` : "";
  const robot =
    `<g>` +
    `<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="3.6s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>` +
    `<line x1="${cx}" y1="${headY - 34}" x2="${cx}" y2="${headY}" stroke="${mode === "light" ? "#c9d6e6" : t.shell}" stroke-width="5" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${headY - 40}" r="9" fill="${t.accent}"/>` +
    `<rect x="${cx - 128}" y="${headY + 52}" width="16" height="40" rx="8" fill="${t.accentDim}"/>` +
    `<rect x="${cx + 112}" y="${headY + 52}" width="16" height="40" rx="8" fill="${t.accentDim}"/>` +
    `<rect x="${cx - 114}" y="${headY}" width="228" height="148" rx="48" fill="${t.shell}"${shellStroke}/>` +
    `<rect x="${cx - 96}" y="${headY + 16}" width="192" height="116" rx="34" fill="${t.sunk}"/>` +
    eye(cx - 30) +
    eye(cx + 30) +
    `</g>`;
  // Its speech bubble: a pill in --button beside the antenna.
  const bubble =
    `<g><rect x="${cx - 236}" y="${headY - 62}" width="186" height="40" rx="20" fill="${t.button}"/>` +
    `<text class="s" x="${cx - 143}" y="${headY - 36.5}" text-anchor="middle" font-size="16" font-weight="600" fill="#ffffff">Hi! I'm Visal</text></g>`;
  const body =
    `<defs><radialGradient id="g" cx="${cx}" cy="${headY + 74}" r="230" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${t.accent}" stop-opacity="${mode === "light" ? 0.18 : 0.14}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="24" fill="${t.bg}" stroke="${t.line}"/>` +
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24" fill="url(#g)"/>` +
    `<text class="m" x="44" y="58" font-size="17" font-weight="500" fill="${t.text}">~/sao-visal<tspan fill="${t.accent}">_<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite"/></tspan></text>` +
    `<text class="s" x="42" y="140" font-size="54" font-weight="700" letter-spacing="-1.4" fill="${t.text}">Hi, I'm</text>` +
    `<text class="s" x="42" y="202" font-size="54" font-weight="700" letter-spacing="-1.4" fill="${t.accent}">Sao Visal.</text>` +
    `<text class="s" x="44" y="246" font-size="28" font-weight="300" letter-spacing="-0.4" fill="${t.muted}">Software Developer</text>` +
    `<text class="m" x="44" y="300" font-size="14" fill="${t.muted2}">AI Developer Intern @ CamCyber  ·  Phnom Penh, Cambodia</text>` +
    bubble +
    robot;
  return svg({ w: W, h: H, label, fonts: ["sans", "mono"], body });
}

// ---- Section titles (ui/SectionTitle.tsx): number label after an accent bar, over the title ----

function title(n, text, t) {
  const num = `${String(n).padStart(2, "0")}.`;
  const body =
    `<rect x="1" y="16" width="22" height="4" fill="${t.accent}"/>` +
    `<text class="s" x="32" y="23.5" font-size="14" font-weight="600" letter-spacing="1.7" fill="${t.muted}">${num}</text>` +
    `<text class="s" x="0" y="66" font-size="36" font-weight="700" letter-spacing="-0.7" fill="${t.text}">${esc(text)}</text>`;
  return svg({ w: 560, h: 80, label: text, fonts: ["sans"], body });
}

// ---- Tech stack (content/stack.ts): one panel per group ----

const STACK = [
  ["Languages", [["JavaScript", "javascript"], ["TypeScript", "typescript"], ["Python", "python"], ["Dart", "dart"]]],
  ["Frontend & Mobile", [["React", "react"], ["Next.js", "nextdotjs"], ["Angular", "angular"], ["Flutter", "flutter"], ["Tailwind", "tailwindcss"], ["Svelte", "svelte"]]],
  ["Backend", [["NestJS", "nestjs"], ["Express", "express"], ["FastAPI", "fastapi"], ["GraphQL", "graphql"], ["Node.js", "nodedotjs"]]],
  ["Databases", [["PostgreSQL", "postgresql"], ["MySQL", "mysql"], ["MongoDB", "mongodb"], ["Redis", "redis"], ["SQLite", "sqlite"]]],
  ["AI Tools", [["Claude Code", "claude"], ["Codex", "codex"], ["OpenCode", "opencode"], ["MCP", "modelcontextprotocol"], ["Gemini API", "googlegemini"]]],
  ["Tools & Cloud", [["Git", "git"], ["Docker", "docker"], ["Cloudflare R2", "cloudflare"], ["GitHub", "github"]]],
];

function stack(t) {
  const W = 880;
  const cols = 3;
  const gap = 20;
  const pw = (W - gap * (cols - 1)) / cols;
  const rowH = 34;
  const ph = 64 + 6 * rowH + 10;
  const H = ph * 2 + gap;
  let body = "";
  STACK.forEach(([group, items], i) => {
    const x = (i % cols) * (pw + gap);
    const y = Math.floor(i / cols) * (ph + gap);
    body +=
      `<rect x="${x + 0.5}" y="${y + 0.5}" width="${pw - 1}" height="${ph - 1}" rx="18" fill="${t.panel}" stroke="${t.line}"/>` +
      `<text class="m" x="${x + 22}" y="${y + 34}" font-size="13" font-weight="500" letter-spacing="0.6" fill="${t.accent}">${String(i + 1).padStart(2, "0")}</text>` +
      `<text class="s" x="${x + 50}" y="${y + 35}" font-size="17" font-weight="700" fill="${t.text}">${esc(group)}</text>` +
      `<line x1="${x + 22}" y1="${y + 52}" x2="${x + pw - 22}" y2="${y + 52}" stroke="${t.line}"/>`;
    items.forEach(([name, slug], j) => {
      const { path, color } = logo(slug, t);
      const iy = y + 64 + j * rowH;
      body +=
        `<g transform="translate(${x + 22} ${iy + 4}) scale(0.8333)"><path d="${path}" fill="${color}"/></g>` +
        `<text class="s" x="${x + 54}" y="${iy + 19}" font-size="15" font-weight="500" fill="${t.text}">${esc(name)}</text>`;
    });
  });
  const label = STACK.map(([g, items]) => `${g}: ${items.map(([n]) => n).join(", ")}`).join(". ");
  return svg({ w: W, h: H, label, fonts: ["sans", "mono"], body });
}

// ---- Experience: the drive's route bar, one stop per place ----

const STOPS = [
  ["CADT", "Education", "2024 – now"],
  ["NGEP · Batch II", "Program", "Aug – Sep 2025"],
  ["NEXT MAKE", "Internship", "Apr – Jul 2026"],
  ["NGEP · Batch III", "Program", "Aug – Sep 2026"],
  ["CamCyber", "Internship", "Aug 2026 – now"],
];

function route(t) {
  const W = 880;
  const H = 132;
  const pad = 88;
  const lineY = 54;
  const step = (W - pad * 2) / (STOPS.length - 1);
  const last = STOPS.length - 1;
  let body =
    `<rect x="${pad}" y="${lineY - 3}" width="${W - pad * 2}" height="6" rx="3" fill="${t.accent}" opacity="0.9"/>` +
    `<rect x="${pad - 60}" y="${lineY - 3}" width="60" height="6" rx="3" fill="${t.lineStrong}"/>`;
  STOPS.forEach(([org, kind, when], i) => {
    const x = pad + i * step;
    const current = i === last;
    body +=
      `<text class="m" x="${x}" y="${lineY - 22}" text-anchor="middle" font-size="12" letter-spacing="0.4" fill="${t.muted2}">${esc(kind)}</text>` +
      (current
        ? `<circle cx="${x}" cy="${lineY}" r="15" fill="${t.accent}" opacity="0.22"><animate attributeName="r" values="11;19;11" dur="2.4s" repeatCount="indefinite"/></circle>`
        : "") +
      `<circle cx="${x}" cy="${lineY}" r="10" fill="${current ? t.accent : t.bg}" stroke="${t.accent}" stroke-width="3"/>` +
      `<text class="m" x="${x}" y="${lineY + 4}" text-anchor="middle" font-size="10" font-weight="500" fill="${current ? t.bg : t.accent}">${i + 1}</text>` +
      `<text class="s" x="${x}" y="${lineY + 38}" text-anchor="middle" font-size="15" font-weight="700" fill="${t.text}">${esc(org)}</text>` +
      `<text class="m" x="${x}" y="${lineY + 60}" text-anchor="middle" font-size="12" fill="${t.muted}">${esc(when)}</text>`;
  });
  const label = "Route: " + STOPS.map(([o, k, w], i) => `stop ${i + 1}, ${o}, ${k}, ${w}`).join("; ");
  return svg({ w: W, h: H, label, fonts: ["sans", "mono"], body });
}

// ---- Buttons: plain iOS, 44px, 12px corners, 15px medium text ----

const BUTTONS = [
  ["site", "saovisal.me", { lucide: "globe" }, true],
  ["terminal", "Terminal version", { lucide: "square-terminal" }, false],
  ["cv", "View CV", { lucide: "file-text" }, false],
];

/**
 * Advance widths from a WOFF2 file's cmap and hmtx (its default instance; no
 * kerning), enough to size a button round its label.
 */
function advances(file) {
  const buf = readFileSync(join(root, "fonts", file));
  const KNOWN = ("cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill").match(/.{4}\s?/g).map((s) => s.slice(0, 4));
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    throw new Error("Bad UIntBase128");
  };
  const tables = {};
  let offset = 0;
  for (let i = 0; i < buf.readUInt16BE(12); i++) {
    const flags = buf[p++];
    let tag;
    if ((flags & 0x3f) === 0x3f) {
      tag = buf.toString("latin1", p, p + 4);
      p += 4;
    } else tag = KNOWN[flags & 0x3f];
    const version = flags >> 6;
    let length = base128();
    const transformed = tag === "glyf" || tag === "loca" ? version !== 3 : version !== 0;
    if (transformed) length = base128();
    tables[tag] = { offset, length, transformed };
    offset += length;
  }
  const data = zlib.brotliDecompressSync(buf.subarray(p, p + buf.readUInt32BE(20)));
  const at = (tag) => data.subarray(tables[tag].offset, tables[tag].offset + tables[tag].length);
  if (tables.hmtx.transformed) throw new Error(`${file}: transformed hmtx is not supported`);
  const upm = at("head").readUInt16BE(18);
  const nMetrics = at("hhea").readUInt16BE(34);
  const hmtx = at("hmtx");
  const advance = (g) => hmtx.readUInt16BE(4 * Math.min(g, nMetrics - 1));
  // cmap: the format 4 Unicode BMP subtable.
  const cmap = at("cmap");
  let sub = -1;
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const o = cmap.readUInt32BE(4 + i * 8 + 4);
    if (cmap.readUInt16BE(o) === 4) sub = o;
  }
  const segs = cmap.readUInt16BE(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + segs * 2 + 2;
  const deltas = starts + segs * 2;
  const ranges = deltas + segs * 2;
  const glyph = (code) => {
    for (let i = 0; i < segs; i++) {
      if (code > cmap.readUInt16BE(ends + i * 2)) continue;
      const start = cmap.readUInt16BE(starts + i * 2);
      if (code < start) return 0;
      const delta = cmap.readInt16BE(deltas + i * 2);
      const range = cmap.readUInt16BE(ranges + i * 2);
      if (!range) return (code + delta) & 0xffff;
      const g = cmap.readUInt16BE(ranges + i * 2 + range + (code - start) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
  return (text, size) => [...text].reduce((w, c) => w + advance(glyph(c.codePointAt(0))), 0) * (size / upm);
}

const quicksand = advances("Quicksand.woff2");
const textWidth = (s) => quicksand(s, 15) * 1.03; // a little wider at medium weight than the default instance

function button([, text, icon, primary], t, mode) {
  const ico = 17;
  const padX = 18;
  const gap = 8;
  const W = Math.round(padX * 2 + ico + gap + textWidth(text));
  const H = 44;
  const fill = primary ? t.button : t.fill;
  const ink = primary ? "#ffffff" : t.text;
  const stroke = !primary && mode === "light" ? ` stroke="rgb(15 30 40 / 0.14)"` : "";
  const glyph = icon.lucide
    ? `<g transform="translate(${padX} ${(H - ico) / 2}) scale(${ico / 24})" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${lucide(icon.lucide)}</g>`
    : `<g transform="translate(${padX} ${(H - ico) / 2}) scale(${ico / 24})"><path d="${icon.brand}" fill="${primary ? ink : icon.color}" fill-rule="evenodd"/></g>`;
  const body =
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${fill}"${stroke}/>` +
    glyph +
    `<text class="s" x="${padX + ico + gap}" y="${H / 2 + 5.2}" font-size="15" font-weight="500" fill="${ink}">${esc(text)}</text>`;
  return svg({ w: W, h: H, label: text, fonts: ["sans"], body });
}

// ---- About: the site's bento (sections/About.tsx) ----

/** A Phosphor icon's fill-weight paths (the site's UI icons for the bento). */
function phosphor(name) {
  const src = readFileSync(join(modules, "@phosphor-icons", "react", "dist", "defs", `${name}.es.js`), "utf8");
  const entry = src.slice(src.indexOf('"fill"'));
  const block = entry.slice(0, entry.indexOf("\n  ]"));
  return [...block.matchAll(/d: "([^"]+)"/g)].map((m) => m[1]);
}

/** Breaks text into lines no wider than `width` at `size`px. */
function wrap(text, size, width, scale = 1) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && quicksand(next, size) * scale > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

const ABOUT = {
  intro:
    "I'm a software developer who builds web apps and AI tools. I learned through internships and team projects, and I enjoy solving real problems with practical software.",
  now: ["Now", "AI Developer Intern", "CamCyber · since Aug 2026", "Briefcase"],
  education: ["Education", "Bachelor of Computer Science", "CADT · 2024 – present", "GraduationCap"],
  location: ["Location", "Phnom Penh", "Cambodia · UTC+7", "MapPin"],
  languages: [
    ["Khmer", "Native", 100],
    ["English", "IELTS 6.0", 67],
    ["Japanese", "JLPT N4", 33],
  ],
};

function about(t, mode) {
  const W = 880;
  const gap = 12;
  const pad = 20;
  const col = (W - gap * 2) / 3;
  const light = mode === "light";
  const tileFill = light ? "rgb(246 249 252 / 0.92)" : "rgb(21 27 37 / 0.79)";
  const tileEdge = light ? "rgb(11 26 48 / 0.1)" : "rgb(255 255 255 / 0.1)";
  const accentFill = "rgb(8 90 163 / 0.84)"; // --button deepened with 22% black, 84% opaque
  const muted = t.muted;

  const tile = (x, y, w, h, accent) =>
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="16" fill="${accent ? accentFill : tileFill}" stroke="${accent ? "rgb(255 255 255 / 0.22)" : tileEdge}" filter="url(#sh)"/>` +
    // The glass's lit top edge.
    `<path d="M${x + 16} ${y + 1.5}H${x + w - 16}" stroke="rgb(255 255 255 / ${accent ? 0.42 : light ? 0.9 : 0.2})" stroke-width="1"/>`;

  const label = (x, y, text, icon, ink) => {
    const ico = 15;
    return (
      `<g transform="translate(${x} ${y - 12}) scale(${ico / 256})" fill="${ink}">${phosphor(icon).map((d) => `<path d="${d}"/>`).join("")}</g>` +
      `<text class="s" x="${x + ico + 7}" y="${y}" font-size="13" fill="${ink}">${esc(text)}</text>`
    );
  };

  // A fact tile: label, value (wrapped), detail. Returns its content and natural height.
  const fact = ([lab, value, detail, icon], x, y, w, { accent, size = 16, weight = 600, lead = 1.35 }) => {
    const ink = accent ? "#ffffff" : t.text;
    const sub = accent ? "#ffffff" : muted;
    let cy = y + pad + 13;
    let s = label(x + pad, cy, lab, icon, sub);
    cy += 10;
    for (const line of wrap(value, size, w - pad * 2, 1.06)) {
      cy += size * lead;
      s += `<text class="s" x="${x + pad}" y="${cy - size * 0.28}" font-size="${size}" font-weight="${weight}" letter-spacing="${size > 20 ? -0.5 : 0}" fill="${ink}">${esc(line)}</text>`;
    }
    cy += 8 + 13 * 1.5;
    s += `<text class="s" x="${x + pad}" y="${cy - 5}" font-size="13" fill="${sub}">${esc(detail)}</text>`;
    return { svg: s, h: cy + pad - y };
  };

  // Row 1: the intro over two columns, then "now" on the accent glass.
  const introW = col * 2 + gap;
  const introLines = wrap(ABOUT.intro, 17, introW - pad * 2, 1.02);
  const introH = introLines.length * 17 * 1.6 + pad * 2;
  const now = fact(ABOUT.now, col * 2 + gap * 2, 0, col, { accent: true, size: 18 });
  const row1 = Math.max(introH, now.h);
  let body = tile(0, 0, introW, row1) + tile(col * 2 + gap * 2, 0, col, row1, true) + now.svg;
  const introTop = (row1 - introLines.length * 17 * 1.6) / 2;
  introLines.forEach((line, i) => {
    body += `<text class="s" x="${pad}" y="${introTop + (i + 1) * 17 * 1.6 - 17 * 0.42}" font-size="17" fill="${t.text}">${esc(line)}</text>`;
  });

  // Row 2: education, location, languages.
  const y2 = row1 + gap;
  const edu = fact(ABOUT.education, 0, y2, col, {});
  const loc = fact(ABOUT.location, col + gap, y2, col, { size: 24, weight: 700, lead: 1.15 });
  // Languages: name, a bar, the level at its end.
  const lx = col * 2 + gap * 2;
  let langs = label(lx + pad, y2 + pad + 13, "Languages", "Globe", muted);
  const nameW = Math.max(...ABOUT.languages.map(([n]) => quicksand(n, 14) * 1.08));
  const levelW = Math.max(...ABOUT.languages.map(([, l]) => quicksand(l, 12) * 1.03));
  const barX = lx + pad + nameW + 6;
  const barW = col - pad * 2 - nameW - levelW - 12;
  ABOUT.languages.forEach(([name, level, fill], i) => {
    const ry = y2 + pad + 13 + 12 + i * 29 + 18;
    langs +=
      `<text class="s" x="${lx + pad}" y="${ry}" font-size="14" font-weight="600" fill="${t.text}">${esc(name)}</text>` +
      `<rect x="${barX}" y="${ry - 7}" width="${barW}" height="5" rx="2.5" fill="${light ? "#b3b5ba" : "#45484d"}"/>` +
      `<rect x="${barX}" y="${ry - 7}" width="${(barW * fill) / 100}" height="5" rx="2.5" fill="${t.accent}"/>` +
      `<text class="s" x="${lx + col - pad}" y="${ry}" text-anchor="end" font-size="12" fill="${muted}">${esc(level)}</text>`;
  });
  const langH = pad + 13 + 12 + 3 * 29 + pad - 2;
  const row2 = Math.max(edu.h, loc.h, langH);
  body += tile(0, y2, col, row2) + edu.svg + tile(col + gap, y2, col, row2) + loc.svg + tile(lx, y2, col, row2) + langs;

  const H = Math.ceil(y2 + row2 + 14);
  const defs = `<defs><filter id="sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="rgb(3 10 23)" flood-opacity="${light ? 0.12 : 0.3}"/></filter></defs>`;
  const alt =
    `${ABOUT.intro} Now: ${ABOUT.now[1]}, ${ABOUT.now[2]}. Education: ${ABOUT.education[1]}, ${ABOUT.education[2]}. ` +
    `Location: ${ABOUT.location[1]}, ${ABOUT.location[2]}. Languages: ` +
    ABOUT.languages.map(([n, l]) => `${n} (${l})`).join(", ") + ".";
  return svg({ w: W, h: H, label: alt, fonts: ["sans"], body: defs + body });
}

// ---- Tech stack as buttons ----
//
// Each tool is a button (as the buttons under the hero: 12px corners, logo
// then label). STACK_STYLES are the looks to choose from:
//   fill     gray fill, as the secondary buttons
//   accent   the accent fill with white logos, as the primary button
//   tint     each button tinted with its brand's colour
//   outline  a thin border, no fill
//   panels   the six group panels, with small gray buttons inside

const STACK_STYLES = ["fill", "accent", "tint", "outline", "panels"];

const rgba = (hex, a) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r} ${g} ${b} / ${a})`;
};

function chip(style, name, slug, x, y, size, t, mode) {
  const small = size === "small";
  const h = small ? 32 : 40;
  const fs = small ? 13 : 15;
  const ico = Math.round(fs * 1.15);
  const padX = small ? 11 : 15;
  const gap = small ? 6 : 8;
  const w = Math.round(padX * 2 + ico + gap + quicksand(name, fs) * 1.03);
  const { path, color } = logo(slug, t);
  let fill = t.fill;
  let stroke = mode === "light" ? "rgb(15 30 40 / 0.14)" : "none";
  let ink = t.text;
  let mark = color;
  if (style === "accent") {
    fill = t.button;
    stroke = "none";
    ink = "#ffffff";
    mark = "#ffffff";
  } else if (style === "tint") {
    const brand = color.length === 7 ? color : t.accent;
    fill = rgba(brand, mode === "light" ? 0.1 : 0.16);
    stroke = rgba(brand, mode === "light" ? 0.35 : 0.4);
  } else if (style === "outline") {
    fill = "none";
    stroke = mode === "light" ? "rgb(15 30 40 / 0.22)" : "rgb(130 150 155 / 0.35)";
  }
  const svgText =
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${small ? 10 : 12}" fill="${fill}" stroke="${stroke}"/>` +
    `<g transform="translate(${x + padX} ${y + (h - ico) / 2}) scale(${ico / 24})"><path d="${path}" fill="${mark}"/></g>` +
    `<text class="s" x="${x + padX + ico + gap}" y="${y + h / 2 + fs * 0.34}" font-size="${fs}" font-weight="500" fill="${ink}">${esc(name)}</text>`;
  return { w, h, svg: svgText };
}

/** Lays buttons out in rows from (x, y) within `width`; returns the svg and the height used. */
function flow(style, items, x, y, width, size, t, mode) {
  const gap = size === "small" ? 8 : 10;
  let cx = x;
  let cy = y;
  let rowH = 0;
  let body = "";
  for (const [name, slug] of items) {
    let c = chip(style, name, slug, 0, 0, size, t, mode);
    if (cx > x && cx + c.w > x + width) {
      cx = x;
      cy += rowH + gap;
    }
    c = chip(style, name, slug, cx, cy, size, t, mode);
    body += c.svg;
    cx += c.w + gap;
    rowH = c.h;
  }
  return { svg: body, h: cy + rowH - y };
}

function stackButtons(style, t, mode) {
  const W = 880;
  let body = "";
  let H = 0;
  if (style === "panels") {
    const cols = 3;
    const gap = 20;
    const pw = (W - gap * (cols - 1)) / cols;
    for (let row = 0; row < 2; row++) {
      const groups = STACK.slice(row * cols, row * cols + cols);
      const flows = groups.map(([, items], c) => flow("fill", items, c * (pw + gap) + 18, H + 66, pw - 36, "small", t, mode));
      const ph = 66 + Math.max(...flows.map((f) => f.h)) + 20;
      groups.forEach(([group], c) => {
        const x = c * (pw + gap);
        body +=
          `<rect x="${x + 0.5}" y="${H + 0.5}" width="${pw - 1}" height="${ph - 1}" rx="18" fill="${t.panel}" stroke="${t.line}"/>` +
          `<text class="m" x="${x + 20}" y="${H + 34}" font-size="13" font-weight="500" letter-spacing="0.6" fill="${t.accent}">${String(row * cols + c + 1).padStart(2, "0")}</text>` +
          `<text class="s" x="${x + 48}" y="${H + 35}" font-size="17" font-weight="700" fill="${t.text}">${esc(group)}</text>` +
          flows[c].svg;
      });
      H += ph + (row === 0 ? gap : 0);
    }
  } else {
    // A label column, then each group's buttons.
    const labelW = 190;
    STACK.forEach(([group, items], i) => {
      const f = flow(style, items, labelW, H, W - labelW, "regular", t, mode);
      body +=
        `<text class="m" x="0" y="${H + 25}" font-size="13" font-weight="500" letter-spacing="0.6" fill="${t.accent}">${String(i + 1).padStart(2, "0")}</text>` +
        `<text class="s" x="28" y="${H + 26}" font-size="16" font-weight="700" fill="${t.text}">${esc(group)}</text>` +
        f.svg;
      H += f.h + (i < STACK.length - 1 ? 18 : 0);
    });
  }
  const label = STACK.map(([g, items]) => `${g}: ${items.map(([n]) => n).join(", ")}`).join(". ");
  return svg({ w: W, h: Math.ceil(H) + 1, label, fonts: ["sans", "mono"], body });
}

// ---- Write everything ----

// `--preview=<dir>` writes every stack style there with a page to compare them.
const preview = process.argv.find((a) => a.startsWith("--preview="))?.slice(10);
if (preview) {
  mkdirSync(preview, { recursive: true });
  let html = `<!doctype html><meta charset="utf-8"><title>Tech stack styles</title><style>body{margin:0;font:15px system-ui;background:#888}section{padding:28px 40px}h2{margin:0 0 16px;font-size:18px}.d{background:#0d1117;color:#e6edf3}.l{background:#fff;color:#1f2328}img{display:block;max-width:880px;width:100%}</style>`;
  STACK_STYLES.forEach((style, i) => {
    for (const [mode, t] of Object.entries(THEMES)) {
      writeFileSync(join(preview, `stack-${style}-${mode}.svg`), stackButtons(style, t, mode));
      html += `<section class="${mode[0]}"><h2>${i + 1}. ${style} (${mode})</h2><img src="stack-${style}-${mode}.svg"></section>`;
    }
  });
  writeFileSync(join(preview, "index.html"), html);
  console.log(`Wrote the stack styles to ${preview}.`);
  process.exit(0);
}

const TITLES = ["About me", "Tech stack", "Experience"];

for (const [mode, t] of Object.entries(THEMES)) {
  out(`hero-${mode}.svg`, hero(t, mode));
  out(`about-${mode}.svg`, about(t, mode));
  TITLES.forEach((text, i) => out(`titles/${String(i + 1).padStart(2, "0")}-${mode}.svg`, title(i + 1, text, t)));
  out(`stack-${mode}.svg`, stack(t));
  out(`route-${mode}.svg`, route(t));
  for (const b of BUTTONS) out(`buttons/${b[0]}-${mode}.svg`, button(b, t, mode));
}
console.log("Rendered the cards into assets/.");
