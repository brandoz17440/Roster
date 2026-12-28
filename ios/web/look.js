'use strict';
/* Appearance. Light or dark is free; everything on the Customise screen is Vigilia Plus. */
const P = (bg, surface, ink, muted, line, accent) => ({ bg, surface, ink, muted, line, accent });
const LOOKS = [
  { id: 'vigilia', name: 'Vigilia', light: P('#eef1f4', '#ffffff', '#141922', '#5a6371', '#d5dae2', '#1d5b8c'), dark: P('#0e1116', '#171b22', '#e6e9ef', '#97a0ae', '#2a303b', '#72aee3') },
  { id: 'evening', name: 'Evening', light: P('#f3eef2', '#fffdfe', '#231724', '#6d5b6c', '#e0d5de', '#8a3b6b'), dark: P('#17101a', '#211826', '#f0e6ee', '#a996a8', '#392c3f', '#e08bb8') },
  { id: 'midnight', name: 'Midnight', light: P('#eceef3', '#ffffff', '#0f1730', '#545e7a', '#d3d8e4', '#7d5a10'), dark: P('#070b18', '#0f1529', '#e8ebf5', '#8f9abb', '#222b47', '#e0b55a') },
  { id: 'cockcrow', name: 'Cockcrow', light: P('#f8efe9', '#fffdfb', '#2b1a16', '#755b53', '#ead9cf', '#ad4126'), dark: P('#1a1210', '#251a17', '#f6e9e3', '#b39b92', '#40302b', '#f08a66') },
  { id: 'morning', name: 'Morning', light: P('#eaf3f3', '#ffffff', '#0f2326', '#4d686b', '#cfe0e1', '#0e6a73'), dark: P('#0a1516', '#122123', '#e2f1f1', '#8fabad', '#22383a', '#5cc4cd') },
  { id: 'gum', name: 'Gum leaf', light: P('#eef2ea', '#fdfefb', '#1a2318', '#56664f', '#d6dfd0', '#3a6632'), dark: P('#0f150e', '#182017', '#e7efe3', '#97a891', '#2b3728', '#8fc27f') },
  { id: 'ink', name: 'Ink', light: P('#f4f4f2', '#ffffff', '#111111', '#5d5d5a', '#dcdcd8', '#111111'), dark: P('#000000', '#0f0f0f', '#f2f2f0', '#9a9a96', '#2c2c2a', '#f2f2f0') }
];
const ACCENTS = ['#1d5b8c', '#0e6a73', '#3a6632', '#96610a', '#ad4126', '#b8235a', '#6b42b8', '#5b6472'];
const SHAPES = [['soft', 'Soft'], ['square', 'Square'], ['round', 'Round'], ['minimal', 'Minimal']];
const SIZES = [['compact', 'Compact'], ['regular', 'Regular'], ['tall', 'Tall']];
const FONTS = [['signal', 'Signal'], ['system', 'San Francisco'], ['rounded', 'Rounded'], ['serif', 'New York'], ['mono', 'Mono']];
const ICONS = [['', 'Night'], ['Dawn', 'Dawn'], ['Day', 'Day'], ['Dusk', 'Dusk'], ['Ink', 'Ink']];
const PLAIN = { theme: 'vigilia', accent: '', photo: false, blur: 4, dim: 45, shape: 'soft', size: 'regular', font: 'signal' };
const KEY_LOOK = 'look';
let look = { ...PLAIN };

const has = (list, v) => list.some(([k]) => k === v);
function cleanLook(o) {
  const n = { ...PLAIN };
  if (!o || typeof o !== 'object') return n;
  if (LOOKS.some(t => t.id === o.theme)) n.theme = o.theme;
  if (/^#[0-9a-f]{6}$/i.test(o.accent || '')) n.accent = o.accent.toLowerCase();
  n.photo = o.photo === true;
  if (o.blur >= 0 && o.blur <= 20) n.blur = Math.round(o.blur);
  if (o.dim >= 0 && o.dim <= 85) n.dim = Math.round(o.dim);
  if (has(SHAPES, o.shape)) n.shape = o.shape;
  if (has(SIZES, o.size)) n.size = o.size;
  if (has(FONTS, o.font)) n.font = o.font;
  return n;
}
function loadLook() { try { look = cleanLook(JSON.parse(Native.get(KEY_LOOK) || 'null')); } catch (_) { look = { ...PLAIN }; } }
// People without Plus can try a look on the Customise screen; it goes back when they leave.
const shownLook = () => (Native.plus || currentView() === 'look') ? look : PLAIN;
const isDark = () => ui.theme === 'dark' || (ui.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = rgb(h).map(v => v / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Nudges a colour towards the text colour until it can be read on the background
function readable(c, on, ink, want = 4.5) {
  let out = c;
  for (let i = 1; i <= 20 && contrast(out, on) < want; i++) { const a = rgb(c), b = rgb(ink), k = i / 20; out = hex(a.map((v, j) => v + (b[j] - v) * k)); }
  return out;
}
function palette(l = shownLook(), dark = isDark()) {
  const p = { ...LOOKS.find(t => t.id === l.theme)[dark ? 'dark' : 'light'] };
  if (l.accent) p.accent = readable(l.accent, p.surface, p.ink);
  p.accentInk = contrast(p.accent, '#ffffff') >= 4.5 ? '#ffffff' : '#0c1018';
  return p;
}
function applyLook() {
  const l = shownLook(), root = document.documentElement, p = palette(l);
  root.dataset.appTheme = isDark() ? 'dark' : 'light';
  for (const [k, v] of [['bg', p.bg], ['surface', p.surface], ['ink', p.ink], ['muted', p.muted], ['line', p.line], ['accent', p.accent], ['accent-ink', p.accentInk]]) root.style.setProperty('--' + k, v);
  root.dataset.shape = l.shape; root.dataset.size = l.size; root.dataset.font = l.font;
  const photo = l.photo && Native.plus && Native.photo > 0;
  root.classList.toggle('has-photo', photo);
  const el = $('#photo');
  el.style.backgroundImage = photo ? `url("photo.jpg?v=${Native.photo}")` : '';
  el.style.filter = photo && l.blur ? `blur(${l.blur}px)` : '';
  $('#photo-dim').style.opacity = photo ? l.dim / 100 : 0;
  Native.send({ t: 'bar', light: isDark(), bg: p.bg });
}
function saveLook() { if (Native.plus) Native.set(KEY_LOOK, JSON.stringify(look)); }

function viewLook() {
  const dark = isDark(), base = LOOKS.find(t => t.id === look.theme)[dark ? 'dark' : 'light'];
  const pick = (key, list) => `<div class="picks" role="group">${list.map(([v, l]) => `<button type="button" class="chip" data-action="look-set" data-k="${key}" data-v="${v}" aria-pressed="${look[key] === v}">${l}</button>`).join('')}</div>`;
  const custom = look.accent && !ACCENTS.includes(look.accent);
  return `<div class="backbar"><a class="iconbtn" href="#setup" aria-label="Back to Setup">${ICON_PREV}</a><h2 class="h">Customise</h2>
      <button type="button" class="btn sm" data-action="look-reset">Reset</button></div>
    ${lookSample()}
    ${Native.plus ? '' : `<section class="card unlock tight"><p>Try any theme or style here. Unlock Vigilia Plus to keep it.</p>
      <div><button type="button" class="btn primary" data-action="plus" data-why="look">${LOCK} Unlock with Vigilia Plus</button></div></section>`}
    <section class="card"><h3 class="h sm">Theme</h3>
      <div class="themes">${LOOKS.map(t => { const c = t[dark ? 'dark' : 'light']; return `<button type="button" class="theme" data-action="look-theme" data-v="${t.id}" aria-pressed="${look.theme === t.id}" style="background:${c.bg};color:${c.ink};border-color:${c.line}">
        <span class="dots"><i style="background:${c.surface};border-color:${c.line}"></i><i style="background:${c.accent}"></i><i style="background:${c.ink}"></i></span>${t.name}</button>`; }).join('')}</div>
      <span class="lbl">Accent colour</span>
      <div class="swatches"><button type="button" class="swatch" data-action="look-accent" data-v="" style="background:${base.accent}" aria-label="Theme colour" aria-pressed="${!look.accent}"></button>
        ${ACCENTS.filter(c => c !== base.accent).map(c => `<button type="button" class="swatch" data-action="look-accent" data-v="${c}" style="background:${c}" aria-label="Accent ${c}" aria-pressed="${look.accent === c}"></button>`).join('')}
        <span class="swatch custom" aria-pressed="${!!custom}"><input type="color" id="look-accent" value="${look.accent || base.accent}" aria-label="Your own accent colour"></span></div></section>
    <section class="card"><h3 class="h sm">Background photo</h3>
      ${look.photo && Native.photo ? `<div class="slide"><label for="look-blur">Blur</label><input type="range" id="look-blur" min="0" max="20" value="${look.blur}"></div>
        <div class="slide"><label for="look-dim">Fade</label><input type="range" id="look-dim" min="0" max="85" value="${look.dim}"></div>
        <div class="tools"><button type="button" class="btn sm" data-action="look-photo">Change photo</button><button type="button" class="btn sm danger" data-action="look-photo-clear">Remove photo</button></div>`
      : `<div><button type="button" class="btn" data-action="look-photo">${Native.plus ? '' : LOCK} Choose a photo</button></div>`}</section>
    <section class="card"><h3 class="h sm">Calendar</h3>
      <span class="lbl">Day squares</span>${pick('shape', SHAPES)}
      <span class="lbl">Size</span>${pick('size', SIZES)}
      <span class="lbl">Lettering</span>${pick('font', FONTS)}</section>
    <section class="card"><h3 class="h sm">App icon</h3>
      <div class="icons">${ICONS.map(([v, l]) => `<button type="button" class="icon" data-action="look-icon" data-v="${v}" aria-pressed="${Native.icon === v}"><img src="icons/${v || 'Night'}.png" alt="" width="58" height="58"><span>${l}</span></button>`).join('')}</div>
    </section>`;
}
// Two weeks in the current style: your own if you have a pattern, otherwise an example
function lookSample() {
  const pid = meId(), mine = pid && hasPattern(pid);
  const demo = [['D', '#2563c9', '0700'], ['D', '#2563c9', '0700'], ['A', '#d9911a', '1400'], ['A', '#d9911a', '1400'], ['N', '#6b42b8', '2100'], ['N', '#6b42b8', '2100'], null, null, null, null];
  const first = keyToNum(todayKey()), lead = (keyDate(todayKey()).getUTCDay() - state.settings.weekStart + 7) % 7;
  const cells = Array.from({ length: 14 }, (_, i) => {
    const k = numToKey(first - lead + i);
    const v = mine ? resolve(pid, k).val : null, t = mine ? (v && v !== 'off' ? typeById(v) : null) : null, d = mine ? null : demo[i % 10];
    const c = t ? t.color : d ? d[1] : null, lab = t ? labelOf(t) : d ? d[0] : mine && v == null ? '' : 'Off';
    const tm = t ? fmtTime(startFor(t, k)) : d ? d[2] : '';
    return `<div class="cell ${c ? 'filled' : lab ? 'isoff' : 'empty'}${i === lead ? ' today' : ''}"${c ? ` style="--c:${safeColor(c)};--t:${textOn(c)}"` : ''}><span class="dtop"><span class="dnum">${+k.slice(8)}</span></span><span class="lab${c && lab.length >= 4 ? ' long' : ''}">${esc(lab)}</span><span class="tm">${tm}</span></div>`;
  }).join('');
  return `<div class="grid sample" role="img" aria-label="Preview of your calendar">${dowHeader().map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div>`;
}
async function lookAction(a, el) {
  const v = el.dataset.v;
  if (a === 'look-theme') { look.theme = v; look.accent = ''; }
  else if (a === 'look-accent') look.accent = v;
  else if (a === 'look-set') look[el.dataset.k] = v;
  else if (a === 'look-reset') { look = { ...PLAIN }; Native.send({ t: 'tick' }); if (Native.plus && Native.icon) setIcon(''); }
  else if (a === 'look-photo') { needPlus('look', choosePhoto); return; }
  else if (a === 'look-photo-clear') { look.photo = false; Native.photo = 0; Native.send({ t: 'photo-clear' }); }
  else if (a === 'look-icon') { needPlus('look', () => setIcon(v)); return; }
  saveLook(); applyLook(); render();
}
async function choosePhoto() {
  let v = 0;
  try { v = await Native.call({ t: 'photo' }); } catch (_) { v = 0; }
  if (v > 0) { Native.photo = v; look.photo = true; saveLook(); applyLook(); if (currentView() === 'look') render(); }
  else if (v < 0) showToast('That photo couldn’t be opened', false);
}
async function setIcon(v) {
  let ok = false;
  try { ok = await Native.call({ t: 'icon', name: v }) === true; } catch (_) { /* unchanged */ }
  if (ok) { Native.icon = v; if (currentView() === 'look') render(); }
}
function lookInput(t, done) {
  if (t.id === 'look-accent') { look.accent = t.value.toLowerCase(); applyLook(); if (done) { saveLook(); render(); } return; }
  if (t.id === 'look-blur') look.blur = +t.value;
  if (t.id === 'look-dim') look.dim = +t.value;
  applyLook();
  if (done) saveLook();
}
