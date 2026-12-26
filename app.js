'use strict';

const STORAGE_KEY = 'screen-ruler.state.v1';
const LANG_STORAGE_KEY = 'screen-ruler.language';
const DEFAULT_PX_PER_MM = 96 / 25.4;
const CARD_W_MM = 85.6;
const CARD_H_MM = 53.98;
const CARD_R_MM = 3.18;
const MIN_PX_MM = 1.8;
const MAX_PX_MM = 10.0;
const SVG_NS = 'http://www.w3.org/2000/svg';

// ISO 261 / ISO 724 metric screw data (mm)
const SCREWS = [
  { id: 'M2',   d: 2.0, coarse: 0.40, fine: 0.25, hex: '4 mm' },
  { id: 'M2.5', d: 2.5, coarse: 0.45, fine: 0.35, hex: '5 mm' },
  { id: 'M3',   d: 3.0, coarse: 0.50, fine: 0.35, hex: '5.5 mm' },
  { id: 'M4',   d: 4.0, coarse: 0.70, fine: 0.50, hex: '7 mm' },
  { id: 'M5',   d: 5.0, coarse: 0.80, fine: 0.50, hex: '8 mm' },
  { id: 'M6',   d: 6.0, coarse: 1.00, fine: 0.75, hex: '10 mm' },
  { id: 'M8',   d: 8.0, coarse: 1.25, fine: 1.00, hex: '13 mm' },
  { id: 'M10',  d: 10.0, coarse: 1.50, fine: 1.25, hex: '16 / 17 mm' }
];

// IEC standard battery dimensions (mm)
const BATTERIES = [
  { id: 'AA',     name: 'AA (LR6)',   kind: 'cyl',  d: 14.5, l: 50.5, volt: '1.5 V', noteKey: 'batNoteAA' },
  { id: 'AAA',    name: 'AAA (LR03)', kind: 'cyl',  d: 10.5, l: 44.5, volt: '1.5 V', noteKey: 'batNoteAAA' },
  { id: 'CR2032', name: 'CR2032',     kind: 'coin', d: 20.0, t: 3.2,  volt: '3.0 V', noteKey: 'batNoteCR2032' },
  { id: 'CR2025', name: 'CR2025',     kind: 'coin', d: 20.0, t: 2.5,  volt: '3.0 V', noteKey: 'batNoteCR2025' },
  { id: 'CR1632', name: 'CR1632',     kind: 'coin', d: 16.0, t: 3.2,  volt: '3.0 V', noteKey: 'batNoteCR1632' },
  { id: 'CR2450', name: 'CR2450',     kind: 'coin', d: 24.5, t: 5.0,  volt: '3.0 V', noteKey: 'batNoteCR2450' },
  { id: '18650',  name: '18650',      kind: 'cyl',  d: 18.4, l: 65.0, volt: '3.7 V', noteKey: 'batNote18650' },
  { id: 'C',      name: 'C (LR14)',   kind: 'cyl',  d: 26.2, l: 50.0, volt: '1.5 V', noteKey: 'batNoteC' },
  { id: '9V',     name: '9V (6LR61)', kind: 'rect', w: 26.5, l: 48.5, t: 17.5, volt: '9.0 V', noteKey: 'batNote9V' }
];

const WATCH_PRESETS = [28, 31, 34, 36, 38, 40, 42, 44, 45];

// UK BS 1283 inner circumference table (mm)
const UK_SIZES = [
  ['A', 37.8], ['B', 39.1], ['C', 40.3], ['D', 41.6], ['E', 42.9],
  ['F', 44.2], ['G', 45.5], ['H', 46.8], ['I', 48.0], ['J', 48.7],
  ['K', 50.0], ['L', 51.2], ['M', 52.5], ['N', 53.8], ['O', 55.1],
  ['P', 56.3], ['Q', 57.6], ['R', 58.9], ['S', 60.2], ['T', 61.4],
  ['U', 62.7], ['V', 64.0], ['W', 65.3], ['X', 66.6], ['Y', 67.8],
  ['Z', 69.1], ['Z+1', 70.4], ['Z+2', 71.7]
];

const MODES = ['ruler', 'ring', 'screw', 'battery', 'watch', 'calib'];
const TOOL_MODES = ['ruler', 'ring', 'screw', 'battery', 'watch'];
const MODE_BUTTONS = {
  ruler: 'modeRuler', ring: 'modeRing', screw: 'modeScrew',
  battery: 'modeBattery', watch: 'modeWatch', calib: 'openCalib'
};
const MODE_PANELS = {
  ruler: 'panelRuler', ring: 'panelRing', screw: 'panelScrew',
  battery: 'panelBattery', watch: 'panelWatch', calib: 'panelCalib'
};
const DEFAULT_STATE = {
  schemaVersion: 1,
  pxPerMm: DEFAULT_PX_PER_MM,
  calibrated: false,
  calibratedAt: null,
  unit: 'metric',
  sound: true,
  edgeFlush: false,
  mode: 'ruler',
  rulerMm: 25.0,
  ringMm: 16.55,
  screwId: 'M4',
  pitchType: 'coarse',
  batteryId: 'AA',
  batteryVert: false,
  watchMm: 40.0,
  calibVert: false
};

const el = id => document.getElementById(id);

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function loadSavedState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { ...DEFAULT_STATE };
  }
  if (!raw) return { ...DEFAULT_STATE };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_STATE };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ...DEFAULT_STATE };
  }
  const px = Number(parsed.pxPerMm);
  const ruler = Number(parsed.rulerMm);
  const ring = Number(parsed.ringMm);
  const watch = Number(parsed.watchMm);
  return {
    ...DEFAULT_STATE,
    schemaVersion: 1,
    pxPerMm: Number.isFinite(px) ? clamp(px, MIN_PX_MM, MAX_PX_MM) : DEFAULT_PX_PER_MM,
    calibrated: parsed.calibrated === true,
    calibratedAt: typeof parsed.calibratedAt === 'string' ? parsed.calibratedAt : null,
    unit: parsed.unit === 'imperial' ? 'imperial' : 'metric',
    sound: parsed.sound !== false,
    edgeFlush: parsed.edgeFlush === true,
    mode: MODES.includes(parsed.mode) ? parsed.mode : 'ruler',
    rulerMm: Number.isFinite(ruler) ? clamp(ruler, 0, 220) : 25.0,
    ringMm: Number.isFinite(ring) ? clamp(ring, 12.5, 23.5) : 16.55,
    screwId: SCREWS.some(s => s.id === parsed.screwId) ? parsed.screwId : 'M4',
    pitchType: parsed.pitchType === 'fine' ? 'fine' : 'coarse',
    batteryId: BATTERIES.some(b => b.id === parsed.batteryId) ? parsed.batteryId : 'AA',
    batteryVert: parsed.batteryVert === true,
    watchMm: Number.isFinite(watch) ? clamp(watch, 24, 50) : 40.0,
    calibVert: typeof parsed.calibVert === 'boolean' ? parsed.calibVert : (window.innerWidth < 520)
  };
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 1,
      pxPerMm: Number(state.pxPerMm.toFixed(5)),
      calibrated: state.calibrated,
      calibratedAt: state.calibratedAt,
      unit: state.unit,
      sound: state.sound,
      edgeFlush: state.edgeFlush,
      mode: state.mode === 'calib' ? 'ruler' : state.mode,
      rulerMm: Number(state.rulerMm.toFixed(3)),
      ringMm: Number(state.ringMm.toFixed(3)),
      screwId: state.screwId,
      pitchType: state.pitchType,
      batteryId: state.batteryId,
      batteryVert: state.batteryVert,
      watchMm: Number(state.watchMm.toFixed(2)),
      calibVert: state.calibVert
    }));
  } catch {
    // Ignore storage quota or private-mode failures without breaking UI.
  }
}

function clearSavedState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LANG_STORAGE_KEY);
  } catch {
    // Ignore blocked browser storage.
  }
}

function createSvg(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = String(text);
  return node;
}

// ---------- State & Language ----------
const state = loadSavedState();
if (!state.calibrated && window.innerWidth < 520) {
  state.calibVert = true;
}
const frozen = { ruler: false, ring: false, watch: false };
let calibDraftPxPerMm = state.pxPerMm;
let calibOrientTouched = false;
let lastToolMode = TOOL_MODES.includes(state.mode) ? state.mode : 'ruler';
let rulerTareMm = 0;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try {
  choice ||= matchLanguage(localStorage.getItem(LANG_STORAGE_KEY));
} catch {}

// Exposed so site.js avoids reloading while a measurement is frozen.
window.__screenRulerBusy = () => frozen.ruler || frozen.ring || frozen.watch || state.mode === 'calib';

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t(key) {
  const lang = currentLang();
  return (messages[lang] && messages[lang][key]) || messages.en[key] || key;
}

// ---------- Web Audio Mechanical Ratchet Click ----------
let audioCtx = null;
let lastDetent = null;
let toastTimer = null;

function ensureAudio() {
  if (!state.sound) return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try { audioCtx = new Ctor(); } catch { return null; }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTick(major = false) {
  if (!state.sound) return;
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const f0 = major ? 1280 : 2150;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(major ? 420 : 680, now + 0.016);
    gain.gain.setValueAtTime(major ? 0.095 : 0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + (major ? 0.024 : 0.016));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  } catch {
    // Audio failures never disrupt measurement.
  }
}

function suspendAudio() {
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {});
  }
}

function closeAudio() {
  if (audioCtx) {
    try { audioCtx.close().catch(() => {}); } catch {}
    audioCtx = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') suspendAudio();
});
window.addEventListener('pagehide', closeAudio);

function tickOnStep(key, detent, major = false) {
  const token = key + ':' + detent;
  if (lastDetent === token) return;
  lastDetent = token;
  playTick(major);
}

// ---------- Formatting Helpers ----------
function gcd(a, b) {
  let x = Math.abs(a), y = Math.abs(b);
  while (y) { const tmp = x % y; x = y; y = tmp; }
  return x || 1;
}

function formatInchFraction16(mm) {
  const sign = mm < 0 ? '−' : '';
  const inches = Math.abs(mm) / 25.4;
  const total16 = Math.round(inches * 16);
  const whole = Math.floor(total16 / 16);
  const rem = total16 % 16;
  if (rem === 0) return sign + whole + '"';
  const d = gcd(rem, 16);
  const frac = (rem / d) + '/' + (16 / d);
  return sign + (whole > 0 ? whole + ' ' : '') + frac + '"';
}

function ringLookup(diaMm) {
  const circ = Math.PI * diaMm;
  const eu = Math.round(circ);
  const usNum = (diaMm - 11.63) / 0.8128;
  const usRounded = Math.round(usNum * 4) / 4;
  const usText = usRounded > 0 ? (Number.isInteger(usRounded) ? usRounded.toFixed(1) : usRounded.toString()) : '—';
  // JIS / TW standard ring size: #1 ≈ 13.0 mm, +1 size ≈ +0.333 mm
  const twNum = Math.round(1 + (diaMm - 13.0) * 3);
  const twText = twNum >= 1 ? '#' + twNum : '—';
  let ukLabel = '—';
  let best = Infinity;
  for (const [label, c] of UK_SIZES) {
    const diff = Math.abs(circ - c);
    if (diff < best) { best = diff; ukLabel = label; }
    const halfDiff = Math.abs(circ - (c + 0.625));
    if (halfDiff < best && label !== 'Z+2') { best = halfDiff; ukLabel = label + ' 1/2'; }
  }
  return { circ, eu, usText, twText, ukLabel };
}

function estimatedStrapWidth(caseMm) {
  if (caseMm <= 30) return 14;
  if (caseMm <= 34.5) return 16;
  if (caseMm <= 38.5) return 18;
  if (caseMm <= 41.5) return 20;
  if (caseMm <= 44.5) return 22;
  return 24;
}

// Safe rich-text paragraph (**bold** only) with zero innerHTML risk.
function renderBoldParagraph(node, text) {
  node.replaceChildren();
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      node.append(strong);
    } else if (part) {
      node.append(document.createTextNode(part));
    }
  }
}

function showToast(text) {
  const toast = el('toast');
  toast.textContent = text;
  toast.hidden = false;
  if (typeof toast.showPopover === 'function') {
    try {
      if (toast.matches(':popover-open')) toast.hidePopover();
      toast.showPopover();
    } catch {}
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (typeof toast.hidePopover === 'function') {
      try {
        if (toast.matches(':popover-open')) toast.hidePopover();
      } catch {}
    }
    toast.hidden = true;
  }, 1800);
}

// ---------- Dynamic Chips Setup ----------
function buildStaticChips() {
  const screwBox = el('screwChips');
  screwBox.replaceChildren();
  for (const s of SCREWS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.screw = s.id;
    btn.textContent = s.id;
    btn.onclick = () => {
      state.screwId = s.id;
      playTick(true);
      persistState();
      renderScrew();
    };
    screwBox.append(btn);
  }

  const batBox = el('batteryChips');
  batBox.replaceChildren();
  for (const b of BATTERIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.battery = b.id;
    btn.textContent = b.id;
    btn.onclick = () => {
      state.batteryId = b.id;
      playTick(true);
      persistState();
      renderBattery();
    };
    batBox.append(btn);
  }

  const watchBox = el('watchChips');
  watchBox.replaceChildren();
  for (const d of WATCH_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.watch = String(d);
    btn.textContent = d + ' mm';
    btn.onclick = () => {
      if (frozen.watch) return;
      state.watchMm = d;
      playTick(true);
      persistState();
      renderWatch();
    };
    watchBox.append(btn);
  }
}

// ---------- Rendering: Ruler ----------
function rulerMetrics() {
  const svg = el('rulerSvg');
  const width = Math.max(300, Math.round(svg.parentElement?.clientWidth || 640));
  const height = 212;
  const zeroX = state.edgeFlush ? 4 : 18;
  const usablePx = Math.max(100, width - zeroX - 16);
  const maxMm = Math.floor((usablePx / state.pxPerMm) * 2) / 2;
  return { width, height, zeroX, usablePx, maxMm };
}

function renderRuler() {
  const svg = el('rulerSvg');
  const { width, height, zeroX, maxMm } = rulerMetrics();
  if (state.rulerMm > maxMm) state.rulerMm = Math.max(0, maxMm);
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-label', t('rulerAria'));
  svg.replaceChildren();

  const px = state.pxPerMm;
  const cursorX = zeroX + state.rulerMm * px;
  const hasTare = rulerTareMm > 0;
  const originX = hasTare ? zeroX + rulerTareMm * px : zeroX;

  // Shaded span fill from origin (0 or Tare) to cursor for instant visual comparison
  const spanLeft = Math.min(originX, cursorX);
  const spanW = Math.abs(cursorX - originX);
  if (spanW > 0) {
    svg.append(createSvg('rect', {
      x: spanLeft, y: 0, width: spanW, height: height - 30,
      fill: 'rgba(180, 76, 46, 0.08)'
    }));
  }

  // Zero datum bar
  svg.append(createSvg('line', {
    x1: zeroX, y1: 0, x2: zeroX, y2: height - 30,
    stroke: '#1e2421', 'stroke-width': 2
  }));

  // Relative tare reference line when active
  if (hasTare) {
    svg.append(createSvg('line', {
      x1: originX, y1: 0, x2: originX, y2: height - 30,
      stroke: '#1e2421', 'stroke-width': 1.6, 'stroke-dasharray': '4 3'
    }));
  }

  // Top precision etched scale
  if (state.unit === 'metric') {
    const wholeMm = Math.floor(maxMm);
    for (let mm = 0; mm <= wholeMm; mm++) {
      const x = zeroX + mm * px;
      const isCm = mm % 10 === 0;
      const is5 = mm % 5 === 0;
      const tickTop = isCm ? 38 : is5 ? 26 : 16;
      svg.append(createSvg('line', {
        x1: x, y1: 0, x2: x, y2: tickTop,
        stroke: '#1e2421', 'stroke-width': isCm ? 1.5 : is5 ? 1.15 : 0.85,
        'stroke-opacity': isCm ? 0.95 : is5 ? 0.82 : 0.62
      }));
      // Mirror subtle bottom edge ticks (cm & 5 mm) for placing objects at bottom
      if (is5) {
        const bLen = isCm ? 18 : 11;
        svg.append(createSvg('line', {
          x1: x, y1: height - 30 - bLen, x2: x, y2: height - 30,
          stroke: '#1e2421', 'stroke-width': isCm ? 1.3 : 0.9, 'stroke-opacity': 0.5
        }));
      }
      if (isCm) {
        const label = String(mm / 10);
        const lx = mm === 0 ? x + 5 : x;
        svg.append(createSvg('text', {
          x: lx, y: 55, 'text-anchor': mm === 0 ? 'start' : 'middle',
          fill: '#1e2421', 'font-size': 13, 'font-weight': 700,
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
        }, label));
      }
    }
    svg.append(createSvg('text', {
      x: width - 10, y: 55, 'text-anchor': 'end',
      fill: '#4c5550', 'font-size': 11, 'font-weight': 700,
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    }, 'cm'));
  } else {
    const pxPerIn = px * 25.4;
    const max16 = Math.floor(maxMm / 25.4 * 16);
    for (let i = 0; i <= max16; i++) {
      const x = zeroX + (i / 16) * pxPerIn;
      const isIn = i % 16 === 0;
      const isHalf = i % 8 === 0;
      const isQtr = i % 4 === 0;
      const isEighth = i % 2 === 0;
      const len = isIn ? 42 : isHalf ? 32 : isQtr ? 24 : isEighth ? 18 : 12;
      svg.append(createSvg('line', {
        x1: x, y1: 0, x2: x, y2: len,
        stroke: '#1e2421',
        'stroke-width': isIn ? 1.6 : isHalf ? 1.25 : isQtr ? 1.05 : 0.8,
        'stroke-opacity': isIn ? 0.96 : isHalf ? 0.88 : isQtr ? 0.78 : 0.58
      }));
      if (isIn) {
        svg.append(createSvg('text', {
          x: i === 0 ? x + 5 : x, y: 59, 'text-anchor': i === 0 ? 'start' : 'middle',
          fill: '#1e2421', 'font-size': 13, 'font-weight': 700,
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
        }, String(i / 16)));
      } else if (isHalf && pxPerIn > 70) {
        svg.append(createSvg('text', {
          x, y: 46, 'text-anchor': 'middle',
          fill: '#4c5550', 'font-size': 10, 'font-weight': 600,
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
        }, '1/2'));
      } else if (isQtr && pxPerIn > 120) {
        svg.append(createSvg('text', {
          x, y: 38, 'text-anchor': 'middle',
          fill: '#4c5550', 'font-size': 9, 'font-weight': 600,
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
        }, (i % 16 === 4 ? '1/4' : '3/4')));
      }
      if (isQtr) {
        svg.append(createSvg('line', {
          x1: x, y1: height - 30 - (isIn ? 18 : 11), x2: x, y2: height - 30,
          stroke: '#1e2421', 'stroke-width': isIn ? 1.3 : 0.9, 'stroke-opacity': 0.5
        }));
      }
    }
    svg.append(createSvg('text', {
      x: width - 10, y: 59, 'text-anchor': 'end',
      fill: '#4c5550', 'font-size': 11, 'font-weight': 700,
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    }, 'in'));
  }

  // Span dimension arrow in lower band
  const dimY = 122;
  if (spanW > 18) {
    const dimRight = spanLeft + spanW;
    svg.append(createSvg('line', {
      x1: spanLeft, y1: dimY, x2: dimRight, y2: dimY,
      stroke: '#b44c2e', 'stroke-width': 1.5
    }));
    svg.append(createSvg('path', {
      d: `M ${spanLeft + 6} ${dimY - 4} L ${spanLeft} ${dimY} L ${spanLeft + 6} ${dimY + 4}`,
      fill: 'none', stroke: '#b44c2e', 'stroke-width': 1.5
    }));
    svg.append(createSvg('path', {
      d: `M ${dimRight - 6} ${dimY - 4} L ${dimRight} ${dimY} L ${dimRight - 6} ${dimY + 4}`,
      fill: 'none', stroke: '#b44c2e', 'stroke-width': 1.5
    }));
  }

  // Subtle etched center watermark reading inside span or next to cursor
  const deltaMm = hasTare ? state.rulerMm - rulerTareMm : state.rulerMm;
  const deltaPrefix = hasTare ? 'Δ ' : '';
  const spanLabel = state.unit === 'metric'
    ? deltaPrefix + deltaMm.toFixed(1) + ' mm'
    : deltaPrefix + formatInchFraction16(deltaMm);
  const labelSideRight = cursorX < width - 96;
  svg.append(createSvg('text', {
    x: labelSideRight ? cursorX + 10 : cursorX - 10,
    y: 102,
    'text-anchor': labelSideRight ? 'start' : 'end',
    fill: '#923a20',
    'font-size': 13,
    'font-weight': 700,
    'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  }, spanLabel));

  // Bottom engraved track bar & thumb grip tab
  svg.append(createSvg('rect', {
    x: 0, y: height - 30, width, height: 30,
    fill: 'rgba(30, 36, 33, 0.08)'
  }));
  svg.append(createSvg('line', {
    x1: 0, y1: height - 30, x2: width, y2: height - 30,
    stroke: 'rgba(30, 36, 33, 0.2)', 'stroke-width': 1
  }));

  // Hairline vermilion vernier cursor
  svg.append(createSvg('line', {
    x1: cursorX, y1: 0, x2: cursorX, y2: height,
    stroke: '#b44c2e', 'stroke-width': 2
  }));
  // Machined thumb handle diamond/tab on bottom rail
  const tabW = 36;
  const tabX = clamp(cursorX - tabW / 2, 2, width - tabW - 2);
  svg.append(createSvg('rect', {
    x: tabX, y: height - 26, width: tabW, height: 22, rx: 5,
    fill: frozen.ruler ? '#4c5550' : '#b44c2e'
  }));
  for (const offset of [-5, 0, 5]) {
    svg.append(createSvg('line', {
      x1: tabX + tabW / 2 + offset, y1: height - 20,
      x2: tabX + tabW / 2 + offset, y2: height - 10,
      stroke: '#f7f6f2', 'stroke-width': 1.5, 'stroke-linecap': 'round'
    }));
  }

  // Update readouts
  const mm = deltaMm;
  const cm = mm / 10;
  const inches = mm / 25.4;
  if (state.unit === 'metric') {
    el('rulerPrimary').textContent = (hasTare ? 'Δ ' : '') + mm.toFixed(1) + ' mm';
    el('rulerSecondary').textContent = cm.toFixed(2) + ' cm';
    el('rulerTertiary').textContent = hasTare
      ? `0→${state.rulerMm.toFixed(1)} mm`
      : `${formatInchFraction16(mm)} (${inches.toFixed(3)} in)`;
  } else {
    el('rulerPrimary').textContent = (hasTare ? 'Δ ' : '') + formatInchFraction16(mm);
    el('rulerSecondary').textContent = inches.toFixed(3) + ' in';
    el('rulerTertiary').textContent = hasTare
      ? `0→${formatInchFraction16(state.rulerMm)}`
      : `${mm.toFixed(1)} mm (${cm.toFixed(2)} cm)`;
  }

  el('rulerZero').classList.toggle('is-active', hasTare);
  el('rulerZero').setAttribute('aria-pressed', String(hasTare));

  el('unitMetric').classList.toggle('is-active', state.unit === 'metric');
  el('unitMetric').setAttribute('aria-pressed', String(state.unit === 'metric'));
  el('unitImperial').classList.toggle('is-active', state.unit === 'imperial');
  el('unitImperial').setAttribute('aria-pressed', String(state.unit === 'imperial'));

  el('edgeOffsetBtn').classList.toggle('is-active', state.edgeFlush);
  el('edgeOffsetBtn').setAttribute('aria-pressed', String(state.edgeFlush));
  el('edgeOffsetBtn').textContent = t(state.edgeFlush ? 'edgeFlushBtn' : 'edgeInsetBtn');

  el('rulerStage').classList.toggle('is-frozen', frozen.ruler);
  el('rulerFrozenTag').hidden = !frozen.ruler;
  el('rulerFreeze').classList.toggle('is-frozen', frozen.ruler);
  el('rulerFreeze').setAttribute('aria-pressed', String(frozen.ruler));
  el('rulerFreezeLabel').textContent = t(frozen.ruler ? 'unfreeze' : 'freeze');

  el('soundToggle').classList.toggle('is-on', state.sound);
  el('soundToggle').setAttribute('aria-pressed', String(state.sound));
  el('soundToggle').setAttribute('aria-label', t(state.sound ? 'soundOnLabel' : 'soundOffLabel'));
  el('soundWave').style.display = state.sound ? '' : 'none';
}

// ---------- Rendering: Ring Gauge ----------
function renderRing() {
  const svg = el('ringSvg');
  const width = Math.max(300, Math.round(svg.parentElement?.clientWidth || 640));
  const rPx = (state.ringMm * state.pxPerMm) / 2;
  // Lock stage height to max ring diameter (23.5 mm) so slider & buttons never shift while dragging.
  const maxDiaPx = 23.5 * state.pxPerMm;
  const height = Math.max(260, Math.ceil(maxDiaPx + 90));
  const cx = width / 2;
  const cy = height / 2;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-label', t('ringAria'));
  svg.replaceChildren();

  // Crosshair registration guides
  svg.append(createSvg('line', { x1: 20, y1: cy, x2: width - 20, y2: cy, stroke: '#1e2421', 'stroke-opacity': 0.16, 'stroke-dasharray': '4 4' }));
  svg.append(createSvg('line', { x1: cx, y1: 16, x2: cx, y2: height - 16, stroke: '#1e2421', 'stroke-opacity': 0.16, 'stroke-dasharray': '4 4' }));

  // Subtle shaded ring band to help inner edge pop under metallic ring
  svg.append(createSvg('circle', {
    cx, cy, r: rPx + 6, fill: 'none', stroke: 'rgba(30, 36, 33, 0.08)', 'stroke-width': 12
  }));
  // Exact true-scale INNER diameter circle
  svg.append(createSvg('circle', {
    cx, cy, r: rPx, fill: 'rgba(247, 246, 242, 0.55)', stroke: frozen.ring ? '#4c5550' : '#b44c2e', 'stroke-width': 2
  }));

  // Diameter caliper line inside circle
  svg.append(createSvg('line', { x1: cx - rPx, y1: cy, x2: cx + rPx, y2: cy, stroke: '#1e2421', 'stroke-width': 1, 'stroke-opacity': 0.6 }));
  svg.append(createSvg('text', {
    x: cx, y: cy - 6, 'text-anchor': 'middle', fill: '#1e2421',
    'font-size': 12, 'font-weight': 700,
    'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  }, `Ø ${state.ringMm.toFixed(2)} mm`));

  const info = ringLookup(state.ringMm);
  el('ringDia').textContent = state.ringMm.toFixed(2) + ' mm';
  el('ringCirc').textContent = info.circ.toFixed(1) + ' mm';
  el('ringTW').textContent = info.twText;
  el('ringUS').textContent = info.usText;
  el('ringEU').textContent = String(info.eu);
  el('ringUK').textContent = info.ukLabel;
  el('ringSlider').value = String(state.ringMm);
  el('ringSlider').disabled = frozen.ring;
  el('ringStage').classList.toggle('is-frozen', frozen.ring);
  el('ringFreeze').classList.toggle('is-frozen', frozen.ring);
  el('ringFreeze').setAttribute('aria-pressed', String(frozen.ring));
  el('ringFreezeLabel').textContent = t(frozen.ring ? 'unfreeze' : 'freeze');
}

// ---------- Rendering: Screw Diameter & Thread Pitch Comb ----------
function renderScrew() {
  const screw = SCREWS.find(s => s.id === state.screwId) || SCREWS[3];
  const pitch = state.pitchType === 'fine' ? screw.fine : screw.coarse;
  const px = state.pxPerMm;
  const svg = el('screwSvg');
  const width = Math.max(320, Math.round(svg.parentElement?.clientWidth || 640));
  // Top section: M2–M10 diameter slot & circle gallery (auto-wraps to 2 rows on high-DPI narrow screens)
  const totalSlotsW = SCREWS.reduce((acc, s) => acc + s.d * px, 0);
  const twoRows = totalSlotsW + 8 * (SCREWS.length - 1) > width - 24;
  const rows = twoRows ? [SCREWS.slice(0, 5), SCREWS.slice(5)] : [SCREWS];
  const rowStep = 132;
  const dividerY = twoRows ? 316 : 186;
  const combY = dividerY + 40;
  const height = combY + 80;

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-label', t('screwAria'));
  svg.replaceChildren();

  svg.append(createSvg('text', {
    x: 16, y: 22, fill: '#4c5550', 'font-size': 11, 'font-weight': 700,
    'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  }, 'ISO METRIC Ø (M2 – M10)'));

  rows.forEach((row, rIdx) => {
    const rowW = row.reduce((acc, s) => acc + s.d * px, 0);
    const gap = row.length > 1
      ? Math.max(10, Math.min(28, (width - 32 - rowW) / (row.length - 1)))
      : 0;
    let sx = Math.max(16, (width - (rowW + gap * Math.max(0, row.length - 1))) / 2);
    const baseLine = 94 + rIdx * rowStep;

    for (const s of row) {
      const dPx = s.d * px;
      const isSel = s.id === screw.id;
      const slotH = 50;
      const g = createSvg('g', { 'data-screw': s.id, style: 'cursor: pointer' });
      // Invisible wider hit zone for comfortable touch selection
      const hitW = Math.max(dPx + 10, 32);
      g.append(createSvg('rect', {
        x: sx + dPx / 2 - hitW / 2, y: baseLine - slotH - 4, width: hitW, height: 132,
        fill: 'transparent'
      }));
      // Vertical shank slot cutout (exact physical width = d mm)
      g.append(createSvg('rect', {
        x: sx, y: baseLine - slotH, width: dPx, height: slotH,
        fill: isSel ? 'rgba(180, 76, 46, 0.22)' : 'rgba(30, 36, 33, 0.14)',
        stroke: isSel ? '#b44c2e' : '#1e2421',
        'stroke-width': isSel ? 1.8 : 1
      }));
      // Circle footprint centered below slot with generous breathing room
      g.append(createSvg('circle', {
        cx: sx + dPx / 2, cy: baseLine + 35, r: dPx / 2,
        fill: isSel ? '#b44c2e' : 'rgba(30, 36, 33, 0.2)',
        stroke: isSel ? '#923a20' : '#1e2421',
        'stroke-width': 1
      }));
      g.append(createSvg('text', {
        x: sx + dPx / 2, y: baseLine + 74, 'text-anchor': 'middle',
        fill: isSel ? '#923a20' : '#1e2421',
        'font-size': isSel ? 12 : 10, 'font-weight': 700,
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
      }, s.id));
      g.addEventListener('click', () => {
        if (state.screwId === s.id) return;
        state.screwId = s.id;
        playTick(true);
        persistState();
        renderScrew();
      });
      svg.append(g);
      sx += dPx + gap;
    }
  });

  // Divider line
  svg.append(createSvg('line', { x1: 16, y1: dividerY, x2: width - 16, y2: dividerY, stroke: 'rgba(30, 36, 33, 0.18)', 'stroke-width': 1 }));

  // Lower section: True-scale ISO 60° sawtooth thread pitch comb
  const combX = 20;
  const combW = width - 40;
  svg.append(createSvg('text', {
    x: combX, y: dividerY + 22, fill: '#4c5550', 'font-size': 11, 'font-weight': 700,
    'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  }, `${screw.id} · P = ${pitch.toFixed(2)} mm (${t(state.pitchType === 'fine' ? 'pitchFine' : 'pitchCoarse')})`));

  const pitchPx = pitch * px;
  const toothH = clamp(pitchPx * 0.866, 8, 22);
  const count = Math.floor(combW / pitchPx);
  let dPath = `M ${combX} ${combY + toothH + 28} L ${combX} ${combY + toothH}`;
  for (let i = 0; i < count; i++) {
    const x0 = combX + i * pitchPx;
    dPath += ` L ${x0 + pitchPx * 0.5} ${combY} L ${x0 + pitchPx} ${combY + toothH}`;
  }
  const endX = combX + count * pitchPx;
  dPath += ` L ${endX} ${combY + toothH + 28} Z`;
  svg.append(createSvg('path', {
    d: dPath, fill: 'rgba(30, 36, 33, 0.14)', stroke: '#b44c2e', 'stroke-width': 1.4
  }));

  // 10-thread span callout (10P)
  const span10Px = Math.min(10 * pitchPx, count * pitchPx);
  if (count >= 10) {
    const yCall = combY + toothH + 44;
    svg.append(createSvg('line', { x1: combX, y1: yCall, x2: combX + span10Px, y2: yCall, stroke: '#1e2421', 'stroke-width': 1.4 }));
    svg.append(createSvg('line', { x1: combX, y1: yCall - 6, x2: combX, y2: yCall + 6, stroke: '#1e2421', 'stroke-width': 1.4 }));
    svg.append(createSvg('line', { x1: combX + span10Px, y1: yCall - 6, x2: combX + span10Px, y2: yCall + 6, stroke: '#1e2421', 'stroke-width': 1.4 }));
    svg.append(createSvg('text', {
      x: combX + span10Px + 8, y: yCall + 4, fill: '#1e2421', 'font-size': 11, 'font-weight': 700,
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    }, `10P = ${(pitch * 10).toFixed(1)} mm`));
  }

  for (const btn of el('screwChips').querySelectorAll('button')) {
    const active = btn.dataset.screw === screw.id;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  el('pitchCoarse').classList.toggle('is-active', state.pitchType === 'coarse');
  el('pitchCoarse').setAttribute('aria-pressed', String(state.pitchType === 'coarse'));
  el('pitchFine').classList.toggle('is-active', state.pitchType === 'fine');
  el('pitchFine').setAttribute('aria-pressed', String(state.pitchType === 'fine'));

  el('screwTitle').textContent = screw.id;
  el('screwDia').textContent = screw.d.toFixed(1) + ' mm';
  el('screwPitch').textContent = pitch.toFixed(2) + ' mm';
  el('screwSpan10').textContent = (pitch * 10).toFixed(1) + ' mm';
  el('screwHex').textContent = screw.hex;
}

// ---------- Rendering: Batteries ----------
function renderBattery() {
  const b = BATTERIES.find(x => x.id === state.batteryId) || BATTERIES[0];
  const px = state.pxPerMm;
  const svg = el('batterySvg');
  const width = Math.max(300, Math.round(svg.parentElement?.clientWidth || 640));
  const extraH = b.kind === 'coin' ? 92 : 0;
  // Auto-rotate long cells (e.g. 18650) vertically if horizontal length exceeds stage width at high DPI.
  const autoVert = b.kind !== 'coin' && (b.l * px > width - 32);
  const vert = state.batteryVert || autoVert;
  let bodyH = 260;

  if (b.kind === 'cyl' && vert) {
    bodyH = Math.max(280, Math.ceil(b.l * px + 76));
  } else if (b.kind === 'rect' && vert) {
    bodyH = Math.max(260, Math.ceil(b.l * px + 76));
  } else if (b.kind === 'cyl') {
    bodyH = Math.max(220, Math.ceil(b.d * px + 130));
  } else if (b.kind === 'rect') {
    bodyH = Math.max(240, Math.ceil(b.w * px + 130));
  } else {
    bodyH = Math.max(210, Math.ceil(b.d * px + 96)) + extraH;
  }

  svg.setAttribute('viewBox', `0 0 ${width} ${bodyH}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(bodyH));
  svg.setAttribute('aria-label', t('batteryAria'));
  svg.replaceChildren();

  const cx = width / 2;
  const midY = b.kind === 'coin' ? (bodyH - extraH) / 2 : bodyH / 2;

  if (b.kind === 'cyl') {
    const bw = (vert ? b.d : b.l) * px;
    const bh = (vert ? b.l : b.d) * px;
    const x0 = cx - bw / 2;
    const y0 = midY - bh / 2;
    // Main cylinder body outline
    svg.append(createSvg('rect', {
      x: x0, y: y0, width: bw, height: bh, rx: Math.min(8, Math.min(bw, bh) * 0.1),
      fill: 'rgba(247, 246, 242, 0.55)', stroke: '#b44c2e', 'stroke-width': 2, 'stroke-dasharray': '6 4'
    }));
    // Positive terminal nib indicator
    if (!vert) {
      const nibH = Math.max(8, bh * 0.34);
      svg.append(createSvg('rect', {
        x: x0 + bw, y: midY - nibH / 2, width: 5, height: nibH, rx: 1.5, fill: '#b44c2e'
      }));
      svg.append(createSvg('text', {
        x: x0 + bw - 14, y: midY + 5, 'text-anchor': 'end', fill: '#923a20',
        'font-size': 16, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
      }, '+'));
      svg.append(createSvg('text', {
        x: x0 + 14, y: midY + 5, 'text-anchor': 'start', fill: '#4c5550',
        'font-size': 16, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
      }, '−'));
    } else {
      const nibW = Math.max(8, bw * 0.34);
      svg.append(createSvg('rect', {
        x: cx - nibW / 2, y: y0 - 5, width: nibW, height: 5, rx: 1.5, fill: '#b44c2e'
      }));
      svg.append(createSvg('text', {
        x: cx, y: y0 + 20, 'text-anchor': 'middle', fill: '#923a20',
        'font-size': 16, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
      }, '+'));
      svg.append(createSvg('text', {
        x: cx, y: y0 + bh - 10, 'text-anchor': 'middle', fill: '#4c5550',
        'font-size': 16, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
      }, '−'));
    }
    svg.append(createSvg('text', {
      x: cx, y: y0 + bh + 22, 'text-anchor': 'middle', fill: '#1e2421',
      'font-size': 12, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
    }, `${b.name}  ·  Ø${b.d} × ${b.l} mm`));
  } else if (b.kind === 'rect') {
    const bw = (vert ? b.w : b.l) * px;
    const bh = (vert ? b.l : b.w) * px;
    const x0 = cx - bw / 2;
    const y0 = midY - bh / 2;
    svg.append(createSvg('rect', {
      x: x0, y: y0, width: bw, height: bh, rx: 6,
      fill: 'rgba(247, 246, 242, 0.55)', stroke: '#b44c2e', 'stroke-width': 2, 'stroke-dasharray': '6 4'
    }));
    svg.append(createSvg('text', {
      x: cx, y: midY + 4, 'text-anchor': 'middle', fill: '#1e2421',
      'font-size': 12, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
    }, `${b.w} × ${b.l} mm`));
    svg.append(createSvg('text', {
      x: cx, y: y0 + bh + 22, 'text-anchor': 'middle', fill: '#4c5550',
      'font-size': 11, 'font-weight': 600, 'font-family': 'ui-monospace, monospace'
    }, `T = ${b.t} mm`));
  } else {
    // Coin cell top circle + side thickness comparison bar
    const r = (b.d * px) / 2;
    svg.append(createSvg('circle', {
      cx, cy: midY - 6, r,
      fill: 'rgba(247, 246, 242, 0.55)', stroke: '#b44c2e', 'stroke-width': 2, 'stroke-dasharray': '5 3'
    }));
    svg.append(createSvg('text', {
      x: cx, y: midY - 2, 'text-anchor': 'middle', fill: '#1e2421',
      'font-size': 12, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
    }, `Ø${b.d} mm`));

    // Side-edge thickness comparison strip (2.5 vs 3.2 vs 5.0 mm)
    const stripY = bodyH - 58;
    svg.append(createSvg('line', { x1: 20, y1: stripY - 24, x2: width - 20, y2: stripY - 24, stroke: 'rgba(30,36,33,0.16)' }));
    const coins = [
      { label: '2.5 mm (2025)', t: 2.5, match: b.t === 2.5 },
      { label: '3.2 mm (2032/1632)', t: 3.2, match: b.t === 3.2 },
      { label: '5.0 mm (2450)', t: 5.0, match: b.t === 5.0 }
    ];
    const colW = (width - 40) / 3;
    coins.forEach((c, idx) => {
      const gx = 20 + colW * idx + colW / 2;
      const barW = Math.min(colW - 24, 62);
      const barH = c.t * px;
      svg.append(createSvg('rect', {
        x: gx - barW / 2, y: stripY + 12 - barH, width: barW, height: barH, rx: 1.5,
        fill: c.match ? '#b44c2e' : 'rgba(30, 36, 33, 0.28)'
      }));
      svg.append(createSvg('text', {
        x: gx, y: stripY + 29, 'text-anchor': 'middle',
        fill: c.match ? '#923a20' : '#4c5550', 'font-size': 10, 'font-weight': 700,
        'font-family': 'ui-monospace, monospace'
      }, c.label));
    });
  }

  for (const btn of el('batteryChips').querySelectorAll('button')) {
    const active = btn.dataset.battery === b.id;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  el('batteryOrient').disabled = b.kind === 'coin' || autoVert;
  el('batteryOrient').setAttribute('aria-pressed', String(vert));

  el('batName').textContent = b.name;
  el('batDims').textContent = b.kind === 'cyl'
    ? `Ø${b.d} × ${b.l} mm`
    : b.kind === 'coin'
      ? `Ø${b.d} × ${b.t} mm`
      : `${b.w} × ${b.l} × ${b.t} mm`;
  el('batVolt').textContent = b.volt;
  el('batNotes').textContent = t(b.noteKey);
}

// ---------- Rendering: Watch Case Diameter & Strap Gauge ----------
function renderWatch() {
  const svg = el('watchSvg');
  const px = state.pxPerMm;
  const width = Math.max(300, Math.round(svg.parentElement?.clientWidth || 640));
  const rPx = (state.watchMm * px) / 2;
  const lugMm = state.watchMm * 1.18;
  const lugHalfPx = (lugMm * px) / 2;
  const strapMm = estimatedStrapWidth(state.watchMm);
  // Lock stage height to max 50 mm case + lug-to-lug so slider & buttons stay stationary while dragging.
  const maxLugPx = 50 * 1.18 * px;
  const height = Math.max(300, Math.ceil(maxLugPx + 128));
  const cx = width / 2;
  const cy = (height - 64) / 2;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-label', t('watchAria'));
  svg.replaceChildren();

  // Subtle lug-to-lug bracket
  const lugW = strapMm * px;
  svg.append(createSvg('rect', {
    x: cx - lugW / 2, y: cy - lugHalfPx, width: lugW, height: lugHalfPx * 2, rx: 4,
    fill: 'rgba(30, 36, 33, 0.06)', stroke: '#1e2421', 'stroke-opacity': 0.28, 'stroke-dasharray': '4 3'
  }));
  // Subtle crown stub on right (for reference only; diameter excludes crown)
  svg.append(createSvg('rect', {
    x: cx + rPx, y: cy - 6, width: 6, height: 12, rx: 2,
    fill: 'rgba(30, 36, 33, 0.25)'
  }));
  // True-scale bezel circle
  svg.append(createSvg('circle', {
    cx, cy, r: rPx,
    fill: 'rgba(247, 246, 242, 0.65)', stroke: frozen.watch ? '#4c5550' : '#b44c2e', 'stroke-width': 2.2
  }));
  // Subtle inner dial ring and 12/3/6/9 indices
  svg.append(createSvg('circle', {
    cx, cy, r: Math.max(10, rPx - 6),
    fill: 'none', stroke: '#1e2421', 'stroke-opacity': 0.24, 'stroke-width': 1
  }));
  for (let a = 0; a < 4; a++) {
    const rad = (a * Math.PI) / 2;
    const rOut = Math.max(10, rPx - 6);
    const rIn = Math.max(6, rPx - 14);
    svg.append(createSvg('line', {
      x1: cx + Math.cos(rad) * rIn, y1: cy + Math.sin(rad) * rIn,
      x2: cx + Math.cos(rad) * rOut, y2: cy + Math.sin(rad) * rOut,
      stroke: '#1e2421', 'stroke-width': 1.6, 'stroke-opacity': 0.7
    }));
  }
  svg.append(createSvg('text', {
    x: cx, y: cy + 5, 'text-anchor': 'middle', fill: '#1e2421',
    'font-size': 13, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
  }, `Ø ${state.watchMm.toFixed(1)} mm`));

  // Lower strap-width tick gauge (16 / 18 / 20 / 22 / 24 mm)
  const gy = height - 40;
  svg.append(createSvg('line', { x1: 20, y1: gy - 18, x2: width - 20, y2: gy - 18, stroke: 'rgba(30,36,33,0.16)' }));
  const strapWidths = [16, 18, 20, 22, 24];
  const gStart = Math.max(24, cx - (24 * px) / 2);
  svg.append(createSvg('line', { x1: gStart, y1: gy, x2: gStart + 24 * px, y2: gy, stroke: '#1e2421', 'stroke-width': 1.6 }));
  svg.append(createSvg('line', { x1: gStart, y1: gy - 10, x2: gStart, y2: gy + 10, stroke: '#1e2421', 'stroke-width': 1.8 }));
  for (const wMm of strapWidths) {
    const tx = gStart + wMm * px;
    const isHit = wMm === strapMm;
    svg.append(createSvg('line', {
      x1: tx, y1: gy - (isHit ? 12 : 7), x2: tx, y2: gy + (isHit ? 12 : 7),
      stroke: isHit ? '#b44c2e' : '#1e2421', 'stroke-width': isHit ? 2 : 1.1
    }));
    svg.append(createSvg('text', {
      x: tx, y: gy + 26, 'text-anchor': 'middle',
      fill: isHit ? '#923a20' : '#4c5550', 'font-size': 10, 'font-weight': 700,
      'font-family': 'ui-monospace, monospace'
    }, String(wMm)));
  }

  for (const btn of el('watchChips').querySelectorAll('button')) {
    const active = Number(btn.dataset.watch) === state.watchMm;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  el('watchDia').textContent = state.watchMm.toFixed(1) + ' mm';
  el('watchLug').textContent = lugMm.toFixed(1) + ' mm';
  el('watchStrap').textContent = strapMm + ' mm';
  el('watchSlider').value = String(state.watchMm);
  el('watchSlider').disabled = frozen.watch;
  el('watchStage').classList.toggle('is-frozen', frozen.watch);
  el('watchFreeze').classList.toggle('is-frozen', frozen.watch);
  el('watchFreeze').setAttribute('aria-pressed', String(frozen.watch));
  el('watchFreezeLabel').textContent = t(frozen.watch ? 'unfreeze' : 'freeze');
}

// ---------- Rendering: Screen Calibration (ISO/IEC 7810 ID-1) ----------
const CALIB_X0 = 12;
const CALIB_Y0 = 16;

function renderCalib() {
  const svg = el('calibSvg');
  const px = calibDraftPxPerMm;
  const cwMm = state.calibVert ? CARD_H_MM : CARD_W_MM;
  const chMm = state.calibVert ? CARD_W_MM : CARD_H_MM;
  const width = Math.max(300, Math.round(svg.parentElement?.clientWidth || 640));
  const cw = cwMm * px;
  const ch = chMm * px;
  const x0 = CALIB_X0;
  const y0 = CALIB_Y0;
  // Strict 1:1 physical pixel canvas: svgW MUST equal container CSS width so CSS width:100% never scales down the card.
  const svgW = width;
  const svgH = Math.max(340, Math.ceil(y0 + ch + 38));

  svg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
  svg.setAttribute('width', String(svgW));
  svg.setAttribute('height', String(svgH));
  svg.setAttribute('aria-label', t('calibAria'));
  svg.replaceChildren();

  // Registration origin corner lines
  svg.append(createSvg('line', { x1: x0, y1: 4, x2: x0, y2: svgH - 4, stroke: '#1e2421', 'stroke-opacity': 0.22, 'stroke-dasharray': '3 3' }));
  svg.append(createSvg('line', { x1: 4, y1: y0, x2: svgW - 4, y2: y0, stroke: '#1e2421', 'stroke-opacity': 0.22, 'stroke-dasharray': '3 3' }));

  // Card outline matching standard ISO ID-1 (85.60 × 53.98 mm, r=3.18 mm) at exact 1:1 CSS px
  svg.append(createSvg('rect', {
    x: x0, y: y0, width: cw, height: ch, rx: CARD_R_MM * px,
    fill: 'rgba(247, 246, 242, 0.72)', stroke: '#b44c2e', 'stroke-width': 2.2
  }));

  // Subtle card magnetic chip hint
  const chipX = x0 + (state.calibVert ? cw * 0.22 : cw * 0.14);
  const chipY = y0 + (state.calibVert ? ch * 0.14 : ch * 0.36);
  svg.append(createSvg('rect', {
    x: chipX, y: chipY, width: 11.5 * px, height: 9.5 * px, rx: 1.4 * px,
    fill: 'rgba(30, 36, 33, 0.08)', stroke: '#1e2421', 'stroke-opacity': 0.3, 'stroke-width': 1
  }));

  // Dimension text inside visible card area
  const visibleRight = Math.min(x0 + cw, svgW - 12);
  const textCx = Math.max(x0 + 64, (x0 + visibleRight) / 2);
  svg.append(createSvg('text', {
    x: textCx, y: y0 + ch / 2 - 4, 'text-anchor': 'middle', fill: '#1e2421',
    'font-size': 13, 'font-weight': 700, 'font-family': 'ui-monospace, monospace'
  }, `${cwMm.toFixed(2)} × ${chMm.toFixed(2)} mm`));
  svg.append(createSvg('text', {
    x: textCx, y: y0 + ch / 2 + 15, 'text-anchor': 'middle', fill: '#4c5550',
    'font-size': 11, 'font-weight': 600, 'font-family': 'ui-monospace, monospace'
  }, 'ISO/IEC 7810 ID-1'));

  // Draggable handle (clamped horizontally inside visible stage if card extends past right edge)
  const clippedRight = x0 + cw > svgW - 16;
  const hx = clippedRight ? svgW - 18 : x0 + cw;
  const hy = y0 + ch;
  svg.append(createSvg('circle', {
    id: 'calibHandle', cx: hx, cy: hy, r: 15,
    fill: '#b44c2e', stroke: '#f7f6f2', 'stroke-width': 2.5
  }));
  svg.append(createSvg('path', {
    d: clippedRight
      ? `M ${hx} ${hy - 5} L ${hx} ${hy + 5} M ${hx - 4} ${hy + 1} L ${hx} ${hy + 5} L ${hx + 4} ${hy + 1}`
      : `M ${hx - 5} ${hy + 2} L ${hx + 3} ${hy - 6} M ${hx - 1} ${hy + 5} L ${hx + 5} ${hy - 1}`,
    stroke: '#f7f6f2', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'pointer-events': 'none'
  }));

  el('calibRatio').textContent = px.toFixed(2) + ' px/mm';
  el('calibPpi').textContent = (px * 25.4).toFixed(1) + ' PPI';
  const st = el('calibStatus');
  st.textContent = t(state.calibrated ? 'calibDone' : 'calibDefault');
  st.classList.toggle('is-ok', state.calibrated);
  el('calibSlider').value = px.toFixed(2);
  el('calibOrient').setAttribute('aria-pressed', String(state.calibVert));
}

// ---------- Master Render ----------
function updateCalibIndicators() {
  el('openCalib').classList.toggle('is-uncalibrated', !state.calibrated);
  el('calibDot').classList.toggle('is-calibrated', state.calibrated);
}

function renderActiveMode() {
  updateCalibIndicators();
  for (const m of MODES) {
    const active = state.mode === m;
    el(MODE_PANELS[m]).hidden = !active;
    const btn = el(MODE_BUTTONS[m]);
    if (btn) {
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }
  if (state.mode === 'ruler') renderRuler();
  else if (state.mode === 'ring') renderRing();
  else if (state.mode === 'screw') renderScrew();
  else if (state.mode === 'battery') renderBattery();
  else if (state.mode === 'watch') renderWatch();
  else if (state.mode === 'calib') {
    calibDraftPxPerMm = state.pxPerMm;
    if (!state.calibrated && !calibOrientTouched && window.innerWidth < 520) {
      state.calibVert = true;
    }
    renderCalib();
  }
}

function switchMode(next) {
  if (!MODES.includes(next)) return;
  if (TOOL_MODES.includes(next)) lastToolMode = next;
  state.mode = next;
  if (next === 'calib') {
    calibDraftPxPerMm = state.pxPerMm;
    if (!state.calibrated && !calibOrientTouched && window.innerWidth < 520) {
      state.calibVert = true;
    }
  }
  playTick(true);
  persistState();
  renderActiveMode();
}

// ---------- Translation ----------
const language = el('language');
language.add(new Option('', 'auto'));
for (const [code, dict] of Object.entries(messages)) {
  language.add(new Option(dict.name, code));
}

function translate() {
  const code = currentLang();
  const dict = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.appTitle;
  el('appTitle').textContent = dict.appTitle;
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close', 'openCalib']) {
    el(id).setAttribute('aria-label', dict[id]);
  }
  for (const node of document.querySelectorAll('[data-aria-text]')) {
    node.setAttribute('aria-label', dict[node.dataset.ariaText]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const k = node.dataset.text;
    if (k.startsWith('help')) renderBoldParagraph(node, dict[k]);
    else node.textContent = dict[k];
  }
  el('prefSound').checked = state.sound;
  renderActiveMode();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_STORAGE_KEY, choice);
    else localStorage.removeItem(LANG_STORAGE_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

// ---------- Pointer Drag Handlers ----------
function setupDrag(svgId, onMove, isBlocked) {
  const svg = el(svgId);
  let dragging = false;
  let activePointerId = null;

  svg.addEventListener('pointerdown', e => {
    if (isBlocked()) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    activePointerId = e.pointerId;
    ensureAudio();
    try { svg.setPointerCapture(e.pointerId); } catch {}
    onMove(e, svg);
  });
  svg.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== activePointerId) return;
    onMove(e, svg);
  });
  const end = e => {
    if (e.pointerId !== activePointerId) return;
    dragging = false;
    activePointerId = null;
    persistState();
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}

setupDrag('rulerSvg', (e, svg) => {
  const rect = svg.getBoundingClientRect();
  const { width, zeroX, maxMm } = rulerMetrics();
  const xSvg = ((e.clientX - rect.left) / Math.max(1, rect.width)) * width;
  const rawMm = clamp((xSvg - zeroX) / state.pxPerMm, 0, maxMm);
  state.rulerMm = state.unit === 'metric'
    ? Math.round(rawMm * 2) / 2
    : Math.round((rawMm / 25.4) * 16) / 16 * 25.4;
  const detent = state.unit === 'metric' ? Math.floor(state.rulerMm) : Math.floor((state.rulerMm / 25.4) * 16);
  const major = state.unit === 'metric' ? detent % 5 === 0 : detent % 4 === 0;
  tickOnStep('ruler', detent, major);
  renderRuler();
}, () => frozen.ruler);

setupDrag('ringSvg', (e, svg) => {
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
  const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
  const r = Math.hypot(px - vb.width / 2, py - vb.height / 2);
  const mm = clamp((r * 2) / state.pxPerMm, 12.5, 23.5);
  state.ringMm = Math.round(mm * 20) / 20;
  tickOnStep('ring', Math.round(state.ringMm * 2), Math.round(state.ringMm * 2) % 2 === 0);
  renderRing();
}, () => frozen.ring);

setupDrag('watchSvg', (e, svg) => {
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
  const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
  const cy = (vb.height - 64) / 2;
  const r = Math.hypot(px - vb.width / 2, py - cy);
  const mm = clamp((r * 2) / state.pxPerMm, 24, 50);
  state.watchMm = Math.round(mm * 2) / 2;
  tickOnStep('watch', Math.round(state.watchMm), Math.round(state.watchMm) % 2 === 0);
  renderWatch();
}, () => frozen.watch);

setupDrag('calibSvg', (e, svg) => {
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
  const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
  const cwMm = state.calibVert ? CARD_H_MM : CARD_W_MM;
  const chMm = state.calibVert ? CARD_W_MM : CARD_H_MM;
  const ratioX = (px - CALIB_X0) / cwMm;
  const ratioY = (py - CALIB_Y0) / chMm;
  const clippedRight = CALIB_X0 + cwMm * calibDraftPxPerMm > vb.width - 16;
  const nextRatio = clippedRight ? ratioY : Math.max(ratioX, ratioY);
  calibDraftPxPerMm = clamp(nextRatio, MIN_PX_MM, MAX_PX_MM);
  tickOnStep('calib', Math.round(calibDraftPxPerMm * 10), Math.round(calibDraftPxPerMm * 10) % 5 === 0);
  renderCalib();
}, () => false);

// ---------- Wire Buttons & Controls ----------
el('version').textContent = RELEASE;
buildStaticChips();

for (const m of TOOL_MODES) {
  el(MODE_BUTTONS[m]).onclick = () => switchMode(m);
}
el('openCalib').onclick = () => {
  switchMode(state.mode === 'calib' ? lastToolMode : 'calib');
};

function nudgeRuler(dir, mult = 1) {
  const maxMm = rulerMetrics().maxMm;
  if (state.unit === 'metric') {
    state.rulerMm = clamp(Math.round((state.rulerMm + dir * 0.5 * mult) * 2) / 2, 0, maxMm);
  } else {
    const cur16 = Math.round((state.rulerMm / 25.4) * 16);
    const nextMm = ((cur16 + dir * mult) / 16) * 25.4;
    state.rulerMm = clamp(nextMm, 0, maxMm);
  }
}

// Ruler controls
el('unitMetric').onclick = () => { state.unit = 'metric'; playTick(true); persistState(); renderRuler(); };
el('unitImperial').onclick = () => { state.unit = 'imperial'; playTick(true); persistState(); renderRuler(); };
el('edgeOffsetBtn').onclick = () => { state.edgeFlush = !state.edgeFlush; playTick(true); persistState(); renderRuler(); };
el('rulerMinus').onclick = () => {
  if (frozen.ruler) return;
  nudgeRuler(-1);
  playTick(false); persistState(); renderRuler();
};
el('rulerPlus').onclick = () => {
  if (frozen.ruler) return;
  nudgeRuler(1);
  playTick(false); persistState(); renderRuler();
};
el('rulerZero').onclick = () => {
  if (frozen.ruler) return;
  if (rulerTareMm === 0 && state.rulerMm > 0) {
    rulerTareMm = state.rulerMm;
  } else {
    rulerTareMm = 0;
  }
  playTick(true); persistState(); renderRuler();
};
el('rulerFreeze').onclick = () => { frozen.ruler = !frozen.ruler; playTick(true); renderRuler(); };
el('soundToggle').onclick = () => {
  state.sound = !state.sound;
  el('prefSound').checked = state.sound;
  if (state.sound) ensureAudio();
  playTick(true);
  persistState();
  renderRuler();
};

// Ring controls
el('ringSlider').oninput = () => {
  if (frozen.ring) return;
  state.ringMm = clamp(Number(el('ringSlider').value), 12.5, 23.5);
  tickOnStep('ring', Math.round(state.ringMm * 2), false);
  persistState(); renderRing();
};
el('ringMinus').onclick = () => { if (frozen.ring) return; state.ringMm = clamp(state.ringMm - 0.1, 12.5, 23.5); playTick(false); persistState(); renderRing(); };
el('ringPlus').onclick = () => { if (frozen.ring) return; state.ringMm = clamp(state.ringMm + 0.1, 12.5, 23.5); playTick(false); persistState(); renderRing(); };
el('ringFreeze').onclick = () => { frozen.ring = !frozen.ring; playTick(true); renderRing(); };

// Screw controls
el('pitchCoarse').onclick = () => { state.pitchType = 'coarse'; playTick(true); persistState(); renderScrew(); };
el('pitchFine').onclick = () => { state.pitchType = 'fine'; playTick(true); persistState(); renderScrew(); };

// Battery controls
el('batteryOrient').onclick = () => { state.batteryVert = !state.batteryVert; playTick(true); persistState(); renderBattery(); };

// Watch controls
el('watchSlider').oninput = () => {
  if (frozen.watch) return;
  state.watchMm = clamp(Number(el('watchSlider').value), 24, 50);
  tickOnStep('watch', Math.round(state.watchMm), false);
  persistState(); renderWatch();
};
el('watchMinus').onclick = () => { if (frozen.watch) return; state.watchMm = clamp(state.watchMm - 0.5, 24, 50); playTick(false); persistState(); renderWatch(); };
el('watchPlus').onclick = () => { if (frozen.watch) return; state.watchMm = clamp(state.watchMm + 0.5, 24, 50); playTick(false); persistState(); renderWatch(); };
el('watchFreeze').onclick = () => { frozen.watch = !frozen.watch; playTick(true); renderWatch(); };

// Calibration controls
el('calibOrient').onclick = () => { calibOrientTouched = true; state.calibVert = !state.calibVert; playTick(true); renderCalib(); };
el('calibSlider').oninput = () => {
  calibDraftPxPerMm = clamp(Number(el('calibSlider').value), MIN_PX_MM, MAX_PX_MM);
  tickOnStep('calib', Math.round(calibDraftPxPerMm * 10), false);
  renderCalib();
};
el('calibMinus').onclick = () => { calibDraftPxPerMm = clamp(calibDraftPxPerMm - 0.05, MIN_PX_MM, MAX_PX_MM); playTick(false); renderCalib(); };
el('calibPlus').onclick = () => { calibDraftPxPerMm = clamp(calibDraftPxPerMm + 0.05, MIN_PX_MM, MAX_PX_MM); playTick(false); renderCalib(); };
el('saveCalib').onclick = () => {
  state.pxPerMm = calibDraftPxPerMm;
  state.calibrated = true;
  state.calibratedAt = new Date().toISOString();
  state.mode = 'ruler';
  playTick(true);
  persistState();
  renderActiveMode();
  showToast(t('calibSavedToast'));
};
el('resetCalib').onclick = () => {
  calibDraftPxPerMm = DEFAULT_PX_PER_MM;
  state.pxPerMm = DEFAULT_PX_PER_MM;
  state.calibrated = false;
  state.calibratedAt = null;
  playTick(true);
  persistState();
  renderCalib();
  updateCalibIndicators();
  showToast(t('calibResetToast'));
};

// Help dialog, Share (R053), Preferences & Safe Reset
const dialog = el('helpDialog');
el('help').onclick = () => dialog.showModal();
el('close').onclick = () => dialog.close();

el('shareBtn').onclick = async () => {
  const shareUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/screen-ruler/'
    : location.origin + location.pathname;
  const fallback = el('shareFallbackWrap');
  const input = el('shareFallbackInput');
  input.value = shareUrl;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t('appTitle'), url: shareUrl });
      fallback.hidden = true;
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(shareUrl);
      fallback.hidden = true;
      showToast(t('shareCopied'));
      return;
    } catch {
      // Fallback to visible selectable URL field.
    }
  }
  fallback.hidden = false;
  input.focus();
  input.select();
  showToast(t('shareFailed'));
};

el('prefSound').onchange = () => {
  state.sound = el('prefSound').checked;
  if (state.sound) ensureAudio();
  persistState();
  if (state.mode === 'ruler') renderRuler();
};
el('resetAllBtn').onclick = () => { el('resetAllConfirm').hidden = false; };
el('resetAllNo').onclick = () => { el('resetAllConfirm').hidden = true; };
el('resetAllYes').onclick = () => {
  clearSavedState();
  Object.assign(state, DEFAULT_STATE);
  if (window.innerWidth < 520) state.calibVert = true;
  calibOrientTouched = false;
  rulerTareMm = 0;
  frozen.ruler = frozen.ring = frozen.watch = false;
  calibDraftPxPerMm = DEFAULT_PX_PER_MM;
  choice = null;
  el('resetAllConfirm').hidden = true;
  translate();
  showToast(t('resetAllToast'));
};

// Error escape banner
el('errorReload').onclick = () => window.history.go(0);
el('errorReset').onclick = () => {
  clearSavedState();
  Object.assign(state, DEFAULT_STATE);
  if (window.innerWidth < 520) state.calibVert = true;
  calibOrientTouched = false;
  rulerTareMm = 0;
  frozen.ruler = frozen.ring = frozen.watch = false;
  calibDraftPxPerMm = DEFAULT_PX_PER_MM;
  choice = null;
  el('errorBanner').hidden = true;
  translate();
  showToast(t('resetAllToast'));
};

function showErrorEscape() {
  const banner = el('errorBanner');
  if (banner) banner.hidden = false;
}
window.addEventListener('error', showErrorEscape);
window.addEventListener('unhandledrejection', showErrorEscape);

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (dialog.open) return;
  if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    dialog.showModal();
    return;
  }
  if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (state.mode === 'ruler' || state.mode === 'ring' || state.mode === 'watch') {
      e.preventDefault();
      frozen[state.mode] = !frozen[state.mode];
      playTick(true);
      renderActiveMode();
    }
    return;
  }
  if ((e.key === 'u' || e.key === 'U') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    state.unit = state.unit === 'metric' ? 'imperial' : 'metric';
    persistState();
    if (state.mode === 'ruler') renderRuler();
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const mult = e.shiftKey ? 10 : 1;
    if (state.mode === 'ruler' && !frozen.ruler) {
      e.preventDefault();
      nudgeRuler(dir, mult);
      playTick(e.shiftKey); persistState(); renderRuler();
    } else if (state.mode === 'ring' && !frozen.ring) {
      e.preventDefault();
      state.ringMm = clamp(state.ringMm + dir * 0.1 * mult, 12.5, 23.5);
      playTick(false); persistState(); renderRing();
    } else if (state.mode === 'watch' && !frozen.watch) {
      e.preventDefault();
      state.watchMm = clamp(state.watchMm + dir * 0.5 * mult, 24, 50);
      playTick(false); persistState(); renderWatch();
    } else if (state.mode === 'calib') {
      e.preventDefault();
      calibDraftPxPerMm = clamp(calibDraftPxPerMm + dir * 0.05 * mult, MIN_PX_MM, MAX_PX_MM);
      playTick(false); renderCalib();
    }
  }
});

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => renderActiveMode(), 80);
});

translate();
