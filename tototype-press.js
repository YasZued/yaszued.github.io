/*!
 * TotoType keypress mark, by TotoType (Abdelatif Meddour, Batna). https://tototype.xyz
 * <tototype-mark variant="tile|light|dark" size="40" autopress sound></tototype-mark>
 * TotoType.press()        press every mark on the page (use when something opens or moves)
 * TotoType.sound(false)   turn the click off for this device (saved)
 * No files, no libraries: the click is made with Web Audio.
 */
(function () {
  if (window.TotoType && window.TotoType.__v) return;
  var INK = '#111418', WARM = '#F6F4EF', ORANGE = '#E8590C';
  var reduce = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var store = { get: function () { try { return localStorage.getItem('tototype-sound') !== 'off'; } catch (e) { return true; } },
                set: function (on) { try { localStorage.setItem('tototype-sound', on ? 'on' : 'off'); } catch (e) {} } };

  // ---- sound: creamy mechanical keyboard (deep thock down, soft return up)
  var ac = null, unlocked = false;
  function ctx() {
    if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    addEventListener(ev, function () { unlocked = true; ctx(); }, { once: true, passive: true, capture: true });
  });
  function tone(a, t, f0, f1, dur, gain, type, out) {
    var o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = a.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.01);
  }
  // Creamy keyboard: a deep, rounded thock with the highs filtered off, then a soft return. Quiet by design.
  function lp(a, t, dur, freq, gain, out, shape) {
    var buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, shape || 3);
    var s = a.createBufferSource(); s.buffer = buf;
    var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = 0.7;
    var g = a.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(out); s.start(t);
  }
  function click(upDelay) {
    if (!store.get() || !unlocked) return;
    var a = ctx(); if (!a) return;
    var master = a.createGain(); master.gain.value = 0.4;
    var warm = a.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 3000; warm.Q.value = 0.5;
    master.connect(warm); warm.connect(a.destination);
    var t = a.currentTime + 0.005;
    lp(a, t, 0.028, 1700, 0.55, master, 3);               // keycap meets the plate, muffled
    tone(a, t, 210, 95, 0.075, 0.55, 'sine', master);      // the thock: deep, rounded body
    tone(a, t + 0.004, 520, 380, 0.03, 0.12, 'triangle', master); // a little wood in it
    var u = t + (upDelay || 0.15);
    lp(a, u, 0.018, 1300, 0.22, master, 4);                // soft return
    tone(a, u, 170, 120, 0.04, 0.18, 'sine', master);
  }

  // ---- drawing
  var CSS = ':host{display:inline-block;line-height:0}svg{display:block}' +
    '.cap{transition:transform 70ms cubic-bezier(.3,0,.2,1)}.face,.tee{transition:fill 70ms linear,stroke 70ms linear}' +
    ':host(.down) .cap{transform:translateY(var(--travel,9px))}:host(.down) .face{fill:' + ORANGE + '}:host(.down) .tee{stroke:' + WARM + '}' +
    '@media (prefers-reduced-motion: reduce){.cap,.face,.tee{transition:none}}';
  function svg(variant) {
    if (variant === 'light' || variant === 'dark') {
      var face = variant === 'light' ? INK : WARM, tee = variant === 'light' ? WARM : INK;
      return '<svg viewBox="0 0 120 120" role="img" aria-label="TotoType"><rect x="14" y="22" width="92" height="86" rx="16" fill="' + ORANGE + '"/>' +
        '<g class="cap"><rect class="face" x="14" y="14" width="92" height="78" rx="16" fill="' + face + '"/>' +
        '<path class="tee" d="M40 38H80M60 38V72" stroke="' + tee + '" stroke-width="12" stroke-linecap="round" fill="none"/></g></svg>';
    }
    return '<svg viewBox="0 0 120 120" role="img" aria-label="TotoType"><rect width="120" height="120" rx="24" fill="' + INK + '"/>' +
      '<rect x="22" y="28" width="76" height="74" rx="14" fill="' + ORANGE + '"/><g class="cap"><rect class="face" x="22" y="18" width="76" height="70" rx="14" fill="' + WARM + '"/>' +
      '<path class="tee" d="M40 40H80M60 40V72" stroke="' + INK + '" stroke-width="11" stroke-linecap="round" fill="none"/></g></svg>';
  }

  var HOLD = 150;
  class Mark extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        var r = this.attachShadow({ mode: 'open' });
        var s = document.createElement('style'); s.textContent = CSS; r.appendChild(s);
        var w = document.createElement('div'); w.innerHTML = svg(this.getAttribute('variant')); r.appendChild(w.firstChild);
      }
      var size = this.getAttribute('size') || '40';
      var el = this.shadowRoot.querySelector('svg'); el.setAttribute('width', size); el.setAttribute('height', size);
      if (this.hasAttribute('autopress')) { var me = this; setTimeout(function () { me.press(); }, 250); }
      if (this.hasAttribute('clickable')) { this.style.cursor = 'pointer'; this.addEventListener('click', this.press.bind(this)); }
    }
    press(opts) {
      var silent = opts && opts.silent, me = this;
      if (!reduce()) { this.classList.add('down'); setTimeout(function () { me.classList.remove('down'); }, HOLD); }
      if (!silent && this.getAttribute('sound') !== 'off') click(HOLD / 1000);
    }
  }
  if (!customElements.get('tototype-mark')) customElements.define('tototype-mark', Mark);

  var last = 0;
  window.TotoType = {
    __v: '1.1',
    // press every mark (or one) on the page; one click sound even with several marks
    press: function (el) {
      var now = Date.now(); if (now - last < 120) return; last = now;
      var marks = el ? [el] : Array.prototype.slice.call(document.querySelectorAll('tototype-mark'));
      if (!marks.length) { click(HOLD / 1000); return; }
      marks.forEach(function (m, i) { if (m.press) m.press({ silent: i > 0 }); });
    },
    click: function () { click(HOLD / 1000); },
    sound: function (on) { if (on === undefined) return store.get(); store.set(!!on); }
  };
})();
