// ============================================================
// Input: keyboard, mouse (pointer lock or drag), touch, gamepad
// ============================================================
const Input = {
  keys: new Set(), pressed: new Set(), mdx: 0, mdy: 0, locked: false, lockFailed: false,
  drag: null, clicked: false, steerSmooth: 0, throttleSmooth: 0,
  touch: { stick: null, sx: 0, sy: 0, x: 0, y: 0, look: null, lx: 0, ly: 0, held: {}, tapped: new Set() },
  pad: { prev: [] },
  state: { moveX: 0, moveY: 0, sprint: false, jumpPressed: false, attackPressed: false, kickPressed: false, block: false, enterPressed: false, handbrake: false, horn: false, boost: false, throttle: 0, steer: 0,
    aim: false, fire: false, firePressed: false, reloadPressed: false, grenadePressed: false, weaponDelta: 0, weaponSlot: -1, padAim: false, touchFire: false,
    coverPressed: false, crouchPressed: false, lookBehind: false, wheelHeld: false, focusPressed: false, lightsPressed: false, camPressed: false },
  rmb: false, lmb: false, wheel: 0,
  init() {
    const cv = renderer.domElement;
    window.addEventListener('keydown', e => {
      // a slider or a list in the menu keeps its keys, except Esc, which leaves it and closes the menu
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) { if (e.code !== 'Escape') return; e.target.blur(); }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && (Game.state === 'play' || Game.state === 'photo')) e.preventDefault();
      if (Game.state === 'play' && (e.ctrlKey || e.metaKey) && ['KeyS', 'KeyD', 'KeyF', 'KeyP', 'KeyG', 'KeyH', 'KeyE', 'KeyR'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      if (e.code === 'CapsLock') this.pressed.add('Focus');
      this.keys.add(e.code);
      Game.onKey(e.code, e);
    });
    window.addEventListener('keyup', e => { this.keys.delete(e.code); if (e.code === 'CapsLock' && /Mac|iPhone|iPad/.test(navigator.platform || '')) this.pressed.add('Focus'); });
    window.addEventListener('blur', () => { this.keys.clear(); this.rmb = false; this.lmb = false; this.drag = null; });
    cv.addEventListener('mousedown', e => {
      if (Game.state !== 'play') return;
      cv.focus();
      if (!this.locked && !this.lockFailed && !IS_TOUCH && !Garages.session && !Dealer.session) this.requestLock();
      if (e.button === 2) this.rmb = true;
      if (this.locked) { if (e.button === 0) { this.clicked = true; this.lmb = true; } return; }
      if (e.button === 2 && this.drag) return;
      this.drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button, t0: performance.now(), held: false };
      this.hover = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mousemove', e => {
      if (this.locked) { this.mdx += e.movementX || 0; this.mdy += e.movementY || 0; return; }
      if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.moved += Math.abs(dx) + Math.abs(dy);
        this.mdx += dx * 1.4; this.mdy += dy * 1.4;
      } else if (this.rmb && this.hover) {
        // without pointer lock: hold the right button and move the mouse to aim
        this.mdx += (e.clientX - this.hover.x) * 1.4; this.mdy += (e.clientY - this.hover.y) * 1.4;
      }
      this.hover = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 2) this.rmb = false;
      if (e.button === 0) this.lmb = false;
      if (this.drag && this.drag.moved < 6 && this.drag.button === 0 && !this.drag.held) this.clicked = true;
      if (this.drag && this.drag.button === e.button) this.drag = null;
    });
    window.addEventListener('wheel', e => { if (Game.state === 'play' && Math.abs(e.deltaY) > 2) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === cv;
      if (was && !this.locked && Game.state === 'play' && !HUD.shopOpen && !Garages.session && !Dealer.session && !this.expectUnlock) Game.pause();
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
    for (const id of ['tEnter', 'tAct', 'tRun', 'tJump', 'tGun', 'tNade']) {
      const b = $(id);
      b.addEventListener('touchstart', e => { e.preventDefault(); T.held[id] = true; T.tapped.add(id); b.classList.add('on'); }, { passive: false });
      b.addEventListener('touchend', e => { e.preventDefault(); T.held[id] = false; b.classList.remove('on'); }, { passive: false });
    }
    $('tMap').onclick = () => Game.state === 'map' ? Game.closeMap() : Game.openMap();
    $('tPhone').onclick = () => { if (Game.state !== 'play') return; if (Dating.ph) Dating.closePhone(); else if (Dating.ring) Dating.answer(); else Dating.openPhone(); };
    $('tCam').onclick = () => CameraRig.cycle();
    $('tRadio').onclick = () => Audio.nextStation();
    $('tMask').onclick = () => { if (typeof Mask !== 'undefined') Mask.toggle(); };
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
  // the buttons say what they do: in a car, in the water, on foot
  setTouchLabels(inCar, swim) {
    const mode = inCar ? 'car' : swim ? 'swim' : 'foot';
    if (!IS_TOUCH || this._labelsMode === mode) return;
    this._labelsMode = mode;
    $('tAct').textContent = mode === 'car' ? 'Horn' : mode === 'swim' ? 'Dive' : Arsenal.armed ? 'Shoot' : 'Punch';
    $('tRun').textContent = mode === 'car' ? 'Boost' : mode === 'swim' ? 'Fast' : 'Run';
    $('tJump').textContent = mode === 'car' ? 'Drift' : mode === 'swim' ? 'Up' : 'Jump';
  },
  update(dt) {
    const k = this.keys, s = this.state, T = this.touch;
    let mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let my = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    // (V184: dancing to the arrows: the keys are the lanes, not your feet)
    if (typeof DanceOff !== 'undefined' && DanceOff.on) { mx = 0; my = 0; }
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
    const onFoot = !Player.vehicle, armed = Arsenal.armed;
    // unarmed, R throws a punch as well as the mouse button
    s.attackPressed = this.pressed.has('KeyJ') || this.clicked || T.tapped.has('tAct') || (pp(2) && !(onFoot && armed)) || (onFoot && !armed && this.pressed.has('KeyR'));
    // Q: take cover (or kick, when squared up in a fist fight)
    s.coverPressed = onFoot && this.pressed.has('KeyQ');
    s.kickPressed = onFoot && pp(1);
    s.crouchPressed = onFoot && (this.pressed.has('ControlLeft') || this.pressed.has('ControlRight') || pp(10));
    s.lookBehind = this.keys.has('KeyC') || !!pb[11];
    s.wheelHeld = this.keys.has('Tab');
    s.focusPressed = this.pressed.has('Focus') || this.pressed.has('KeyX') || (pp(10) && pp(11));
    s.camPressed = this.pressed.has('KeyV');
    s.lightsPressed = !onFoot && this.pressed.has('KeyH');
    s.maskPressed = this.pressed.has('KeyB');
    // right button / K / left trigger: block with fists, aim with a gun; LB aims out of a car window
    s.padAim = gp ? (onFoot ? !!pb[6] : !!pb[4]) : false;
    s.block = k.has('KeyK') || this.rmb || (onFoot && !!pb[6]);
    s.aim = s.block || s.padAim;
    // in drag-to-look mode, holding the left button still for a moment keeps firing
    if (this.drag && this.drag.button === 0 && this.drag.moved < 6 && performance.now() - this.drag.t0 > 140) this.drag.held = true;
    const dragHeld = !!(this.drag && this.drag.held && this.drag.moved < 6);
    s.touchFire = !!T.held.tAct && armed && onFoot;
    s.fire = k.has('KeyJ') || this.lmb || dragHeld || s.touchFire || (onFoot ? !!pb[7] : !!(pb[4] && pb[2]));
    s.firePressed = this.pressed.has('KeyJ') || this.clicked || (armed && onFoot && T.tapped.has('tAct')) || (onFoot ? pp(7) : !!pb[4] && pp(2));
    s.reloadPressed = onFoot && (this.pressed.has('KeyR') || (armed && pp(2)));
    s.grenadePressed = onFoot && (this.pressed.has('KeyG') || pp(4) || T.tapped.has('tNade'));
    s.weaponDelta = (this.wheel > 0 ? 1 : this.wheel < 0 ? -1 : 0) + (pp(15) ? 1 : 0) - (pp(14) ? 1 : 0) + (T.tapped.has('tGun') ? 1 : 0);
    this.wheel = 0;
    s.weaponSlot = -1;
    for (let i = 0; i < 7; i++) if (this.pressed.has('Digit' + (i + 1))) s.weaponSlot = i;
    s.horn = (!onFoot && k.has('KeyE') && !(typeof Fishing !== 'undefined' && Fishing.holdE())) || !!T.held.tAct || (!!pb[2] && !pb[4]);
    s.enterPressed = this.pressed.has('KeyF') || (onFoot && this.pressed.has('KeyE')) || T.tapped.has('tEnter') || pp(3);
    if (pp(9)) Game.pause();
    if (pp(8)) Game.state === 'map' ? Game.closeMap() : Game.openMap();
    if (pp(12)) Audio.nextStation();
    if ((pp(1) && !onFoot) || s.camPressed) CameraRig.cycle();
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
  // a gamepad in the menus: B or Menu leaves the pause menu (LB / RB change tab); on the map the stick moves, the
  // triggers zoom, A drops a waypoint at the centre, Y comes back to you, B or View closes it; at a failed job A
  // retries and B gives up
  padMenus(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && [...pads].find(p => p && p.connected);
    if (!gp) return;
    this.padSeen = true;
    const pb = [];
    for (let i = 0; i < gp.buttons.length; i++) pb[i] = gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.3);
    const pp = i => pb[i] && !this.pad.prev[i];
    if (Game.state === 'map') {
      if (pp(8) || pp(1)) Game.closeMap();
      else {
        const dz = v => (Math.abs(v) < 0.18 ? 0 : v);
        const ax = dz(gp.axes[0] || 0), ay = dz(gp.axes[1] || 0);
        if (ax || ay) HUD.mapPan(-ax * 700 * dt, -ay * 700 * dt);
        const zt = (gp.buttons[7] ? gp.buttons[7].value : 0) - (gp.buttons[6] ? gp.buttons[6].value : 0);
        if (Math.abs(zt) > 0.1) HUD.mapZoomAt(Math.exp(zt * dt * 1.6));
        if (pp(0)) HUD.mapTap(HUD.mapW / 2, HUD.mapH / 2, true);
        if (pp(3)) HUD.mapCenter();
      }
    } else if (Game.state === 'pause') {
      if (pp(9) || pp(1)) Game.resume();
      else if (pp(4)) HUD.stepTab(-1);
      else if (pp(5)) HUD.stepTab(1);
      else if (pp(8)) Game.openMap();
    } else if (Game.state === 'failmenu') {
      if (pp(0)) Missions.retry(false);
      else if (pp(1)) Missions.giveUp();
    }
    this.pad.prev = pb;
  },
  wasPressed(code) { return this.pressed.has(code); },
};
