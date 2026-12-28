'use strict';
// What the iPhone app calls: a purchase or refund, a file opened from Messages or Files, and coming back to the front.
let drawnOn = todayKey();
window.Vigilia = {
  plus: (on, price) => { if (price) Native.price = price; setPlus(on === true); },
  file: text => { closeNote(); incoming(text); },
  // Redraw only for a new day: redrawing under someone's finger would lose the tap
  resume: () => { if (todayKey() !== drawnOn) { drawnOn = todayKey(); render(); } sendRoster(); },
  notify: ok => { if (remindBlocked === !ok) return; remindBlocked = ui.remind.on && !ok; render(); }
};
init();
animateIn();
Native.send({ t: 'ready' });
