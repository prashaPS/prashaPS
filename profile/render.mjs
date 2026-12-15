import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const FONT_REG_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

// 5x7 Pixel Bitmap Font (A-Z, 0-9, -, _, space)
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

// Custom icon fallback (24x24 viewBox) for brands missing in simple-icons (e.g. LinkedIn)
const CUSTOM_ICONS = {
  linkedin: {
    path: 'M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.94V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z',
  },
  email: {
    path: 'M3 6.75A2.75 2.75 0 0 1 5.75 4h12.5A2.75 2.75 0 0 1 21 6.75v10.5A2.75 2.75 0 0 1 18.25 20H5.75A2.75 2.75 0 0 1 3 17.25V6.75Zm2.22-.75 6.78 4.84L18.78 6H5.22ZM19 7.88l-6.42 4.58a1 1 0 0 1-1.16 0L5 7.88v9.37c0 .41.34.75.75.75h12.5a.75.75 0 0 0 .75-.75V7.88Z',
  },
};

const iconIndex = new Map();
for (const entry of Object.values(simpleIcons)) {
  if (entry && typeof entry === 'object' && entry.slug && entry.path) {
    iconIndex.set(entry.slug, entry);
  }
}

function getIconPath(slug) {
  if (iconIndex.has(slug)) return iconIndex.get(slug).path;
  if (CUSTOM_ICONS[slug]) return CUSTOM_ICONS[slug].path;
  // Generic fallback: simple square-grid code icon
  return 'M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 4h7v3h-7v-3z';
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shortCommitHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length > maxChars - 3 ? `${last.slice(0, maxChars - 3).trimEnd()}...` : `${last}...`;
  }
  return lines;
}

function formatDateRange(start, end) {
  if (!start || !end) return 'No active streak';
  const fmt = (iso) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  };
  return start === end ? fmt(start) : `${fmt(start)} – ${fmt(end)}`;
}

function buildSampleData(config) {
  const today = new Date();
  const weeks = [];
  const rng = makeRng(hashSeed(config.username + '-sample'));

  // Build 52 weeks ending around today with a sample longest streak of 18 days
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 52 * 7 + (6 - start.getUTCDay()));

  let longestStart = '';
  let longestEnd = '';
  for (let w = 0; w < 52; w += 1) {
    const week = [];
    for (let d = 0; d < 7; d += 1) {
      const cur = new Date(start);
      cur.setUTCDate(start.getUTCDate() + w * 7 + d);
      const iso = cur.toISOString().slice(0, 10);
      const dayIdx = w * 7 + d;
      let count = 0;
      let level = 0;
      if (dayIdx >= 260 && dayIdx <= 277) {
        count = 3 + Math.floor(rng() * 6);
        level = count >= 7 ? 4 : count >= 5 ? 3 : 2;
        if (!longestStart) longestStart = iso;
        longestEnd = iso;
      } else {
        const roll = rng();
        if (roll > 0.56) {
          count = 1 + Math.floor(rng() * 5);
          level = count >= 5 ? 4 : count >= 3 ? 3 : count >= 2 ? 2 : 1;
        }
      }
      week.push({ date: iso, count, level });
    }
    weeks.push(week);
  }

  return {
    sample: true,
    username: config.username,
    followers: 4,
    stats: {
      commits: 184,
      prs: 19,
      issues: 12,
      stars: 24,
      repos: 8,
    },
    languages: [
      { name: 'Python', color: '#3572A5', percent: 56 },
      { name: 'TypeScript', color: '#3178C6', percent: 24 },
      { name: 'Rust', color: '#DEA584', percent: 12 },
      { name: 'HTML/CSS', color: '#E34C26', percent: 8 },
    ],
    calendar: {
      totalContributions: weeks.flat().reduce((a, d) => a + d.count, 0),
      weeks,
      streaks: {
        current: { count: 4, start: weeks[51][3].date, end: weeks[51][6].date },
        longest: { count: 18, start: longestStart, end: longestEnd },
      },
    },
  };
}

async function loadGitHubData(config) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.stats && parsed.calendar?.weeks?.length) {
      return { ...parsed, sample: false };
    }
  } catch {
    // Fall back to sample data until GitHub Actions fetches real stats
  }
  return buildSampleData(config);
}

async function computePortraitGrid(avatarPath) {
  const img = sharp(avatarPath);
  const meta = await img.metadata();
  const size = Math.min(meta.width, meta.height);
  const cropW = Math.round(size * 0.62);
  const cropH = Math.round(size * 0.62);
  const left = Math.round((meta.width - cropW) / 2);
  const top = Math.round(meta.height * 0.015);

  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: cropW, height: cropH })
    .resize(40, 40, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Estimate studio background color from top corners
  const cornerIdx = [
    0, 1, 2, 3,
    36, 37, 38, 39,
    40 + 0, 40 + 1, 40 + 38, 40 + 39,
    80 + 0, 80 + 39,
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const idx of cornerIdx) {
    bgR += data[idx * 3];
    bgG += data[idx * 3 + 1];
    bgB += data[idx * 3 + 2];
  }
  bgR /= cornerIdx.length;
  bgG /= cornerIdx.length;
  bgB /= cornerIdx.length;

  const grid = [];
  const fgLum = [];

  for (let y = 0; y < 40; y += 1) {
    const row = [];
    for (let x = 0; x < 40; x += 1) {
      const i = (y * 40 + x) * 3;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      const isCoolStudioBg = dist < 44 && b >= r + 6;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (isCoolStudioBg) {
        row.push({ bg: true, lum });
      } else {
        row.push({ bg: false, lum });
        fgLum.push(lum);
      }
    }
    grid.push(row);
  }

  fgLum.sort((a, b) => a - b);
  const pLow = fgLum[Math.floor(fgLum.length * 0.04)] ?? 20;
  const pHigh = fgLum[Math.floor(fgLum.length * 0.96)] ?? 235;
  const span = Math.max(1, pHigh - pLow);

  // Returns 0 for background, 1..6 for foreground shades (1=lightest skin, 6=darkest hair/eyes)
  return grid.map((row) =>
    row.map((cell) => {
      if (cell.bg) return 0;
      const norm = Math.max(0, Math.min(1, (cell.lum - pLow) / span));
      // Gamma boost so facial features stand out cleanly
      const curved = Math.pow(norm, 0.92);
      const level = 6 - Math.round(curved * 5); // 6 = darkest, 1 = brightest skin
      return Math.max(1, Math.min(6, level));
    })
  );
}

async function embedFonts(fontRegBuf, fontBoldBuf, textUsed) {
  const uniqueChars = [...new Set(`${textUsed} 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-_:/()+>`)].join('');
  const [regSub, boldSub] = await Promise.all([
    subsetFont(fontRegBuf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fontBoldBuf, uniqueChars, { targetFormat: 'woff2' }),
  ]);
  return {
    regB64: Buffer.from(regSub).toString('base64'),
    boldB64: Buffer.from(boldSub).toString('base64'),
  };
}

function wrapSvg({ width, height, title, palette, fonts, extraCss, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url("data:font/woff2;base64,${fonts.regB64}") format("woff2");
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url("data:font/woff2;base64,${fonts.boldB64}") format("woff2");
    }
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .card-bg { fill: ${palette.card}; stroke: ${palette.border}; stroke-width: 1.5; }
    .t-main { fill: ${palette.text}; }
    .t-muted { fill: ${palette.muted}; }
    .t-accent { fill: ${palette.squares[3]}; }
    .t-accent-hi { fill: ${palette.squares[4]}; }
    @keyframes popSq {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      7%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes fadeRow {
      0%, 2% { opacity: 0; transform: translateY(6px); }
      8%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(-4px); }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
    ${extraCss}
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" />
  ${body}
</svg>
`;
}

function sampleBadge(palette, x, y) {
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="5" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
    <text x="48" y="14.5" text-anchor="middle" font-size="10" font-weight="700" class="t-muted">Sample data</text>
  </g>`;
}

async function renderHeaderCard(config, portraitGrid, palette, mode, fontsLoader) {
  const W = 1280;
  const H = 420;
  const textBag = `${config.shortName}${config.fullName}${config.role}${config.location}@${config.username}PROFILE`;
  const fonts = await fontsLoader(textBag);

  // Left: 40x40 portrait grid
  const cell = 7.6;
  const gap = 1.4;
  const step = cell + gap; // 9px -> 360px total
  const pX0 = 36;
  const pY0 = 30;
  const portraitRects = [];

  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const lvl = portraitGrid[y][x];
      let fill;
      let opacityAttr = '';
      if (lvl === 0) {
        fill = palette.portrait[0];
        opacityAttr = ' opacity="0.45"';
      } else {
        // Flip shade direction between light and dark mode so face highlights always read naturally:
        // lvl 6 = darkest features (hair/eyes), lvl 1 = brightest skin
        const shadeIdx = mode === 'light' ? lvl : 7 - lvl;
        fill = palette.portrait[shadeIdx];
      }
      const delay = ((x + y) * 0.022).toFixed(3);
      const rx = pX0 + x * step;
      const ry = pY0 + y * step;
      const cx = (rx + cell / 2).toFixed(1);
      const cy = (ry + cell / 2).toFixed(1);
      portraitRects.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${cell}" height="${cell}" rx="2" fill="${fill}"${opacityAttr} style="transform-origin:${cx}px ${cy}px;animation:popSq 12s ${delay}s infinite both;" />`
      );
    }
  }

  // Right: 5x7 Pixel-font name inside a contribution grid
  const nameUpper = config.shortName.toUpperCase();
  const nameMatrix = Array.from({ length: 7 }, () => []);
  for (let ci = 0; ci < nameUpper.length; ci += 1) {
    const ch = nameUpper[ci];
    const glyph = PIXEL_FONT[ch] ?? PIXEL_FONT[' '];
    for (let r = 0; r < 7; r += 1) {
      for (const bit of glyph[r]) {
        nameMatrix[r].push(bit === '1');
      }
      if (ci < nameUpper.length - 1) nameMatrix[r].push(false);
    }
  }

  const nameCols = nameMatrix[0].length;
  const gridCols = Math.max(41, nameCols + 4);
  const gridRows = 11;
  const colOffset = Math.floor((gridCols - nameCols) / 2);
  const rowOffset = 2;

  const gX0 = 432;
  const gY0 = 56;
  const gCell = 16;
  const gGap = 3.5;
  const gStep = gCell + gGap;
  const rng = makeRng(hashSeed(config.shortName));
  const nameSquares = [];

  for (let r = 0; r < gridRows; r += 1) {
    for (let c = 0; c < gridCols; c += 1) {
      const mr = r - rowOffset;
      const mc = c - colOffset;
      const isName =
        mr >= 0 && mr < 7 && mc >= 0 && mc < nameCols && nameMatrix[mr][mc];

      const rx = gX0 + c * gStep;
      const ry = gY0 + r * gStep;
      const bgLevel = rng() > 0.72 ? 1 : 0;
      const bgFill = palette.squares[bgLevel];

      // Base contribution square (shows random graph initially, fades subtly)
      nameSquares.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${gCell}" height="${gCell}" rx="3.5" fill="${bgFill}" class="bg-sq" style="animation-delay:${((c * 0.025) % 0.8).toFixed(3)}s" />`
      );

      if (isName) {
        const delay = (0.25 + c * 0.045 + mr * 0.015).toFixed(3);
        const sweepDelay = (1.6 + c * 0.03).toFixed(3);
        const cx = (rx + gCell / 2).toFixed(1);
        const cy = (ry + gCell / 2).toFixed(1);
        nameSquares.push(
          `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${gCell}" height="${gCell}" rx="3.5" fill="${palette.squares[3]}" style="transform-origin:${cx}px ${cy}px;animation:nameLit 12s ${delay}s infinite both;" />`
        );
        nameSquares.push(
          `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${gCell}" height="${gCell}" rx="3.5" fill="${palette.squares[4]}" style="animation:nameSweep 12s ${sweepDelay}s infinite both;" />`
        );
      }
    }
  }

  const extraCss = `
    .bg-sq { opacity: 0.9; }
    @keyframes nameLit {
      0%, 4% { opacity: 0; transform: scale(0.3); }
      10%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes nameSweep {
      0%, 16% { opacity: 0; }
      22% { opacity: 1; }
      30%, 56% { opacity: 0.25; }
      62% { opacity: 0.95; }
      70%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <g>${portraitRects.join('')}</g>
    <g>
      <text x="432" y="38" font-size="12" font-weight="700" fill="${palette.accents[1]}" letter-spacing="2">PROFILE // @${esc(config.username.toUpperCase())}</text>
      ${nameSquares.join('')}
      <text x="432" y="308" font-size="22" font-weight="700" class="t-main">${esc(config.fullName)}</text>
      <text x="432" y="338" font-size="14" font-weight="400" class="t-muted">${esc(config.role)}</text>
      <g transform="translate(432, 362)">
        <rect x="0" y="0" width="120" height="28" rx="6" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
        <rect x="10" y="9" width="10" height="10" rx="2.5" fill="${palette.accents[2]}" />
        <text x="28" y="18.5" font-size="12" font-weight="700" class="t-main">${esc(config.location)}</text>
      </g>
      <g transform="translate(566, 362)">
        <rect x="0" y="0" width="176" height="28" rx="6" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
        <rect x="10" y="9" width="10" height="10" rx="2.5" fill="${palette.accents[0]}" />
        <text x="28" y="18.5" font-size="12" font-weight="700" class="t-muted">@${esc(config.username)}</text>
      </g>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.fullName} (@${config.username}) — Header`,
    palette,
    fonts,
    extraCss,
    body,
  });
}

async function renderAboutCard(config, palette, fontsLoader) {
  const W = 1280;
  const H = 285;
  const rows = config.about;
  const textBag = `ABOUTgit log --oneline --graph(HEAD -> main)${rows.map((r) => r.message + r.date + shortCommitHash(r.message)).join('')}`;
  const fonts = await fontsLoader(textBag);

  const lineStartY = 92;
  const lineGap = 48;
  const graphX = 56;
  const lineLen = (rows.length - 1) * lineGap;

  const commitEls = rows.map((row, idx) => {
    const y = lineStartY + idx * lineGap;
    const hash = shortCommitHash(row.message);
    const delay = (0.35 + idx * 0.25).toFixed(2);
    const isHead = idx === 0;
    const nodeFill = palette.accents[idx % palette.accents.length];

    return `
      <g style="animation:fadeRow 12s ${delay}s infinite both;">
        <rect x="${graphX - 7}" y="${y - 7}" width="14" height="14" rx="3.5" fill="${nodeFill}" stroke="${palette.card}" stroke-width="2" />
        <text x="86" y="${y + 5}" font-size="14" font-weight="700" fill="${nodeFill}">${hash}</text>
        ${
          isHead
            ? `<rect x="164" y="${y - 12}" width="132" height="22" rx="5" fill="${palette.surface}" stroke="${palette.accents[1]}" stroke-width="1" />
               <text x="230" y="${y + 3}" text-anchor="middle" font-size="11" font-weight="700" fill="${palette.accents[1]}">HEAD -&gt; main</text>`
            : ''
        }
        <text x="${isHead ? 312 : 164}" y="${y + 5}" font-size="15" font-weight="400" class="t-main">${esc(row.message)}</text>
        <text x="${W - 40}" y="${y + 5}" text-anchor="end" font-size="13" font-weight="400" class="t-muted">${esc(row.date)}</text>
      </g>
    `;
  });

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch 12s 0.1s infinite both;
    }
    @keyframes drawBranch {
      0%, 2% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      14%, 84% { stroke-dashoffset: 0; opacity: 1; }
      92%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
  `;

  const body = `
    <text x="36" y="42" font-size="13" font-weight="700" fill="${palette.accents[2]}" letter-spacing="1.5">$ git log --graph --oneline</text>
    <text x="${W - 36}" y="42" text-anchor="end" font-size="12" font-weight="400" class="t-muted">ABOUT</text>
    <line x1="36" y1="58" x2="${W - 36}" y2="58" stroke="${palette.border}" stroke-width="1" />
    <line x1="${graphX}" y1="${lineStartY}" x2="${graphX}" y2="${lineStartY + lineLen}" stroke="${palette.border}" stroke-width="2.5" stroke-linecap="round" class="branch-line" />
    ${commitEls.join('')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'About — Git Log',
    palette,
    fonts,
    extraCss,
    body,
  });
}

async function renderStackCard(config, palette, fontsLoader) {
  const W = 1280;
  const H = 310;
  const items = config.stack.slice(0, 16);
  const textBag = `TECH STACK${items.map((i) => i.name).join('')}`;
  const fonts = await fontsLoader(textBag);

  const cols = 8;
  const tileW = 140;
  const tileH = 98;
  const gapX = 12;
  const gapY = 14;
  const startX = 38;
  const startY = 78;

  const tiles = items.map((item, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const delay = (0.15 + idx * 0.08).toFixed(2);
    const iconPath = getIconPath(item.slug);
    const cx = (x + tileW / 2).toFixed(1);
    const cy = (y + tileH / 2).toFixed(1);

    const iconColor = palette.accents[idx % palette.accents.length];

    return `
      <g style="transform-origin:${cx}px ${cy}px;animation:flipTile 12s ${delay}s infinite both;">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.2" />
        <g transform="translate(${x + tileW / 2 - 16}, ${y + 18}) scale(1.3333)">
          <path d="${iconPath}" fill="${iconColor}" />
        </g>
        <text x="${x + tileW / 2}" y="${y + 78}" text-anchor="middle" font-size="12.5" font-weight="700" class="t-main">${esc(item.name)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes flipTile {
      0%, 2% { opacity: 0; transform: scale(0.75) rotateX(65deg); }
      10%, 84% { opacity: 1; transform: scale(1) rotateX(0deg); }
      92%, 100% { opacity: 0; transform: scale(0.8); }
    }
  `;

  const body = `
    <text x="38" y="42" font-size="13" font-weight="700" class="t-accent" letter-spacing="1.5">TECH STACK</text>
    <text x="${W - 38}" y="42" text-anchor="end" font-size="12" font-weight="400" class="t-muted">${items.length} TOOLS</text>
    <line x1="38" y1="58" x2="${W - 38}" y2="58" stroke="${palette.border}" stroke-width="1" />
    ${tiles.join('')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Tech Stack',
    palette,
    fonts,
    extraCss,
    body,
  });
}

async function renderStatsCard(data, palette, fontsLoader) {
  const W = 630;
  const H = 340;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];
  const textBag = `GITHUB STATSLog scaleSample data${metrics.map((m) => m.label + String(m.value)).join('')}`;
  const fonts = await fontsLoader(textBag);

  const maxBlocks = 10;
  const maxLog = Math.max(1, ...metrics.map((m) => Math.log10(m.value + 1)));
  const blockW = 66;
  const blockH = 14;
  const blockGap = 4;
  const baseBottomY = 286;
  const colStartX = 64;
  const colStep = 108;

  const towers = metrics.map((m, ci) => {
    const blocksCount =
      m.value === 0 ? 1 : Math.max(2, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks));
    const x = colStartX + ci * colStep;
    const colAccent = palette.accents[ci % palette.accents.length];
    const blocks = [];

    for (let b = 0; b < blocksCount; b += 1) {
      const y = baseBottomY - (b + 1) * (blockH + blockGap);
      const opacity = (0.38 + (b / Math.max(1, blocksCount - 1)) * 0.62).toFixed(2);
      const delay = (0.15 + ci * 0.14 + b * 0.05).toFixed(2);
      blocks.push(
        `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${colAccent}" fill-opacity="${opacity}" style="animation:dropBlock 12s ${delay}s infinite both;" />`
      );
    }

    const numY = baseBottomY - blocksCount * (blockH + blockGap) - 10;
    const numDelay = (0.2 + ci * 0.14 + blocksCount * 0.05).toFixed(2);

    return `
      ${blocks.join('')}
      <text x="${x + blockW / 2}" y="${numY}" text-anchor="middle" font-size="16" font-weight="700" class="t-main" style="animation:fadeRow 12s ${numDelay}s infinite both;">${m.value}</text>
      <text x="${x + blockW / 2}" y="312" text-anchor="middle" font-size="12" font-weight="700" class="t-muted">${m.label}</text>
    `;
  });

  const extraCss = `
    @keyframes dropBlock {
      0%, 2% { opacity: 0; transform: translateY(-22px); }
      9%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(8px); }
    }
  `;

  const body = `
    <text x="32" y="40" font-size="13" font-weight="700" class="t-accent" letter-spacing="1.5">GITHUB STATS</text>
    ${data.sample ? sampleBadge(palette, W - 128, 23) : `<text x="${W - 32}" y="40" text-anchor="end" font-size="11" class="t-muted">Log scale</text>`}
    <line x1="32" y1="56" x2="${W - 32}" y2="56" stroke="${palette.border}" stroke-width="1" />
    ${towers.join('')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'GitHub Stats',
    palette,
    fonts,
    extraCss,
    body,
  });
}

async function renderLanguagesCard(data, palette, fontsLoader) {
  const W = 630;
  const H = 340;
  const langs = data.languages.slice(0, 5);
  const textBag = `LANGUAGES100 squares = 100%Sample data%${langs.map((l) => `${l.name}${l.percent}`).join('')}`;
  const fonts = await fontsLoader(textBag);

  // Allocate 100 squares proportionally
  const allocations = langs.map((l) => Math.round(l.percent));
  let sum = allocations.reduce((a, b) => a + b, 0);
  if (allocations.length > 0 && sum !== 100) {
    allocations[0] = Math.max(0, allocations[0] + (100 - sum));
  }

  // Earthy + rose swatch palette for languages
  const squareColors = [];
  const swatchShades = [
    palette.accents[1], // sage
    palette.accents[0], // dusty rose
    palette.accents[2], // terracotta
    palette.accents[3], // warm ochre
    palette.accents[4], // muted slate
  ];
  langs.forEach((lang, idx) => {
    const color = swatchShades[idx % swatchShades.length];
    const count = allocations[idx] ?? 0;
    for (let k = 0; k < count; k += 1) {
      squareColors.push(color);
    }
  });
  while (squareColors.length < 100) {
    squareColors.push(palette.squares[0]);
  }

  const sq = 18;
  const gap = 4;
  const gX0 = 36;
  const gY0 = 84;
  const gridRects = [];

  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gX0 + c * (sq + gap);
    const y = gY0 + r * (sq + gap);
    const delay = (0.1 + i * 0.015).toFixed(3);
    const cx = (x + sq / 2).toFixed(1);
    const cy = (y + sq / 2).toFixed(1);
    gridRects.push(
      `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${squareColors[i]}" style="transform-origin:${cx}px ${cy}px;animation:popSq 12s ${delay}s infinite both;" />`
    );
  }

  const legendX = 290;
  const legendItems = langs.map((lang, idx) => {
    const y = 98 + idx * 42;
    const color = swatchShades[idx % swatchShades.length];
    const delay = (0.3 + idx * 0.12).toFixed(2);
    return `
      <g style="animation:fadeRow 12s ${delay}s infinite both;">
        <rect x="${legendX}" y="${y}" width="14" height="14" rx="3.5" fill="${color}" />
        <text x="${legendX + 24}" y="${y + 12}" font-size="14" font-weight="700" class="t-main">${esc(lang.name)}</text>
        <text x="${W - 36}" y="${y + 12}" text-anchor="end" font-size="13" font-weight="700" class="t-muted">${Number(lang.percent).toFixed(1)}%</text>
      </g>
    `;
  });

  const body = `
    <text x="32" y="40" font-size="13" font-weight="700" class="t-accent" letter-spacing="1.5">LANGUAGES</text>
    ${data.sample ? sampleBadge(palette, W - 128, 23) : `<text x="${W - 32}" y="40" text-anchor="end" font-size="11" class="t-muted">1 square = 1%</text>`}
    <line x1="32" y1="56" x2="${W - 32}" y2="56" stroke="${palette.border}" stroke-width="1" />
    ${gridRects.join('')}
    ${legendItems.join('')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Languages',
    palette,
    fonts,
    extraCss: '',
    body,
  });
}

async function renderStreakCard(data, palette, fontsLoader) {
  const W = 1280;
  const H = 275;
  const cal = data.calendar;
  const weeks = cal.weeks.slice(-52);
  const longest = cal.streaks.longest;
  const current = cal.streaks.current;

  const longestRangeText = formatDateRange(longest.start, longest.end);
  const currentRangeText = formatDateRange(current.start, current.end);
  const textBag = `CONTRIBUTION STREAKTotal ContributionsCurrent StreakLongest StreakdaysSample data${cal.totalContributions}${current.count}${longest.count}${longestRangeText}${currentRangeText}`;
  const fonts = await fontsLoader(textBag);

  const sq = 13.5;
  const gap = 3.5;
  const step = sq + gap;
  const gX0 = 38;
  const gY0 = 84;
  const squares = [];
  let streakStep = 0;

  weeks.forEach((week, wIdx) => {
    week.forEach((day, dIdx) => {
      const x = gX0 + wIdx * step;
      const y = gY0 + dIdx * step;
      const inLongest =
        longest.start && longest.end && day.date >= longest.start && day.date <= longest.end && day.count > 0;

      const fill = palette.squares[day.level ?? 0];
      const baseDelay = (0.05 + wIdx * 0.015).toFixed(3);
      squares.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="3" fill="${fill}" style="animation:fadeGraph 12s ${baseDelay}s infinite both;" />`
      );

      if (inLongest) {
        const sDelay = (1.1 + streakStep * 0.06).toFixed(2);
        streakStep += 1;
        squares.push(
          `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[4]}" stroke="${palette.text}" stroke-width="1" style="animation:streakLit 12s ${sDelay}s infinite both;" />`
        );
      }
    });
  });

  const statsX = 955;
  const statBoxes = [
    { label: 'TOTAL CONTRIBUTIONS', val: `${cal.totalContributions}`, sub: 'Past 12 months', y: 78, color: palette.accents[1] },
    { label: 'CURRENT STREAK', val: `${current.count} days`, sub: currentRangeText, y: 140, color: palette.accents[3] },
    { label: 'LONGEST STREAK', val: `${longest.count} days`, sub: longestRangeText, y: 202, color: palette.accents[0] },
  ];

  const statEls = statBoxes.map((box, i) => {
    const delay = (0.35 + i * 0.18).toFixed(2);
    return `
      <g transform="translate(${statsX}, ${box.y})" style="animation:fadeRow 12s ${delay}s infinite both;">
        <rect x="0" y="0" width="286" height="52" rx="8" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
        <text x="14" y="20" font-size="10.5" font-weight="700" class="t-muted">${box.label}</text>
        <text x="14" y="40" font-size="16" font-weight="700" fill="${box.color}">${esc(box.val)}</text>
        <text x="272" y="40" text-anchor="end" font-size="11" class="t-muted">${esc(box.sub)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes fadeGraph {
      0%, 2% { opacity: 0; }
      8%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    @keyframes streakLit {
      0%, 8% { opacity: 0; }
      14%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <text x="38" y="40" font-size="13" font-weight="700" class="t-accent" letter-spacing="1.5">CONTRIBUTION STREAK</text>
    ${data.sample ? sampleBadge(palette, W - 134, 23) : `<text x="${W - 38}" y="40" text-anchor="end" font-size="11" class="t-muted">52-week graph</text>`}
    <line x1="38" y1="56" x2="${W - 38}" y2="56" stroke="${palette.border}" stroke-width="1" />
    ${squares.join('')}
    ${statEls.join('')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Contribution Streak',
    palette,
    fonts,
    extraCss,
    body,
  });
}

async function renderProjectsHeading(config, palette, fontsLoader) {
  const W = 1280;
  const H = 76;
  const textBag = `FEATURED PROJECTS${config.projects.length} REPOS`;
  const fonts = await fontsLoader(textBag);

  const sqs = Array.from({ length: 6 }, (_, i) => {
    const delay = (0.1 + i * 0.08).toFixed(2);
    const fill = i === 0 ? palette.squares[0] : palette.accents[(i - 1) % palette.accents.length];
    return `<rect x="${38 + i * 16}" y="31" width="12" height="12" rx="3" fill="${fill}" style="animation:popSq 12s ${delay}s infinite both;" />`;
  }).join('');

  const body = `
    ${sqs}
    <text x="148" y="43" font-size="15" font-weight="700" class="t-main" letter-spacing="1.5">FEATURED PROJECTS</text>
    <text x="${W - 38}" y="43" text-anchor="end" font-size="12" font-weight="700" class="t-muted">${config.projects.length} REPOS</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Featured Projects',
    palette,
    fonts,
    extraCss: '',
    body,
  });
}

async function renderProjectCard(project, index, palette, fontsLoader) {
  const W = 630;
  const H = 210;
  const descLines = wrapText(project.description, 64, 2);
  const tags = project.tags.slice(0, 3);
  const textBag = `${project.name}${descLines.join('')}${project.language}${tags.join('')}`;
  const fonts = await fontsLoader(textBag);

  const delay = (0.15 + index * 0.14).toFixed(2);
  const tagEls = [];
  let tagX = 28;
  for (const tag of tags) {
    const w = Math.max(66, tag.length * 8 + 20);
    tagEls.push(`
      <rect x="${tagX}" y="156" width="${w}" height="26" rx="6" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
      <text x="${tagX + w / 2}" y="173" text-anchor="middle" font-size="11.5" font-weight="700" class="t-muted">${esc(tag)}</text>
    `);
    tagX += w + 10;
  }

  const accentBar = Array.from({ length: 5 }, (_, i) => {
    const bDelay = (0.1 + index * 0.1 + i * 0.06).toFixed(2);
    const fill = i === 0 ? palette.squares[0] : palette.accents[(i - 1 + index) % palette.accents.length];
    return `<rect x="${28 + i * 14}" y="24" width="10" height="10" rx="2.5" fill="${fill}" style="animation:popSq 12s ${bDelay}s infinite both;" />`;
  }).join('');

  const body = `
    <g style="animation:fadeRow 12s ${delay}s infinite both;">
      ${accentBar}
      <circle cx="${W - 102}" cy="29" r="5" fill="${project.languageColor || palette.squares[3]}" />
      <text x="${W - 90}" y="33" font-size="12" font-weight="700" class="t-muted">${esc(project.language)}</text>
      <text x="28" y="68" font-size="18" font-weight="700" class="t-main">${esc(project.name)}</text>
      <text x="28" y="102" font-size="13" font-weight="400" class="t-muted">${esc(descLines[0] ?? '')}</text>
      <text x="28" y="124" font-size="13" font-weight="400" class="t-muted">${esc(descLines[1] ?? '')}</text>
      ${tagEls.join('')}
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — ${project.language}`,
    palette,
    fonts,
    extraCss: '',
    body,
  });
}

async function renderLinkCard(link, index, palette, fontsLoader) {
  const W = 304;
  const H = 84;
  const textBag = `${link.label}${link.handle}`;
  const fonts = await fontsLoader(textBag);
  const iconPath = getIconPath(link.slug);
  const delay = (0.15 + index * 0.12).toFixed(2);

  const iconColor = palette.accents[index % palette.accents.length];

  const body = `
    <g style="animation:fadeRow 12s ${delay}s infinite both;">
      <rect x="16" y="18" width="48" height="48" rx="10" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
      <g transform="translate(28, 30)">
        <path d="${iconPath}" fill="${iconColor}" />
      </g>
      <text x="78" y="38" font-size="15" font-weight="700" class="t-main">${esc(link.label)}</text>
      <text x="78" y="58" font-size="12" font-weight="400" class="t-muted">${esc(link.handle)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} — ${link.handle}`,
    palette,
    fonts,
    extraCss: '',
    body,
  });
}

async function renderFooterCard(palette, fontsLoader) {
  const W = 1280;
  const H = 112;
  const textBag = '$ git push origin mainEverything up-to-date';
  const fonts = await fontsLoader(textBag);

  const count = 24;
  const sq = 16;
  const gap = 5;
  const x0 = 330;
  const y0 = 48;
  const bars = [];

  for (let i = 0; i < count; i += 1) {
    const x = x0 + i * (sq + gap);
    const delay = (0.15 + i * 0.055).toFixed(3);
    const shade = palette.accents[Math.min(4, Math.floor((i / count) * 4.5))];
    bars.push(
      `<rect x="${x}" y="${y0}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[0]}" />`
    );
    bars.push(
      `<rect x="${x}" y="${y0}" width="${sq}" height="${sq}" rx="3.5" fill="${shade}" style="animation:popSq 12s ${delay}s infinite both;" />`
    );
  }

  const body = `
    <text x="38" y="61" font-size="14" font-weight="700" class="t-main">$ git push origin main</text>
    ${bars.join('')}
    <text x="${W - 38}" y="61" text-anchor="end" font-size="14" font-weight="700" fill="${palette.accents[1]}" style="animation:fadeRow 12s 1.55s infinite both;">Everything up-to-date</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'git push origin main — Everything up-to-date',
    palette,
    fonts,
    extraCss: '',
    body,
  });
}

function pictureTag(name, alt, width = '100%') {
  return `<img src="profile/cards/${name}-dark.svg" alt="${esc(alt)}" width="${width}">`;
}

function buildReadme(config) {
  const projectPairs = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const p1 = config.projects[i];
    const p2 = config.projects[i + 1];
    const a1 = `<a href="${p1.url}">\n${pictureTag(`project-${i}`, `${p1.name} — ${p1.language}`, '49%')}\n</a>`;
    const a2 = p2
      ? `\n<a href="${p2.url}">\n${pictureTag(`project-${i + 1}`, `${p2.name} — ${p2.language}`, '49%')}\n</a>`
      : '';
    projectPairs.push(`<p align="center">\n${a1}${a2}\n</p>`);
  }

  const linkWidth = config.links.length <= 2 ? '32%' : '23%';
  const linkTags = config.links
    .map(
      (link, i) =>
        `<a href="${link.url}">\n${pictureTag(`link-${i}`, `${link.label} (${link.handle})`, linkWidth)}\n</a>`
    )
    .join('\n');

  return `<p align="center">
${pictureTag('header', `${config.fullName} (@${config.username}) profile header`, '100%')}
</p>

<p align="center">
${pictureTag('about', 'About — Git commit log', '100%')}
</p>

<p align="center">
${pictureTag('stack', 'Tech stack tools', '100%')}
</p>

<p align="center">
${pictureTag('stats', 'GitHub stats', '49%')}
${pictureTag('languages', 'Most used languages', '49%')}
</p>

<p align="center">
${pictureTag('streak', 'GitHub contribution streak', '100%')}
</p>

<p align="center">
${pictureTag('projects-heading', 'Featured projects', '100%')}
</p>

${projectPairs.join('\n\n')}

<p align="center">
${linkTags}
</p>

<p align="center">
${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadGitHubData(config);
  const avatarPath = path.join(ROOT_DIR, config.avatar);

  const [fontRegBuf, fontBoldBuf, portraitGrid] = await Promise.all([
    fs.readFile(FONT_REG_PATH),
    fs.readFile(FONT_BOLD_PATH),
    computePortraitGrid(avatarPath),
  ]);

  const fontCache = new Map();
  const fontsLoader = async (textBag) => {
    const key = [...new Set(textBag)].sort().join('');
    if (!fontCache.has(key)) {
      fontCache.set(key, await embedFonts(fontRegBuf, fontBoldBuf, textBag));
    }
    return fontCache.get(key);
  };

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  const mode = 'dark';
  const palette = config.theme[mode];
  outputs.push([`header-${mode}.svg`, await renderHeaderCard(config, portraitGrid, palette, mode, fontsLoader)]);
  outputs.push([`about-${mode}.svg`, await renderAboutCard(config, palette, fontsLoader)]);
  outputs.push([`stack-${mode}.svg`, await renderStackCard(config, palette, fontsLoader)]);
  outputs.push([`stats-${mode}.svg`, await renderStatsCard(data, palette, fontsLoader)]);
  outputs.push([`languages-${mode}.svg`, await renderLanguagesCard(data, palette, fontsLoader)]);
  outputs.push([`streak-${mode}.svg`, await renderStreakCard(data, palette, fontsLoader)]);
  outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeading(config, palette, fontsLoader)]);

  for (let i = 0; i < config.projects.length; i += 1) {
    outputs.push([
      `project-${i}-${mode}.svg`,
      await renderProjectCard(config.projects[i], i, palette, fontsLoader),
    ]);
  }

  for (let i = 0; i < config.links.length; i += 1) {
    outputs.push([
      `link-${i}-${mode}.svg`,
      await renderLinkCard(config.links[i], i, palette, fontsLoader),
    ]);
  }

  outputs.push([`footer-${mode}.svg`, await renderFooterCard(palette, fontsLoader)]);

  const existingFiles = await fs.readdir(CARDS_DIR);
  await Promise.all(
    existingFiles
      .filter((f) => f.endsWith('-light.svg'))
      .map((f) => fs.unlink(path.join(CARDS_DIR, f)))
  );

  for (const [filename, svg] of outputs) {
    await fs.writeFile(path.join(CARDS_DIR, filename), svg, 'utf8');
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');
  console.log(`Rendered ${outputs.length} SVG cards into ${CARDS_DIR} and updated README.md (sample=${data.sample}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
