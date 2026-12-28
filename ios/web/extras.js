'use strict';
/* Reminders, the widget feed and the About card */
const LEADS = [[30, '30 minutes'], [60, '1 hour'], [90, '1½ hours'], [120, '2 hours'], [180, '3 hours'], [720, '12 hours'], [1440, '1 day']];
let remindBlocked = false;

function remindCard() {
  const r = ui.remind;
  const timed = state.types.some(t => !t.off && (t.start || t.rules.length));
  return `<section class="card">
      <div class="sechead"><h2 class="h">Shift reminders</h2>
        <button type="button" class="switch" role="switch" aria-checked="${r.on}" aria-label="Shift reminders" data-action="remind-toggle"><span></span></button></div>
      ${r.on ? `<div class="sechead"><label for="remind-lead">Remind me before each shift</label>
        <select class="input auto" id="remind-lead">${LEADS.map(([v, l]) => `<option value="${v}" ${v === r.lead ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
      ${remindBlocked ? `<p class="err">Notifications are off for Vigilia. <button type="button" class="linkbtn" data-action="open-settings">Open Settings</button></p>`
        : r.on && !timed ? '<p class="hint">Give your shift types a start time and reminders begin.</p>'
        : `<p class="hint">${r.on ? 'Follows your roster, including days you change by hand.' : 'Get a notification before each shift starts.'}</p>`}
    </section>`;
}
async function toggleRemind() {
  if (ui.remind.on) { ui.remind.on = false; }
  else {
    let ok = false;
    try { ok = await Native.call({ t: 'notify' }) === true; } catch (_) { /* treated as not allowed */ }
    remindBlocked = !ok;
    ui.remind.on = ok;
  }
  saveUI(); render(); sendRoster();
}

// The next 400 days for the phone's owner, worked out here so the widgets and reminders match the calendar exactly.
function rosterFeed() {
  const pid = meId();
  const from = keyToNum(todayKey()) - 1;
  const kinds = [], index = new Map(), days = [];
  const dark = document.documentElement.dataset.appTheme === 'dark';
  for (let n = from; n < from + 400; n++) {
    const k = numToKey(n), v = pid ? resolve(pid, k).val : null;
    if (v == null) { days.push(-1); continue; }
    const t = v === 'off' ? null : typeById(v);
    const start = t ? startFor(t, k) : '';
    const id = v + '|' + start;
    if (!index.has(id)) {
      index.set(id, kinds.length);
      kinds.push(t ? { name: t.name, label: labelOf(t), color: safeColor(t.color), ink: textOn(t.color), start: start || '', minutes: t.len ? Math.round(t.len * 60) : 0, off: t.off }
        : { name: 'Off', label: 'Off', color: '', ink: '', start: '', minutes: 0, off: true });
    }
    days.push(index.get(id));
  }
  return { from: numToKey(from), who: pid ? personById(pid).name : '', weekStart: state.settings.weekStart, dark, kinds, days };
}
let feedTimer = null;
function sendRoster() {
  clearTimeout(feedTimer);
  feedTimer = setTimeout(() => Native.send({ t: 'roster', json: JSON.stringify(rosterFeed()), on: ui.remind.on, lead: ui.remind.lead }), 250);
}

function aboutCard() {
  return `<section class="card">
      <h2 class="h">About</h2>
      ${Native.plus ? `<p class="plusline">${TICK} Vigilia Plus is unlocked</p>` : lockedRow('compare', 'What’s in Vigilia Plus')}
      <div class="rows">
        <button type="button" class="row" data-action="plus-restore"><span class="grow">Restore purchase</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
        <a class="row" href="https://brandoz17440.github.io/vigilia/privacy.html"><span class="grow">Privacy policy</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></a>
        <a class="row" href="https://brandoz17440.github.io/vigilia/"><span class="grow">Help and support</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></a>
      </div>
      <p class="hint">A <i>vigilia</i> was one of the four watches the Romans split the night into. Everything you enter stays on this iPhone. Version ${esc(Native.version)}.</p>
    </section>`;
}
