'use strict';
/* Roster pictures: a clean image of a week, a month, or up to a year, to send to someone. */
const PIC_RANGES = [['week', 'Week'], ['1', 'Month'], ['3', '3 months'], ['6', '6 months'], ['12', 'Year']];
const ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8.5 7L12 3.5 15.5 7"/><path d="M7 10.5H6A1.5 1.5 0 0 0 4.5 12v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1"/></svg>';
let pic = { range: '1', times: true, key: true, dark: null };

const weekStartOf = n => n - ((new Date(n * DAY_MS).getUTCDay() - state.settings.weekStart + 7) % 7);
function openPicture() {
  const pid = activePerson();
  if (!pid) { showToast('Add your name first', false); return; }
  if (!hasPattern(pid) && !Object.keys(state.overrides[pid] || {}).length) { showToast('Build a pattern first', false); return; }
  const now = new Date(), thisMonth = ui.y === now.getFullYear() && ui.m === now.getMonth();
  openSheet({ kind: 'picture', pid, y: ui.y, m: ui.m, wk: weekStartOf(keyToNum(thisMonth ? todayKey() : toKey(ui.y, ui.m, 1))), src: '', ready: false, busy: false });
  drawPicture();
}
function picTitle(s) {
  if (pic.range === 'week') {
    const a = keyDate(numToKey(s.wk)), b = keyDate(numToKey(s.wk + 6));
    const am = MON[a.getUTCMonth()], bm = MON[b.getUTCMonth()], ay = a.getUTCFullYear(), by = b.getUTCFullYear();
    return `${a.getUTCDate()}${am === bm ? '' : ' ' + am}${ay === by ? '' : ' ' + ay} to ${b.getUTCDate()} ${bm} ${by}`;
  }
  const n = +pic.range, e = new Date(Date.UTC(s.y, s.m + n - 1, 1)), ey = e.getUTCFullYear(), em = e.getUTCMonth();
  if (n === 1) return `${MONTH_FULL[s.m]} ${s.y}`;
  return `${MON[s.m]}${s.y === ey ? '' : ' ' + s.y} to ${MON[em]} ${ey}`;
}
function sheetPicture(s) {
  const dark = pic.dark == null ? isDark() : pic.dark;
  return `${sheetHead('Roster picture', 'A clean copy to send to someone.')}
    <div class="picks" role="group" aria-label="How much to show">${PIC_RANGES.map(([v, l]) => `<button type="button" class="chip" data-action="pic-range" data-v="${v}" aria-pressed="${pic.range === v}">${l}</button>`).join('')}</div>
    ${crew().length > 1 ? `<div class="picks" role="group" aria-label="Whose roster">${crew().map(p => `<button type="button" class="chip" data-action="pic-person" data-id="${esc(p.id)}" aria-pressed="${p.id === s.pid}">${esc(p.name)}</button>`).join('')}</div>` : ''}
    <div class="monthbar"><button type="button" class="iconbtn" data-action="pic-step" data-v="-1" aria-label="Earlier">${ICON_PREV}</button><strong class="month">${picTitle(s)}</strong><button type="button" class="iconbtn" data-action="pic-step" data-v="1" aria-label="Later">${ICON_NEXT}</button></div>
    <div class="picframe${s.ready ? '' : ' stale'}">${s.src ? `<img src="${s.src}" alt="Your roster picture, ${picTitle(s)}">` : '<span class="muted">Drawing</span>'}</div>
    <div class="ticks"><label><input type="checkbox" data-pic="times" ${pic.times ? 'checked' : ''}> Start times</label><label><input type="checkbox" data-pic="key" ${pic.key ? 'checked' : ''}> Shift key</label><label><input type="checkbox" data-pic="dark" ${dark ? 'checked' : ''}> Dark</label></div>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="pic-share" ${s.ready && !s.busy ? '' : 'disabled'}>${ICON_SHARE} Share picture</button></div>`;
}
function pictureAction(a, el) {
  const s = sheet;
  if (!s || s.kind !== 'picture') return;
  if (a === 'pic-share') { sharePicture(); return; }
  if (a === 'pic-range') pic.range = el.dataset.v;
  else if (a === 'pic-person') s.pid = el.dataset.id;
  else if (a === 'pic-tick') pic[el.dataset.pic] = el.checked;
  else if (a === 'pic-step') {
    const d = +el.dataset.v;
    if (pic.range === 'week') s.wk += 7 * d;
    else { const t = new Date(Date.UTC(s.y, s.m + d, 1)); s.y = t.getUTCFullYear(); s.m = t.getUTCMonth(); }
  }
  drawPicture();
}
let picJob = 0;
async function drawPicture() {
  const s = sheet, job = ++picJob;
  s.ready = false;            // the picture on screen no longer matches the choices
  renderSheet();
  try { await Promise.all(['700 40px "Barlow Condensed"', '600 40px "Barlow Condensed"', '500 30px "IBM Plex Sans"', '600 30px "IBM Plex Sans"'].map(f => document.fonts.load(f))); } catch (_) { /* fall back to system fonts */ }
  if (job !== picJob || sheet !== s) return;
  s.canvas = rosterCanvas(s);
  s.src = s.canvas.toDataURL('image/png');   // toBlob can stall without ever calling back
  s.ready = true;
  renderSheet();
}
async function sharePicture() {
  const s = sheet;
  if (!s.ready || s.busy) return;
  s.busy = true; renderSheet();
  try { await Native.call({ t: 'image', name: fileName(`${personById(s.pid).name} roster ${picTitle(s)}`) + '.png', data: s.src.slice(s.src.indexOf(',') + 1) }); }
  catch (_) { showToast('The picture couldn’t be shared', false); }
  s.busy = false;
  if (sheet === s) renderSheet();
}

/* ---------- Drawing ---------- */
const DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif', BODY = '"IBM Plex Sans", -apple-system, sans-serif';
function rosterCanvas(s) {
  const dark = pic.dark == null ? isDark() : pic.dark;
  const c = palette(Native.plus ? look : PLAIN, dark), week = pic.range === 'week', n = week ? 0 : +pic.range;
  const cols = n === 12 ? 3 : n === 6 ? 2 : 1, W = n === 12 ? 2100 : n === 6 ? 1600 : 1080, pad = 60, gap = 56;
  const colW = (W - pad * 2 - gap * (cols - 1)) / cols, cell = colW / 7;
  const cellH = n === 1 ? 128 : n === 3 ? 92 : n === 6 ? 84 : 74;
  const months = Array.from({ length: n }, (_, i) => { const t = new Date(Date.UTC(s.y, s.m + i, 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() }; });
  const weeks = m => monthCells(m.y, m.m).length / 7, titleH = n === 1 ? 0 : 58, dowH = 40;
  const rows = [];
  for (let i = 0; i < n; i += cols) { const r = months.slice(i, i + cols); rows.push({ r, h: titleH + dowH + Math.max(...r.map(weeks)) * cellH }); }
  // which shift types appear, for the key
  const from = week ? s.wk : keyToNum(toKey(s.y, s.m, 1)), to = week ? s.wk + 6 : keyToNum(toKey(months[n - 1].y, months[n - 1].m, 1)) + new Date(Date.UTC(months[n - 1].y, months[n - 1].m + 1, 0)).getUTCDate() - 1;
  const seen = new Set(); let offs = false;
  for (let d = from; d <= to; d++) { const v = resolve(s.pid, numToKey(d)).val; if (v === 'off') offs = true; else if (v) seen.add(v); }
  const key = pic.key && !week ? state.types.filter(t => seen.has(t.id)).map(t => ({ color: safeColor(t.color), label: labelOf(t), text: t.name + (pic.times && t.start ? '  ' + timeRange(t.start, t.len) : '') })) : [];
  if (key.length && offs) key.push({ color: null, label: 'Off', text: 'Day off' });

  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const font = (w, px, f) => { x.font = `${w} ${px}px ${f}`; };
  // lay the key out first, to know how tall the picture is
  const keyLines = []; font(500, 27, BODY);
  let line = [], used = 0;
  for (const k of key) { const w = 74 + x.measureText(k.text).width + 40; if (line.length && used + w > W - pad * 2) { keyLines.push(line); line = []; used = 0; } line.push({ ...k, at: used }); used += w; }
  if (line.length) keyLines.push(line);
  const headH = 178, weekRow = 124, bodyH = week ? 7 * weekRow : rows.reduce((a, r) => a + r.h, 0) + gap * (rows.length - 1);
  const keyH = keyLines.length ? keyLines.length * 56 + 34 : 0, footH = 82;
  cv.width = W; cv.height = Math.round(headH + bodyH + keyH + footH);

  const box = (a, b, w, h, r, fill, stroke) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
  const text = (t, a, b, color, align = 'left') => { x.fillStyle = color; x.textAlign = align; x.fillText(t, a, b); };
  const fit = (t, w, weight, px, f) => { font(weight, px, f); while (px > 12 && x.measureText(t).width > w) font(weight, --px, f); return px; };
  x.textBaseline = 'alphabetic';
  x.fillStyle = c.bg; x.fillRect(0, 0, W, cv.height);
  const name = personById(s.pid).name, title = picTitle(s);
  font(600, 34, BODY); const titleW = Math.min(x.measureText(title).width, W * 0.55);
  fit(name, W - pad * 2 - titleW - 40, 700, 84, DISPLAY); text(name, pad, 118, c.ink);
  fit(title, W * 0.55, 600, 34, BODY); text(title, W - pad, 116, c.muted, 'right');
  x.fillStyle = c.accent; x.fillRect(pad, 142, 92, 6);

  let y = headH;
  if (week) {
    for (let i = 0; i < 7; i++, y += weekRow) {
      const k = numToKey(s.wk + i), v = resolve(s.pid, k).val, t = v && v !== 'off' ? typeById(v) : null, d = keyDate(k);
      font(700, 42, DISPLAY); text(DOW[d.getUTCDay()].toUpperCase(), pad, y + 52, c.ink);
      font(500, 28, BODY); text(`${d.getUTCDate()} ${MON[d.getUTCMonth()]}`, pad, y + 90, c.muted);
      const bx = pad + 160, bw = W - pad - bx, bh = weekRow - 14;
      if (!t) { box(bx, y, bw, bh, 18, null, c.line); font(600, 38, DISPLAY); text(v === 'off' ? 'Off' : 'No roster', bx + 30, y + 68, c.muted); continue; }
      const col = safeColor(t.color), ink = textOn(col), st = startFor(t, k), tr = pic.times ? timeRange(st, t.len).replace('-', ' to ') : '';
      box(bx, y, bw, bh, 18, col);
      font(600, 34, BODY); const trW = tr ? x.measureText(tr).width + 30 : 0;
      fit(t.name, bw - 60 - trW, 700, 50, DISPLAY); text(t.name, bx + 30, y + 72, ink);
      if (tr) { font(600, 34, BODY); text(tr, W - pad - 30, y + 68, ink, 'right'); }
    }
  } else for (const row of rows) {
    row.r.forEach((m, i) => drawMonth(m, pad + i * (colW + gap), y));
    y += row.h + gap;
  }
  function drawMonth(m, left, top) {
    let t0 = top;
    if (titleH) { font(700, 44, DISPLAY); text(`${MONTH_FULL[m.m]}${m.y === s.y ? '' : ' ' + m.y}`, left, t0 + 36, c.ink); t0 += titleH; }
    font(600, 21, BODY); dowHeader().forEach((d, i) => text(n > 3 ? d.slice(0, n === 12 ? 1 : 3) : d, left + i * cell + cell / 2, t0 + 22, c.muted, 'center'));
    t0 += dowH;
    monthCells(m.y, m.m).forEach((d, i) => {
      if (!d.inMonth) return;
      const g = n === 1 ? 5 : 3, a = left + (i % 7) * cell + g, b = t0 + Math.floor(i / 7) * cellH + g, w = cell - g * 2, h = cellH - g * 2, r = n === 1 ? 14 : 10;
      const v = resolve(s.pid, d.key).val, t = v && v !== 'off' ? typeById(v) : null, col = t ? safeColor(t.color) : null, ink = t ? textOn(col) : c.muted;
      box(a, b, w, h, r, col || (v === 'off' ? c.surface : null), col ? null : c.line);
      const small = n === 1 ? 24 : n === 12 ? 17 : 19;
      font(600, small, BODY); x.globalAlpha = t ? 0.85 : 1; text(String(d.d), a + (n === 1 ? 11 : 7), b + small + (n === 1 ? 5 : 2), ink); x.globalAlpha = 1;
      const lab = t ? labelOf(t) : v === 'off' ? (n === 1 ? 'Off' : '') : '', st = t && pic.times ? fmtTime(startFor(t, d.key)) : '';
      if (!lab) return;
      const px = n === 1 ? (t ? 48 : 30) : n === 3 ? 36 : 32, base = n === 1 ? b + h * (st ? 0.66 : 0.72) : b + h * (n === 3 && st ? 0.62 : 0.78);
      fit(lab, w - 12, 700, px, DISPLAY); text(lab, a + w / 2 + (n > 3 ? 6 : 0), base, ink, 'center');
      if (st && n <= 3) { font(500, n === 1 ? 23 : 18, BODY); x.globalAlpha = 0.85; text(st, a + w / 2, b + h - (n === 1 ? 12 : 8), ink, 'center'); x.globalAlpha = 1; }
    });
  }
  y = headH + bodyH + 34;
  for (const l of keyLines) {
    for (const k of l) {
      const a = pad + k.at;
      box(a, y, 58, 38, 9, k.color, k.color ? null : c.line);
      fit(k.label, 50, 700, 25, DISPLAY); text(k.label, a + 29, y + 28, k.color ? textOn(k.color) : c.muted, 'center');
      font(500, 27, BODY); text(k.text, a + 72, y + 29, c.ink);
    }
    y += 56;
  }
  font(500, 23, BODY); text('Made with Vigilia', W - pad, cv.height - 32, c.muted, 'right');
  return cv;
}
