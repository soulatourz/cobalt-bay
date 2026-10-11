// ============================================================
// Input: keyboard, mouse (pointer lock or drag), touch, gamepad
// ============================================================
const Input = {
  keys: new Set(), pressed: new Set(), mdx: 0, mdy: 0, locked: false, lockFailed: false,
  drag: null, clicked: false, steerSmooth: 0, throttleSmooth: 0,
  touch: { stick: null, sx: 0, sy: 0, x: 0, y: 0, look: null, lx: 0, ly: 0, held: {}, tapped: new Set() },
  pad: { prev: [] },
  state: { moveX: 0, moveY: 0, sprint: false, jumpPressed: false, attackPressed: false, enterPressed: false, handbrake: false, horn: false, boost: false, throttle: 0, steer: 0 },
  init() {
    const cv = renderer.domElement;
    window.addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && Game.state === 'play') e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      Game.onKey(e.code, e);
    });
    window.addEventListener('keyup', e => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); });
    cv.addEventListener('mousedown', e => {
      if (Game.state !== 'play') return;
      cv.focus();
      if (!this.locked && !this.lockFailed && !IS_TOUCH) this.requestLock();
      if (this.locked) { if (e.button === 0) this.clicked = true; return; }
      this.drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
    });
    window.addEventListener('mousemove', e => {
      if (this.locked) { this.mdx += e.movementX || 0; this.mdy += e.movementY || 0; return; }
      if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.moved += Math.abs(dx) + Math.abs(dy);
        this.mdx += dx * 1.4; this.mdy += dy * 1.4;
      }
    });
    window.addEventListener('mouseup', () => { if (this.drag && this.drag.moved < 6 && this.drag.button === 0) this.clicked = true; this.drag = null; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === cv;
      if (was && !this.locked && Game.state === 'play' && !HUD.shopOpen && !this.expectUnlock) Game.pause();
      this.expectUnlock = false;
    });
    document.addEventListener('pointerlockerror', () => { this.lockFailed = true; });
    if (IS_TOUCH) this.initTouch();
  },
  requestLock() {
    const cv = renderer.domElement;
    try {
      const r = cv.requestPointerLock && cv.requestPointerLock();
      if (r && r.catch) r.catch(() => { this.lockFailed = true; });
    } catch (e) { this.lockFailed = true; }
  },
  releasePointer() { if (this.locked) { this.expectUnlock = true; try { document.exitPointerLock(); } catch (e) { /* ignore */ } } },
  focusGame() { try { renderer.domElement.focus(); } catch (e) { /* ignore */ } },
  initTouch() {
    document.body.classList.add('touch');
    $('touch').hidden = false;
    const stick = $('stick'), knob = $('knob'), T = this.touch;
    stick.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.changedTouches[0], r = stick.getBoundingClientRect();
      T.stick = t.identifier; T.sx = r.left + r.width / 2; T.sy = r.top + r.height / 2; T.x = 0; T.y = 0;
      this.moveStick(t.clientX, t.clientY);
    }, { passive: false });
    const cv = renderer.domElement;
    cv.addEventListener('touchstart', e => {
      e.preventDefault();
      for (const t of e.changedTouches) if (T.look === null) { T.look = t.identifier; T.lx = t.clientX; T.ly = t.clientY; }
    }, { passive: false });
    window.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === T.stick) this.moveStick(t.clientX, t.clientY);
        if (t.identifier === T.look) { this.mdx += (t.clientX - T.lx) * 2.2; this.mdy += (t.clientY - T.ly) * 2.2; T.lx = t.clientX; T.ly = t.clientY; }
      }
    }, { passive: true });
    const end = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === T.stick) { T.stick = null; T.x = 0; T.y = 0; knob.style.transform = ''; }
        if (t.identifier === T.look) T.look = null;
      }
    };
    window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
    for (const id of ['tEnter', 'tAct', 'tRun', 'tJump']) {
      const b = $(id);
      b.addEventListener('touchstart', e => { e.preventDefault(); T.held[id] = true; T.tapped.add(id); b.classList.add('on'); }, { passive: false });
      b.addEventListener('touchend', e => { e.preventDefault(); T.held[id] = false; b.classList.remove('on'); }, { passive: false });
    }
    $('tMap').onclick = () => Game.state === 'map' ? Game.closeMap() : Game.openMap();
    $('tCam').onclick = () => CameraRig.cycle();
    $('tRadio').onclick = () => Audio.nextStation();
    $('tPause').onclick = () => Game.pause();
  },
  moveStick(cx, cy) {
    const T = this.touch;
    let dx = cx - T.sx, dy = cy - T.sy;
    const l = Math.hypot(dx, dy), max = 52;
    if (l > max) { dx = dx / l * max; dy = dy / l * max; }
    T.x = dx / max; T.y = -dy / max;
    $('knob').style.transform = `translate(${dx}px,${dy}px)`;
  },
  setTouchLabels(inCar) {
    if (!IS_TOUCH || this._labelsCar === inCar) return;
    this._labelsCar = inCar;
    $('tAct').textContent = inCar ? 'Horn' : 'Punch';
    $('tRun').textContent = inCar ? 'Boost' : 'Run';
    $('tJump').textContent = inCar ? 'Drift' : 'Jump';
  },
  update(dt) {
    const k = this.keys, s = this.state, T = this.touch;
    let mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let my = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const keyMx = mx, keyMy = my;
    mx += T.x; my += T.y;
    // gamepad
    let padThrottle = 0, padSteer = 0, padLook = [0, 0];
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && [...pads].find(p => p && p.connected);
    const pb = [];
    if (gp) {
      const dz = v => (Math.abs(v) < 0.18 ? 0 : v);
      const ax = dz(gp.axes[0] || 0), ay = dz(gp.axes[1] || 0);
      mx += ax; my -= ay; padSteer = ax;
      padLook = [dz(gp.axes[2] || 0), dz(gp.axes[3] || 0)];
      for (let i = 0; i < gp.buttons.length; i++) pb[i] = gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.3);
      padThrottle = (gp.buttons[7] ? gp.buttons[7].value : 0) - (gp.buttons[6] ? gp.buttons[6].value : 0);
      this.mdx += padLook[0] * 900 * dt; this.mdy += padLook[1] * 600 * dt;
    }
    const pp = i => pb[i] && !this.pad.prev[i];
    s.moveX = clamp(mx, -1, 1); s.moveY = clamp(my, -1, 1);
    s.sprint = k.has('ShiftLeft') || k.has('ShiftRight') || !!T.held.tRun || !!pb[5];
    s.boost = s.sprint;
    s.jumpPressed = this.pressed.has('Space') || T.tapped.has('tJump') || pp(0);
    s.handbrake = k.has('Space') || !!T.held.tJump || !!pb[0];
    s.attackPressed = this.pressed.has('KeyJ') || this.clicked || T.tapped.has('tAct') || pp(2);
    s.horn = k.has('KeyH') || !!T.held.tAct || !!pb[2];
    s.enterPressed = this.pressed.has('KeyF') || this.pressed.has('KeyE') || T.tapped.has('tEnter') || pp(3);
    if (pp(9)) Game.pause();
    if (pp(8)) Game.state === 'map' ? Game.closeMap() : Game.openMap();
    if (pp(4)) Audio.nextStation();
    if (pp(1)) CameraRig.cycle();
    // vehicle controls: keyboard steering is eased in, analog is direct
    let steerT = keyMx, thr = keyMy;
    if (T.stick !== null) { steerT = T.x; thr = T.y; }
    if (gp) { if (Math.abs(padSteer) > 0) steerT = padSteer; if (Math.abs(padThrottle) > 0.05) thr = padThrottle; }
    const analog = T.stick !== null || (gp && Math.abs(padSteer) > 0);
    if (analog) this.steerSmooth = steerT;
    else {
      const rate = steerT === 0 ? 7 : (Math.sign(steerT) !== Math.sign(this.steerSmooth) ? 9 : 3.6);
      this.steerSmooth += clamp(steerT - this.steerSmooth, -rate * dt, rate * dt);
    }
    s.steer = clamp(this.steerSmooth, -1, 1);
    s.throttle = clamp(thr, -1, 1);
    this.pad.prev = pb;
  },
  endFrame() { this.pressed.clear(); this.clicked = false; this.touch.tapped.clear(); this.mdx = 0; this.mdy = 0; },
  wasPressed(code) { return this.pressed.has(code); },
};
