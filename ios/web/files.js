'use strict';
/* Backups and shared rosters. Making and using both is Vigilia Plus; anyone can open a file to see what's in it. */
const fileName = s => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Roster';

function filesCard() {
  return `<section class="card">
      <h2 class="h">Share and back up</h2>
      <div class="rows">
        <button type="button" class="row" data-action="share-open">${Native.plus ? '' : LOCK}<span class="grow">Send a roster to someone<small>They can open it in Vigilia and compare.</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
        <button type="button" class="row" data-action="backup">${Native.plus ? '' : LOCK}<span class="grow">Back up everything<small>${ui.lastBackup ? 'Last backup ' + fmtLong(ui.lastBackup) : 'Rosters, shift types and notes in one file'}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
        <button type="button" class="row" data-action="file-open"><span class="grow">Open a roster or backup<small>From Files, Messages or an email.</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
      </div>
      <p class="hint">Your roster is also part of your iPhone’s own iCloud backup, if you have that switched on.</p>
    </section>`;
}
async function shareBackup() {
  const json = JSON.stringify({ app: 'vigilia', kind: 'backup', version: 1, exported: new Date().toISOString(), data: state });
  let ok = false;
  try { ok = await Native.call({ t: 'file', name: `Vigilia backup ${todayKey()}.vigilia`, text: json }) === true; } catch (_) { /* nothing was shared */ }
  if (ok) { ui.lastBackup = todayKey(); saveUI(); render(); showToast('Backup shared', false); }
}
function openShare() {
  if (!state.people.length) { showToast('Add your name first', false); return; }
  if (state.people.length === 1) { shareRoster(state.people[0].id); return; }
  openSheet({ kind: 'share' });
}
function sheetShare() {
  return `${sheetHead('Send a roster', 'Whose roster?')}
    <div class="rows">${state.people.map(p => `<button type="button" class="row" data-action="share-person" data-id="${esc(p.id)}"><span class="grow"><strong>${esc(p.name)}</strong><small>${hasPattern(p.id) ? 'Pattern and changed days' : 'No pattern yet'}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`).join('')}</div>
    <p class="hint">Sends the pattern, changed days and shift types. Your notes stay with you.</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button></div>`;
}
function rosterFile(pid) {
  const used = new Set();
  const patterns = state.patterns[pid] || [], overrides = state.overrides[pid] || {};
  for (const s of patterns) for (const v of s.slots) used.add(v);
  for (const k in overrides) used.add(overrides[k]);
  return { app: 'vigilia', kind: 'roster', version: 1, exported: new Date().toISOString(), person: personById(pid).name, types: state.types.filter(t => used.has(t.id)), patterns, overrides };
}
async function shareRoster(pid) {
  const name = personById(pid).name;
  closeSheet();
  try { await Native.call({ t: 'file', name: fileName(name + ' roster') + '.vigilia', text: JSON.stringify(rosterFile(pid)) }); } catch (_) { showToast('The roster couldn’t be shared', false); }
}

// Reads a shared roster, a Vigilia backup, or a backup from the older web version
function readFile(text) {
  const o = JSON.parse(text);
  if (!o || typeof o !== 'object') throw new Error('empty');
  const when = isKey(String(o.exported || '').slice(0, 10)) ? String(o.exported).slice(0, 10) : null;
  if (o.app === 'vigilia' && o.kind === 'roster') {
    const s = normalise({ people: [{ id: 'x', name: o.person }], types: o.types, patterns: { x: o.patterns }, overrides: { x: o.overrides } });
    if (!s.people.length || !(s.patterns.x || []).length && !Object.keys(s.overrides.x || {}).length) throw new Error('no roster');
    return { kind: 'roster', data: s, when };
  }
  const d = o.data && (o.app === 'vigilia' || o.app === 'shift-roster') ? o.data : o;
  if (!Array.isArray(d.people) || !Array.isArray(d.types)) throw new Error('not a roster');
  return { kind: 'backup', data: normalise(d), when };
}
async function openFile() {
  let r = null;
  try { r = await Native.call({ t: 'open' }); } catch (_) { r = ''; }
  if (r == null) return;              // closed without choosing
  incoming(r);
}
function incoming(text) {
  let f;
  try { f = readFile(text); } catch (_) { closeSheet(true); showToast('That isn’t a roster file', false); return; }
  openSheet({ kind: 'incoming', file: f, name: f.kind === 'roster' ? f.data.people[0].name : '', err: '' });
}
function sheetIncoming(s) {
  const f = s.file, real = state;
  const pid = f.kind === 'roster' ? 'x' : (f.data.settings.me || (f.data.people[0] || {}).id);
  let strip = '', types = '';
  try {                               // draw with the file's own shift types
    state = f.data;
    types = state.types.map(t => `<span class="tchip">${blockHTML(t.id, 'sm')}${esc(t.name)}</span>`).join('');
    if (pid) strip = weekStrip(pid);
  } finally { state = real; }
  const n = f.data.people.length, notes = Object.keys(f.data.notes).length;
  const sub = f.when ? `Saved ${fmtLong(f.when)}` : '';
  const head = f.kind === 'roster' ? sheetHead(`${esc(f.data.people[0].name)}’s roster`, sub) : sheetHead('Vigilia backup', sub);
  const facts = f.kind === 'roster' ? '' : `<p style="margin:0">${n} ${n === 1 ? 'person' : 'people'}, ${plural(f.data.types.length, 'shift type')}, ${plural(notes, 'note')}.</p>`;
  const clash = f.kind === 'roster' && Native.plus && state.people.some(p => p.name.toLowerCase() === s.name.trim().toLowerCase());
  const body = `${facts}${strip ? `<div class="field"><span class="lbl">Next two weeks${f.kind === 'backup' ? ` · ${esc(f.data.people.find(p => p.id === pid).name)}` : ''}</span><div class="strip-wrap">${strip}</div></div>` : ''}
    ${types ? `<div class="tchips">${types}</div>` : ''}`;
  if (!Native.plus) return `${head}${body}
    <p class="hint">Unlock Vigilia Plus to ${f.kind === 'roster' ? 'add this roster and compare it with yours' : 'restore this backup'}.</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Not now</button><button type="button" class="btn primary" data-action="${f.kind === 'roster' ? 'in-add' : 'in-replace'}">${LOCK} Unlock</button></div>`;
  if (f.kind === 'roster') return `${head}${body}
    <div class="field"><label for="in-name">Add as</label><input class="input" id="in-name" data-field="in-name" maxlength="40" autocomplete="off" value="${esc(s.name)}">
      ${clash ? '<small class="muted">You already have someone with this name. Adding replaces their roster with this one.</small>' : ''}${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}</div>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="in-add">${clash ? 'Replace roster' : 'Add to my rosters'}</button></div>`;
  return `${head}${body}
    <p class="hint">Restoring replaces everything in Vigilia on this iPhone.</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="in-replace">Restore</button></div>`;
}
function weekStrip(pid) {
  const s = keyToNum(todayKey());
  return `<div class="strip">${Array.from({ length: 14 }, (_, i) => {
    const k = numToKey(s + i), v = resolve(pid, k).val, t = v && v !== 'off' ? typeById(v) : null, st = t ? startFor(t, k) : '';
    return `<div class="sday"><span>${DOW[keyDate(k).getUTCDay()]}</span><span class="d">${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}</span>${blockHTML(v, 'sm')}<span class="d">${st ? fmtTime(st) : ''}</span></div>`;
  }).join('')}</div>`;
}
function incomingAdd() {
  const s = sheet;
  if (!Native.plus) { needPlus('compare', () => openSheet(s)); return; }
  const name = s.name.trim().slice(0, 40);
  if (!name) { s.err = 'Enter a name.'; renderSheet(); return; }
  const d = s.file.data, map = new Map([['off', 'off']]);
  // Reuse a shift type when it matches one you have in every way; otherwise bring it in
  const same = t => JSON.stringify([t.name.toLowerCase(), t.label, t.color, t.start, t.len, t.off, t.leave, t.rules]);
  for (const t of d.types) {
    const mine = state.types.find(m => same(m) === same(t));
    if (mine) map.set(t.id, mine.id);
    else { const id = newId(); map.set(t.id, id); state.types.push({ ...t, id }); }
  }
  const there = state.people.find(p => p.name.toLowerCase() === name.toLowerCase());
  const id = there ? there.id : newId();
  if (!there) state.people.push({ id, name });
  state.patterns[id] = (d.patterns.x || []).map(p => ({ id: newId(), start: p.start, slots: p.slots.map(v => map.get(v) || 'off') }));
  const ov = {};
  for (const k in d.overrides.x || {}) { const v = map.get(d.overrides.x[k]); if (v) ov[k] = v; }
  if (Object.keys(ov).length) state.overrides[id] = ov; else delete state.overrides[id];
  if (id !== meId()) { ui.a = meId(); ui.b = id; saveUI(); }
  closeSheet();
  commit(there ? `${name} updated` : `${name} added`);
  if (crew().length > 1) location.hash = 'compare';
}
function incomingReplace() {
  const s = sheet;
  if (!Native.plus) { needPlus('backup', () => openSheet(s)); return; }
  openSheet({ kind: 'confirm', title: 'Replace everything?', yes: 'Replace', body: 'The rosters, shift types and notes in Vigilia on this iPhone will be replaced with this backup.',
    onYes: () => { state = s.file.data; } });
}
