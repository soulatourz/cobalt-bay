// ============================================================
// Camera, game flow, main loop, boot
// ============================================================
const CameraRig = {
  yaw: Math.PI, pitch: 0.3, mode: 0, lookT: 9, tx: 0, ty: 0, tz: 0, init: false,
  cycle() { this.mode = (this.mode + 1) % 3; },
  update(dt) {
    const sens = 0.0026 * Save.d.settings.sens;
    const inv = Save.d.settings.invertY ? -1 : 1;
    const mdx = Input.mdx, mdy = Input.mdy;
    if (Math.abs(mdx) + Math.abs(mdy) > 0.5) this.lookT = 0; else this.lookT += dt;
    this.yaw = wrapAngle(this.yaw - mdx * sens);
    this.pitch = clamp(this.pitch + mdy * sens * inv, -0.3, 1.15);
    let tx, ty, tz, dist, fovAdd = 0;
    const v = Player.vehicle;
    if (v) {
      const sp = v.speed;
      if (this.lookT > 1.3 && (sp > 1.5 || this.lookT > 3.5)) {
        this.yaw = dampAngle(this.yaw, v.h + Math.PI, clamp(sp / 7, 1.4, 5), dt);
        this.pitch = damp(this.pitch, this.mode === 1 ? 0.3 : 0.2, 1.6, dt);
      }
      const L = v.t.L;
      dist = [L + 3.4, L + 8, L + 1.4][this.mode];
      tx = v.x; ty = v.y + 1.35 + (this.mode === 1 ? 0.9 : 0) + (v.type === 'van' ? 0.5 : 0); tz = v.z;
      const boosting = v.boost && Save.d.perks.turbo && Player.boostFuel > 0 && v.throttle > 0;
      fovAdd = clamp((sp - 12) / 40, 0, 1) * 13 + (boosting ? 7 : 0);
    } else {
      dist = [5.0, 7.6, 3.4][this.mode];
      tx = Player.x; ty = Player.y + 1.7; tz = Player.z;
      fovAdd = Input.state.sprint && Player.speed > 5 ? 4 : 0;
    }
    if (!this.init) { this.tx = tx; this.ty = ty; this.tz = tz; this.init = true; }
    const k = v ? 18 : 22;
    this.tx = damp(this.tx, tx, k, dt); this.ty = damp(this.ty, ty, k * 0.6, dt); this.tz = damp(this.tz, tz, k, dt);
    tx = this.tx; ty = this.ty; tz = this.tz;
    const cp = Math.cos(this.pitch), sp2 = Math.sin(this.pitch);
    let cx = tx + Math.sin(this.yaw) * cp * dist, cy = ty + sp2 * dist, cz = tz + Math.cos(this.yaw) * cp * dist;
    const hit = raycastStatic(tx, ty, tz, cx, cy, cz);
    if (hit < 1) {
      // pull in front of walls, but never inside the car we're following
      const minK = v ? Math.min(1, (v.t.L / 2 + 1.4) / dist) : 0.12;
      const kk = Math.max(minK, hit - 0.05);
      cx = tx + (cx - tx) * kk; cy = ty + (cy - ty) * kk; cz = tz + (cz - tz) * kk;
      if (v && kk <= minK + 0.01) cy = Math.max(cy, ty + 1.1);
    }
    const gh = groundHeight(cx, cz);
    if (cy < gh + 0.45) cy = gh + 0.45;
    camera.position.set(cx, cy, cz);
    if (FX.shake > 0) { const s = FX.shake * 0.3; camera.position.x += rand(-s, s); camera.position.y += rand(-s, s) * 0.6; camera.position.z += rand(-s, s); }
    camera.lookAt(tx, ty + 0.25, tz);
    updateFoliage(camera.position.x, camera.position.y, camera.position.z, tx, tz);
    const fov = 62 + fovAdd;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); FX.resize(); }
  },
  title(t) {
    const cx = 8 * P, cz = 5 * P;
    const a = t * 0.035 + 2.2;
    camera.position.set(cx + Math.cos(a) * 300, 120, cz + Math.sin(a) * 300);
    camera.lookAt(cx, 55, cz);
  },
};

const Game = {
  state: 'loading', time: 0, over: false, waypoint: null, holdControls: false, saveT: 0, started: false,
  addCash(n) {
    Save.d.cash = Math.max(0, Save.d.cash + n);
    if (n > 0) { Save.d.stats.earned += n; const c = $('cash'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  },
  stat(name) { Save.d.stats[name] = (Save.d.stats[name] || 0) + 1; },
  // ---------- flow ----------
  start() {
    if (this.state !== 'title') return;
    Audio.init(); Audio.resume();
    $('title').hidden = true; $('hud').hidden = false;
    this.state = 'play';
    if (!IS_TOUCH) Input.requestLock();
    Input.focusGame();
    CameraRig.yaw = Player.h + Math.PI; CameraRig.init = false;
    if (!this.started) {
      this.started = true;
      if (Save.d.story === 0) setTimeout(() => { if (!Missions.active && Save.d.story === 0) Missions.startStory(0); }, 1800);
      else Missions.refreshGivers();
      HUD.hint('move', IS_TOUCH ? 'Left stick to move, drag on the right to look. Tap Car next to a car to get in.' : 'WASD to move, mouse to look around. Press F next to a car to get in.');
    }
  },
  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    Input.releasePointer();
    HUD.renderStats();
    $('pause').hidden = false; $('pauseHelp').hidden = true; $('resetConfirm').hidden = true;
    if (Audio.ctx) Audio.ctx.suspend().catch(() => {});
    Save.write();
  },
  resume() {
    if (this.state !== 'pause') return;
    $('pause').hidden = true;
    this.state = 'play';
    Audio.resume();
    if (!IS_TOUCH) Input.requestLock();
    Input.focusGame();
  },
  openMap() {
    if (this.state !== 'play' && this.state !== 'pause') return;
    $('pause').hidden = true;
    this.state = 'map';
    Input.releasePointer();
    $('mapScreen').hidden = false;
    HUD.updateGPS(0);
    HUD.drawBigMap();
  },
  closeMap() {
    if (this.state !== 'map') return;
    $('mapScreen').hidden = true;
    this.state = 'play';
    Audio.resume();
    if (!IS_TOUCH) Input.requestLock();
    Input.focusGame();
  },
  onKey(code) {
    if (HUD.shopOpen) {
      if (code === 'Escape') HUD.closeShop();
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[code];
      if (n !== undefined && HUD.shopItems) HUD.buy(HUD.shopItems[n]);
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.state === 'map') this.closeMap();
      else if (this.state === 'play') this.pause();
      else if (this.state === 'pause') this.resume();
      return;
    }
    if (code === 'KeyM') { if (this.state === 'play') this.openMap(); else if (this.state === 'map') this.closeMap(); return; }
    if (this.state !== 'play') return;
    if (code === 'KeyR') Audio.nextStation();
    if (code === 'KeyC') CameraRig.cycle();
    if (code === 'KeyT') this.toggleTaxi();
  },
  toggleTaxi() {
    const v = Player.vehicle;
    if (Missions.job && Missions.job.kind === 'taxi') { Missions.endJob(false, 'Fares stopped'); return; }
    if (v && v.t.taxi && !Missions.active && !Missions.job) Missions.startJob('taxi');
  },
  // ---------- vehicles ----------
  tryEnter() {
    if (Player.state !== 'foot') return;
    const v = Vehicles.nearestEnterable(Player.x, Player.z, 3.0);
    if (!v || v.dead) return;
    Player.state = 'entering'; Player.enterT = 0; Player.enterCar = v;
  },
  enterVehicle(v) {
    const pl = Player;
    if (v.driver === 'npc' && !v.dead) {
      const sh = Math.sin(v.h), ch = Math.cos(v.h);
      const look = (v.ai && v.ai.look) || randomLook();
      const ped = Peds.spawnAt(v.x + ch * (v.t.Wd / 2 + 0.9), v.z - sh * (v.t.Wd / 2 + 0.9), { look: v.policeUnit ? LOOK_COP : look, h: v.h });
      ped.knock(ch * 2.5, -sh * 2.5, 1.5, true);
      Police.crime(v.policeUnit ? 'stealCop' : 'carjack', v.x, v.z);
      Audio.thud(v.x, v.z);
    } else if (v.parked && v.alarm && !v.missionCar) {
      Audio.alarm(v.x, v.z);
      Police.crime('alarm', v.x, v.z);
    }
    if (!v.counted && !v.missionCar) { v.counted = true; this.stat('stolen'); Save.d.stats.stolen = Save.d.stats.stolen; }
    v.ai = null; v.driver = 'player'; v.isPlayer = true; v.asleep = false; v.parked = false; v.traffic = false;
    if (v.policeUnit) { v.siren = false; }
    if (v.parkedSpot) { v.parkedSpot.car = null; v.parkedSpot = null; }
    pl.vehicle = v; pl.state = 'car'; pl.enterCar = null;
    Humans.hide(pl.slot);
    CameraRig.lookT = 9;
    Input.setTouchLabels(true);
    HUD.hint('drive', IS_TOUCH ? 'Push the stick up to drive, down to brake. Hold Drift for the handbrake.' : 'W to drive, S to brake and reverse, Space for the handbrake. R changes the radio.');
  },
  exitVehicle(force) {
    const v = Player.vehicle;
    if (!v) return;
    const sh = Math.sin(v.h), ch = Math.cos(v.h);
    const off = v.t.Wd / 2 + 0.75;
    const cands = [[v.x + ch * off + sh * 0.3, v.z - sh * off + ch * 0.3], [v.x - ch * off, v.z + sh * off], [v.x + sh * (v.t.L / 2 + 1), v.z + ch * (v.t.L / 2 + 1)], [v.x - sh * (v.t.L / 2 + 1), v.z - ch * (v.t.L / 2 + 1)]];
    let ex = cands[0][0], ez = cands[0][1];
    for (const [x, z] of cands) if (pointFree(x, z, 0.4)) { ex = x; ez = z; break; }
    const sp = v.speed;
    v.isPlayer = false; v.driver = null; v.throttle = 0; v.steer = 0; v.boost = false;
    v.handbrake = sp < 9;
    Player.vehicle = null;
    Player.place(ex, ez, v.h);
    Player.y = v.y;
    Input.setTouchLabels(false);
    if (sp > 9 && !force) {
      Player.knock(v.vx * 0.55 + ch * 3, v.vz * 0.55 - sh * 3, 2.5);
      Player.hurt(Math.min(35, sp * 0.7), 'bail');
    }
  },
  npcBail(v) {
    if (v.noBail || v.driver !== 'npc' || v.isPlayer) return;
    const sh = Math.sin(v.h), ch = Math.cos(v.h);
    const look = (v.ai && v.ai.look) || randomLook();
    const p = Peds.spawnAt(v.x + ch * (v.t.Wd / 2 + 0.9), v.z - sh * (v.t.Wd / 2 + 0.9), { look, h: v.h });
    p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = Player.x; p.flee.z = Player.z;
    v.ai = null; v.driver = null; v.throttle = 0; v.handbrake = true;
  },
  onCarCrash(a, b, impact) {
    for (const [me, other] of [[a, b], [b, a]]) {
      if (!me.isPlayer) continue;
      other.lastPlayerHit = this.time;
      // only count it when the player drove into the unit, not when a unit rammed the player
      const toOther = (other.x - me.x) * me.vx + (other.z - me.z) * me.vz;
      if (other.policeUnit && !other.dead && impact > 4 && me.speed > 5 && me.speed > other.speed && toOther > 0) Police.crime('crashCop', other.x, other.z);
      if (other.ai && other.ai.mode === 'traffic' && impact > 6 && Math.random() < 0.5) Audio.horn(other.x, other.z, 0.6);
    }
  },
  onExplosion(v) {
    const x = v.x, z = v.z;
    for (const p of Peds.list) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < 9 && p.state !== 'fly') { const k = 1 - d / 9; p.knock((p.x - x) / (d || 1) * 9 * k, (p.z - z) / (d || 1) * 9 * k, 4 + 4 * k, false); }
    }
    Peds.scare(x, z, 45, 8);
    for (const o of Vehicles.list) {
      if (o === v) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < 10) { const k = 1 - d / 10; o.damage(180 * k, null); o.vx += (o.x - x) / (d || 1) * 7 * k; o.vz += (o.z - z) / (d || 1) * 7 * k; o.asleep = false; }
    }
    if (Player.vehicle === v) {
      this.exitVehicle(true);
      Player.knock(rand(-4, 4), rand(-4, 4), 6);
      Player.hurt(55, 'explosion');
    } else if (!Player.vehicle) {
      const d = Math.hypot(Player.x - x, Player.z - z);
      if (d < 8) { const k = 1 - d / 8; Player.knock((Player.x - x) / (d || 1) * 8 * k, (Player.z - z) / (d || 1) * 8 * k, 4 * k + 2); Player.hurt(60 * k, 'explosion'); }
    }
    if (v.lastPlayerHit && this.time - v.lastPlayerHit < 12) Police.crime(v.policeUnit ? 'wreckCop' : 'explosion', x, z);
  },
  // ---------- failure states ----------
  busted() {
    if (this.over) return;
    const fine = Math.min(Save.d.cash, Math.round(150 + Save.d.cash * 0.08));
    Save.d.stats.cuffed++;
    this.endRun('Cuffed', `Fined ${fmtMoney(fine)} · back on the street outside Police HQ`, City.places.police, fine);
  },
  knockedOut(cause) {
    if (this.over) return;
    const bill = Math.min(Save.d.cash, Math.round(120 + Save.d.cash * 0.06));
    Save.d.stats.ko++;
    this.endRun('Out cold', `Hospital bill ${fmtMoney(bill)}`, City.places.hospital, bill);
  },
  endRun(title, sub, place, cost) {
    this.over = true;
    Missions.abortAll(null);
    HUD.big(title, sub, 'bad');
    Audio.fail();
    setTimeout(() => { $('fade').style.opacity = 1; }, 1800);
    setTimeout(() => {
      if (Player.vehicle) this.exitVehicle(true);
      Police.reset();
      this.addCash(-cost);
      Player.place(place.x, place.z, place.h);
      Player.health = 100; Player.pose.lie = 0; Player.pose.tumble = null;
      Player.state = 'foot';
      CameraRig.yaw = place.h + Math.PI; CameraRig.init = false;
      for (const p of [...Peds.list]) if (p.cop) p.remove();
      Save.write();
      $('fade').style.opacity = 0;
      this.over = false;
      Missions.refreshGivers();
    }, 2600);
  },
  finale() {
    Audio.pass();
    this.holdControls = true;
    $('fade').style.opacity = 1;
    setTimeout(() => {
      HUD.big('The boat slips out', 'Juno is gone with the tide. Your cut: $10,000. The city is still yours to run.', 'good');
      HUD.bigT = 7;
      $('fade').style.opacity = 0;
      this.holdControls = false;
      setTimeout(() => HUD.toast('Story complete. Races, fares, exports and stunt jumps are still open.'), 7000);
    }, 1600);
  },
  resetProgress() {
    Save.reset();
    Missions.abortAll(null);
    Police.reset();
    if (Player.vehicle) this.exitVehicle(true);
    const s = City.places.safehouse;
    Player.place(s.x, s.z, s.h); Player.health = 100;
    for (const t of City.tapes) Tapes.meshes[t.id].visible = true;
    HUD.cashShown = Save.d.cash;
    this.started = false;
    $('pause').hidden = true;
    this.state = 'play';
    this.started = true;
    setTimeout(() => { if (!Missions.active && Save.d.story === 0) Missions.startStory(0); }, 1500);
    if (!IS_TOUCH) Input.requestLock();
  },
  applyQuality() {
    const q = Save.d.settings.quality;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.75 : 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    const sh = q === 'high';
    if (renderer.shadowMap.enabled !== sh) {
      renderer.shadowMap.enabled = sh;
      scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    }
    FX.resize();
  },
  // ---------- per frame ----------
  update(dt) {
    this.time += dt;
    Input.update(dt);
    const S = Input.state;
    // player -> vehicle controls
    const v = Player.vehicle;
    if (v) {
      const hold = this.holdControls || this.over;
      v.throttle = hold ? 0 : S.throttle;
      v.steer = hold ? 0 : S.steer;
      v.handbrake = hold ? true : S.handbrake;
      v.boost = !hold && S.boost;
      if (v.boost && Save.d.perks.turbo && v.throttle > 0 && Player.boostFuel > 0) {
        Player.boostFuel = Math.max(0, Player.boostFuel - dt * 0.32);
        if (Math.random() < 0.6) FX.fire(v.x - Math.sin(v.h) * (v.t.L / 2 + 0.2), v.y + 0.45, v.z - Math.cos(v.h) * (v.t.L / 2 + 0.2), 0.5);
      } else Player.boostFuel = Math.min(1, Player.boostFuel + dt * 0.1);
      if (S.enterPressed && !this.over && !this.holdControls) this.exitVehicle(false);
      Save.d.stats.km += v.speed * dt / 1000;
      if (Police.heatLevel > 0) HUD.hint('heat', 'The police are after you. Get out of their sight until the bar under HEAT fills up.');
    } else if (!this.over) {
      if (S.enterPressed) this.tryEnter();
    }
    Traffic.update(dt);
    Police.update(dt);
    Vehicles.update(dt);
    Player.update(dt);
    Peds.update(dt);
    Humans.flush();
    Missions.update(dt);
    FX.update(dt);
    updateBrokenProps(dt, Player.x, Player.z);
    CameraRig.update(dt);
    updateTimeOfDay(dt, Player);
    updateWorldFx(this.time);
    this.updateHeadlight();
    // context prompt
    let prompt = null;
    const key = k => (IS_TOUCH ? '' : `<span class="key">${k}</span>`);
    if (!Player.vehicle && Player.state === 'foot' && !this.over) {
      const nv = Vehicles.nearestEnterable(Player.x, Player.z, 3.0);
      if (nv && !nv.dead) prompt = `${key('F')} ${nv.driver === 'npc' ? 'Take the' : 'Get in the'} ${nv.t.name}`;
    } else if (Player.vehicle && Player.vehicle.t.taxi && !Missions.job && !Missions.active) prompt = `${key('T')} Start taxi fares`;
    if (IS_TOUCH && Player.vehicle && Player.vehicle.t.taxi && !Missions.job && !Missions.active) prompt = 'Tap here to start taxi fares';
    HUD.prompt(prompt);
    HUD.update(dt);
    Audio.update(dt);
    Save.d.stats.time += dt;
    // slow health regeneration when out of trouble
    if (Player.health > 0 && Player.health < 100 && this.time - (Player.lastHurt || -99) > 6) Player.health = Math.min(100, Player.health + dt * 1.5);
    // if the first stretch of play is choppy, drop to the fast preset once
    if (!this.perfChecked && Save.d.settings.quality === 'high') {
      this.perfT = (this.perfT || 0) + dt; this.perfN = (this.perfN || 0) + 1;
      if (this.perfT > 12) {
        this.perfChecked = true;
        if (this.perfT / this.perfN > 1 / 24) { Save.d.settings.quality = 'low'; this.applyQuality(); $('optQuality').value = 'low'; Save.write(); HUD.toast('Switched to fast graphics for smoother play'); }
      }
    }
    this.saveT += dt;
    if (this.saveT > 20) { this.saveT = 0; Save.write(); }
    Input.endFrame();
  },
  updateHeadlight() {
    const sp = Vehicles.spot, v = Player.vehicle;
    if (v && !v.dead && Time.night > 0.2) {
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      sp.position.set(v.x + fx * (v.t.L / 2), v.y + 0.9, v.z + fz * (v.t.L / 2));
      sp.target.position.set(v.x + fx * 28, v.y, v.z + fz * 28);
      sp.target.updateMatrixWorld();
      sp.intensity = 55 * Time.night;
    } else sp.intensity = 0;
  },
  frame(dt) {
    if (this.state === 'play') this.update(dt);
    else if (this.state === 'title') {
      this.time += dt;
      CameraRig.title(this.time);
      updateTimeOfDay(0, { x: 8 * P, z: 5 * P });
      updateWorldFx(this.time);
      FX.update(dt);
      Vehicles.update(dt * 0);
    } else {
      // paused / map: keep the picture alive but frozen
      Input.endFrame();
    }
  },
};

// ---------- boot ----------
function boot(hotData) {
  try {
    Save.load(hotData && hotData.save);
    if (hotData && typeof hotData.hour === 'number') Time.hour = hotData.hour; else Time.hour = 18.4;
    initRenderer();
    genCity();
    buildCollision();
    initBlockGrid();
    initSky();
    buildWorld();
    FX.init();
    Vehicles.init();
    Humans.init();
    Player.init();
    const s = City.places.safehouse;
    if (hotData && hotData.player) Player.place(hotData.player.x, hotData.player.z, hotData.player.h);
    else Player.place(s.x, s.z, s.h);
    // a car waiting outside the safehouse
    const starter = Vehicles.spawn('compact', s.x + 9, 7 * P + 6.0, Math.PI / 2, { parked: true, color: '#2a6f73' });
    starter.missionCar = false;
    Missions.init();
    HUD.init();
    Input.init();
    window.claude?.hot?.snapshot?.(() => ({ save: Save.d, player: { x: Player.x, z: Player.z, h: Player.h }, hour: Time.hour }));
    Game.state = 'title';
    window.__cbReady = true;
    const btn = $('playBtn');
    btn.disabled = false;
    btn.textContent = Save.d.story > 0 || Save.d.stats.time > 30 ? 'Continue' : 'Play';
    btn.onclick = () => Game.start();
    window.addEventListener('keydown', e => { if (Game.state === 'title' && (e.code === 'Enter' || e.code === 'Space') && !btn.disabled) { e.preventDefault(); Game.start(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'play') Game.pause(); });
    $('prompt').addEventListener('click', () => { if (IS_TOUCH && Player.vehicle && Player.vehicle.t.taxi) Game.toggleTaxi(); });
    $('loadMsg').textContent = 'Progress saves in this browser. ' + (IS_TOUCH ? 'Touch controls appear in game.' : 'Best with a keyboard and mouse; a gamepad works too.');
    let last = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000; last = now;
      if (window.__cbManual) return; // test harness drives frames itself
      if (!(dt > 0)) dt = 0.001;
      if (dt > 0.1) dt = 0.1;
      Game.frame(dt);
      renderer.render(scene, camera);
    };
    requestAnimationFrame(frame);
    window.__cb = { Game, Player, Vehicles, Peds, Police, Missions, City, Save, Time, Traffic, camera, renderer, scene, Input, HUD, CameraRig, Audio, FX };
  } catch (err) {
    console.error(err);
    const m = $('loadMsg'); if (m) m.textContent = 'Something went wrong while building the city: ' + (err && err.message ? err.message : err);
    const b = $('playBtn'); if (b) b.textContent = 'Could not start';
    window.__cbReady = true;
  }
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
