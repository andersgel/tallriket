/* Inndata: tastatur, mus (pekerlås), berøring */
(function () {
  'use strict';
  const TR = window.TR;
  const I = TR.Input = { keys: {}, pressed: {}, mdx: 0, mdy: 0, locked: false, lmb: false, rmb: false, touch: false, joy: { x: 0, y: 0 }, tAttack: false, tSprint: false, tJump: false, sens: 1, enabled: true };
  const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
  I.init = (canvas) => {
    I.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { if (e.code === 'Escape') e.target.blur(); return; }
      if (GAME_KEYS.has(e.code) && TR.G && TR.G.state !== 'title') e.preventDefault();
      if (!e.repeat) { I.pressed[e.code] = true; TR.emit('key', e); }
      I.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => { I.keys[e.code] = false; });
    window.addEventListener('blur', () => { I.keys = {}; I.lmb = false; });
    canvas.addEventListener('mousedown', (e) => {
      if (TR.G.state !== 'play') return;
      if (!I.locked && !I.touch) { try { canvas.requestPointerLock(); } catch (er) { } }
      if (e.button === 0) { I.lmb = true; I.pressed.lmb = true; } if (e.button === 2) { I.rmb = true; I.pressed.rmb = true; }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) I.lmb = false; if (e.button === 2) I.rmb = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; if (!I.locked && TR.G.state === 'play' && !I.touch) TR.emit('unlock'); });
    document.addEventListener('mousemove', (e) => { if (I.locked) { I.mdx += e.movementX; I.mdy += e.movementY; } });
    canvas.addEventListener('wheel', (e) => { if (TR.G.state === 'play') { TR.emit('wheel', e.deltaY > 0 ? 1 : -1); e.preventDefault(); } }, { passive: false });
    I.touch = ('ontouchstart' in window && navigator.maxTouchPoints > 0) || /[?&]touch=1/.test(location.search);
    if (I.touch) initTouch();
  };
  I.release = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  I.axes = () => {
    let mx = 0, mz = 0; const k = I.keys;
    if (k.KeyW) mz += 1; if (k.KeyS) mz -= 1; if (k.KeyD) mx += 1; if (k.KeyA) mx -= 1;
    mx += I.joy.x; mz += I.joy.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    return { mx, mz };
  };
  I.turn = () => (I.keys.ArrowLeft ? 1 : 0) - (I.keys.ArrowRight ? 1 : 0);
  I.pitchKeys = () => (I.keys.ArrowDown ? 1 : 0) - (I.keys.ArrowUp ? 1 : 0);
  I.consume = (code) => { const v = !!I.pressed[code]; I.pressed[code] = false; return v; };
  I.clear = () => { I.pressed = {}; I.mdx = I.mdy = 0; };
  function initTouch() {
    const root = TR.$('touch'); root.style.display = 'block';
    const joy = TR.$('joy'), knob = TR.$('joyknob'); let jid = null, jc = null, lid = null, lx = 0, ly = 0;
    const jr = 60;
    root.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (e.target.closest && e.target.closest('.tbtn')) continue;
        if (t.clientX < innerWidth * 0.4 && jid == null) { jid = t.identifier; jc = [t.clientX, t.clientY]; joy.style.left = (t.clientX - 70) + 'px'; joy.style.top = (t.clientY - 70) + 'px'; joy.style.display = 'block'; }
        else if (lid == null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: true });
    root.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === jid) { let dx = t.clientX - jc[0], dy = t.clientY - jc[1]; const l = Math.hypot(dx, dy); if (l > jr) { dx *= jr / l; dy *= jr / l; } I.joy.x = dx / jr; I.joy.y = -dy / jr; knob.style.transform = `translate(${dx}px,${dy}px)`; }
        else if (t.identifier === lid) { I.mdx += (t.clientX - lx) * 1.2; I.mdy += (t.clientY - ly) * 1.2; lx = t.clientX; ly = t.clientY; }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; I.joy.x = I.joy.y = 0; joy.style.display = 'none'; knob.style.transform = ''; } if (t.identifier === lid) lid = null; } };
    root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
    const bind = (id, down, up) => { const b = TR.$(id); b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); down(); }, { passive: false }); b.addEventListener('touchend', (e) => { e.preventDefault(); if (up) up(); }); };
    bind('tb-jump', () => { I.keys.Space = true; I.pressed.Space = true; }, () => { I.keys.Space = false; });
    bind('tb-atk', () => { I.lmb = true; I.pressed.lmb = true; }, () => { I.lmb = false; });
    bind('tb-use', () => { I.pressed.KeyE = true; TR.emit('key', { code: 'KeyE', preventDefault() { } }); });
    bind('tb-run', () => { I.keys.ShiftLeft = !I.keys.ShiftLeft; TR.$('tb-run').classList.toggle('on', I.keys.ShiftLeft); });
    bind('tb-place', () => { I.pressed.rmb = true; });
    bind('tb-inv', () => { I.pressed.Tab = true; TR.emit('key', { code: 'Tab', preventDefault() { } }); });
    bind('tb-map', () => { I.pressed.KeyM = true; TR.emit('key', { code: 'KeyM', preventDefault() { } }); });
    bind('tb-menu', () => { TR.emit('key', { code: 'Escape', preventDefault() { } }); });
  }
})();
