'use strict';
// The bridge to the iPhone app around the page. Loaded before everything else.
const Native = (() => {
  const boot = window.__boot || {};
  const handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.app;
  const saved = boot.saved || {};
  // Resolves with the app's answer
  const call = msg => handler ? handler.postMessage(msg) : Promise.reject(new Error('Not running in the app'));
  const send = msg => { call(msg).catch(() => {}); };
  return {
    plus: boot.plus === true, price: boot.price || '', version: boot.version || '', photo: boot.photo || 0, icon: boot.icon || '',
    get: k => (typeof saved[k] === 'string' ? saved[k] : null),
    set(k, v) { if (saved[k] === v) return; saved[k] = v; send({ t: 'save', k, v }); },
    call, send
  };
})();
