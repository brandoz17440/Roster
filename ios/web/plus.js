'use strict';
/* Vigilia Plus: one payment that opens comparing, sharing and customising. The app itself talks to the App Store. */
const LOCK = '<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Vigilia Plus"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const PLUS_POINTS = {
  compare: ['Compare rosters', 'Add other people and see every day you’re both off.'],
  leave: ['Compare leave', 'See who’s off, working or on leave during yours.'],
  backup: ['Share and back up', 'Send your roster to someone, or save it and restore it later.'],
  look: ['Make it yours', 'Themes, your own photo, calendar styles, fonts and app icons.']
};
const lockedRow = (why, text) => `<button type="button" class="lockrow" data-action="plus" data-why="${why}">${LOCK}<span>${text}</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`;

// Runs the action now, or offers the purchase first and runs it once unlocked.
function needPlus(why, then) {
  if (Native.plus) { if (then) then(); return; }
  openSheet({ kind: 'plus', why, then, busy: false, msg: '' });
  loadPrice();
}
async function loadPrice() {
  if (Native.price) return;
  let p = '';
  try { p = await Native.call({ t: 'price' }); } catch (_) { /* shown as unavailable */ }
  if (p) Native.price = p;
  if (sheet && sheet.kind === 'plus') { if (!p && !sheet.msg) sheet.msg = 'The App Store isn’t answering. Check your connection and try again.'; renderSheet(); }
}
function sheetPlus(s) {
  const first = s.why === 'people' ? 'compare' : s.why;
  const order = [first, ...Object.keys(PLUS_POINTS).filter(k => k !== first)];
  return `${sheetHead('Vigilia Plus', 'One payment. Yours for good.')}
    <ul class="points">${order.map(k => `<li>${TICK}<span><strong>${PLUS_POINTS[k][0]}</strong><small>${PLUS_POINTS[k][1]}</small></span></li>`).join('')}</ul>
    <p class="hint">No subscription. Your calendar, patterns, notes, reminders, widgets and roster pictures stay free.</p>
    ${s.msg ? `<p class="${s.ok ? 'muted' : 'err'}" role="alert" style="margin:0">${esc(s.msg)}</p>` : ''}
    <div class="actions stack"><button type="button" class="btn primary big" data-action="plus-buy" ${s.busy ? 'disabled' : ''}>${s.busy ? 'One moment' : Native.price ? `Unlock for ${esc(Native.price)}` : 'Unlock'}</button>
      <button type="button" class="btn ghost" data-action="plus-restore" ${s.busy ? 'disabled' : ''}>Restore purchase</button></div>`;
}
async function plusTask(msg, results) {
  const s = sheet;
  if (s && s.kind === 'plus') { if (s.busy) return; s.busy = true; s.msg = ''; renderSheet(); }
  let r = 'error';
  try { r = await Native.call(msg); } catch (_) { /* keep 'error' */ }
  if (r === 'ok') {
    setPlus(true);
    if (sheet && sheet.kind === 'plus') closeSheet(true);
    showToast('Vigilia Plus unlocked', false);
    if (s && s.then) s.then();
    return;
  }
  const text = results[r] == null ? results.error : results[r];
  if (s && s.kind === 'plus') { s.busy = false; s.msg = text; s.ok = r === 'pending'; if (sheet === s) renderSheet(); }
  else if (text) showToast(text, false);
}
const buyPlus = () => plusTask({ t: 'buy' }, {
  cancelled: '', pending: 'Waiting for approval. Plus unlocks by itself once it’s approved.',
  error: 'The purchase didn’t go through, and you haven’t been charged. Try again in a moment.'
});
const restorePlus = () => plusTask({ t: 'restore' }, {
  none: 'No purchase found for this Apple Account.', cancelled: '', error: 'The App Store isn’t answering. Try again in a moment.'
});
// The app calls this when a purchase, refund or restore changes things
function setPlus(on) {
  if (Native.plus === on) return;
  Native.plus = on;
  if (!on) { closeSheet(true); if (ui.person && !inCrew(ui.person)) ui.person = meId(); }
  applyLook(); render(); sendRoster();
}

// What Compare looks like, shown to people who haven't unlocked it: their own roster beside an invented one.
function comparePreview() {
  const T = (id, label, name, color, start, len, off) => ({ id, label, name, color, start, len, off: !!off, leave: false, rules: [] });
  const real = state, plus = Native.plus, a = ui.a, b = ui.b;
  const start = numToKey(keyToNum(todayKey()) - 40);
  const mine = meId() && hasPattern(meId());
  const types = [T('_d', 'D', 'Day', '#2563c9', '07:00', 12), T('_n', 'N', 'Night', '#6b42b8', '19:00', 12)];
  const demo = normalise(mine ? real : null);
  demo.types = [...demo.types, ...types];
  const me = mine ? meId() : '_me';
  if (!mine) { demo.people = [{ id: '_me', name: 'You' }]; demo.patterns = { _me: [{ id: 'p', start, slots: ['_d', '_d', '_n', '_n', 'off', 'off', 'off', 'off'] }] }; }
  demo.people = [demo.people.find(p => p.id === me), { id: '_sam', name: 'Sam' }];
  demo.patterns._sam = [{ id: 's', start, slots: ['off', 'off', '_d', '_d', '_d', '_n', '_n', 'off', 'off', 'off'] }];
  demo.notes = {};
  let html = '';
  try { state = demo; Native.plus = true; ui.a = me; ui.b = '_sam'; html = compareBody(); }
  finally { state = real; Native.plus = plus; ui.a = a; ui.b = b; }
  return `<section class="card unlock"><h2 class="h">See when you’re both off</h2>
      <p>Add a partner, a mate or a whole crew. Vigilia lines the rosters up and lists every day off you share.</p>
      <div><button type="button" class="btn primary" data-action="plus" data-why="compare">${LOCK} Unlock with Vigilia Plus</button></div></section>
    <p class="hint">Example with an invented person, Sam.</p>
    <div class="demo" inert aria-hidden="true">${html}</div>`;
}
