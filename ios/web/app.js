'use strict';

/* ---------- Constants and helpers ---------- */
const PRESETS = [
  ['#2563c9', 'Blue'], ['#d9911a', 'Amber'], ['#6b42b8', 'Purple'], ['#1f8a52', 'Green'],
  ['#c2410c', 'Rust'], ['#0f8b8d', 'Teal'], ['#b8235a', 'Raspberry'], ['#5b6472', 'Slate'],
  ['#8a5a2b', 'Brown'], ['#e3c21b', 'Yellow'], ['#38a3e6', 'Sky'], ['#1b1f27', 'Charcoal']
];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_MS = 86400000;
const KEY_DATA = 'roster';
const KEY_UI = 'ui';
const VIEWS = ['calendar', 'compare', 'setup'];   // the three tabs; 'look' opens from Setup
const MAX_SLOTS = 120;
const THEMES = [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']];
const MAX_RANGE = 366;
const ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const NOTE_MARK = '<svg class="notemark" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1h5.6L10 3.4V11H2z"/></svg>';
const OV_MARK = '<span class="ovdot" aria-hidden="true"></span>';
const SHARED_MARK = '<svg class="sharedmark" viewBox="0 0 15 11" aria-hidden="true"><circle cx="5" cy="5.5" r="3.8" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="5.5" r="3.8" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
const SPRING = 'cubic-bezier(0.22, 1.35, 0.36, 1)';
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const ICON_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const pad = n => String(n).padStart(2, '0');
const toKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
const keyToNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS); };
const numToKey = n => { const t = new Date(n * DAY_MS); return toKey(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); };
const todayKey = () => { const t = new Date(); return toKey(t.getFullYear(), t.getMonth(), t.getDate()); };
const keyDate = k => new Date(keyToNum(k) * DAY_MS);
const fmtShort = k => { const t = keyDate(k); return `${DOW[t.getUTCDay()]} ${t.getUTCDate()} ${MON[t.getUTCMonth()]}`; };
const fmtLong = k => `${fmtShort(k)} ${keyDate(k).getUTCFullYear()}`;
const fmtTime = t => (t && /^\d{2}:\d{2}$/.test(t)) ? t.replace(':', '') : '';
const safeColor = c => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ? c.toLowerCase() : '#5b6472';

function textOn(hex) {
  const c = safeColor(hex);
  const lin = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return L > 0.18 ? '#111418' : '#ffffff';
}
function autoLabel(name) {
  const n = String(name || '').trim();
  if (!n) return '';
  if (n.length <= 5) return n;
  const words = n.split(/\s+/).filter(Boolean);
  if (words.length > 1) return words.slice(0, 4).map(w => w[0].toUpperCase()).join('');
  return n.slice(0, 4);
}
function labelOf(t) {
  const l = String(t.label || '').trim();
  return l ? l.slice(0, 5) : autoLabel(t.name);
}

/* ---------- State ---------- */
function blankState() {
  return { v: 1, people: [], types: [], patterns: {}, overrides: {}, notes: {}, settings: { weekStart: 1 } };
}
function normalise(raw) {
  const s = blankState();
  if (!raw || typeof raw !== 'object') return s;
  const d = JSON.parse(JSON.stringify(raw));
  if (Array.isArray(d.people)) s.people = d.people.filter(p => p && typeof p.id === 'string').map(p => ({ id: p.id, name: String(p.name || 'Unnamed').slice(0, 40) }));
  if (Array.isArray(d.types)) s.types = d.types.filter(t => t && typeof t.id === 'string').map(t => ({
    id: t.id, name: String(t.name || 'Shift').slice(0, 30), label: String(t.label || '').slice(0, 5),
    color: safeColor(t.color), start: /^\d{2}:\d{2}$/.test(t.start || '') ? t.start : '',
    off: !!t.off || t.leave === true,
    leave: typeof t.leave === 'boolean' ? t.leave : /^(annual|long service) leave$/i.test(String(t.name || '').trim()),
    len: (typeof t.len === 'number' && t.len > 0 && t.len <= 24) ? t.len : null,
    rules: Array.isArray(t.rules) ? t.rules
      .filter(r => r && Array.isArray(r.days) && /^\d{2}:\d{2}$/.test(r.start || ''))
      .map(r => ({ days: [...new Set(r.days.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort(), start: r.start }))
      .filter(r => r.days.length).slice(0, 7) : []
  }));
  if (d.patterns && typeof d.patterns === 'object') {
    for (const pid of Object.keys(d.patterns)) {
      const list = Array.isArray(d.patterns[pid]) ? d.patterns[pid] : [];
      s.patterns[pid] = list.filter(x => x && isKey(x.start) && Array.isArray(x.slots))
        .map(x => ({ id: typeof x.id === 'string' ? x.id : newId(), start: x.start, slots: x.slots.filter(v => typeof v === 'string').slice(0, MAX_SLOTS) }))
        .sort((a, b) => a.start < b.start ? -1 : 1);
    }
  }
  if (d.overrides && typeof d.overrides === 'object') {
    for (const pid of Object.keys(d.overrides)) {
      const m = d.overrides[pid];
      if (!m || typeof m !== 'object') continue;
      const out = {};
      for (const k of Object.keys(m)) if (isKey(k) && typeof m[k] === 'string') out[k] = m[k];
      s.overrides[pid] = out;
    }
  }
  if (d.notes && typeof d.notes === 'object') {
    for (const k of Object.keys(d.notes)) {
      if (isKey(k) && typeof d.notes[k] === 'string' && d.notes[k].trim()) s.notes[k] = d.notes[k].slice(0, 500);
    }
  }
  if (d.settings && (d.settings.weekStart === 0 || d.settings.weekStart === 1)) s.settings.weekStart = d.settings.weekStart;
  if (d.settings && s.people.some(p => p.id === d.settings.me)) s.settings.me = d.settings.me;
  return s;
}

let state = blankState();
const now = new Date();
const ui = { person: null, a: null, b: null, patPerson: null, theme: 'auto', remind: { on: false, lead: 120 }, y: now.getFullYear(), m: now.getMonth() };
let sheet = null;
let noteEdit = null; // { mode: 'add' | 'edit', key, text, err, prefilled } while the note card is open

const typeById = id => state.types.find(t => t.id === id);
const personById = id => state.people.find(p => p.id === id);
// The phone's owner: widgets, reminders and the free version follow this person.
const meId = () => { const m = state.settings.me; return m && personById(m) ? m : state.people.length ? state.people[0].id : null; };
// Everyone the app shows. The free version shows one person; anyone else stays saved, and comes back with Vigilia Plus.
const crew = () => Native.plus ? state.people : state.people.filter(p => p.id === meId());
const inCrew = id => crew().some(p => p.id === id);
const hasPattern = pid => (state.patterns[pid] || []).some(s => s.slots.length);

/* ---------- Roster engine ---------- */
// The pattern in force on a date is the one with the latest start date on or before it.
function patternSlot(pid, key) {
  let best = null;
  for (const seg of (state.patterns[pid] || [])) {
    if (seg.slots.length && seg.start <= key && (!best || seg.start > best.start)) best = seg;
  }
  if (!best) return null;
  const len = best.slots.length;
  const diff = keyToNum(key) - keyToNum(best.start);
  const v = best.slots[((diff % len) + len) % len];
  return (v === 'off' || typeById(v)) ? v : null;
}
// An override replaces the day; the pattern keeps counting underneath.
function resolve(pid, key) {
  const map = state.overrides[pid];
  const ov = map ? map[key] : undefined;
  const base = patternSlot(pid, key);
  const ovValid = ov !== undefined && (ov === 'off' || typeById(ov));
  return { val: ovValid ? ov : base, base, overridden: !!ovValid };
}
function isOff(val) {
  if (val == null) return false;
  if (val === 'off') return true;
  const t = typeById(val);
  return !!(t && t.off);
}
// Weekday rules on a shift type override its default start time. The length stays fixed, so the finish moves with the start.
function startFor(t, key) {
  if (key && t.rules && t.rules.length) {
    const wd = keyDate(key).getUTCDay();
    const r = t.rules.find(x => x.days.includes(wd));
    if (r) return r.start;
  }
  return t.start;
}
const toMin = t => (+t.slice(0, 2)) * 60 + (+t.slice(3, 5));
const fromMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + pad(m % 60); };
const fmtLen = h => `${+h.toFixed(2)} hr${h === 1 ? '' : 's'}`;
function timeRange(start, len) {
  if (!start) return len ? fmtLen(len) : '';
  return len ? `${fmtTime(start)}-${fromMin(toMin(start) + len * 60)}` : fmtTime(start);
}
function weekOrder() {
  const ws = state.settings.weekStart === 0 ? 0 : 1;
  return Array.from({ length: 7 }, (_, i) => (ws + i) % 7);
}
const daysText = days => weekOrder().filter(d => days.includes(d)).map(d => DOW[d]).join(', ');
function typeSummary(t) {
  const parts = [t.start ? timeRange(t.start, t.len) + (t.len ? `, ${fmtLen(t.len)}` : '') : (t.len ? fmtLen(t.len) : 'No start time')];
  for (const r of t.rules) parts.push(`${daysText(r.days)} ${timeRange(r.start, t.len)}`);
  return parts.join(' · ');
}
function describe(val, key) {
  if (val == null) return 'No roster';
  if (val === 'off') return 'Off';
  const t = typeById(val);
  if (!t) return 'No roster';
  const tr = timeRange(startFor(t, key), t.len);
  return tr ? `${t.name} ${tr}` : t.name;
}
function blockHTML(val, size) {
  const cls = size ? ' ' + size : '';
  if (val == null) return `<span class="blk none${cls}" aria-hidden="true">&nbsp;</span>`;
  if (val === 'off') return `<span class="blk off${cls}">Off</span>`;
  const t = typeById(val);
  if (!t) return `<span class="blk none${cls}" aria-hidden="true">&nbsp;</span>`;
  const c = safeColor(t.color);
  const lab = labelOf(t);
  return `<span class="blk${cls}${lab.length >= 4 ? ' long' : ''}" style="background:${c};color:${textOn(c)}">${esc(lab)}</span>`;
}
function monthCells(y, m) {
  const firstNum = keyToNum(toKey(y, m, 1));
  const dow = new Date(firstNum * DAY_MS).getUTCDay();
  const ws = state.settings.weekStart === 0 ? 0 : 1;
  const lead = (dow - ws + 7) % 7;
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const total = Math.ceil((lead + days) / 7) * 7;
  const out = [];
  for (let i = 0; i < total; i++) {
    const k = numToKey(firstNum - lead + i);
    out.push({ key: k, d: +k.slice(8), inMonth: i >= lead && i < lead + days });
  }
  return out;
}
function dowHeader() {
  const ws = state.settings.weekStart === 0 ? 0 : 1;
  return Array.from({ length: 7 }, (_, i) => DOW[(ws + i) % 7]);
}
function sharedRuns(a, b, fromKey, days) {
  const runs = [];
  let cur = null;
  const start = keyToNum(fromKey);
  for (let n = start; n < start + days; n++) {
    const k = numToKey(n);
    if (isOff(resolve(a, k).val) && isOff(resolve(b, k).val)) {
      if (cur && cur.end === n - 1) cur.end = n;
      else { cur = { start: n, end: n }; runs.push(cur); }
    }
  }
  return runs;
}

/* ---------- Saving ---------- */
function loadUI() {
  try {
    const u = JSON.parse(Native.get(KEY_UI) || '{}');
    for (const k of ['person', 'a', 'b', 'patPerson']) if (typeof u[k] === 'string') ui[k] = u[k];
    if (THEMES.some(([v]) => v === u.theme)) ui.theme = u.theme;
    if (isKey(u.lastBackup)) ui.lastBackup = u.lastBackup;
    if (typeof u.notesCollapsed === 'boolean') ui.notesCollapsed = u.notesCollapsed;
    if (typeof u.leaveCollapsed === 'boolean') ui.leaveCollapsed = u.leaveCollapsed;
    if (u.remind && LEADS.some(([v]) => v === u.remind.lead)) ui.remind = { on: !!u.remind.on, lead: u.remind.lead };
  } catch (_) { /* start with the defaults */ }
}
function saveUI() {
  const { person, a, b, patPerson, theme, remind } = ui;
  Native.set(KEY_UI, JSON.stringify({ person, a, b, patPerson, theme, remind, lastBackup: ui.lastBackup || null, notesCollapsed: !!ui.notesCollapsed, leaveCollapsed: !!ui.leaveCollapsed }));
}
// Every change goes through commit(): it remembers the state before the change so the toast's Undo can put it back.
let lastSaved = null, undoSnap = null, toastTimer = null;
function persist() {
  Native.set(KEY_DATA, JSON.stringify(state));
  sendRoster();
}
function commit(msg) {
  const now = JSON.stringify(state);
  if (lastSaved !== null && now !== lastSaved) { undoSnap = lastSaved; showToast(msg || 'Saved', true); }
  lastSaved = now;
  render();
  persist();
}
function undo() {
  if (!undoSnap) return;
  state = normalise(JSON.parse(undoSnap));
  lastSaved = undoSnap; undoSnap = null; closeNote();
  render();
  if (sheet && (sheet.kind === 'day' || sheet.kind === 'cday')) renderSheet();
  persist();
  showToast('Undone', false);
}
function showToast(msg, withUndo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${withUndo ? '<button type="button" data-action="undo">Undo</button>' : ''}`;
  el.classList.toggle('solo', !withUndo);
  el.hidden = false;
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, withUndo ? 4500 : 2000);
}
function hideToast() {
  const el = $('#toast');
  el.classList.remove('show');
  setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 350);
}
function init() {
  loadUI();
  loadLook();
  applyLook();
  try { state = normalise(JSON.parse(Native.get(KEY_DATA) || 'null')); } catch (_) { state = blankState(); }
  lastSaved = JSON.stringify(state);
  render();
  sendRoster();
}

/* ---------- Rendering ---------- */
function currentView() {
  const h = location.hash.slice(1);
  return VIEWS.includes(h) || h === 'look' ? h : 'calendar';
}
function activePerson() {
  if (ui.person && inCrew(ui.person)) return ui.person;
  return meId();
}
function render() {
  const view = currentView();
  const tab = view === 'look' ? 'setup' : view;
  document.querySelectorAll('.tab').forEach(a => {
    if (a.dataset.view === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('.tabs nav').style.setProperty('--i', VIEWS.indexOf(tab));
  $('#main').innerHTML = view === 'compare' ? viewCompare() : view === 'setup' ? viewSetup() : view === 'look' ? viewLook() : viewCalendar();
}
function monthBar() {
  return `<div class="monthbar">
    <button type="button" class="iconbtn" data-action="prev" aria-label="Previous month">${ICON_PREV}</button>
    <h2 class="month">${MONTH_FULL[ui.m]} <span>${ui.y}</span></h2>
    <button type="button" class="iconbtn" data-action="next" aria-label="Next month">${ICON_NEXT}</button>
    <button type="button" class="btn sm" data-action="today">Today</button>
  </div>`;
}
function setupProgress() {
  const people = state.people.length > 0;
  const types = state.types.length > 0;
  const patterns = state.people.some(p => hasPattern(p.id));
  return { people, types, patterns, done: people && types && patterns };
}
function setupCard(sp) {
  return `<section class="card">
    <h2 class="h">Set up your roster</h2>
    <ol class="steps">
      <li class="${sp.people ? 'done' : ''}"><div><strong>Add your name</strong><span>It heads your calendar and your roster pictures.</span></div>
        ${sp.people ? '' : '<button type="button" class="btn sm primary" data-action="add-person">Add name</button>'}</li>
      <li class="${sp.types ? 'done' : ''}"><div><strong>Create shift types</strong><span>Day, Night, Training, Annual Leave and so on.</span></div>
        <button type="button" class="btn sm${sp.people && !sp.types ? ' primary' : ''}" data-action="add-type">Add type</button></li>
      <li class="${sp.patterns ? 'done' : ''}"><div><strong>Build a pattern</strong><span>The repeating cycle and the date it starts.</span></div>
        <button type="button" class="btn sm${sp.people && sp.types ? ' primary' : ''}" data-action="add-pattern" data-pid="${esc(activePerson() || '')}" ${sp.people && sp.types ? '' : 'disabled'}>Add pattern</button></li>
    </ol>
  </section>`;
}
function viewCalendar() {
  const parts = [];
  const sp = setupProgress();
  if (!sp.done) parts.push(setupCard(sp));
  if (!state.people.length) return parts.join('');
  const pid = activePerson();
  const person = personById(pid);
  if (crew().length > 1) parts.push(`<div class="chips" role="group" aria-label="Whose roster">${crew().map(p =>
    `<button type="button" class="chip" data-action="pick-person" data-id="${esc(p.id)}" aria-pressed="${p.id === pid}">${esc(p.name)}</button>`).join('')}</div>`);
  parts.push(monthBar());
  const tk = todayKey();
  const counts = new Map();
  const partner = partnerFor(pid);
  const partnerName = partner ? personById(partner).name : '';
  let sharedShown = false;
  const cells = monthCells(ui.y, ui.m).map(c => {
    const r = resolve(pid, c.key);
    if (c.inMonth && r.val != null) counts.set(r.val, (counts.get(r.val) || 0) + 1);
    const t = r.val && r.val !== 'off' ? typeById(r.val) : null;
    const shared = !!partner && isOff(r.val) && isOff(resolve(partner, c.key).val);
    if (shared && c.inMonth) sharedShown = true;
    const cls = ['cell', t ? 'filled' : r.val === 'off' ? 'isoff' : 'empty'];
    if (!c.inMonth) cls.push('out');
    if (c.key === tk) cls.push('today');
    if (r.overridden) cls.push('ov');
    if (shared) cls.push('shared');
    const note = state.notes[c.key];
    const label = `${fmtLong(c.key)}: ${describe(r.val, c.key)}${r.overridden ? ', changed from pattern' : ''}${shared ? ', both off with ' + partnerName : ''}${note ? ', has a note' : ''}`;
    const st = t ? startFor(t, c.key) : '';
    const lab = t ? labelOf(t) : r.val === 'off' ? 'Off' : '';
    const style = t ? ` style="--c:${safeColor(t.color)};--t:${textOn(t.color)}"` : '';
    return `<button type="button" class="${cls.join(' ')}"${style} data-action="day" data-key="${c.key}" aria-label="${esc(label)}"><span class="dtop"><span class="dnum">${c.d}</span><span class="marks">${note ? NOTE_MARK : ''}${r.overridden ? OV_MARK : ''}</span></span><span class="lab${t && lab.length >= 4 ? ' long' : ''}">${esc(lab)}</span><span class="tm">${st ? fmtTime(st) : shared ? SHARED_MARK : ''}</span></button>`;
  }).join('');
  parts.push(`<div class="grid">${dowHeader().map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div>`);
  if (!hasPattern(pid)) {
    parts.push(`<div class="card note"><span>No pattern set for ${esc(person.name)} yet.</span>
      <button type="button" class="btn sm primary" data-action="add-pattern" data-pid="${esc(pid)}" ${state.types.length ? '' : 'disabled'}>Build pattern</button></div>`);
  }
  parts.push(notesPanel());
  parts.push(leavePanel(pid));
  const legend = [];
  for (const t of state.types) {
    const n = counts.get(t.id);
    if (n) legend.push(`<li><span class="sw" style="background:${safeColor(t.color)}"></span>${esc(t.name)} <b>${n}</b></li>`);
  }
  if (counts.get('off')) legend.push(`<li><span class="sw offsw"></span>Off <b>${counts.get('off')}</b></li>`);
  if (legend.length) parts.push(`<section class="card tight"><h3 class="h sm">${MONTH_FULL[ui.m]} totals</h3><ul class="legend">${legend.join('')}</ul></section>`);
  parts.push(`<p class="hint marklegend"><span>Tap a day to change its shift or add a note. Swipe the calendar to change month.</span><span class="item">${OV_MARK}Changed from pattern</span><span class="item">${NOTE_MARK}Has a note</span>${partner ? `<span class="item">${SHARED_MARK}Both off with ${esc(partnerName)}</span>` : ''}</p>`);
  return parts.join('');
}
// Upcoming notes panel: today onwards, any month. Past notes keep their calendar icon but leave this list.
function noteCardHTML(ne) {
  const isAdd = ne.mode === 'add';
  const had = !isAdd && !!state.notes[ne.key];
  const clash = isAdd && isKey(ne.key) && state.notes[ne.key];
  return `<div class="nchead"><h2 class="h sm">${had ? 'Edit note' : 'Add note'}</h2>${isAdd ? '' : `<span>${fmtLong(ne.key)}</span>`}</div>
    ${isAdd ? `<input class="input" type="date" id="ne-date" data-field="ne-date" aria-label="Date" min="${todayKey()}" value="${esc(ne.key || '')}">` : ''}
    <textarea class="input" id="ne-text" data-field="ne-text" rows="3" maxlength="500" aria-label="Note" placeholder="e.g. Swap with Sam, start 0800">${esc(ne.text || '')}</textarea>
    <small class="muted" id="ne-hint">${clash ? NOTE_CLASH : ''}</small>
    <p class="err" id="ne-err" role="alert" style="margin:0"></p>
    <div class="actions">${had ? '<button type="button" class="btn danger" data-action="note-del">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="note-cancel">Cancel</button><button type="button" class="btn primary" data-action="note-save">Save</button></div>`;
}
const NOTE_CLASH = 'This date already has a note. Saving replaces it with the text above.';
function notesPanel() {
  const tk = todayKey();
  const keys = Object.keys(state.notes).filter(k => k >= tk).sort();
  const open = !ui.notesCollapsed;
  const head = `<div class="sechead">
      <button type="button" class="panelhead" data-action="notes-toggle" aria-expanded="${open}" aria-controls="notes-body">
        <span class="h sm">Upcoming notes</span><span class="count">${keys.length}</span>
        <span class="fold${open ? ' open' : ''}" aria-hidden="true">${ICON_DOWN}</span>
      </button>
      ${open ? '<button type="button" class="btn sm" data-action="note-add">Add note</button>' : ''}
    </div>`;
  if (!open) return `<section class="card tight">${head}</section>`;
  const rows = keys.map(k => `<button type="button" class="noterow" data-action="note-edit" data-key="${k}" aria-label="Edit note for ${fmtLong(k)}"><span class="nd">${k === tk ? 'Today' : fmtShort(k)}</span><span class="nt">${esc(state.notes[k])}</span><span class="pen" aria-hidden="true">${ICON_EDIT}</span></button>`).join('');
  return `<section class="card tight">${head}<div class="panelbody" id="notes-panelbody">
    <div id="notes-body" class="notes">${rows || '<p class="muted" style="margin:0">No upcoming notes.</p>'}</div>
    <p class="hint">Tap a note to edit it. Notes leave this list once their day has passed and stay on the calendar day.</p>
  </div></section>`;
}
// Upcoming leave: blocks of consecutive days on shift types that count as leave, for the selected person.
// With Vigilia Plus each block is compared with every other person: days both on leave, and days they are otherwise off.
function leaveTypeIds() {
  return new Set(state.types.filter(t => t.leave).map(t => t.id));
}
function leaveBlocks(pid, ids) {
  if (!ids.size) return [];
  const isAL = n => ids.has(resolve(pid, numToKey(n)).val);
  const today = keyToNum(todayKey());
  let end = today + 730;
  for (const k of Object.keys(state.overrides[pid] || {})) {
    if (ids.has(state.overrides[pid][k])) end = Math.max(end, keyToNum(k));
  }
  let start = today;
  for (let i = 0; i < 366 && isAL(start - 1); i++) start--;
  const blocks = [];
  let cur = null;
  for (let n = start; n <= end; n++) {
    if (isAL(n)) {
      if (cur && cur.end === n - 1) cur.end = n;
      else { cur = { start: n, end: n }; blocks.push(cur); }
    }
  }
  return blocks.filter(b => b.end >= today);
}
function dayRuns(nums) {
  const runs = [];
  for (const n of nums) {
    const last = runs[runs.length - 1];
    if (last && last.end === n - 1) last.end = n; else runs.push({ start: n, end: n });
  }
  return runs.map(r => r.start === r.end ? fmtShort(numToKey(r.start)) : `${fmtShort(numToKey(r.start))} to ${fmtShort(numToKey(r.end))}`).join(', ');
}
function leaveCompare(block, other, ids) {
  const out = { both: [], off: [], work: [], none: [], cells: [] };
  for (let n = block.start; n <= block.end; n++) {
    const v = resolve(other, numToKey(n)).val;
    const kind = ids.has(v) ? 'both' : isOff(v) ? 'off' : v == null ? 'none' : 'work';
    out[kind].push(n);
    out.cells.push(kind);
  }
  return out;
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function leavePanel(pid) {
  const person = personById(pid);
  const ids = leaveTypeIds();
  const blocks = leaveBlocks(pid, ids);
  const open = !ui.leaveCollapsed;
  const head = `<div class="sechead">
      <button type="button" class="panelhead" data-action="leave-toggle" aria-expanded="${open}" aria-controls="leave-body">
        <span class="h sm">Upcoming leave</span><span class="count">${blocks.length}</span>
        <span class="fold${open ? ' open' : ''}" aria-hidden="true">${ICON_DOWN}</span>
      </button>
    </div>`;
  if (!open) return `<section class="card tight">${head}</section>`;
  if (!ids.size) {
    return `<section class="card tight">${head}<div class="panelbody" id="leave-panelbody"><p class="muted" style="margin:0">Tick “Counts as leave” on a shift type in Setup and its days show up here.</p></div></section>`;
  }
  const others = crew().filter(p => p.id !== pid);
  const today = keyToNum(todayKey());
  const thisYear = new Date().getFullYear();
  const dayLabel = n => { const k = numToKey(n); return +k.slice(0, 4) === thisYear ? fmtShort(k) : fmtLong(k); };
  const rows = blocks.map(b => {
    const len = b.end - b.start + 1;
    const range = len === 1 ? dayLabel(b.start) : `${dayLabel(b.start)} to ${dayLabel(b.end)}`;
    const cmp = others.map(o => {
      const c = leaveCompare(b, o.id, ids);
      const name = esc(o.name);
      const summary = `${o.name}: ${plural(c.both.length, 'day')} both on leave, ${plural(c.off.length, 'day')} off, ${plural(c.work.length, 'day')} working${c.none.length ? ', ' + plural(c.none.length, 'day') + ' with no roster' : ''}.`;
      const lines = [];
      if (c.both.length) lines.push(`<span><span class="k both">Both on leave · ${plural(c.both.length, 'day')}</span> ${dayRuns(c.both)}</span>`);
      if (c.off.length) lines.push(`<span><span class="k">${name} off · ${plural(c.off.length, 'day')}</span> ${dayRuns(c.off)}</span>`);
      const rest = [];
      if (c.work.length) rest.push(`working ${plural(c.work.length, 'day')}`);
      if (c.none.length) rest.push(`no roster ${plural(c.none.length, 'day')}`);
      if (rest.length) lines.push(`<span class="muted">${name} ${rest.join(', ')}</span>`);
      return `<span class="lbcmp"><span class="lbname">${name}</span>
        <span class="lstrip" role="img" aria-label="${esc(summary)}">${c.cells.map(k => `<span class="sq ${k}"></span>`).join('')}</span>
        <span class="lbtext">${lines.join('')}</span></span>`;
    }).join('');
    return `<button type="button" class="leaveblk" data-action="jump" data-key="${numToKey(b.start)}">
      <span class="lbhead"><strong>${range}</strong><span class="len">${plural(len, 'day')}</span>${b.start < today ? '<span class="tag">Underway</span>' : ''}</span>
      ${cmp}</button>`;
  }).join('');
  const legend = others.length ? `<ul class="legend"><li><span class="sq both"></span>Both on leave</li><li><span class="sq off"></span>Off</li><li><span class="sq work"></span>Working</li></ul>` : '';
  return `<section class="card tight">${head}<div class="panelbody" id="leave-panelbody">
    <div id="leave-body" class="leaves">${rows || `<p class="muted" style="margin:0">No upcoming leave${others.length ? ` for ${esc(person.name)}` : ''}.</p>`}</div>
    ${rows ? legend : ''}
    ${Native.plus || !rows ? '' : lockedRow('leave', 'Compare your leave with someone else’s')}
    ${rows ? `<p class="hint">${others.length ? `${esc(person.name)}'s leave, picked at the top of the calendar. Each block shows how the other rosters line up. ` : ''}Tap a block to jump to it.</p>` : ''}
  </div></section>`;
}
// The note card sits at the top of the screen, clear of the keyboard, so nothing on the page has to scroll.
let noteCloseTimer = null;
function openNote(ne) {
  noteEdit = ne;
  clearTimeout(noteCloseTimer);
  const wrap = $('#noted');
  $('#notecard').innerHTML = noteCardHTML(ne);
  wrap.classList.remove('out');
  wrap.hidden = false;
  wrap.classList.add('in');
  const ta = $('#ne-text');
  // Focus inside the tap so the keyboard opens
  try { ta.focus({ preventScroll: true }); } catch (_) { ta.focus(); }
  try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (_) { /* ignore */ }
}
function closeNote() {
  noteEdit = null;
  const wrap = $('#noted'), card = $('#notecard');
  if (wrap.hidden) return;
  if (card.contains(document.activeElement)) document.activeElement.blur();
  wrap.classList.remove('in');
  wrap.classList.add('out');
  clearTimeout(noteCloseTimer);
  noteCloseTimer = setTimeout(() => { wrap.hidden = true; wrap.classList.remove('out'); card.innerHTML = ''; }, reduceMotion() ? 0 : 170);
}
function finishNote(key, text) {
  const had = !!state.notes[key];
  setNote(key, text);
  closeNote();
  if (!text && !had) return;
  commit(text ? 'Note saved' : 'Note removed');
  if (sheet && (sheet.kind === 'day' || sheet.kind === 'cday')) renderSheet();
  const row = document.querySelector(`.noterow[data-key="${key}"]`);
  if (row && text && !reduceMotion()) { row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1500); }
}
function saveNoteEdit() {
  const ne = noteEdit;
  const text = String(ne.text || '').trim();
  const fail = msg => { $('#ne-err').textContent = msg; };
  if (ne.mode === 'add') {
    if (!isKey(ne.key)) return fail('Pick a date.');
    if (ne.key < todayKey()) return fail('Pick today or a later date. Tap a past day on the calendar to note it.');
    if (!text) return fail('Type a note first.');
  }
  finishNote(ne.key, text);
}
// The person whose days off are matched on the Calendar: the other half of the Compare pair.
function partnerFor(pid) {
  if (crew().length < 2) return null;
  const [a, b] = comparePair();
  if (a === pid) return b;
  if (b === pid) return a;
  return crew().find(p => p.id !== pid).id;
}
function comparePair() {
  const list = crew();
  const a = inCrew(ui.a) ? ui.a : list[0].id;
  const b = (inCrew(ui.b) && ui.b !== a) ? ui.b : list.find(p => p.id !== a).id;
  return [a, b];
}
function viewCompare() {
  if (!Native.plus) return comparePreview();
  if (crew().length < 2) {
    return `<section class="card"><h2 class="h">Compare rosters</h2>
      <p>Add a second person, give them a pattern, and the days you’re both off show up here. You can also open a roster someone has sent you.</p>
      <div class="tools"><button type="button" class="btn primary" data-action="add-person">Add person</button><button type="button" class="btn" data-action="file-open">Open a roster file</button></div></section>`;
  }
  return compareBody();
}
function compareBody() {
  const [a, b] = comparePair();
  const pa = personById(a), pb = personById(b);
  const opt = sel => crew().map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  const tk = todayKey();
  let monthShared = 0;
  const cells = monthCells(ui.y, ui.m).map(c => {
    const ra = resolve(a, c.key), rb = resolve(b, c.key);
    const both = isOff(ra.val) && isOff(rb.val);
    if (both && c.inMonth) monthShared++;
    const cls = ['ccell'];
    if (!c.inMonth) cls.push('out');
    if (c.key === tk) cls.push('today');
    if (both) cls.push('both');
    const note = state.notes[c.key];
    const label = `${fmtLong(c.key)}. ${pa.name}: ${describe(ra.val, c.key)}. ${pb.name}: ${describe(rb.val, c.key)}.${both ? ' Both off.' : ''}${note ? ' Has a note.' : ''}`;
    return `<button type="button" class="${cls.join(' ')}" data-action="cday" data-key="${c.key}" aria-label="${esc(label)}"><span class="dtop"><span class="dnum">${c.d}</span><span class="marks">${note ? NOTE_MARK : ''}</span></span>${blockHTML(ra.val, 'sm')}${blockHTML(rb.val, 'sm')}</button>`;
  }).join('');
  const runs = sharedRuns(a, b, tk, 182);
  const runRows = runs.slice(0, 24).map(r => {
    const s = numToKey(r.start), e = numToKey(r.end), len = r.end - r.start + 1;
    const range = len === 1 ? fmtShort(s) : `${fmtShort(s)} to ${fmtShort(e)}`;
    return `<button type="button" class="run" data-action="jump" data-key="${s}"><span>${range}</span><span class="len">${len} day${len === 1 ? '' : 's'}</span></button>`;
  }).join('');
  return `
    <div class="pair">
      <div class="field"><label for="cmp-a">Top row</label><select class="input" id="cmp-a">${opt(a)}</select></div>
      <span class="vs">and</span>
      <div class="field"><label for="cmp-b">Bottom row</label><select class="input" id="cmp-b">${opt(b)}</select></div>
    </div>
    ${monthBar()}
    <div class="grid">${dowHeader().map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div>
    <ul class="legend"><li><span class="sw both"></span>Both off</li><li>${NOTE_MARK}Has a note</li><li class="muted">Leave types ticked as a day off count as off. Tap a day for details.</li></ul>
    <section class="card tight">
      <div class="stat"><b>${monthShared}</b><span>shared day${monthShared === 1 ? '' : 's'} off in ${MONTH_FULL[ui.m]}</span></div>
    </section>
    <section class="card">
      <h3 class="h sm">Upcoming shared days off</h3>
      ${runRows ? `<div class="runs">${runRows}</div><p class="hint">Next 26 weeks. Tap a row to jump to that month.</p>`
        : `<p class="muted">None in the next 26 weeks${hasPattern(a) && hasPattern(b) ? '' : '. Both people need a pattern first'}.</p>`}
    </section>`;
}
function viewSetup() {
  const people = crew().map(p => `<button type="button" class="row" data-action="edit-person" data-id="${esc(p.id)}">
      <span class="grow"><strong>${esc(p.name)}</strong><small>${hasPattern(p.id) ? (state.patterns[p.id].length + ' pattern' + (state.patterns[p.id].length === 1 ? '' : 's')) : 'No pattern yet'}</small></span>
      ${p.id === meId() ? '<span class="tag you">You</span>' : ''}
      <span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`).join('');
  const types = state.types.map(t => `<button type="button" class="row" data-action="edit-type" data-id="${esc(t.id)}">
      ${blockHTML(t.id)}
      <span class="grow"><strong>${esc(t.name)}</strong><small>${esc(typeSummary(t))}</small></span>
      ${t.leave ? '<span class="tag">Leave</span>' : t.off ? '<span class="tag">Day off</span>' : ''}
      <span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`).join('');

  let patternBlock = '<p class="muted">Add your name first.</p>';
  if (state.people.length) {
    const pp = (ui.patPerson && inCrew(ui.patPerson)) ? ui.patPerson : activePerson();
    const list = state.patterns[pp] || [];
    const segs = list.map((s, i) => {
      const next = list[i + 1];
      const until = next ? ` · until ${fmtLong(numToKey(keyToNum(next.start) - 1))}` : ' · ongoing';
      return `<button type="button" class="seg" data-action="edit-pattern" data-pid="${esc(pp)}" data-sid="${esc(s.id)}">
        <span class="meta"><strong>From ${fmtLong(s.start)}</strong><small>${s.slots.length}-day cycle${until}</small></span>
        <span class="minislots">${s.slots.map(v => blockHTML(v, 'sm')).join('')}</span></button>`;
    }).join('');
    patternBlock = `
      ${crew().length > 1 ? `<div class="chips" role="group" aria-label="Whose patterns">${crew().map(p =>
        `<button type="button" class="chip" data-action="pick-pat-person" data-id="${esc(p.id)}" aria-pressed="${p.id === pp}">${esc(p.name)}</button>`).join('')}</div>` : ''}
      ${segs || '<p class="muted">No pattern yet.</p>'}
      <div><button type="button" class="btn primary" data-action="add-pattern" data-pid="${esc(pp)}" ${state.types.length ? '' : 'disabled'}>${list.length ? 'Add pattern change' : 'Add pattern'}</button></div>
      <p class="hint">${state.types.length ? 'A newer pattern takes over from its start date. Day changes you make on the calendar stay in place.' : 'Create a shift type first.'}</p>`;
  }
  const ws = state.settings.weekStart;
  return `
    <section class="card">
      <div class="sechead"><h2 class="h">${Native.plus ? 'People' : 'Your roster'}</h2>${Native.plus || !people ? `<button type="button" class="btn sm" data-action="add-person">${people ? 'Add person' : 'Add your name'}</button>` : ''}</div>
      ${people ? `<div class="rows">${people}</div>` : ''}
      ${people && !Native.plus ? lockedRow('people', 'Add someone else’s roster') : ''}
    </section>
    <section class="card">
      <div class="sechead"><h2 class="h">Shift types</h2><button type="button" class="btn sm" data-action="add-type">Add type</button></div>
      ${types ? `<div class="rows">${types}</div>` : '<p class="muted">No shift types yet. Add your rostered shifts plus extras like Training or Annual Leave.</p>'}
    </section>
    <section class="card">
      <h2 class="h">Patterns</h2>
      ${patternBlock}
    </section>
    ${remindCard()}
    <section class="card">
      <h2 class="h">Appearance</h2>
      <div class="sechead wrap"><span>Light or dark</span>
        <span class="segmented" role="group" aria-label="Light or dark">${THEMES.map(([v, l]) =>
          `<button type="button" data-action="theme" data-v="${v}" aria-pressed="${ui.theme === v}">${l}</button>`).join('')}</span></div>
      <div class="sechead wrap"><span>Week starts on</span>
        <span class="segmented" role="group" aria-label="Week starts on">
          <button type="button" data-action="week-start" data-v="1" aria-pressed="${ws === 1}">Monday</button>
          <button type="button" data-action="week-start" data-v="0" aria-pressed="${ws === 0}">Sunday</button>
        </span></div>
      <a class="lockrow" href="#look">${Native.plus ? '' : LOCK}<span>Customise the look</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></a>
    </section>
    ${filesCard()}
    ${aboutCard()}`;
}

/* ---------- Sheets ---------- */
let sheetCloseTimer = null;
function openSheet(obj) {
  sheet = obj;
  clearTimeout(sheetCloseTimer);
  const wrap = $('#sheet'), panel = $('#sheet-panel');
  wrap.classList.remove('closing');
  panel.style.transform = '';
  renderSheet();
  if (wrap.hidden) { wrap.hidden = false; void panel.offsetHeight; }
  wrap.classList.add('open');
  document.body.style.overflow = 'hidden';
  const focusEl = obj.focus ? $(obj.focus) : null;
  (focusEl || panel).focus({ preventScroll: true });
}
function closeSheet(immediate) {
  sheet = null;
  const wrap = $('#sheet'), panel = $('#sheet-panel');
  if (wrap.hidden) return;
  const finish = () => {
    wrap.hidden = true;
    wrap.classList.remove('open', 'closing');
    panel.innerHTML = ''; panel.style.transform = '';
    document.body.style.overflow = '';
  };
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  clearTimeout(sheetCloseTimer);
  if (immediate || reduceMotion()) { finish(); return; }
  panel.classList.remove('dragging');
  wrap.classList.remove('open');
  wrap.classList.add('closing');
  panel.style.transform = '';
  sheetCloseTimer = setTimeout(finish, 260);
}
function sheetHead(title, sub) {
  return `<div class="grabber" aria-hidden="true"></div><div class="sheethead"><div><h2 id="sheet-title" class="h">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
    <button type="button" class="iconbtn" data-action="sheet-close" aria-label="Close">${ICON_CLOSE}</button></div>`;
}
function renderSheet() {
  if (!sheet) return;
  const panel = $('#sheet-panel');
  const top = panel.scrollTop;
  const fn = { day: sheetDay, cday: sheetCDay, plus: sheetPlus, picture: sheetPicture, share: sheetShare, incoming: sheetIncoming, type: sheetType, person: sheetPerson, pattern: sheetPattern, confirm: sheetConfirm }[sheet.kind];
  panel.innerHTML = fn(sheet);
  panel.scrollTop = top;
}
function cycleInfo(pid, key) {
  let best = null;
  for (const seg of (state.patterns[pid] || [])) {
    if (seg.slots.length && seg.start <= key && (!best || seg.start > best.start)) best = seg;
  }
  if (!best) return null;
  const len = best.slots.length;
  const diff = keyToNum(key) - keyToNum(best.start);
  return { day: ((diff % len) + len) % len + 1, len, slots: best.slots };
}
function cycleHTML(ci) {
  if (!ci || ci.len > 28) return '';
  return `<div class="cycle" role="img" aria-label="Day ${ci.day} of ${ci.len} in the cycle">${ci.slots.map((v, i) =>
    `<span class="cy${i === ci.day - 1 ? ' on' : ''}">${blockHTML(v, 'sm')}</span>`).join('')}</div>`;
}
function sheetDay(s) {
  const r = resolve(s.pid, s.key);
  const p = personById(s.pid);
  const ci = cycleInfo(s.pid, s.key);
  const opts = [{ val: '__roster', name: 'As rostered', sub: describe(r.base, s.key), sw: '<span class="sw roster"></span>' }];
  for (const t of state.types) opts.push({ val: t.id, name: t.name, sub: timeRange(startFor(t, s.key), t.len) || (t.off ? 'Day off' : ''), sw: `<span class="sw" style="background:${safeColor(t.color)}"></span>` });
  opts.push({ val: 'off', name: 'Off', sub: '', sw: '<span class="sw offsw"></span>' });
  return `${sheetHead(fmtLong(s.key), `${esc(p.name)}${ci ? ` · Day ${ci.day} of ${ci.len}` : ''} · rostered: ${esc(describe(r.base, s.key))}`)}
    ${noteRow(s.key)}
    ${cycleHTML(ci)}
    <div class="opts">${opts.map(o => `<button type="button" class="opt" data-action="day-choose" data-val="${esc(o.val)}" aria-pressed="${s.choice === o.val}">${o.sw}<span class="optx"><span>${esc(o.name)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span></button>`).join('')}</div>
    ${state.types.length ? '' : '<p class="hint">Add shift types in Setup to see them here.</p>'}
    <div class="field">
      <label for="f-until">Repeat through (optional)</label>
      <input class="input" type="date" id="f-until" data-field="until" min="${s.key}" value="${esc(s.until || '')}">
      <small class="muted">Applies the same shift choice to every day up to this date. Handy for a block of leave.</small>
      ${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}
    </div>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="day-save">Save</button></div>`;
}
function noteRow(key) {
  const n = state.notes[key];
  return `<button type="button" class="daynote" data-action="note-edit" data-key="${key}">${NOTE_MARK}<span class="nt${n ? '' : ' muted'}">${n ? esc(n) : 'Add a note for this date'}</span><span class="pen" aria-hidden="true">${ICON_EDIT}</span></button>`;
}
function sheetCDay(s) {
  const [a, b] = comparePair();
  const row = pid => {
    const r = resolve(pid, s.key);
    return `<div class="row static">${blockHTML(r.val)}<span class="grow"><strong>${esc(personById(pid).name)}</strong><small>${esc(describe(r.val, s.key))}</small></span></div>`;
  };
  const both = isOff(resolve(a, s.key).val) && isOff(resolve(b, s.key).val);
  return `${sheetHead(fmtLong(s.key), both ? 'Both off' : '')}
    <div class="rows">${row(a)}${row(b)}</div>
    ${noteRow(s.key)}
    <div class="actions"><button type="button" class="btn primary" data-action="sheet-close">Done</button></div>`;
}
function sheetType(s) {
  const d = s.draft;
  const c = safeColor(d.color);
  const isPreset = PRESETS.some(([pc]) => pc === c);
  return `${sheetHead(d.id ? 'Edit shift type' : 'New shift type')}
    <div><span class="blk lg" id="type-prev" style="background:${c};color:${textOn(c)}">${esc(labelOf(d) || 'Label')}</span></div>
    <div class="field">
      <label for="f-name">Name</label>
      <input class="input" id="f-name" data-field="name" maxlength="30" autocomplete="off" placeholder="e.g. Court" value="${esc(d.name)}">
    </div>
    <div class="field">
      <label for="f-label">Calendar label</label>
      <input class="input" id="f-label" data-field="label" maxlength="5" autocomplete="off" placeholder="${esc(autoLabel(d.name) || 'Auto')}" value="${esc(d.label)}">
      <small class="muted">Up to 5 characters, shown in each calendar square. Leave blank to use the placeholder.</small>
    </div>
    <div class="field">
      <span class="lbl">Colour</span>
      <div class="swatches">${PRESETS.map(([pc, name]) => `<button type="button" class="swatch" data-action="type-colour" data-c="${pc}" style="background:${pc}" aria-label="${name}" aria-pressed="${pc === c}"></button>`).join('')}
        <span class="swatch custom" aria-pressed="${!isPreset}" title="Custom colour"><input type="color" id="f-color" data-field="color" value="${c}" aria-label="Custom colour"></span></div>
    </div>
    <div class="twocol">
      <div class="field">
        <label for="f-start">Start time (optional)</label>
        <input class="input" type="time" id="f-start" data-field="start" value="${esc(d.start)}">
      </div>
      <div class="field">
        <label for="f-len">Length in hours (optional)</label>
        <input class="input" type="number" id="f-len" data-field="len" inputmode="decimal" min="0.25" max="24" step="0.25" placeholder="e.g. 10" value="${esc(d.len)}">
      </div>
    </div>
    <div class="field">
      <span class="lbl">Start time rules</span>
      ${d.rules.map((r, i) => `<div class="rule">
        <div class="daychips" role="group" aria-label="Days for rule ${i + 1}">${weekOrder().map(wd =>
          `<button type="button" class="daychip" data-action="rule-day" data-i="${i}" data-d="${wd}" aria-pressed="${r.days.includes(wd)}">${DOW[wd]}</button>`).join('')}</div>
        <div class="rulerow">
          <label for="f-rs-${i}">Starts at</label>
          <input class="input" type="time" id="f-rs-${i}" data-field="rule-start" data-i="${i}" value="${esc(r.start)}">
          <button type="button" class="btn sm danger" data-action="rule-del" data-i="${i}">Remove</button>
        </div>
      </div>`).join('')}
      <div><button type="button" class="btn sm" data-action="rule-add">Add start time rule</button></div>
      <small class="muted">On the days you tick, the rule's start time replaces the default. The length stays the same, so the finish time moves too.</small>
    </div>
    <label class="check" for="f-off"><input type="checkbox" id="f-off" data-field="off" ${d.off ? 'checked' : ''}>
      <span><strong>Counts as a day off</strong><small>For rest days, leave and anything else that isn’t work.</small></span></label>
    <label class="check" for="f-leave"><input type="checkbox" id="f-leave" data-field="leave" ${d.leave ? 'checked' : ''}>
      <span><strong>Counts as leave</strong><small>Lists these days under Upcoming leave on the calendar.</small></span></label>
    ${s.err ? `<p class="err" style="margin:0">${esc(s.err)}</p>` : ''}
    <div class="actions">${d.id ? '<button type="button" class="btn danger" data-action="type-delete">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="type-save">Save</button></div>`;
}
function sheetPerson(s) {
  const d = s.draft;
  return `${sheetHead(d.id ? 'Edit name' : state.people.length ? 'Add person' : 'Your name')}
    <div class="field">
      <label for="f-pname">Name</label>
      <input class="input" id="f-pname" data-field="name" maxlength="40" autocomplete="off" value="${esc(d.name)}">
      ${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}
    </div>
    ${d.id && crew().length > 1 ? `<label class="check" for="f-me"><input type="checkbox" id="f-me" ${d.me ? 'checked' : ''} ${d.id === meId() ? 'disabled' : ''}>
      <span><strong>This is me</strong><small>Widgets and reminders follow this person.</small></span></label>` : ''}
    <div class="actions">${d.id ? '<button type="button" class="btn danger" data-action="person-delete">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="person-save">Save</button></div>`;
}
function previewStrip(d) {
  if (!d.slots.length || !isKey(d.start)) return '<span class="muted">Add shifts to see the first two weeks.</span>';
  const s = keyToNum(d.start);
  return `<div class="strip">${Array.from({ length: 14 }, (_, i) => {
    const k = numToKey(s + i);
    const v = d.slots[i % d.slots.length];
    const t = v && v !== 'off' ? typeById(v) : null;
    const st = t ? startFor(t, k) : '';
    return `<div class="sday"><span>${DOW[keyDate(k).getUTCDay()]}</span><span class="d">${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}</span>${blockHTML(v, 'sm')}<span class="d">${st ? fmtTime(st) : ''}</span></div>`;
  }).join('')}</div>`;
}
function sheetPattern(s) {
  const d = s.draft;
  const p = personById(d.pid);
  const slots = d.slots.map((v, i) => `<button type="button" class="slot" data-action="pat-slot" data-i="${i}" aria-pressed="${s.sel === i}" aria-label="Slot ${i + 1}: ${esc(describe(v))}"><span class="idx">${i + 1}</span>${blockHTML(v, 'sm')}</button>`).join('');
  const palette = state.types.map(t => `<button type="button" data-action="pat-add" data-val="${esc(t.id)}"><span class="sw" style="background:${safeColor(t.color)}"></span>${esc(t.name)}</button>`).join('')
    + `<button type="button" data-action="pat-add" data-val="off"><span class="sw offsw"></span>Off</button>`;
  return `${sheetHead(d.sid ? 'Edit pattern' : 'New pattern', esc(p.name))}
    <div class="field">
      <label for="f-pstart">Start date</label>
      <input class="input" type="date" id="f-pstart" data-field="start" value="${esc(d.start)}">
      <small class="muted">Slot 1 falls on this date, then the cycle repeats.</small>
    </div>
    <div class="field">
      <span class="lbl">Cycle · ${d.slots.length} day${d.slots.length === 1 ? '' : 's'}</span>
      ${slots ? `<div class="slots">${slots}</div>` : '<p class="muted" style="margin:0">Tap shifts below in order to build the cycle.</p>'}
    </div>
    <div class="field">
      <span class="lbl">${s.sel != null ? `Replace slot ${s.sel + 1} with` : 'Add to the end'}</span>
      <div class="palette">${palette}</div>
      <div class="tools">
        ${s.sel != null ? `<button type="button" class="btn sm" data-action="pat-remove">Remove slot ${s.sel + 1}</button>` : ''}
        ${d.slots.length && s.sel == null ? '<button type="button" class="btn sm" data-action="pat-undo">Undo last</button>' : ''}
        ${d.slots.length ? '<button type="button" class="btn sm" data-action="pat-clear">Clear all</button>' : ''}
      </div>
      <small class="muted">Tap a slot to select it, then tap a shift to swap it in.</small>
    </div>
    <div class="field">
      <span class="lbl">First two weeks</span>
      <div class="strip-wrap" id="pat-prev">${previewStrip(d)}</div>
    </div>
    ${s.err ? `<p class="err" style="margin:0">${esc(s.err)}</p>` : ''}
    <div class="actions">${d.sid ? '<button type="button" class="btn danger" data-action="pat-delete">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="pat-save">Save</button></div>`;
}
function sheetConfirm(s) {
  return `${sheetHead(esc(s.title))}
    <p style="margin:0">${esc(s.body)}</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="confirm-yes" style="background:var(--danger);border-color:var(--danger);color:#fff">${esc(s.yes)}</button></div>`;
}

/* ---------- Actions ---------- */
function openDay(key) {
  const pid = activePerson();
  if (!pid) return;
  const r = resolve(pid, key);
  openSheet({ kind: 'day', pid, key, choice: r.overridden ? r.val : '__roster', until: '', err: '' });
}
function saveDay() {
  const s = sheet;
  let end = s.key;
  if (s.until) {
    if (!isKey(s.until) || s.until < s.key) { s.err = 'Pick a date on or after this day.'; renderSheet(); return; }
    if (keyToNum(s.until) - keyToNum(s.key) >= MAX_RANGE) { s.err = 'Keep a repeat to one year or less.'; renderSheet(); return; }
    end = s.until;
  }
  const map = state.overrides[s.pid] || (state.overrides[s.pid] = {});
  for (let n = keyToNum(s.key); n <= keyToNum(end); n++) {
    const k = numToKey(n);
    if (s.choice === '__roster' || patternSlot(s.pid, k) === s.choice) delete map[k];
    else map[k] = s.choice;
  }
  if (!Object.keys(map).length) delete state.overrides[s.pid];
  closeSheet();
  commit(end === s.key ? 'Day updated' : `${keyToNum(end) - keyToNum(s.key) + 1} days updated`);
}
function setNote(key, text) {
  const t = String(text || '').trim().slice(0, 500);
  if (t) state.notes[key] = t; else delete state.notes[key];
}
function openType(id) {
  const t = id ? typeById(id) : null;
  const used = new Set(state.types.map(x => x.color));
  const fresh = (PRESETS.find(([c]) => !used.has(c)) || PRESETS[0])[0];
  openSheet({ kind: 'type', err: '',
    draft: t
      ? { ...t, len: t.len == null ? '' : String(t.len), rules: t.rules.map(r => ({ days: [...r.days], start: r.start })) }
      : { id: null, name: '', label: '', color: fresh, start: '', len: '', rules: [], off: false, leave: false } });
}
function saveType() {
  const d = sheet.draft;
  const fail = msg => { sheet.err = msg; renderSheet(); };
  const name = d.name.trim();
  if (!name) return fail('Give the shift a name.');
  let len = null;
  const lenRaw = String(d.len == null ? '' : d.len).trim();
  if (lenRaw !== '') {
    len = Number(lenRaw);
    if (!(len > 0 && len <= 24)) return fail('Length must be more than 0 and no more than 24 hours.');
    len = Math.round(len * 100) / 100;
  }
  const seen = new Set();
  for (const r of d.rules) {
    if (!r.days.length) return fail('Tick at least one day in each start time rule.');
    if (!/^\d{2}:\d{2}$/.test(r.start)) return fail('Give each start time rule a start time.');
    for (const wd of r.days) {
      if (seen.has(wd)) return fail(`${DOW[wd]} appears in more than one rule. Each day can only have one.`);
      seen.add(wd);
    }
  }
  const clean = {
    name: name.slice(0, 30), label: d.label.trim().slice(0, 5), color: safeColor(d.color),
    start: /^\d{2}:\d{2}$/.test(d.start) ? d.start : '', off: !!d.off || !!d.leave, leave: !!d.leave, len,
    rules: d.rules.map(r => ({ days: [...r.days].sort(), start: r.start }))
  };
  if (d.id) Object.assign(typeById(d.id), clean);
  else state.types.push({ id: newId(), ...clean });
  closeSheet();
  commit('Shift type saved');
}
function deleteType() {
  const id = sheet.draft.id;
  const t = typeById(id);
  let slots = 0, ovs = 0;
  for (const pid in state.patterns) for (const seg of state.patterns[pid]) for (const v of seg.slots) if (v === id) slots++;
  for (const pid in state.overrides) for (const k in state.overrides[pid]) if (state.overrides[pid][k] === id) ovs++;
  const bits = [];
  if (slots) bits.push(`${slots} pattern slot${slots === 1 ? '' : 's'} will change to Off`);
  if (ovs) bits.push(`${ovs} calendar change${ovs === 1 ? '' : 's'} will go back to the rostered shift`);
  openSheet({ kind: 'confirm', title: `Delete ${t.name}?`, yes: 'Delete',
    body: bits.length ? `${bits.join(', and ')}.` : 'It isn\'t used anywhere yet.',
    onYes: () => {
      state.types = state.types.filter(x => x.id !== id);
      for (const pid in state.patterns) for (const seg of state.patterns[pid]) seg.slots = seg.slots.map(v => v === id ? 'off' : v);
      for (const pid in state.overrides) {
        for (const k in state.overrides[pid]) if (state.overrides[pid][k] === id) delete state.overrides[pid][k];
        if (!Object.keys(state.overrides[pid]).length) delete state.overrides[pid];
      }
    } });
}
function openPerson(id) {
  if (!id && state.people.length && !Native.plus) { needPlus('people', () => openPerson(null)); return; }
  const p = id ? personById(id) : null;
  openSheet({ kind: 'person', err: '', draft: p ? { ...p, me: p.id === meId() } : { id: null, name: '' } });
}
function savePerson() {
  const d = sheet.draft;
  const name = d.name.trim();
  if (!name) { sheet.err = 'Enter a name.'; renderSheet(); return; }
  if (state.people.some(p => p.id !== d.id && p.name.toLowerCase() === name.toLowerCase())) { sheet.err = 'Someone already has that name.'; renderSheet(); return; }
  if (d.id) { personById(d.id).name = name.slice(0, 40); if (d.me) state.settings.me = d.id; }
  else {
    const id = newId();
    state.people.push({ id, name: name.slice(0, 40) });
    if (!ui.person) { ui.person = id; saveUI(); }
  }
  closeSheet();
  commit();
}
function deletePerson() {
  const p = personById(sheet.draft.id);
  openSheet({ kind: 'confirm', title: `Delete ${p.name}?`, yes: 'Delete',
    body: `This removes ${p.name}'s patterns and calendar changes as well.`,
    onYes: () => {
      state.people = state.people.filter(x => x.id !== p.id);
      delete state.patterns[p.id];
      delete state.overrides[p.id];
      if (state.settings.me === p.id) delete state.settings.me;
    } });
}
function openPattern(pid, sid) {
  if (!pid || !personById(pid)) return;
  const seg = sid ? (state.patterns[pid] || []).find(x => x.id === sid) : null;
  openSheet({ kind: 'pattern', sel: null, err: '',
    draft: { pid, sid: seg ? seg.id : null, start: seg ? seg.start : todayKey(), slots: seg ? [...seg.slots] : [] } });
}
function savePattern() {
  const d = sheet.draft;
  const p = personById(d.pid);
  if (!isKey(d.start)) { sheet.err = 'Pick a start date.'; renderSheet(); return; }
  if (!d.slots.length) { sheet.err = 'Add at least one shift to the cycle.'; renderSheet(); return; }
  const list = state.patterns[d.pid] || (state.patterns[d.pid] = []);
  if (list.some(x => x.id !== d.sid && x.start === d.start)) { sheet.err = `Another pattern for ${p.name} already starts on ${fmtLong(d.start)}.`; renderSheet(); return; }
  if (d.sid) { const seg = list.find(x => x.id === d.sid); seg.start = d.start; seg.slots = [...d.slots]; }
  else list.push({ id: newId(), start: d.start, slots: [...d.slots] });
  list.sort((x, y) => x.start < y.start ? -1 : 1);
  ui.patPerson = d.pid; saveUI();
  closeSheet();
  commit('Pattern saved');
}
function deletePattern() {
  const d = sheet.draft;
  const seg = (state.patterns[d.pid] || []).find(x => x.id === d.sid);
  openSheet({ kind: 'confirm', title: 'Delete this pattern?', yes: 'Delete',
    body: `The pattern starting ${fmtLong(seg.start)} will be removed. Any earlier pattern carries on in its place.`,
    onYes: () => {
      state.patterns[d.pid] = state.patterns[d.pid].filter(x => x.id !== d.sid);
      if (!state.patterns[d.pid].length) delete state.patterns[d.pid];
    } });
}
let monthBusy = false;
function changeMonth(delta) {
  let m = ui.m + delta, y = ui.y;
  while (m < 0) { m += 12; y--; }
  while (m > 11) { m -= 12; y++; }
  goMonth(y, m);
}
// Slide the grid out, swap the month, spring the new one in from the other side.
function goMonth(y, m) {
  const dir = Math.sign((y * 12 + m) - (ui.y * 12 + ui.m));
  const grid = $('#main .grid');
  if (!dir) { if (grid) grid.style.transform = ''; return; }
  if (monthBusy) return;
  Native.send({ t: 'tick' });
  if (reduceMotion() || !grid || !grid.animate) { ui.y = y; ui.m = m; render(); return; }
  monthBusy = true;
  const w = grid.offsetWidth;
  const from = grid.style.transform || 'translateX(0px)';
  grid.classList.add('dragging');
  const out = grid.animate([{ transform: from, opacity: 1 }, { transform: `translateX(${-dir * w * 0.55}px)`, opacity: 0 }],
    { duration: 140, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  out.onfinish = () => {
    ui.y = y; ui.m = m;
    render();
    monthBusy = false;
    const g = $('#main .grid'), t = $('#main .month');
    if (g) g.animate([{ transform: `translateX(${dir * w * 0.45}px)`, opacity: 0 }, { transform: 'translateX(0px)', opacity: 1 }], { duration: 460, easing: SPRING });
    if (t) t.animate([{ transform: `translateX(${dir * 24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SPRING });
  };
}
// Minimise or open a panel with a height glide; the chevron turns with it.
function togglePanel(which) {
  const key = which === 'notes' ? 'notesCollapsed' : 'leaveCollapsed';
  const set = collapsed => { ui[key] = collapsed; saveUI(); render(); };
  const body = document.getElementById(which + '-panelbody');
  const fold = document.querySelector(`[data-action="${which}-toggle"] .fold`);
  if (!ui[key]) {
    if (!body || reduceMotion() || !body.animate) { set(true); return; }
    if (fold) fold.classList.remove('open');
    body.style.overflow = 'hidden';
    const a = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 230, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    a.onfinish = () => set(true);
    return;
  }
  set(false);
  const nb = document.getElementById(which + '-panelbody');
  if (!nb || reduceMotion() || !nb.animate) return;
  const h = nb.offsetHeight;
  nb.style.overflow = 'hidden';
  const a = nb.animate([{ height: '0px', opacity: 0, transform: 'translateY(-8px)' }, { height: h + 'px', opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(0.2, 1.1, 0.3, 1)' });
  a.onfinish = () => { nb.style.overflow = ''; };
  const nf = document.querySelector(`[data-action="${which}-toggle"] .fold`);
  if (nf) nf.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], { duration: 420, easing: SPRING });
}
// Cards rise in one after another when a screen opens.
function animateIn() {
  if (reduceMotion()) return;
  [...$('#main').children].slice(0, 8).forEach((el, i) => {
    if (el.animate) el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: i * 40, easing: SPRING, fill: 'backwards' });
  });
}
function popGrid() {
  const g = $('#main .grid');
  if (g && g.animate && !reduceMotion()) g.animate([{ opacity: 0.2, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: SPRING });
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  if ((a === 'day' || a === 'cday') && performance.now() < suppressClickUntil) return;
  switch (a) {
    case 'prev': changeMonth(-1); break;
    case 'next': changeMonth(1); break;
    case 'today': { const t = new Date(); goMonth(t.getFullYear(), t.getMonth()); break; }
    case 'jump': { const k = el.dataset.key; window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); goMonth(+k.slice(0, 4), +k.slice(5, 7) - 1); break; }
    case 'undo': undo(); break;
    case 'pick-person': ui.person = el.dataset.id; saveUI(); render(); popGrid(); break;
    case 'pick-pat-person': ui.patPerson = el.dataset.id; saveUI(); render(); break;
    case 'day': openDay(el.dataset.key); break;
    case 'cday': openSheet({ kind: 'cday', key: el.dataset.key }); break;
    case 'add-person': openPerson(null); break;
    case 'edit-person': openPerson(el.dataset.id); break;
    case 'add-type': openType(null); break;
    case 'edit-type': openType(el.dataset.id); break;
    case 'add-pattern': openPattern(el.dataset.pid || activePerson(), null); break;
    case 'edit-pattern': openPattern(el.dataset.pid, el.dataset.sid); break;
    case 'leave-toggle': togglePanel('leave'); break;
    case 'notes-toggle': togglePanel('notes'); break;
    case 'note-add': {
      const k = todayKey();
      const existing = state.notes[k];
      openNote({ mode: 'add', key: k, text: existing || '', prefilled: !!existing }); break;
    }
    case 'note-edit': openNote({ mode: 'edit', key: el.dataset.key, text: state.notes[el.dataset.key] || '' }); break;
    case 'note-cancel': closeNote(); break;
    case 'note-save': saveNoteEdit(); break;
    case 'note-del': finishNote(noteEdit.key, ''); break;
    case 'plus': needPlus(el.dataset.why || 'compare'); break;
    case 'plus-buy': buyPlus(); break;
    case 'plus-restore': restorePlus(); break;
    case 'picture': openPicture(); break;
    case 'pic-range': case 'pic-step': case 'pic-person': case 'pic-share': case 'pic-look': pictureAction(a, el); break;
    case 'backup': needPlus('backup', shareBackup); break;
    case 'share-open': needPlus('backup', openShare); break;
    case 'share-person': shareRoster(el.dataset.id); break;
    case 'file-open': openFile(); break;
    case 'in-add': incomingAdd(); break;
    case 'in-replace': incomingReplace(); break;
    case 'remind-toggle': toggleRemind(); break;
    case 'open-settings': Native.send({ t: 'settings' }); break;
    case 'look-theme': case 'look-accent': case 'look-set': case 'look-photo': case 'look-photo-clear': case 'look-icon': case 'look-reset': lookAction(a, el); break;
    case 'theme': ui.theme = el.dataset.v; saveUI(); applyLook(); render(); break;
    case 'week-start': state.settings.weekStart = +el.dataset.v === 0 ? 0 : 1; commit(); break;
    case 'sheet-close': closeSheet(); break;
    case 'day-choose': sheet.choice = el.dataset.val; renderSheet(); break;
    case 'day-save': saveDay(); break;
    case 'type-colour': sheet.draft.color = el.dataset.c; renderSheet(); break;
    case 'type-save': saveType(); break;
    case 'rule-add': if (sheet.draft.rules.length < 7) sheet.draft.rules.push({ days: [], start: '' }); sheet.err = ''; renderSheet(); break;
    case 'rule-del': sheet.draft.rules.splice(+el.dataset.i, 1); sheet.err = ''; renderSheet(); break;
    case 'rule-day': {
      sheet.err = '';
      const r = sheet.draft.rules[+el.dataset.i], wd = +el.dataset.d;
      r.days = r.days.includes(wd) ? r.days.filter(x => x !== wd) : [...r.days, wd];
      renderSheet(); break;
    }
    case 'type-delete': deleteType(); break;
    case 'person-save': savePerson(); break;
    case 'person-delete': deletePerson(); break;
    case 'pat-slot': { const i = +el.dataset.i; sheet.sel = sheet.sel === i ? null : i; renderSheet(); break; }
    case 'pat-add': {
      const v = el.dataset.val;
      if (sheet.sel != null) { sheet.draft.slots[sheet.sel] = v; sheet.sel = null; }
      else if (sheet.draft.slots.length < MAX_SLOTS) sheet.draft.slots.push(v);
      else sheet.err = `A cycle can hold up to ${MAX_SLOTS} days.`;
      renderSheet(); break;
    }
    case 'pat-remove': sheet.draft.slots.splice(sheet.sel, 1); sheet.sel = null; renderSheet(); break;
    case 'pat-undo': sheet.draft.slots.pop(); renderSheet(); break;
    case 'pat-clear': sheet.draft.slots = []; sheet.sel = null; renderSheet(); break;
    case 'pat-save': savePattern(); break;
    case 'pat-delete': deletePattern(); break;
    case 'confirm-yes': { const fn = sheet.onYes, msg = sheet.yes === 'Replace' ? 'Backup restored' : 'Deleted'; closeSheet(); fn(); commit(msg); break; }
  }
});

document.addEventListener('input', e => {
  if (e.target.id && e.target.id.startsWith('look-')) { lookInput(e.target, false); return; }
  const f = e.target.dataset && e.target.dataset.field;
  if (f === 'ne-text' && noteEdit) { noteEdit.text = e.target.value; noteEdit.prefilled = false; return; }
  if (f === 'ne-date' && noteEdit) {
    const v = e.target.value;
    noteEdit.key = v;
    const err = $('#ne-err'); if (err) err.textContent = '';
    const existing = isKey(v) ? state.notes[v] : undefined;
    const ta = $('#ne-text');
    if (existing && (!String(noteEdit.text || '').trim() || noteEdit.prefilled)) { noteEdit.text = existing; noteEdit.prefilled = true; if (ta) ta.value = existing; }
    else if (!existing && noteEdit.prefilled) { noteEdit.text = ''; noteEdit.prefilled = false; if (ta) ta.value = ''; }
    const hint = $('#ne-hint');
    if (hint) hint.textContent = existing ? NOTE_CLASH : '';
    return;
  }
  if (!f || !sheet) return;
  const v = e.target.value;
  if (sheet.kind === 'type') {
    if (f === 'off' || f === 'leave') return;
    if (f === 'rule-start') { const r = sheet.draft.rules[+e.target.dataset.i]; if (r) r.start = v; return; }
    sheet.draft[f] = v;
    const prev = $('#type-prev');
    if (prev) {
      const c = safeColor(sheet.draft.color);
      prev.style.background = c; prev.style.color = textOn(c);
      prev.textContent = labelOf(sheet.draft) || 'Label';
    }
    if (f === 'name') { const lab = $('#f-label'); if (lab) lab.placeholder = autoLabel(v) || 'Auto'; }
  } else if (sheet.kind === 'person') {
    sheet.draft.name = v;
  } else if (sheet.kind === 'incoming' && f === 'in-name') {
    sheet.name = v;
  } else if (sheet.kind === 'day' && f === 'until') {
    sheet.until = v;
  } else if (sheet.kind === 'pattern' && f === 'start') {
    sheet.draft.start = v;
    const prev = $('#pat-prev');
    if (prev) prev.innerHTML = previewStrip(sheet.draft);
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cmp-a' || t.id === 'cmp-b') {
    const [a, b] = comparePair();
    if (t.id === 'cmp-a') { ui.a = t.value; ui.b = t.value === b ? a : b; }
    else { ui.b = t.value; ui.a = t.value === a ? b : a; }
    saveUI(); render();
    return;
  }
  if (t.id === 'remind-lead') { ui.remind.lead = +t.value; saveUI(); sendRoster(); return; }
  if (t.id && t.id.startsWith('look-')) { lookInput(t, true); return; }
  if (!sheet) return;
  if (sheet.kind === 'picture' && t.dataset.pic) { pictureAction('pic-tick', t); return; }
  if (sheet.kind === 'person' && t.id === 'f-me') sheet.draft.me = t.checked;
  if (sheet.kind === 'type' && t.dataset.field === 'off') { sheet.draft.off = t.checked; if (!t.checked) { sheet.draft.leave = false; renderSheet(); } }
  if (sheet.kind === 'type' && t.dataset.field === 'leave') { sheet.draft.leave = t.checked; if (t.checked) { sheet.draft.off = true; renderSheet(); } }
  if (sheet.kind === 'type' && t.dataset.field === 'color') { sheet.draft.color = t.value; renderSheet(); }
});

document.addEventListener('keydown', e => {
  if (noteEdit) { if (e.key === 'Escape') closeNote(); return; }
  if (!sheet) return;
  if (e.key === 'Escape') { closeSheet(); return; }
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') {
    e.preventDefault();
    if (sheet.kind === 'person') savePerson();
    else if (sheet.kind === 'type') saveType();
  }
});

window.addEventListener('hashchange', () => { closeSheet(true); closeNote(); applyLook(); render(); window.scrollTo({ top: 0 }); animateIn(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyLook(); render(); });

/* ---------- Gestures ---------- */
// iOS only shows :active press styles when the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });

// Swipe the calendar left or right to change month; the grid follows your finger.
let swipe = null, suppressClickUntil = 0;
const mainEl = $('#main');
mainEl.addEventListener('touchstart', e => {
  const grid = e.target.closest('.grid');
  if (!grid || e.touches.length !== 1 || monthBusy) { swipe = null; return; }
  swipe = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, t0: performance.now(), grid, dx: 0, active: false, dead: false };
}, { passive: true });
mainEl.addEventListener('touchmove', e => {
  if (!swipe || swipe.dead) return;
  if (e.touches.length !== 1) { swipe.dead = true; return; }
  const dx = e.touches[0].clientX - swipe.x0, dy = e.touches[0].clientY - swipe.y0;
  if (!swipe.active) {
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { swipe.active = true; swipe.grid.classList.add('dragging'); }
    else if (Math.abs(dy) > 10) { swipe.dead = true; return; }
    else return;
  }
  swipe.dx = dx;
  if (!reduceMotion()) {
    swipe.grid.style.transform = `translateX(${dx}px)`;
    swipe.grid.style.opacity = String(Math.max(0.35, 1 - Math.abs(dx) / 500));
  }
  if (e.cancelable) e.preventDefault();
}, { passive: false });
function endSwipe(cancelled) {
  if (!swipe) return;
  const s = swipe; swipe = null;
  if (!s.active) return;
  suppressClickUntil = performance.now() + 400;
  const v = s.dx / Math.max(1, performance.now() - s.t0);
  s.grid.style.opacity = '';
  if (!cancelled && (Math.abs(s.dx) > 70 || Math.abs(v) > 0.5)) { changeMonth(s.dx < 0 ? 1 : -1); return; }
  s.grid.classList.remove('dragging');
  s.grid.style.transform = '';
}
mainEl.addEventListener('touchend', () => endSwipe(false));
mainEl.addEventListener('touchcancel', () => endSwipe(true));

// Behind the open note card the page stays put; only a long note scrolls, inside its own box.
$('#noted').addEventListener('touchmove', e => {
  const ta = e.target.closest('textarea');
  if (ta && ta.scrollHeight > ta.clientHeight + 1) return;
  if (e.cancelable) e.preventDefault();
}, { passive: false });

// Lock an open popup to up-and-down movement, and keep the page behind it still.
// The first movement decides the direction; anything sideways or past either end is cancelled.
let lock = null;
const sheetWrap = $('#sheet');
sheetWrap.addEventListener('touchstart', e => {
  lock = e.touches.length === 1 ? { x0: e.touches[0].clientX, y0: e.touches[0].clientY, axis: null } : null;
}, { passive: true, capture: true });
sheetWrap.addEventListener('touchmove', e => {
  if (!lock || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - lock.x0, dy = e.touches[0].clientY - lock.y0;
  if (!lock.axis) {
    if (!dx && !dy) return;
    lock.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  }
  const t = e.target, panel = t.closest('#sheet-panel');
  let allow = false;
  if (lock.axis === 'x') allow = !!t.closest('.strip-wrap') || t.matches('input[type="range"]');
  else if (panel) {
    const box = t.closest('textarea');
    const el = box && box.scrollHeight > box.clientHeight + 1 ? box : panel;
    allow = dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  }
  if (!allow && e.cancelable) e.preventDefault();
}, { passive: false, capture: true });

// Drag a popup down to close it.
const sheetPanel = $('#sheet-panel');
let drag = null;
sheetPanel.addEventListener('touchstart', e => {
  drag = null;
  if (!sheet || e.touches.length !== 1) return;
  if (e.target.closest('input, textarea, select')) return;
  const fromHead = e.target.closest('.sheethead, .grabber');
  if (sheetPanel.scrollTop > 0 && !fromHead) return;
  drag = { y0: e.touches[0].clientY, t0: performance.now(), dy: 0, active: false };
}, { passive: true });
sheetPanel.addEventListener('touchmove', e => {
  if (!drag) return;
  if (lock && lock.axis === 'x') { drag = null; return; }
  const dy = e.touches[0].clientY - drag.y0;
  if (!drag.active) {
    if (dy > 8) { drag.active = true; sheetPanel.classList.add('dragging'); }
    else if (dy < -4) { drag = null; return; }
    else return;
  }
  drag.dy = Math.max(0, dy);
  sheetPanel.style.transform = `translateY(${drag.dy}px)`;
  if (e.cancelable) e.preventDefault();
}, { passive: false });
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  sheetPanel.classList.remove('dragging');
  if (!d.active) return;
  const v = d.dy / Math.max(1, performance.now() - d.t0);
  if (d.dy > 110 || v > 0.6) closeSheet();
  else sheetPanel.style.transform = '';
}
sheetPanel.addEventListener('touchend', endDrag);
sheetPanel.addEventListener('touchcancel', endDrag);

// No zooming: the viewport setting covers most of it, and this catches the rest
['gesturestart', 'gesturechange', 'gestureend'].forEach(type => {
  document.addEventListener(type, e => e.preventDefault(), { passive: false });
});
document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
