(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});
  const M = MR.Math;
  const GRAVITY = 1180;

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.viewW = 1280;
      this.viewH = 720;
      this.dpr = 1;

      // Offscreen crisp 16-bit pixel buffer!
      this.pxCanvas = document.createElement('canvas');
      this.pxCtx = this.pxCanvas.getContext('2d');
      this.pxW = 640;
      this.pxH = 360;
      this.pxCanvas.width = this.pxW;
      this.pxCanvas.height = this.pxH;
      this.pxCtx.imageSmoothingEnabled = false;

      this.state = 'attract'; // 'attract' | 'countdown' | 'playing' | 'round_end' | 'draft' | 'match_end' | 'paused'
      this.prevStateBeforePause = 'playing';

      this.mode = '1p'; // '1p' | '2p' | 'online'
      this.onlineRole = null; // null | 'host' | 'guest'
      this.onNetEvent = null;
      this._remoteInput = this._emptyInput();
      this._lastRemoteSeq = { up: 0, shoot: 0, block: 0, reload: 0 };
      this._pendingFx = [];
      this.difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
      this.roundsToWin = 5;
      this.selectedChars = ['bee', 'bumblebee'];

      this.roundNumber = 1;
      this.scores = [0, 0];
      this.cards = [[], []];
      this.arenaIndex = 0;
      this.arena = null;
      this.platforms = [];
      this.lastRoundWinner = 0;
      this.draftingTeam = 1;
      this.draftChoices = [];

      this.fighters = [];
      this.bullets = [];
      this.particles = [];
      this.popups = [];
      this.beams = [];
      this.rings = [];
      this.lightningArcs = [];
      this.puddles = [];
      this.miniBees = [];
      this.afterimages = [];
      this.muzzleFlashes = [];
      this.explosions = [];
      this.parryFlares = [];
      this.screenFlash = 0;
      this.screenFlashColor = '#fef08a';
      this.ambient = [];

      this.time = 0;
      this.stateTimer = 0;
      this.hitStop = 0;
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.timeScale = 1;
      this.cam = { x: MR.WORLD_W * 0.5, y: MR.WORLD_H * 0.5, zoom: 1 };

      this.inputs = [this._emptyInput(), this._emptyInput()];
      this.mouseWorld = { x: MR.WORLD_W * 0.5, y: MR.WORLD_H * 0.5, active: false };
      this.mouseScreen = { x: 0, y: 0 };

      this._rafId = null;
      this._lastTs = 0;
      this._arenaBag = [];

      this._initAmbient();
      this.startAttract();
    }

    _emptyInput() {
      return {
        left: false,
        right: false,
        up: false,
        upPressed: false,
        down: false,
        shoot: false,
        shootPressed: false,
        blockPressed: false,
        reloadPressed: false,
        aimAngle: null,
      };
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = Math.max(320, rect.width || window.innerWidth);
      this.viewH = Math.max(240, rect.height || window.innerHeight);
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;

      // Crisp 16-bit internal pixel resolution (~640px wide, matching viewport aspect)
      const targetW = this.viewW < 640 ? Math.max(320, Math.round(this.viewW * 0.65)) : 560;
      this.pxW = targetW;
      this.pxH = Math.max(180, Math.round(targetW * (this.viewH / this.viewW)));
      this.pxCanvas.width = this.pxW;
      this.pxCanvas.height = this.pxH;
      this.pxCtx.imageSmoothingEnabled = false;
    }

    startLoop() {
      if (this._rafId) return;
      this._lastTs = performance.now();
      const tick = (ts) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
        this._lastTs = ts;
        this.update(rawDt);
        this.render();
        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    }

    _initAmbient() {
      this.ambient = [];
      for (let i = 0; i < 34; i++) {
        this.ambient.push({
          x: Math.random() * MR.WORLD_W,
          y: Math.random() * MR.WORLD_H,
          vx: 10 + Math.random() * 24,
          vy: 4 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          size: 2.5 + Math.random() * 4.5,
          kind: i % 3 === 0 ? 'petal' : i % 3 === 1 ? 'dandelion' : 'pollen',
          rot: Math.random() * Math.PI * 2,
        });
      }
    }

    _nextArena() {
      if (this._arenaBag.length === 0) {
        this._arenaBag = MR.ARENAS.map((_, i) => i);
        for (let i = this._arenaBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this._arenaBag[i], this._arenaBag[j]] = [this._arenaBag[j], this._arenaBag[i]];
        }
      }
      this.arenaIndex = this._arenaBag.pop();
      return MR.ARENAS[this.arenaIndex];
    }

    _loadArena(arena) {
      this.arena = arena;
      this.platforms = arena.platforms.map((p) => ({
        ...p,
        baseX: p.x,
        baseY: p.y,
        prevX: p.x,
        prevY: p.y,
        dx: 0,
        dy: 0,
        wobble: 0,
      }));
    }

    _makeFighter(team, charId, isBot) {
      const charDef = MR.CHAR_BY_ID[charId] || MR.CHAR_BY_ID.bee;
      const stats = MR.compileStats(charDef, this.cards[team]);
      const sp = this.arena.spawns[team];
      return {
        team,
        charId: charDef.id,
        charDef,
        isBot,
        stats,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 0,
        radius: charDef.radius,
        hp: stats.maxHp,
        hpLag: stats.maxHp,
        alive: true,
        afterimageTimer: 0,
        scarfNodes: Array.from({ length: 5 }, (_, idx) => ({
          x: sp.x + (team === 0 ? -idx * 8 : idx * 8),
          y: sp.y,
        })),
        facing: team === 0 ? 1 : -1,
        aimAngle: team === 0 ? 0 : Math.PI,
        grounded: false,
        wallDir: 0,
        coyoteTimer: 0,
        jumpBuffer: 0,
        jumpsLeft: stats.maxJumps,
        ammo: stats.ammo,
        reloading: false,
        reloadTimer: 0,
        fireCooldown: 0,
        blocking: false,
        blockTimer: 0,
        blockCdTimer: 0,
        parryWindow: 0,
        invulnTimer: 0,
        flash: 0,
        recoil: 0,
        squashX: 1,
        squashY: 1,
        wingPhase: Math.random() * 10,
        poisonTimer: 0,
        poisonDps: 0,
        poisonSource: -1,
        poisonTickAcc: 0,
        slowTimer: 0,
        slowPower: 0,
        lastHitTimer: 5,
        ai: {
          strafeDir: team === 0 ? 1 : -1,
          decisionTimer: 0.2 + Math.random() * 0.4,
          jumpTimer: 0.5,
          burstTimer: 0.4,
          blockCooldownWait: 0,
          targetAimAngle: team === 0 ? 0 : Math.PI,
        },
      };
    }

    _clearRoundEntities() {
      this.bullets = [];
      this.particles = [];
      this.popups = [];
      this.beams = [];
      this.rings = [];
      this.lightningArcs = [];
      this.puddles = [];
      this.miniBees = [];
      this.afterimages = [];
      this.muzzleFlashes = [];
      this.explosions = [];
      this.parryFlares = [];
      this.screenFlash = 0;
      this.hitStop = 0;
      this.timeScale = 1;
      this.shakeMag = 0;
    }

    startAttract() {
      this.state = 'attract';
      this.cards = [[], []];
      this.scores = [0, 0];
      this.roundNumber = 1;
      this._loadArena(MR.ARENAS[0]);
      this._clearRoundEntities();
      this.fighters = [
        this._makeFighter(0, this.selectedChars[0], true),
        this._makeFighter(1, this.selectedChars[1], true),
      ];
      // Reset camera immediately
      const target = M.computeCameraTarget(this.fighters, this.viewW, this.viewH);
      this.cam = { ...target };
      this._emitHud();
    }

    startMatch(opts) {
      if (opts) {
        if (opts.mode) this.mode = opts.mode;
        if (opts.difficulty) this.difficulty = opts.difficulty;
        if (opts.roundsToWin) this.roundsToWin = opts.roundsToWin;
        if (opts.selectedChars) this.selectedChars = [...opts.selectedChars];
      }
      this.scores = [0, 0];
      this.cards = [[], []];
      this.roundNumber = 1;
      this._arenaBag = [];
      this.startRound();
    }

    startRound() {
      this._loadArena(this._nextArena());
      this._clearRoundEntities();
      this.fighters = [
        this._makeFighter(0, this.selectedChars[0], false),
        this._makeFighter(1, this.selectedChars[1], this.mode === '1p'),
      ];
      this._remoteInput = this._emptyInput();
      this._lastRemoteSeq = { up: 0, shoot: 0, block: 0, reload: 0 };
      this._pendingFx = [];
      this.inputs = [this._emptyInput(), this._emptyInput()];
      this.state = 'countdown';
      this.stateTimer = 1.15;
      const target = M.computeCameraTarget(this.fighters, this.viewW, this.viewH);
      this.cam = { ...target };
      this._emitHud();
      if (this.callbacks.onStateChange) this.callbacks.onStateChange(this.state);
      this._netEmit({ type: 'roundStart', arenaIndex: this.arenaIndex, roundNumber: this.roundNumber, scores: [...this.scores], cards: [this.cards[0].slice(), this.cards[1].slice()], selectedChars: [...this.selectedChars], roundsToWin: this.roundsToWin });
    }

    setOnlineRole(role, onEvent) {
      this.onlineRole = role;
      this.onNetEvent = onEvent || null;
      this._remoteInput = this._emptyInput();
      this._lastRemoteSeq = { up: 0, shoot: 0, block: 0, reload: 0 };
      this._pendingFx = [];
    }

    _netEmit(evt) {
      if (this.onlineRole !== 'host') return;
      // Round lifecycle goes immediately over reliable ev_host; combat FX are batched inside snapshot!
      if (evt.type === 'roundStart') {
        if (this.onNetEvent) this.onNetEvent(evt);
        return;
      }
      if (this._pendingFx.length < 18) this._pendingFx.push(evt);
    }

    applyRemoteInput(inp) {
      const r = this._remoteInput;
      r.left = !!inp.l;
      r.right = !!inp.r;
      r.up = !!inp.u;
      r.down = !!inp.d;
      r.shoot = !!inp.s;
      if (typeof inp.a === 'number' && Number.isFinite(inp.a)) r.aimAngle = inp.a;
      // Monotonic sequence counters guarantee zero swallowed jumps, shots, blocks, or reloads!
      const seq = this._lastRemoteSeq;
      if (typeof inp.su === 'number' && inp.su > seq.up) {
        seq.up = inp.su;
        r.upPressed = true;
      }
      if (typeof inp.ss === 'number' && inp.ss > seq.shoot) {
        seq.shoot = inp.ss;
        r.shootPressed = true;
      }
      if (typeof inp.sb === 'number' && inp.sb > seq.block) {
        seq.block = inp.sb;
        r.blockPressed = true;
      }
      if (typeof inp.sr === 'number' && inp.sr > seq.reload) {
        seq.reload = inp.sr;
        r.reloadPressed = true;
      }
    }

    exportSnapshot() {
      const fx = this._pendingFx.length ? this._pendingFx.splice(0, this._pendingFx.length) : null;
      const snap = {
        st: this.state,
        tm: Number(this.stateTimer.toFixed(2)),
        sc: this.scores,
        rn: this.roundNumber,
        ai: this.arenaIndex,
        rw: this.roundsToWin,
        lw: this.lastRoundWinner,
        // Compact numeric tuple per fighter (~3x smaller JSON for Firebase!)
        f: this.fighters.map((f) => [
          Math.round(f.x),
          Math.round(f.y),
          Math.round(f.vx),
          Math.round(f.vy),
          Math.round(f.hp),
          Math.round(f.stats.maxHp),
          Math.round(f.hpLag),
          f.alive ? 1 : 0,
          f.facing,
          Number(f.aimAngle.toFixed(2)),
          f.ammo,
          f.stats.ammo,
          f.reloading ? 1 : 0,
          f.blocking ? 1 : 0,
          Number(f.parryWindow.toFixed(2)),
          Number(f.flash.toFixed(2)),
          Number(f.recoil.toFixed(2)),
          f.poisonTimer > 0 ? 1 : 0,
          f.slowTimer > 0 ? 1 : 0,
          f.grounded ? 1 : 0,
          f.blockCdTimer <= 0 ? 1 : 0,
        ]),
        pl: this.platforms.map((p) => [Math.round(p.x), Math.round(p.y)]),
        b: this.bullets.slice(0, 48).map((b) => [b.team, Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), Math.round(b.radius), b.color, Math.round(b.gravity || 0)]),
        mb: this.miniBees.slice(0, 16).map((m) => [m.team, Math.round(m.x), Math.round(m.y), Math.round(m.vx), Math.round(m.vy)]),
        pd: this.puddles.slice(0, 10).map((p) => [p.team, Math.round(p.x), Math.round(p.y), Math.round(p.radius), Number(p.life.toFixed(1)), Number(p.maxLife.toFixed(1))]),
      };
      if (fx) snap.fx = fx;
      return snap;
    }

    importSnapshot(snap) {
      if (!snap) return;
      if (snap.ai !== this.arenaIndex && MR.ARENAS[snap.ai]) {
        this.arenaIndex = snap.ai;
        this._loadArena(MR.ARENAS[snap.ai]);
      }
      this.state = snap.st;
      this.stateTimer = snap.tm;
      this.scores = snap.sc;
      this.roundNumber = snap.rn;
      this.roundsToWin = snap.rw || this.roundsToWin;
      this.lastRoundWinner = snap.lw;

      for (let i = 0; i < 2; i++) {
        const sf = snap.f && snap.f[i];
        const f = this.fighters[i];
        if (!sf || !f) continue;
        // Store authoritative target for buttery 60 FPS continuous interpolation!
        f._netTx = sf[0];
        f._netTy = sf[1];
        f._netVx = sf[2];
        f._netVy = sf[3];
        if (Math.hypot(f._netTx - f.x, f._netTy - f.y) > 180) {
          f.x = f._netTx;
          f.y = f._netTy;
        }
        // Only overwrite remote fighter's aim directly; keep guest's own aim instant!
        if (i === 0 || !this.mouseWorld.active) {
          f.aimAngle = sf[9];
          f.facing = sf[8];
        }
        f.hp = sf[4];
        f.stats.maxHp = sf[5];
        f.hpLag = sf[6];
        f.alive = sf[7] === 1;
        f.ammo = sf[10];
        f.stats.ammo = sf[11];
        f.reloading = sf[12] === 1;
        f.blocking = sf[13] === 1;
        f.parryWindow = sf[14];
        f.flash = Math.max(f.flash, sf[15]);
        f.recoil = Math.max(f.recoil, sf[16]);
        f.poisonTimer = sf[17] ? 1 : 0;
        f.slowTimer = sf[18] ? 1 : 0;
        f.grounded = sf[19] === 1;
        f.blockCdTimer = sf[20] ? 0 : 1;
      }
      if (snap.pl) {
        snap.pl.forEach((p, idx) => {
          if (this.platforms[idx]) {
            this.platforms[idx]._netTx = p[0];
            this.platforms[idx]._netTy = p[1];
          }
        });
      }
      this.bullets = (snap.b || []).map((b) => ({
        team: b[0],
        x: b[1],
        y: b[2],
        vx: b[3],
        vy: b[4],
        radius: b[5],
        color: b[6],
        gravity: b[7] || 0,
        trail: [{ x: b[1] - b[3] * 0.025, y: b[2] - b[4] * 0.025 }, { x: b[1] - b[3] * 0.012, y: b[2] - b[4] * 0.012 }],
      }));
      this.miniBees = (snap.mb || []).map((m) => ({ team: m[0], x: m[1], y: m[2], vx: m[3], vy: m[4] || 0, wingPhase: this.time * 60 }));
      this.puddles = (snap.pd || []).map((p) => ({ team: p[0], x: p[1], y: p[2], radius: p[3], life: p[4], maxLife: p[5] }));
      // Replay batched combat FX immediately on arrival!
      if (snap.fx && Array.isArray(snap.fx)) {
        for (const evt of snap.fx) this.triggerNetFx(evt);
      }
      this._emitHud();
    }

    triggerNetFx(evt) {
      if (!evt) return;
      if (evt.kind === 'popup') {
        this._addPopup(evt.x, evt.y, evt.text, evt.color, evt.size, evt.life);
      } else if (evt.kind === 'ring') {
        this._spawnRing(evt.x, evt.y, evt.r0, evt.r1, evt.color, evt.life);
      } else if (evt.kind === 'explode') {
        this.explosions.push({ x: evt.x, y: evt.y, radius: evt.radius, life: 0.45, maxLife: 0.45 });
        this._spawnRing(evt.x, evt.y, 10, evt.radius, '#fde047', 0.36);
        MR.audio.explosion(evt.radius);
      } else if (evt.kind === 'parry') {
        this.parryFlares.push({ x: evt.x, y: evt.y, life: 0.24, maxLife: 0.24 });
        this._spawnRing(evt.x, evt.y, 6, 56, '#fef08a', 0.32);
        this.screenFlash = 0.34;
        this.screenFlashColor = '#fef08a';
        MR.audio.parry();
      } else if (evt.kind === 'lightning') {
        this.lightningArcs.push({ x0: evt.x0, y0: evt.y0, x1: evt.x1, y1: evt.y1, life: 0.18, maxLife: 0.18 });
        MR.audio.lightning();
      } else if (evt.kind === 'beam') {
        this.beams.push({ x0: evt.x0, y0: evt.y0, x1: evt.x1, y1: evt.y1, color: evt.color, life: 0.26, maxLife: 0.26, width: evt.width });
      } else if (evt.kind === 'muzzle') {
        this.muzzleFlashes.push({ x: evt.x, y: evt.y, size: evt.size, color: evt.color, life: 0.1, maxLife: 0.1 });
      } else if (evt.kind === 'sfx') {
        if (MR.audio[evt.name]) MR.audio[evt.name](...(evt.args || []));
      }
    }

    togglePause() {
      if (this.state === 'playing' || this.state === 'countdown') {
        this.prevStateBeforePause = this.state;
        this.state = 'paused';
        if (this.callbacks.onStateChange) this.callbacks.onStateChange('paused');
      } else if (this.state === 'paused') {
        this.state = this.prevStateBeforePause;
        if (this.callbacks.onStateChange) this.callbacks.onStateChange(this.state);
      }
    }

    rollDraftCards(count = 4) {
      const pool = MR.CARDS.slice();
      const picks = [];
      const weights = { common: 1.0, rare: 0.78, epic: 0.48 };
      while (picks.length < count && pool.length > 0) {
        const total = pool.reduce((acc, c) => acc + (weights[c.rarity] || 1), 0);
        let r = Math.random() * total;
        let idx = 0;
        for (let i = 0; i < pool.length; i++) {
          r -= weights[pool[i].rarity] || 1;
          if (r <= 0) {
            idx = i;
            break;
          }
        }
        picks.push(pool.splice(idx, 1)[0]);
      }
      return picks;
    }

    chooseDraftCard(cardId) {
      if (this.state !== 'draft') return;
      if (!MR.CARD_BY_ID[cardId]) return;
      this.cards[this.draftingTeam].push(cardId);
      MR.audio.uiSelect();
      this.roundNumber += 1;
      this.startRound();
    }

    _aiPickCard(team) {
      const choices = this.draftChoices;
      if (!choices || choices.length === 0) return;
      // Give slight preference to synergistic/high-rarity cards so AI feels fun and escalating
      let best = choices[0];
      let bestScore = -1;
      const owned = new Set(this.cards[team]);
      for (const c of choices) {
        let sc = c.rarity === 'epic' ? 2.1 : c.rarity === 'rare' ? 1.55 : 1.0;
        if (owned.has('homing_spiral') && (c.id === 'pollen_bomb' || c.id === 'double_sting')) sc += 0.8;
        if (owned.has('dew_ricochet') && c.id === 'burdock_split') sc += 0.7;
        sc += Math.random() * 0.9;
        if (sc > bestScore) {
          bestScore = sc;
          best = c;
        }
      }
      this.cards[team].push(best.id);
      return best;
    }

    setMouseScreen(x, y) {
      this.mouseScreen.x = x;
      this.mouseScreen.y = y;
      this.mouseWorld.active = true;
      this._updateMouseWorld();
    }

    _updateMouseWorld() {
      const wx = (this.mouseScreen.x - this.viewW * 0.5) / this.cam.zoom + this.cam.x;
      const wy = (this.mouseScreen.y - this.viewH * 0.5) / this.cam.zoom + this.cam.y;
      this.mouseWorld.x = wx;
      this.mouseWorld.y = wy;
    }

    _emitHud() {
      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate({
          state: this.state,
          roundNumber: this.roundNumber,
          roundsToWin: this.roundsToWin,
          scores: [...this.scores],
          arenaName: this.arena ? this.arena.name : '',
          cards: [this.cards[0].slice(), this.cards[1].slice()],
          fighters: this.fighters.map((f) => ({
            team: f.team,
            charId: f.charId,
            name: f.charDef.name,
            hp: Math.max(0, Math.round(f.hp)),
            maxHp: Math.round(f.stats.maxHp),
            ammo: f.ammo,
            maxAmmo: f.stats.ammo,
            reloading: f.reloading,
            blockReady: f.blockCdTimer <= 0,
            isBot: f.isBot,
          })),
        });
      }
    }

    update(rawDt) {
      this.time += rawDt;

      // Update ambient meadow particles always (keeps title & draft alive!)
      this._updateAmbient(rawDt);

      // Online Guest client mode: 60 FPS continuous extrapolation, client-side aim/move prediction & smooth interpolation!
      if (this.onlineRole === 'guest' && (this.state === 'playing' || this.state === 'countdown' || this.state === 'round_end')) {
        if (this.mouseWorld.active) this._updateMouseWorld();
        const me = this.fighters[1];
        if (me && me.alive && this.mouseWorld.active) {
          me.aimAngle = Math.atan2(this.mouseWorld.y - me.y, this.mouseWorld.x - me.x);
          me.facing = Math.cos(me.aimAngle) >= 0 ? 1 : -1;
        }
        const blend = Math.min(1, rawDt * 12);
        for (let i = 0; i < this.fighters.length; i++) {
          const f = this.fighters[i];
          if (!f) continue;
          f.wingPhase += rawDt * (f.grounded ? 28 : 58);
          f.flash = Math.max(0, f.flash - rawDt * 4.2);
          f.recoil = Math.max(0, f.recoil - rawDt * 8);
          // Smooth 60 FPS prediction + reconciliation toward Host target
          if (f._netTx !== undefined) {
            f._netTx += (f._netVx || 0) * rawDt * 0.65;
            f._netTy += (f._netVy || 0) * rawDt * 0.65;
            f.x = M.lerp(f.x, f._netTx, blend);
            f.y = M.lerp(f.y, f._netTy, blend);
          }
          // Instant local horizontal prediction for Guest's own fighter so controls feel snappy!
          if (i === 1 && this.state === 'playing' && f.alive) {
            const gi = this.inputs[1];
            const dir = (gi.right ? 1 : 0) - (gi.left ? 1 : 0);
            if (dir !== 0) f.x = M.clamp(f.x + dir * f.stats.moveSpeed * rawDt * 0.35, 34, MR.WORLD_W - 34);
          }
          this._updateScarf(f, rawDt);
        }
        // Smooth 60 FPS bullet extrapolation between Firebase snapshots!
        for (const b of this.bullets) {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 6) b.trail.shift();
          b.vy += (b.gravity || 0) * rawDt;
          b.x += b.vx * rawDt;
          b.y += b.vy * rawDt;
        }
        for (const m of this.miniBees) {
          m.wingPhase += rawDt * 66;
          m.x += m.vx * rawDt;
          m.y += (m.vy || 0) * rawDt;
        }
        for (const pl of this.platforms) {
          if (pl._netTx !== undefined) {
            pl.x = M.lerp(pl.x, pl._netTx, Math.min(1, rawDt * 10));
            pl.y = M.lerp(pl.y, pl._netTy, Math.min(1, rawDt * 10));
          }
          if (pl.wobble > 0) pl.wobble = Math.max(0, pl.wobble - rawDt * 2.2);
        }
        this._updateBeamsAndFx(rawDt);
        this._updateParticles(rawDt);
        this._updatePopups(rawDt);
        this._updateShake(rawDt);
        this.screenFlash = Math.max(0, this.screenFlash - rawDt * 2.4);
        const target = M.computeCameraTarget(this.fighters, this.viewW, this.viewH);
        this.cam.x = M.lerp(this.cam.x, target.x, Math.min(1, rawDt * 5.2));
        this.cam.y = M.lerp(this.cam.y, target.y, Math.min(1, rawDt * 5.2));
        this.cam.zoom = M.lerp(this.cam.zoom, target.zoom, Math.min(1, rawDt * 5.2));
        return;
      }

      if (this.state === 'paused' || this.state === 'draft' || this.state === 'match_end') {
        if (this.state === 'draft') {
          this._updateParticles(rawDt * 0.35);
        }
        return;
      }

      // Hit-stop freeze frames for crisp impact feel
      if (this.hitStop > 0) {
        this.hitStop -= rawDt;
        this._updateShake(rawDt);
        return;
      }

      // Smooth timeScale recovery (used for KO slow-mo)
      if (this.state !== 'round_end') {
        this.timeScale = M.lerp(this.timeScale, 1, Math.min(1, rawDt * 6));
      }
      const dt = rawDt * this.timeScale;

      this._updatePlatforms(dt);

      if (this.state === 'countdown') {
        this.stateTimer -= rawDt;
        for (const f of this.fighters) {
          f.wingPhase += rawDt * 48;
          f.squashX = M.lerp(f.squashX, 1, Math.min(1, rawDt * 12));
          f.squashY = M.lerp(f.squashY, 1, Math.min(1, rawDt * 12));
          this._updateScarf(f, rawDt);
        }
        if (this.stateTimer <= 0) {
          this.state = 'playing';
          this._addPopup(MR.WORLD_W * 0.5, 210, 'В БОЙ!', '#fef08a', 26, 0.72);
          this.screenFlash = 0.25;
          this.screenFlashColor = '#fffbeb';
          if (this.callbacks.onStateChange) this.callbacks.onStateChange('playing');
        }
      } else if (this.state === 'playing' || this.state === 'attract' || this.state === 'round_end') {
        if (this.mouseWorld.active) this._updateMouseWorld();

        // Update fighters
        for (let i = 0; i < this.fighters.length; i++) {
          const f = this.fighters[i];
          if (!f.alive) continue;
          let inp;
          if (this.onlineRole === 'host' && i === 1) {
            inp = { ...this._remoteInput };
            this._remoteInput.upPressed = false;
            this._remoteInput.shootPressed = false;
            this._remoteInput.blockPressed = false;
            this._remoteInput.reloadPressed = false;
          } else {
            inp = f.isBot ? this._computeAI(f, this.fighters[1 - i], dt) : this._readHumanInput(i);
          }
          this._updateFighter(f, inp, dt);
        }

        // Gentle soft fighter-vs-fighter bounce separation
        this._resolveFighterPair();

        // Clear one-shot edge triggers
        for (const inp of this.inputs) {
          inp.upPressed = false;
          inp.shootPressed = false;
          inp.blockPressed = false;
          inp.reloadPressed = false;
        }

        this._updateBullets(dt);
        this._updateMiniBees(dt);
        this._updatePuddles(dt);

        // Check round end condition
        if (this.state === 'playing') {
          const alive = this.fighters.filter((f) => f.alive);
          if (alive.length <= 1) {
            this._finishRound(alive.length === 1 ? alive[0].team : 1 - this.lastRoundWinner);
          }
        } else if (this.state === 'attract') {
          const alive = this.fighters.filter((f) => f.alive);
          if (alive.length <= 1) {
            this._loadArena(this._nextArena());
            this._clearRoundEntities();
            this.fighters = [
              this._makeFighter(0, this.selectedChars[0], true),
              this._makeFighter(1, this.selectedChars[1], true),
            ];
          }
        } else if (this.state === 'round_end') {
          this.stateTimer -= rawDt;
          if (this.stateTimer <= 0) {
            this._afterRoundEnd();
          }
        }
      }

      this._updateBeamsAndFx(dt);
      this._updateParticles(dt);
      this._updatePopups(rawDt);
      this._updateShake(rawDt);
      this.screenFlash = Math.max(0, this.screenFlash - rawDt * 2.4);

      // Smooth dual-target camera
      const target = M.computeCameraTarget(this.fighters, this.viewW, this.viewH);
      const camLerp = Math.min(1, rawDt * 4.5);
      this.cam.x = M.lerp(this.cam.x, target.x, camLerp);
      this.cam.y = M.lerp(this.cam.y, target.y, camLerp);
      this.cam.zoom = M.lerp(this.cam.zoom, target.zoom, camLerp);

      this._emitHud();
    }

    _readHumanInput(team) {
      const inp = this.inputs[team];
      const f = this.fighters[team];
      const foe = this.fighters[1 - team];

      if ((this.mode === '1p' || this.onlineRole === 'host') && team === 0 && this.mouseWorld.active) {
        inp.aimAngle = Math.atan2(this.mouseWorld.y - f.y, this.mouseWorld.x - f.x);
      } else if (foe && foe.alive) {
        // Smart auto-aim toward opponent with subtle gravity lead in 2P local mode
        const dx = foe.x - f.x;
        const dy = foe.y - f.y;
        const dist = Math.hypot(dx, dy);
        const leadT = Math.min(0.45, dist / Math.max(300, f.stats.bulletSpeed));
        const px = foe.x + foe.vx * leadT * 0.55;
        const py = foe.y + foe.vy * leadT * 0.35 - 0.25 * f.stats.bulletGravity * leadT * leadT;
        inp.aimAngle = Math.atan2(py - f.y, px - f.x);
      }
      return inp;
    }

    _computeAI(f, foe, dt) {
      const ai = f.ai;
      const out = this._emptyInput();
      if (!foe || !foe.alive) return out;

      const diff = this.state === 'attract' ? 'medium' : this.difficulty;
      const aimError = diff === 'easy' ? 0.26 : diff === 'hard' ? 0.05 : 0.12;
      const blockChance = diff === 'easy' ? 0.18 : diff === 'hard' ? 0.72 : 0.44;
      const fireAggro = diff === 'easy' ? 0.55 : diff === 'hard' ? 0.96 : 0.78;

      ai.decisionTimer -= dt;
      ai.jumpTimer -= dt;
      ai.blockCooldownWait -= dt;

      // Predict foe position for aiming
      const dx = foe.x - f.x;
      const dy = foe.y - f.y;
      const dist = Math.hypot(dx, dy);
      const flightT = Math.min(0.65, dist / Math.max(300, f.stats.bulletSpeed));
      const tx = foe.x + foe.vx * flightT * (diff === 'hard' ? 0.75 : 0.45);
      const ty = foe.y + foe.vy * flightT * 0.35 - 0.42 * f.stats.bulletGravity * flightT * flightT;
      const idealAngle = Math.atan2(ty - f.y, tx - f.x);

      if (ai.decisionTimer <= 0) {
        ai.decisionTimer = 0.28 + Math.random() * 0.42;
        if (dist > 460) ai.strafeDir = dx >= 0 ? 1 : -1;
        else if (dist < 170) ai.strafeDir = dx >= 0 ? -1 : 1;
        else if (Math.random() < 0.45) ai.strafeDir *= -1;
        ai.targetAimAngle = idealAngle + (Math.random() - 0.5) * aimError * 2;
      }

      // Smoothly track aim
      const desired = ai.targetAimAngle !== undefined ? idealAngle + (ai.targetAimAngle - idealAngle) * 0.35 : idealAngle;
      out.aimAngle = f.aimAngle + M.angleDiff(f.aimAngle, desired) * Math.min(1, dt * 11);

      // Avoid falling off edge / abyss recovery
      let groundBelow = false;
      let lookAheadGround = false;
      for (const pl of this.platforms) {
        if (pl.y >= f.y - 10 && pl.y <= f.y + 260) {
          if (f.x >= pl.x - 10 && f.x <= pl.x + pl.w + 10) groundBelow = true;
          const ax = f.x + ai.strafeDir * 95;
          if (ax >= pl.x - 5 && ax <= pl.x + pl.w + 5) lookAheadGround = true;
        }
      }

      if (!groundBelow || f.y > 670) {
        // Panic recover toward arena center / nearest platform!
        let bestPl = this.platforms[0];
        let bestD = Infinity;
        for (const pl of this.platforms) {
          const d = Math.hypot(pl.x + pl.w * 0.5 - f.x, pl.y - f.y);
          if (d < bestD) {
            bestD = d;
            bestPl = pl;
          }
        }
        if (bestPl) {
          const pcx = bestPl.x + bestPl.w * 0.5;
          if (pcx < f.x - 16) out.left = true;
          else if (pcx > f.x + 16) out.right = true;
        }
        if (f.vy > -60 && f.jumpsLeft > 0) {
          out.upPressed = true;
          out.up = true;
        }
      } else {
        if (!lookAheadGround && f.grounded && Math.random() < 0.72) {
          ai.strafeDir *= -1;
        }
        if (ai.strafeDir < 0) out.left = true;
        else out.right = true;

        // Jump for height advantage, obstacles, or playfully fluttering
        if (ai.jumpTimer <= 0 && ((foe.y < f.y - 95 && Math.random() < 0.7) || (f.wallDir !== 0 && Math.random() < 0.85) || Math.random() < 0.3)) {
          out.upPressed = true;
          out.up = true;
          ai.jumpTimer = 0.48 + Math.random() * 0.55;
        }
        if (!f.grounded && f.vy > 140 && f.y > foe.y + 40 && f.jumpsLeft > 0 && Math.random() < 0.14) {
          out.upPressed = true;
          out.up = true;
        }
        // Soft hover while falling near foe height
        if (!f.grounded && f.vy > 90 && f.y > foe.y - 30) {
          out.up = true;
        }
      }

      // Reactive blocking when enemy bullet approaches!
      if (f.blockCdTimer <= 0 && ai.blockCooldownWait <= 0) {
        let danger = false;
        for (const b of this.bullets) {
          if (b.team === f.team) continue;
          const d = Math.hypot(b.x - f.x, b.y - f.y);
          if (d < 135) {
            const toMeX = f.x - b.x;
            const toMeY = f.y - b.y;
            const dot = toMeX * b.vx + toMeY * b.vy;
            if (dot > 0) {
              danger = true;
              break;
            }
          }
        }
        if (danger) {
          ai.blockCooldownWait = 0.45;
          if (Math.random() < blockChance) {
            out.blockPressed = true;
          }
        }
      }

      // Line of sight check before firing
      const hitWall = M.raycastPlatforms(f.x, f.y, foe.x, foe.y, this.platforms, 0);
      const hasShot = !hitWall || f.stats.bounces >= 2 || f.stats.laser > 0 || f.stats.homing > 0;
      if (hasShot && dist < 1180 && Math.random() < fireAggro) {
        out.shoot = true;
        out.shootPressed = true;
      }

      // Reload smartly when safe
      if (!f.reloading && f.ammo <= 1 && hitWall) {
        out.reloadPressed = true;
      }

      return out;
    }

    _updatePlatforms(dt) {
      for (const pl of this.platforms) {
        pl.prevX = pl.x;
        pl.prevY = pl.y;
        if (pl.moving) {
          const mv = pl.moving;
          const t = (Math.sin(this.time * mv.speed + (mv.phase || 0)) + 1) * 0.5;
          pl.x = M.lerp(mv.ax, mv.bx, t);
          pl.y = M.lerp(mv.ay, mv.by, t);
        }
        pl.dx = pl.x - pl.prevX;
        pl.dy = pl.y - pl.prevY;
        if (pl.wobble > 0) pl.wobble = Math.max(0, pl.wobble - dt * 2.2);
      }
    }

    _updateFighter(f, inp, dt) {
      f.wingPhase += dt * (f.grounded ? 26 : 56);
      f.fireCooldown = Math.max(0, f.fireCooldown - dt);
      f.blockCdTimer = Math.max(0, f.blockCdTimer - dt);
      f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      f.flash = Math.max(0, f.flash - dt * 4.2);
      f.recoil = Math.max(0, f.recoil - dt * 8);
      f.lastHitTimer += dt;
      // Smooth delayed damage bar catch-up (classic fighting-game HP bar!)
      if (f.hpLag > f.hp) {
        f.hpLag = Math.max(f.hp, f.hpLag - Math.max(24, (f.hpLag - f.hp) * 4.2) * dt);
      } else {
        f.hpLag = f.hp;
      }
      // Spawn pixel ghost afterimages when zooming fast (dash, knockback, mushroom launch!)
      f.afterimageTimer = Math.max(0, f.afterimageTimer - dt);
      if (Math.hypot(f.vx, f.vy) > 470 && f.afterimageTimer <= 0) {
        f.afterimageTimer = 0.045;
        this.afterimages.push({
          charDef: f.charDef,
          team: f.team,
          x: f.x,
          y: f.y,
          facing: f.facing,
          aimAngle: f.aimAngle,
          life: 0.22,
          maxLife: 0.22,
        });
      }
      this._updateScarf(f, dt);

      f.squashX = M.lerp(f.squashX, 1, Math.min(1, dt * 12));
      f.squashY = M.lerp(f.squashY, 1, Math.min(1, dt * 12));

      if (f.blocking) {
        f.blockTimer -= dt;
        f.parryWindow = Math.max(0, f.parryWindow - dt);
        if (f.blockTimer <= 0) f.blocking = false;
      }

      // Reload timer
      if (f.reloading) {
        f.reloadTimer -= dt;
        if (f.reloadTimer <= 0) {
          f.reloading = false;
          f.ammo = f.stats.ammo;
          MR.audio.reload();
        }
      } else if (inp.reloadPressed && f.ammo < f.stats.ammo) {
        f.reloading = true;
        f.reloadTimer = f.stats.reloadTime;
      }

      // Status effects: poison, slow, regen
      if (f.poisonTimer > 0) {
        f.poisonTimer -= dt;
        f.poisonTickAcc += dt;
        if (Math.random() < dt * 8) {
          this._spawnParticle(f.x + (Math.random() - 0.5) * 26, f.y + (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 24, -40 - Math.random() * 30, 0.45, 5, '#84cc16', 'bubble');
        }
        if (f.poisonTickAcc >= 0.45) {
          f.poisonTickAcc -= 0.45;
          this._applyDamage(f, f.poisonDps * 0.45, f.poisonSource, 0, 0, '#84cc16', true);
          if (!f.alive) return;
        }
        if (f.poisonTimer <= 0) {
          f.poisonDps = 0;
          f.poisonSource = -1;
        }
      }
      if (f.slowTimer > 0) {
        f.slowTimer -= dt;
        if (Math.random() < dt * 6) {
          this._spawnParticle(f.x + (Math.random() - 0.5) * 22, f.y + 8, (Math.random() - 0.5) * 16, 40, 0.45, 4.5, '#f59e0b', 'drop');
        }
        if (f.slowTimer <= 0) {
          f.slowPower = 0;
        }
      }
      if (f.stats.regen > 0 && f.lastHitTimer >= 2.5 && f.hp < f.stats.maxHp) {
        f.hp = Math.min(f.stats.maxHp, f.hp + f.stats.regen * dt);
      }

      // Update aim
      if (inp.aimAngle !== null && !Number.isNaN(inp.aimAngle)) {
        f.aimAngle = inp.aimAngle;
        f.facing = Math.cos(f.aimAngle) >= 0 ? 1 : -1;
      }

      // Block / Parry activation
      if (inp.blockPressed && f.blockCdTimer <= 0 && !f.blocking) {
        this._triggerBlock(f);
      }

      // Horizontal movement with honey slow & acceleration
      const slowMult = f.slowTimer > 0 ? 1 - f.slowPower : 1;
      const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const maxSpd = f.stats.moveSpeed * slowMult;
      const accel = f.grounded ? 2550 : 1750;
      if (moveDir !== 0) {
        f.vx += moveDir * accel * dt;
        f.vx = M.clamp(f.vx, -Math.max(maxSpd, Math.abs(f.vx) - 900 * dt), Math.max(maxSpd, Math.abs(f.vx) - 900 * dt));
      } else {
        const drag = f.grounded ? 2250 : 620;
        if (Math.abs(f.vx) <= drag * dt) f.vx = 0;
        else f.vx -= Math.sign(f.vx) * drag * dt;
      }

      // Coyote time & jump buffer
      if (f.grounded) f.coyoteTimer = 0.12;
      else f.coyoteTimer = Math.max(0, f.coyoteTimer - dt);

      if (inp.upPressed) f.jumpBuffer = 0.13;
      else f.jumpBuffer = Math.max(0, f.jumpBuffer - dt);

      if (f.jumpBuffer > 0) {
        if (f.coyoteTimer > 0) {
          f.vy = -f.stats.jumpVel * slowMult;
          f.grounded = false;
          f.coyoteTimer = 0;
          f.jumpBuffer = 0;
          f.jumpsLeft = Math.max(0, f.stats.maxJumps - 1);
          f.squashX = 0.8;
          f.squashY = 1.24;
      // Jump launch pixel dust & puff ring
          this._spawnRing(f.x, f.y + f.radius, 8, 32, '#fef9c3', 0.25);
          for (let i = 0; i < 5; i++) {
            this._spawnParticle(f.x + (Math.random() - 0.5) * 18, f.y + f.radius, (Math.random() - 0.5) * 110, -20 - Math.random() * 40, 0.28, 4, '#fffbeb', 'pollen');
          }
          MR.audio.flutter(f.charDef.voicePitch, false);
        } else if (f.wallDir !== 0) {
          f.vy = -f.stats.jumpVel * 0.94 * slowMult;
          f.vx = -f.wallDir * f.stats.moveSpeed * 1.15;
          f.jumpBuffer = 0;
          f.jumpsLeft = Math.max(1, f.stats.maxJumps - 1);
          f.squashX = 0.82;
          f.squashY = 1.22;
          MR.audio.flutter(f.charDef.voicePitch, true);
        } else if (f.jumpsLeft > 0) {
          f.vy = -f.stats.flutterVel * slowMult;
          f.jumpsLeft -= 1;
          f.jumpBuffer = 0;
          f.squashX = 1.18;
          f.squashY = 0.84;
          for (let i = 0; i < 6; i++) {
            this._spawnParticle(f.x + (Math.random() - 0.5) * 24, f.y + 8, (Math.random() - 0.5) * 90, 50 + Math.random() * 55, 0.36, 4.5, '#fffbeb', 'pollen');
          }
          MR.audio.flutter(f.charDef.voicePitch, true);
        }
      }

      // Gravity + gentle insect wing hover while holding Jump while falling!
      let g = GRAVITY;
      if (f.vy > 0 && inp.up && f.slowTimer <= 0) {
        g = GRAVITY * f.stats.hoverGravity;
        if (Math.random() < dt * 10) {
          this._spawnParticle(f.x + (Math.random() - 0.5) * 26, f.y + 10, (Math.random() - 0.5) * 30, 30, 0.3, 3, 'rgba(255,255,255,0.8)', 'pollen');
        }
      } else if (f.vy < 0 && !inp.up) {
        g = GRAVITY * 1.48;
      }
      if (f.slowTimer > 0) g *= 1.18;
      f.vy = Math.min(920, f.vy + g * dt);

      // Integrate position
      const wasGrounded = f.grounded;
      f.x += f.vx * dt;
      f.y += f.vy * dt;

      // Soft side arena boundaries (keeps players from flying off horizontally)
      if (f.x < 34) {
        f.x = 34;
        f.vx = Math.max(0, f.vx);
      } else if (f.x > MR.WORLD_W - 34) {
        f.x = MR.WORLD_W - 34;
        f.vx = Math.min(0, f.vx);
      }
      if (f.y < -150) {
        f.y = -150;
        f.vy = Math.max(0, f.vy);
      }

      // Resolve collisions with arena platforms
      f.grounded = false;
      f.wallDir = 0;
      for (const pl of this.platforms) {
        const hit = M.circleRectHit(f.x, f.y, f.radius, pl.x, pl.y, pl.w, pl.h);
        if (!hit) continue;

        f.x += hit.nx * hit.depth;
        f.y += hit.ny * hit.depth;

        if (hit.ny < -0.65) {
          // Landed on top!
          if (pl.type === 'mushroom') {
            f.vy = -(pl.bouncePower || 780);
            f.jumpsLeft = f.stats.maxJumps;
            f.squashX = 0.7;
            f.squashY = 1.34;
            pl.wobble = 1.0;
            this._spawnRing(f.x, pl.y + 4, 10, 52, '#fecdd3', 0.34);
            for (let i = 0; i < 10; i++) {
              this._spawnParticle(f.x + (Math.random() - 0.5) * 34, pl.y + 4, (Math.random() - 0.5) * 165, -95 - Math.random() * 120, 0.48, 5, i % 2 === 0 ? '#fef3c7' : '#fda4af', 'petal');
            }
            MR.audio.mushroomBounce();
            this._netEmit({ kind: 'ring', x: f.x, y: pl.y + 4, r0: 10, r1: 52, color: '#fecdd3', life: 0.34 });
            this._netEmit({ kind: 'sfx', name: 'mushroomBounce' });
          } else {
            if (pl.type === 'flower' && f.vy > 180) {
              pl.wobble = 0.75;
              const pCol = pl.flowerStyle === 'sunflower' ? '#facc15' : pl.flowerStyle === 'poppy' ? '#f43f5e' : pl.flowerStyle === 'lotus' ? '#f9a8d4' : '#ffffff';
              for (let k = 0; k < 6; k++) {
                this._spawnParticle(f.x + (Math.random() - 0.5) * 36, pl.y + 2, (Math.random() - 0.5) * 130, -50 - Math.random() * 65, 0.6, 4.5, pCol, 'petal');
              }
            }
            if (!wasGrounded && f.vy > 210) {
              f.squashX = 1.28;
              f.squashY = 0.74;
              for (let k = 0; k < 5; k++) {
                this._spawnParticle(f.x + (Math.random() - 0.5) * 20, pl.y, (Math.random() - 0.5) * 120, -35 - Math.random() * 55, 0.28, 3.5, pl.type === 'grass' ? '#8ce053' : '#fef3c7', 'pollen');
              }
            }
            f.vy = 0;
            f.grounded = true;
            f.jumpsLeft = f.stats.maxJumps;
            if (pl.dx || pl.dy) {
              f.x += pl.dx;
              f.y += pl.dy;
            }
          }
        } else if (hit.ny > 0.65 && f.vy < 0) {
          f.vy = 0;
        } else if (Math.abs(hit.nx) > 0.65) {
          f.vx = 0;
          f.wallDir = hit.nx < 0 ? 1 : -1;
          if (f.vy > 180) f.vy = 180; // crisp gentle wall slide
        }
      }

      // Shooting!
      if ((inp.shoot || inp.shootPressed) && !f.reloading && f.fireCooldown <= 0 && f.ammo > 0) {
        this._fireWeapon(f);
      }

      // Abyss fall KO
      if (f.y > MR.KILL_Y) {
        this._killFighter(f, 1 - f.team, true);
      }
    }

    _resolveFighterPair() {
      const a = this.fighters[0];
      const b = this.fighters[1];
      if (!a || !b || !a.alive || !b.alive) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minD = a.radius + b.radius + 4;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 < 1e-6) return;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const push = (minD - d) * 0.5;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
    }

    _triggerBlock(f) {
      f.blocking = true;
      f.blockTimer = 0.44;
      f.parryWindow = 0.22;
      f.blockCdTimer = f.stats.blockCooldown;
      f.squashX = 1.2;
      f.squashY = 0.86;
      MR.audio.block();
      this._spawnRing(f.x, f.y, f.radius, f.radius * 2.5, MR.TEAMS[f.team].accentLight, 0.28);

      // Block Heal
      if (f.stats.blockHeal > 0) {
        const healAmt = Math.min(f.stats.maxHp - f.hp, f.stats.blockHeal);
        if (healAmt > 0) {
          f.hp += healAmt;
          this._addPopup(f.x, f.y - 34, `+${Math.round(healAmt)}`, '#4ade80', 19, 0.75);
          MR.audio.heal();
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this._spawnParticle(f.x + Math.cos(a) * 18, f.y + Math.sin(a) * 18, Math.cos(a) * 45, Math.sin(a) * 45 - 40, 0.5, 5, '#4ade80', 'pollen');
        }
      }

      // Block Shockwave (reflects all nearby enemy projectiles!)
      if (f.stats.blockWave > 0) {
        const waveR = 195 + (f.stats.blockWave - 1) * 45;
        this._spawnRing(f.x, f.y, 16, waveR, '#fef08a', 0.36);
        this.shakeMag = Math.max(this.shakeMag, 8);
        const foe = this.fighters[1 - f.team];
        if (foe && foe.alive) {
          const d = Math.hypot(foe.x - f.x, foe.y - f.y);
          if (d < waveR + foe.radius && d > 1) {
            const k = (1 - d / (waveR + foe.radius)) * 680 + 260;
            foe.vx += ((foe.x - f.x) / d) * k;
            foe.vy += ((foe.y - f.y) / d) * k - 160;
            this._applyDamage(foe, 14 * f.stats.blockWave, f.team, 0, 0, '#fef08a', false);
          }
        }
        for (const b of this.bullets) {
          if (b.team === f.team) continue;
          const d = Math.hypot(b.x - f.x, b.y - f.y);
          if (d < waveR) {
            this._reflectBullet(b, f);
          }
        }
        MR.audio.parry();
      }

      // Block Rose Thorns
      if (f.stats.blockThorns > 0) {
        const count = f.stats.blockThorns;
        for (let i = 0; i < count; i++) {
          const a = f.aimAngle + (i / count - 0.5) * 1.65;
          this.bullets.push({
            team: f.team,
            x: f.x + Math.cos(a) * (f.radius + 10),
            y: f.y + Math.sin(a) * (f.radius + 10),
            vx: Math.cos(a) * 760,
            vy: Math.sin(a) * 760,
            radius: 6,
            damage: 13,
            gravity: 240,
            life: 1.5,
            bouncesLeft: 1,
            bounceDmgBonus: 0,
            pierceLeft: 0,
            homing: 0,
            splitCount: 0,
            knockback: 0.7,
            explosionRadius: 0,
            explosionDmgMult: 0,
            poisonDps: 0,
            poisonDuration: 0,
            slowPower: 0,
            slowDuration: 0,
            lightningRadius: 0,
            lightningDmg: 0,
            lightningCd: 0,
            puddleDps: 0,
            puddleRadius: 0,
            hitIds: new Set(),
            trail: [],
            color: '#f43f5e',
            isThorn: true,
          });
        }
      }

      // Block Toxic Spore Cloud
      if (f.stats.blockCloud > 0) {
        this.puddles.push({
          team: f.team,
          x: f.x,
          y: f.y,
          radius: 95 + (f.stats.blockCloud - 1) * 28,
          dps: 16 * f.stats.blockCloud,
          life: 3.4,
          maxLife: 3.4,
          isCloud: true,
        });
      }

      // Block Blink Teleport Dash!
      if (f.stats.blockBlink > 0) {
        const oldX = f.x;
        const oldY = f.y;
        const dist = f.stats.blockBlink;
        const tx = M.clamp(f.x + Math.cos(f.aimAngle) * dist, 42, MR.WORLD_W - 42);
        const ty = M.clamp(f.y + Math.sin(f.aimAngle) * dist, -60, MR.WORLD_H - 90);
        const wall = M.raycastPlatforms(oldX, oldY, tx, ty, this.platforms, f.radius + 2);
        if (wall) {
          f.x = wall.x + wall.nx * (f.radius + 2);
          f.y = wall.y + wall.ny * (f.radius + 2);
        } else {
          f.x = tx;
          f.y = ty;
        }
        if (f.scarfNodes) {
          for (let i = 0; i < f.scarfNodes.length; i++) {
            f.scarfNodes[i].x = f.x - f.facing * (8 + i * 7);
            f.scarfNodes[i].y = f.y - 2;
          }
        }
        f.invulnTimer = 0.28;
        f.vy *= 0.25;
        this._spawnRing(oldX, oldY, 10, 52, '#c084fc', 0.3);
        this._spawnRing(f.x, f.y, 10, 52, '#e9d5ff', 0.3);
        for (let i = 0; i < 4; i++) {
          const t = i / 4;
          this.afterimages.push({
            charDef: f.charDef,
            team: f.team,
            x: M.lerp(oldX, f.x, t),
            y: M.lerp(oldY, f.y, t),
            facing: f.facing,
            aimAngle: f.aimAngle,
            life: 0.26 + t * 0.08,
            maxLife: 0.34,
          });
        }
        for (let i = 0; i < 12; i++) {
          const t = i / 11;
          this._spawnParticle(M.lerp(oldX, f.x, t), M.lerp(oldY, f.y, t), (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.42, 6, '#d8b4fe', 'pollen');
        }
        MR.audio.blink();
      }

      // Block Mini-Bee Clones!
      if (f.stats.miniBeesOnBlock > 0) {
        for (let i = 0; i < f.stats.miniBeesOnBlock; i++) {
          const a = (i / f.stats.miniBeesOnBlock) * Math.PI * 2 + Math.random();
          this.miniBees.push({
            team: f.team,
            x: f.x + Math.cos(a) * 28,
            y: f.y + Math.sin(a) * 28,
            vx: Math.cos(a) * 160,
            vy: Math.sin(a) * 160 - 80,
            damage: Math.max(10, f.stats.damage * 0.48),
            life: 6.5,
            wingPhase: Math.random() * 10,
          });
        }
      }
    }

    _reflectBullet(b, defender) {
      b.team = defender.team;
      const spd = Math.hypot(b.vx, b.vy) * defender.stats.parryBonus;
      b.vx = Math.cos(defender.aimAngle) * spd;
      b.vy = Math.sin(defender.aimAngle) * spd;
      b.damage *= defender.stats.parryBonus;
      b.color = '#fef08a';
      b.hitIds.clear();
      b.life = Math.max(b.life, 1.8);
      this._addPopup(defender.x, defender.y - 36, 'ПАРИ!', '#fef08a', 15, 0.72);
      this._spawnRing(b.x, b.y, 6, 56, '#fef08a', 0.32);
      this.parryFlares.push({ x: b.x, y: b.y, life: 0.24, maxLife: 0.24 });
      this.muzzleFlashes.push({ x: b.x, y: b.y, size: 16, color: '#fef08a', life: 0.16, maxLife: 0.16 });
      this.screenFlash = 0.34;
      this.screenFlashColor = '#fef08a';
      this.hitStop = Math.max(this.hitStop, 0.065);
      this.shakeMag = Math.max(this.shakeMag, 10);
      MR.audio.parry();
      this._netEmit({ kind: 'parry', x: b.x, y: b.y });
      this._netEmit({ kind: 'popup', x: defender.x, y: defender.y - 36, text: 'ПАРИ!', color: '#fef08a', size: 15, life: 0.72 });
    }

    _fireWeapon(f) {
      const s = f.stats;
      const rageMult = s.lowHpRage > 0 && f.hp < s.maxHp * 0.5 ? 1 + s.lowHpRage : 1;
      const dmg = s.damage * rageMult;

      f.ammo -= 1;
      f.fireCooldown = 1 / s.fireRate;
      f.recoil = 1.0;
      f.squashX = 0.85;
      f.squashY = 1.15;

      // Recoil impulse
      const rec = Math.min(210, 48 + Math.sqrt(dmg) * 9);
      f.vx -= Math.cos(f.aimAngle) * rec;
      f.vy -= Math.sin(f.aimAngle) * rec * 0.48;

      if (s.laser > 0) {
        this._fireLaser(f, dmg);
        MR.audio.shoot(f.charDef.voicePitch, s.bulletSize, true);
      } else {
        const count = s.projectiles;
        const totalSpread = count > 1 ? s.spread * (count - 1) * 0.65 : s.spread * 0.25;
        for (let i = 0; i < count; i++) {
          const offset = count > 1 ? (i / (count - 1) - 0.5) * totalSpread : 0;
          const jitter = (Math.random() - 0.5) * 0.03;
          const a = f.aimAngle + offset + jitter;
          const mx = f.x + Math.cos(a) * (f.radius + 14);
          const my = f.y + Math.sin(a) * (f.radius + 14);
          const r = 6.4 * s.bulletSize;
          this.bullets.push({
            team: f.team,
            x: mx,
            y: my,
            vx: Math.cos(a) * s.bulletSpeed,
            vy: Math.sin(a) * s.bulletSpeed,
            radius: r,
            damage: dmg,
            gravity: s.bulletGravity,
            life: s.bulletLifetime,
            bouncesLeft: s.bounces,
            bounceDmgBonus: s.bounceDmgBonus,
            pierceLeft: s.pierce,
            homing: s.homing,
            splitCount: s.splitCount,
            knockback: s.knockback,
            explosionRadius: s.explosionRadius,
            explosionDmgMult: s.explosionDmgMult,
            poisonDps: s.poisonDps,
            poisonDuration: s.poisonDuration,
            slowPower: s.slowPower,
            slowDuration: s.slowDuration,
            lightningRadius: s.lightningRadius,
            lightningDmg: s.lightningDmg,
            lightningCd: 0,
            puddleDps: s.puddleDps,
            puddleRadius: s.puddleRadius,
            hitIds: new Set(),
            trail: [],
            color: s.poisonDps > 0 ? '#a3e635' : s.lightningDmg > 0 ? '#38bdf8' : s.explosionRadius > 0 ? '#fb923c' : '#fde047',
          });
        }
        // Muzzle pollen puff, pixel starburst flare & ejected golden spark shell!
        const mx = f.x + Math.cos(f.aimAngle) * (f.radius + 15);
        const my = f.y + Math.sin(f.aimAngle) * (f.radius + 15);
        this.muzzleFlashes.push({ x: mx, y: my, size: 9 + Math.min(8, s.bulletSize * 3), color: '#fef08a', life: 0.09, maxLife: 0.09 });
        this._netEmit({ kind: 'muzzle', x: mx, y: my, size: 9 + Math.min(8, s.bulletSize * 3), color: '#fef08a' });
        this._netEmit({ kind: 'sfx', name: 'shoot', args: [f.charDef.voicePitch, s.bulletSize, false] });
        this._spawnParticle(f.x - Math.cos(f.aimAngle) * 4, f.y - 4, -Math.cos(f.aimAngle) * 85 + (Math.random() - 0.5) * 40, -110 - Math.random() * 40, 0.48, 3.5, '#fbbf24', 'drop');
        for (let i = 0; i < 6; i++) {
          const pa = f.aimAngle + (Math.random() - 0.5) * 0.9;
          const sp = 85 + Math.random() * 145;
          this._spawnParticle(mx, my, Math.cos(pa) * sp, Math.sin(pa) * sp, 0.24, 4, '#fef08a', 'pollen');
        }
        this.shakeMag = Math.max(this.shakeMag, Math.min(6, 2.2 + dmg * 0.04));
        MR.audio.shoot(f.charDef.voicePitch, s.bulletSize, false);
      }

      if (f.ammo <= 0) {
        f.reloading = true;
        f.reloadTimer = s.reloadTime;
      }
    }

    _fireLaser(f, dmg) {
      let x0 = f.x + Math.cos(f.aimAngle) * (f.radius + 12);
      let y0 = f.y + Math.sin(f.aimAngle) * (f.radius + 12);
      let dx = Math.cos(f.aimAngle);
      let dy = Math.sin(f.aimAngle);
      const maxBounces = Math.min(3, f.stats.bounces);
      const foe = this.fighters[1 - f.team];
      let hitFoe = false;

      for (let b = 0; b <= maxBounces; b++) {
        const len = 1600;
        const x1 = x0 + dx * len;
        const y1 = y0 + dy * len;
        const wall = M.raycastPlatforms(x0, y0, x1, y1, this.platforms, 0);
        const ex = wall ? wall.x : x1;
        const ey = wall ? wall.y : y1;

        this.beams.push({
          x0,
          y0,
          x1: ex,
          y1: ey,
          color: MR.TEAMS[f.team].bulletTint,
          life: 0.26,
          maxLife: 0.26,
          width: 11 * Math.min(1.6, f.stats.bulletSize),
        });
        this._netEmit({ kind: 'beam', x0, y0, x1: ex, y1: ey, color: MR.TEAMS[f.team].bulletTint, width: 11 * Math.min(1.6, f.stats.bulletSize) });

        if (foe && foe.alive && !hitFoe) {
          const d2 = M.pointToSegmentDistSq(foe.x, foe.y, x0, y0, ex, ey);
          const hitR = foe.radius + 8 * f.stats.bulletSize;
          if (d2 <= hitR * hitR) {
            hitFoe = true;
            if (foe.blocking) {
              if (foe.parryWindow) {
                this._applyDamage(f, dmg * 1.35, foe.team, -dx * 220, -dy * 120, '#fef08a', false);
                this._addPopup(foe.x, foe.y - 34, 'ПАРИ!', '#fef08a', 24, 0.7);
                MR.audio.parry();
              } else {
                this._addPopup(foe.x, foe.y - 28, 'БЛОК', '#e0f2fe', 17, 0.5);
                MR.audio.block();
              }
            } else {
              this._applyDamage(foe, dmg, f.team, dx * 320 * f.stats.knockback, dy * 200 - 80, '#fde047', false);
              if (f.stats.poisonDps > 0) this._applyPoison(foe, f.stats.poisonDps, f.stats.poisonDuration, f.team);
              if (f.stats.slowPower > 0) this._applySlow(foe, f.stats.slowPower, f.stats.slowDuration);
              if (f.stats.explosionRadius > 0) this._explode(foe.x, foe.y, f.stats.explosionRadius, dmg * f.stats.explosionDmgMult, f.team);
            }
          }
        }

        if (!wall) break;
        const dot = dx * wall.nx + dy * wall.ny;
        dx = dx - 2 * dot * wall.nx;
        dy = dy - 2 * dot * wall.ny;
        x0 = wall.x + wall.nx * 2;
        y0 = wall.y + wall.ny * 2;
        this._spawnRing(wall.x, wall.y, 4, 24, '#fef08a', 0.22);
      }
      this.shakeMag = Math.max(this.shakeMag, 7);
    }

    _updateBullets(dt) {
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.bullets.splice(i, 1);
          continue;
        }

        // Homing curve toward enemy
        if (b.homing > 0) {
          const foe = this.fighters[1 - b.team];
          if (foe && foe.alive) {
            const spd = Math.hypot(b.vx, b.vy);
            const curA = Math.atan2(b.vy, b.vx);
            const tgtA = Math.atan2(foe.y - b.y, foe.x - b.x);
            const diff = M.angleDiff(curA, tgtA);
            const turn = M.clamp(diff, -b.homing * 3.9 * dt, b.homing * 3.9 * dt);
            const na = curA + turn;
            b.vx = Math.cos(na) * spd;
            b.vy = Math.sin(na) * spd;
          }
        }

        b.vy += b.gravity * dt;

        // Lightning pollen zap check!
        if (b.lightningDmg > 0) {
          b.lightningCd = Math.max(0, b.lightningCd - dt);
          const foe = this.fighters[1 - b.team];
          if (foe && foe.alive && b.lightningCd <= 0) {
            const d = Math.hypot(foe.x - b.x, foe.y - b.y);
            if (d <= b.lightningRadius) {
              b.lightningCd = 0.42;
              this._applyDamage(foe, b.lightningDmg, b.team, 0, -60, '#38bdf8', false);
              this.lightningArcs.push({
                x0: b.x,
                y0: b.y,
                x1: foe.x,
                y1: foe.y,
                life: 0.18,
                maxLife: 0.18,
              });
              this._netEmit({ kind: 'lightning', x0: b.x, y0: b.y, x1: foe.x, y1: foe.y });
              MR.audio.lightning();
            }
          }
        }

        const ox = b.x;
        const oy = b.y;
        const nx = ox + b.vx * dt;
        const ny = oy + b.vy * dt;

        // Save short crisp trail
        b.trail.push({ x: ox, y: oy });
        if (b.trail.length > 7) b.trail.shift();

        // Check swept collision against enemy fighter first
        let destroyed = false;
        const foe = this.fighters[1 - b.team];
        if (foe && foe.alive && !b.hitIds.has(foe.team)) {
          const hitR = foe.radius + b.radius + 2;
          const d2 = M.pointToSegmentDistSq(foe.x, foe.y, ox, oy, nx, ny);
          if (d2 <= hitR * hitR) {
            if (foe.blocking) {
              if (foe.parryWindow) {
                this._reflectBullet(b, foe);
                b.x = ox + b.vx * dt * 0.6;
                b.y = oy + b.vy * dt * 0.6;
                continue;
              } else {
                this._addPopup(foe.x, foe.y - 28, 'БЛОК', '#e0f2fe', 17, 0.48);
                this._spawnRing(b.x, b.y, 5, 28, '#bae6fd', 0.2);
                MR.audio.block();
                destroyed = true;
              }
            } else {
              b.hitIds.add(foe.team);
              const spd = Math.max(1, Math.hypot(b.vx, b.vy));
              const kx = (b.vx / spd) * (240 + b.damage * 4.5) * b.knockback;
              const ky = (b.vy / spd) * (180 + b.damage * 2.5) * b.knockback - 95;
              this._applyDamage(foe, b.damage, b.team, kx, ky, b.color, false);
              if (b.poisonDps > 0) this._applyPoison(foe, b.poisonDps, b.poisonDuration, b.team);
              if (b.slowPower > 0) this._applySlow(foe, b.slowPower, b.slowDuration);
              if (b.explosionRadius > 0) this._explode(b.x, b.y, b.explosionRadius, b.damage * b.explosionDmgMult, b.team);
              if (b.puddleDps > 0) this._spawnPuddle(b.x, b.y, b.puddleRadius, b.puddleDps, b.team);
              if (b.splitCount > 0) {
                this._spawnSplitThorns(b, nx, ny);
                b.splitCount = 0;
              }
              if (b.pierceLeft > 0) {
                b.pierceLeft -= 1;
              } else {
                destroyed = true;
              }
            }
          }
        }

        if (destroyed) {
          this.bullets.splice(i, 1);
          continue;
        }

        // Check swept collision against meadow platforms (no tunneling!)
        const wall = M.raycastPlatforms(ox, oy, nx, ny, this.platforms, b.radius * 0.45);
        if (wall) {
          if (wall.platform && wall.platform.type === 'mushroom') {
            wall.platform.wobble = Math.max(wall.platform.wobble, 0.5);
          }
          if (b.splitCount > 0) {
            this._spawnSplitThorns(b, wall.x + wall.nx * 6, wall.y + wall.ny * 6);
            b.splitCount = 0;
          }
          if (b.explosionRadius > 0 && b.bouncesLeft <= 0) {
            this._explode(wall.x, wall.y, b.explosionRadius, b.damage * b.explosionDmgMult, b.team);
          }
          if (b.puddleDps > 0 && b.bouncesLeft <= 0) {
            this._spawnPuddle(wall.x, wall.y, b.puddleRadius, b.puddleDps, b.team);
          }
          if (b.bouncesLeft > 0) {
            const dot = b.vx * wall.nx + b.vy * wall.ny;
            const rest = wall.platform && wall.platform.type === 'mushroom' ? 1.15 : 0.88;
            b.vx = (b.vx - 2 * dot * wall.nx) * rest;
            b.vy = (b.vy - 2 * dot * wall.ny) * rest;
            b.x = wall.x + wall.nx * (b.radius * 0.7 + 2);
            b.y = wall.y + wall.ny * (b.radius * 0.7 + 2);
            b.bouncesLeft -= 1;
            b.damage *= 1 + b.bounceDmgBonus;
            b.hitIds.clear();
            for (let k = 0; k < 4; k++) {
              this._spawnParticle(wall.x, wall.y, (Math.random() - 0.5) * 90 + wall.nx * 60, (Math.random() - 0.5) * 90 + wall.ny * 60, 0.25, 3.5, b.color, 'pollen');
            }
            MR.audio.bounce(Math.min(1, Math.hypot(b.vx, b.vy) / 900));
          } else {
            this._spawnRing(wall.x, wall.y, 4, 20, b.color, 0.18);
            this.bullets.splice(i, 1);
            continue;
          }
        } else {
          b.x = nx;
          b.y = ny;
        }

        if (b.x < -120 || b.x > MR.WORLD_W + 120 || b.y > MR.KILL_Y + 80 || b.y < -400) {
          this.bullets.splice(i, 1);
        }
      }
    }

    _spawnSplitThorns(b, x, y) {
      const n = b.splitCount;
      for (let k = 0; k < n; k++) {
        const a = Math.atan2(b.vy, b.vx) + (k - (n - 1) * 0.5) * 0.75 + (Math.random() - 0.5) * 0.2;
        this.bullets.push({
          team: b.team,
          x,
          y,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620 - 80,
          radius: 4.8,
          damage: Math.max(7, b.damage * 0.45),
          gravity: 340,
          life: 1.0,
          bouncesLeft: 1,
          bounceDmgBonus: 0,
          pierceLeft: 0,
          homing: b.homing * 0.5,
          splitCount: 0,
          knockback: 0.55,
          explosionRadius: 0,
          explosionDmgMult: 0,
          poisonDps: b.poisonDps * 0.5,
          poisonDuration: b.poisonDuration * 0.7,
          slowPower: 0,
          slowDuration: 0,
          lightningRadius: 0,
          lightningDmg: 0,
          lightningCd: 0,
          puddleDps: 0,
          puddleRadius: 0,
          hitIds: new Set(),
          trail: [],
          color: '#c084fc',
          isThorn: true,
        });
      }
    }

    _explode(x, y, radius, damage, team) {
      this._spawnRing(x, y, 10, radius, '#fde047', 0.36);
      this._spawnRing(x, y, 6, radius * 0.65, '#fb923c', 0.26);
      this.explosions.push({ x, y, radius, life: 0.42, maxLife: 0.42 });
      this.screenFlash = Math.max(this.screenFlash, 0.22);
      this.screenFlashColor = '#fef08a';
      this._netEmit({ kind: 'explode', x, y, radius });
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * radius * 2.5;
        this._spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.38 + Math.random() * 0.28, 5 + Math.random() * 7, i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#facc15' : '#fb923c', 'pollen');
      }
      this.shakeMag = Math.max(this.shakeMag, Math.min(13, 5 + radius * 0.06));
      MR.audio.explosion(radius);

      for (const f of this.fighters) {
        if (!f.alive) continue;
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < radius + f.radius) {
          const falloff = 1 - Math.min(0.65, d / (radius + f.radius) * 0.65);
          const selfScale = f.team === team ? 0.35 : 1.0;
          const kx = d > 1 ? ((f.x - x) / d) * 440 * falloff : 0;
          const ky = d > 1 ? ((f.y - y) / d) * 320 * falloff - 140 : -220;
          if (!f.blocking || f.team === team) {
            this._applyDamage(f, damage * falloff * selfScale, team, kx, ky, '#fb923c', f.team === team);
          }
        }
      }
    }

    _spawnPuddle(x, y, radius, dps, team) {
      this.puddles.push({
        team,
        x,
        y,
        radius,
        dps,
        life: 3.6,
        maxLife: 3.6,
        isCloud: false,
      });
    }

    _updatePuddles(dt) {
      for (let i = this.puddles.length - 1; i >= 0; i--) {
        const p = this.puddles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.puddles.splice(i, 1);
          continue;
        }
        if (Math.random() < dt * 7) {
          this._spawnParticle(p.x + (Math.random() - 0.5) * p.radius * 1.4, p.y + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 20, -35 - Math.random() * 25, 0.55, 5, '#84cc16', 'bubble');
        }
        const foe = this.fighters[1 - p.team];
        if (foe && foe.alive) {
          const d = Math.hypot(foe.x - p.x, foe.y - p.y);
          if (d < p.radius + foe.radius * 0.7) {
            this._applyDamage(foe, p.dps * dt, p.team, 0, 0, '#84cc16', true);
          }
        }
      }
    }

    _updateMiniBees(dt) {
      for (let i = this.miniBees.length - 1; i >= 0; i--) {
        const mb = this.miniBees[i];
        mb.life -= dt;
        mb.wingPhase += dt * 70;
        if (mb.life <= 0) {
          this.miniBees.splice(i, 1);
          continue;
        }
        const foe = this.fighters[1 - mb.team];
        if (foe && foe.alive) {
          const dx = foe.x - mb.x;
          const dy = foe.y - mb.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          mb.vx += (dx / d) * 1250 * dt;
          mb.vy += (dy / d) * 1250 * dt;
          const sp = Math.hypot(mb.vx, mb.vy);
          if (sp > 420) {
            mb.vx = (mb.vx / sp) * 420;
            mb.vy = (mb.vy / sp) * 420;
          }
          if (d < foe.radius + 10) {
            this._applyDamage(foe, mb.damage, mb.team, (dx / d) * 140, -90, '#fde047', false);
            this._spawnRing(mb.x, mb.y, 4, 22, '#fde047', 0.22);
            this.miniBees.splice(i, 1);
            continue;
          }
        }
        mb.x += mb.vx * dt;
        mb.y += mb.vy * dt;
      }
    }

    _applyPoison(target, dps, dur, sourceTeam) {
      target.poisonDps = Math.max(target.poisonDps, dps);
      target.poisonDuration = Math.max(target.poisonTimer, dur);
      target.poisonTimer = Math.max(target.poisonTimer, dur);
      target.poisonSource = sourceTeam;
    }

    _applySlow(target, power, dur) {
      target.slowPower = Math.max(target.slowPower, power);
      target.slowTimer = Math.max(target.slowTimer, dur);
    }

    _applyDamage(target, amount, sourceTeam, kx, ky, color, quiet) {
      if (!target.alive || target.invulnTimer > 0) return;
      target.hp -= amount;
      target.vx += kx;
      target.vy += ky;
      target.lastHitTimer = 0;

      if (!quiet) {
        target.flash = 1.0;
        target.squashX = 1.3;
        target.squashY = 0.74;
        this.muzzleFlashes.push({ x: target.x, y: target.y, size: 10 + Math.min(8, amount * 0.14), color: color || '#ffffff', life: 0.11, maxLife: 0.11 });
        this._addPopup(target.x + (Math.random() - 0.5) * 20, target.y - 26, `-${Math.round(amount)}`, color || '#fff', amount >= 40 ? 15 : 11, 0.62);
        this._netEmit({ kind: 'popup', x: target.x, y: target.y - 26, text: `-${Math.round(amount)}`, color: color || '#fff', size: amount >= 40 ? 15 : 11, life: 0.62 });
        this._netEmit({ kind: 'sfx', name: 'hit', args: [amount, amount >= 40] });
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 90 + Math.random() * 140;
          this._spawnParticle(target.x, target.y, Math.cos(a) * sp, Math.sin(a) * sp, 0.34, 4.5, color || '#fde047', 'pollen');
        }
        if (amount >= 32) {
          this.hitStop = Math.max(this.hitStop, 0.045);
          this.shakeMag = Math.max(this.shakeMag, 9);
        } else {
          this.shakeMag = Math.max(this.shakeMag, 4.5);
        }
        MR.audio.hit(amount, amount >= 40);
      }

      // Lifesteal healing for attacker
      if (sourceTeam >= 0 && sourceTeam !== target.team) {
        const atk = this.fighters[sourceTeam];
        if (atk && atk.alive && atk.stats.lifesteal > 0) {
          const h = amount * atk.stats.lifesteal;
          atk.hp = Math.min(atk.stats.maxHp, atk.hp + h);
          if (!quiet && h >= 4) {
            this._addPopup(atk.x, atk.y - 32, `+${Math.round(h)}`, '#4ade80', 14, 0.45);
          }
        }
      }

      if (target.hp <= 0) {
        this._killFighter(target, sourceTeam, false);
      }
    }

    _killFighter(target, killerTeam, fellInAbyss) {
      if (!target.alive) return;
      target.alive = false;
      target.hp = 0;
      const team = MR.TEAMS[target.team];
      this._spawnRing(target.x, Math.min(MR.WORLD_H, target.y), 14, 115, '#fde047', 0.62);
      this.explosions.push({ x: target.x, y: Math.min(MR.WORLD_H - 10, target.y), radius: 92, life: 0.55, maxLife: 0.55 });
      this.screenFlash = 0.42;
      this.screenFlashColor = '#fffbeb';
      for (let i = 0; i < 32; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 110 + Math.random() * 310;
        this._spawnParticle(target.x, Math.min(MR.WORLD_H - 10, target.y), Math.cos(a) * sp, Math.sin(a) * sp - 100, 0.75 + Math.random() * 0.5, 5 + Math.random() * 7, i % 3 === 0 ? team.accentLight : i % 3 === 1 ? '#fde047' : '#f472b6', 'petal');
      }
      this._addPopup(target.x, Math.min(MR.WORLD_H - 60, target.y - 30), fellInAbyss ? 'ПЛЮХ!' : 'БАХ!', '#fef08a', 20, 0.95);
      this.hitStop = 0.085;
      this.shakeMag = 16;
      this.timeScale = 0.34;
      if (this.state !== 'attract') MR.audio.ko();
    }

    _finishRound(winnerTeam) {
      this.lastRoundWinner = winnerTeam;
      this.scores[winnerTeam] += 1;
      this.state = 'round_end';
      this.stateTimer = 1.45;
      this.timeScale = 0.35;
      const winChar = this.fighters[winnerTeam].charDef.name;
      this._addPopup(MR.WORLD_W * 0.5, 220, `${winChar.toUpperCase()} ПОБЕЖДАЕТ!`, MR.TEAMS[winnerTeam].accentLight, 20, 1.35);
      if (this.scores[winnerTeam] >= this.roundsToWin) {
        MR.audio.matchWin();
      } else {
        MR.audio.roundWin();
      }
      this._emitHud();
    }

    _afterRoundEnd() {
      this.timeScale = 1;
      const winner = this.lastRoundWinner;
      if (this.scores[winner] >= this.roundsToWin) {
        this.state = 'match_end';
        if (this.callbacks.onMatchEnd) {
          this.callbacks.onMatchEnd({
            winner,
            scores: [...this.scores],
            cards: [this.cards[0].slice(), this.cards[1].slice()],
            chars: [this.fighters[0].charDef, this.fighters[1].charDef],
            isBot: [false, this.mode === '1p'],
          });
        }
        return;
      }

      // Loser picks a card!
      this.draftingTeam = 1 - winner;
      this.draftChoices = this.rollDraftCards(4);
      this.state = 'draft';

      if (this.fighters[this.draftingTeam].isBot) {
        const picked = this._aiPickCard(this.draftingTeam);
        if (this.callbacks.onDraftStart) {
          this.callbacks.onDraftStart({
            team: this.draftingTeam,
            charDef: this.fighters[this.draftingTeam].charDef,
            choices: this.draftChoices,
            isBot: true,
            botPickedId: picked ? picked.id : null,
          });
        }
      } else {
        if (this.callbacks.onDraftStart) {
          this.callbacks.onDraftStart({
            team: this.draftingTeam,
            charDef: this.fighters[this.draftingTeam].charDef,
            choices: this.draftChoices,
            isBot: false,
            botPickedId: null,
          });
        }
      }
    }

    confirmBotDraft() {
      if (this.state !== 'draft') return;
      this.roundNumber += 1;
      this.startRound();
    }

    _spawnParticle(x, y, vx, vy, life, size, color, kind) {
      if (this.particles.length > 260) this.particles.shift();
      this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, kind: kind || 'pollen', rot: Math.random() * Math.PI * 2 });
    }

    _spawnRing(x, y, r0, r1, color, life) {
      this.rings.push({ x, y, r0, r1, color, life, maxLife: life });
    }

    _addPopup(x, y, text, color, size, life) {
      this.popups.push({ x, y, text, color, size: size || 20, life: life || 0.6, maxLife: life || 0.6, vy: -52 });
    }

    _updateAmbient(dt) {
      for (const a of this.ambient) {
        a.phase += dt * 1.4;
        a.x += (a.vx + Math.sin(a.phase) * 12) * dt;
        a.y += (a.vy + Math.cos(a.phase * 0.8) * 8) * dt;
        a.rot += dt * 1.1;
        if (a.x > MR.WORLD_W + 60) a.x = -40;
        if (a.y > MR.WORLD_H + 60) {
          a.y = -40;
          a.x = Math.random() * MR.WORLD_W;
        }
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'petal') p.vy += 120 * dt;
        else if (p.kind === 'drop') p.vy += 320 * dt;
        else if (p.kind === 'bubble') p.vy -= 25 * dt;
        else {
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += dt * 4;
      }
    }

    _updateScarf(f, dt) {
      const nodes = f.scarfNodes;
      if (!nodes || nodes.length === 0) return;
      const anchorX = f.x - f.facing * (f.radius * 0.42);
      const anchorY = f.y - 2;
      if (Math.hypot(nodes[0].x - anchorX, nodes[0].y - anchorY) > 100) {
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].x = anchorX - f.facing * i * 7;
          nodes[i].y = anchorY;
        }
        return;
      }
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;
      const segLen = 9;
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const cur = nodes[i];
        cur.x += (-f.facing * 24 + Math.sin(this.time * 13 + i * 1.4 + f.team) * 32) * dt;
        cur.y += (18 + Math.cos(this.time * 10 + i * 1.2) * 26) * dt;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy) || 0.001;
        if (d > segLen) {
          cur.x = prev.x + (dx / d) * segLen;
          cur.y = prev.y + (dy / d) * segLen;
        }
      }
    }

    _updateBeamsAndFx(dt) {
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].life -= dt;
        if (this.rings[i].life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
        this.lightningArcs[i].life -= dt;
        if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
      }
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].life -= dt;
        if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
      }
      for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
        this.muzzleFlashes[i].life -= dt;
        if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
      }
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        this.explosions[i].life -= dt;
        if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
      }
      for (let i = this.parryFlares.length - 1; i >= 0; i--) {
        this.parryFlares[i].life -= dt;
        if (this.parryFlares[i].life <= 0) this.parryFlares.splice(i, 1);
      }
    }

    _updatePopups(dt) {
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.life -= dt;
        p.y += p.vy * dt;
        p.vy *= 0.92;
        if (p.life <= 0) this.popups.splice(i, 1);
      }
    }

    _updateShake(dt) {
      if (this.shakeMag > 0.2) {
        this.shakeX = (Math.random() - 0.5) * this.shakeMag * 2;
        this.shakeY = (Math.random() - 0.5) * this.shakeMag * 2;
        this.shakeMag *= Math.pow(0.015, dt);
      } else {
        this.shakeMag = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }

    render() {
      const pctx = this.pxCtx;
      const pw = this.pxW;
      const ph = this.pxH;
      const arena = this.arena || MR.ARENAS[0];
      const mood = MR.MOODS[arena.mood] || MR.MOODS.morning;
      const pxRatio = pw / this.viewW;
      const s = this.cam.zoom * pxRatio; // world units -> integer pixel buffer!
      const ri = MR.Art.ri;

      pctx.save();
      pctx.imageSmoothingEnabled = false;

      // 1. Crisp 16-bit dithered sky, sunbeams, pixel clouds, butterflies, hills & pond
      MR.Art.drawSkyAndHills(pctx, pw, ph, mood, this.time, arena.isPond, this.cam);

      // Camera offset in pixel buffer coords
      const ox = ri(pw * 0.5 + this.shakeX * pxRatio - this.cam.x * s);
      const oy = ri(ph * 0.5 + this.shakeY * pxRatio - this.cam.y * s);
      pctx.translate(ox, oy);

      // 2. Ambient pixel motes / dandelion fluff / drifting petals
      for (const a of this.ambient) {
        const ax = ri(a.x * s);
        const ay = ri(a.y * s);
        if (a.kind === 'petal') {
          pctx.fillStyle = mood.petalColors[Math.floor(a.size) % mood.petalColors.length];
          pctx.fillRect(ax, ay, 2, 1);
          pctx.fillRect(ax + 1, ay + 1, 2, 1);
        } else if (a.kind === 'dandelion') {
          pctx.fillStyle = 'rgba(255,255,255,0.88)';
          pctx.fillRect(ax, ay, 1, 1);
          pctx.fillRect(ax - 1, ay - 1, 1, 1);
          pctx.fillRect(ax + 1, ay - 1, 1, 1);
          pctx.fillRect(ax, ay + 1, 1, 1);
        } else {
          pctx.fillStyle = mood.moteColor;
          pctx.fillRect(ax, ay, 1, 1);
        }
      }

      // 3. Background pixel props (sunflowers, orbiting bees at hive, fences)
      if (arena.bgProps) {
        for (const p of arena.bgProps) {
          MR.Art.drawBgProp(pctx, p, s, this.time);
        }
      }

      // 4. Solid handcrafted pixel meadow platforms
      for (const pl of this.platforms) {
        MR.Art.drawPlatform(pctx, pl, s, this.time);
      }

      // 5. Toxic puddles / spore clouds (pixel discs)
      for (const p of this.puddles) {
        const a = Math.min(1, p.life / Math.min(1, p.maxLife * 0.35));
        pctx.save();
        pctx.globalAlpha = a * 0.58;
        MR.Art.pxDisc(pctx, p.x * s, p.y * s, ri(p.radius * s * 0.85), '#a3e635');
        pctx.globalAlpha = a * 0.72;
        MR.Art.pxRing(pctx, p.x * s, p.y * s, ri(p.radius * s * 0.85), '#4d7c0f');
        pctx.restore();
      }

      // 6. Shockwave pixel rings
      for (const r of this.rings) {
        const t = 1 - r.life / r.maxLife;
        const rad = ri(M.lerp(r.r0, r.r1, 1 - (1 - t) * (1 - t)) * s);
        pctx.save();
        pctx.globalAlpha = (1 - t) * 0.92;
        MR.Art.pxRing(pctx, r.x * s, r.y * s, rad, r.color);
        if (rad > 3) MR.Art.pxRing(pctx, r.x * s, r.y * s, rad - 1, r.color);
        pctx.restore();
      }

      // 7. Arcade multi-phase pixel explosions!
      for (const ex of this.explosions) {
        const t = 1 - ex.life / ex.maxLife;
        const r = ri(ex.radius * s * (0.35 + t * 0.78));
        const ecx = ri(ex.x * s);
        const ecy = ri(ex.y * s);
        pctx.save();
        pctx.globalAlpha = 1 - t * 0.75;
        if (t < 0.25) {
          MR.Art.pxDisc(pctx, ecx, ecy, r, '#ffffff');
          MR.Art.pxRing(pctx, ecx, ecy, r + 2, '#fef08a');
        } else if (t < 0.6) {
          MR.Art.pxDisc(pctx, ecx, ecy, r, '#fb923c');
          MR.Art.pxDisc(pctx, ecx - 2, ecy - 2, ri(r * 0.7), '#fde047');
          MR.Art.pxDisc(pctx, ecx + 3, ecy + 2, ri(r * 0.45), '#ffffff');
        } else {
          MR.Art.pxDisc(pctx, ecx, ecy - ri(t * 4), ri(r * 0.85), '#f97316');
          MR.Art.pxDisc(pctx, ecx + 2, ecy - ri(t * 6), ri(r * 0.55), '#fde68a');
        }
        pctx.restore();
      }

      // 8. Solar beams (stepped glowing pixel laser!)
      for (const bm of this.beams) {
        const a = bm.life / bm.maxLife;
        pctx.save();
        pctx.globalAlpha = a;
        MR.Art.pxLine(pctx, bm.x0 * s, bm.y0 * s, bm.x1 * s, bm.y1 * s, bm.color, Math.max(3, ri(bm.width * s * 1.4)));
        MR.Art.pxLine(pctx, bm.x0 * s, bm.y0 * s, bm.x1 * s, bm.y1 * s, '#fffef0', Math.max(1, ri(bm.width * s * 0.6)));
        pctx.restore();
      }

      // 9. Ghost afterimages behind dashing/flying insects!
      for (const ai of this.afterimages) {
        const a = (ai.life / ai.maxLife) * 0.45;
        pctx.save();
        pctx.globalAlpha = a;
        MR.Art.drawInsect(pctx, {
          charDef: ai.charDef,
          team: MR.TEAMS[ai.team],
          x: ai.x * s,
          y: ai.y * s,
          aimAngle: ai.aimAngle,
          facing: ai.facing,
          time: this.time,
          wingPhase: 1,
          flash: 1,
          alive: true,
          drawWeapon: false,
          pixelZoom: 1,
        });
        pctx.restore();
      }

      // 10. Mini-bee pixel summons
      for (const mb of this.miniBees) {
        const mx = ri(mb.x * s);
        const my = ri(mb.y * s);
        pctx.fillStyle = '#ffffff';
        pctx.fillRect(mx - 2, my - 3 + (Math.sin(mb.wingPhase) > 0 ? 1 : 0), 3, 2);
        MR.Art.pxBox(pctx, mx - 3, my - 2, 6, 4, '#fbbf24', MR.Art.INK);
        pctx.fillStyle = MR.Art.INK;
        pctx.fillRect(mx - 1, my - 1, 1, 2);
        pctx.fillStyle = MR.TEAMS[mb.team].accentLight;
        pctx.fillRect(mx + 2, my - 1, 1, 1);
      }

      // 11. Pixel projectiles with tapered ribbon trails!
      for (const b of this.bullets) {
        const team = MR.TEAMS[b.team];
        for (let k = 0; k < b.trail.length; k++) {
          const tp = b.trail[k];
          const ta = (k + 1) / (b.trail.length + 1);
          pctx.save();
          pctx.globalAlpha = ta * 0.55;
          pctx.fillStyle = b.color;
          const sz = Math.max(1, ri(b.radius * s * ta * 1.15));
          pctx.fillRect(ri(tp.x * s - sz * 0.5), ri(tp.y * s - sz * 0.5), sz, sz);
          pctx.restore();
        }
        const bx = ri(b.x * s);
        const by = ri(b.y * s);
        const br = Math.max(2, ri(b.radius * s * 0.95));
        MR.Art.pxDisc(pctx, bx, by, br + 1, MR.Art.INK);
        MR.Art.pxDisc(pctx, bx, by, br, b.color);
        pctx.fillStyle = team.accentLight;
        pctx.fillRect(bx - 1, by - 1, 2, 2);
        pctx.fillStyle = '#ffffff';
        pctx.fillRect(bx - 1, by - 1, 1, 1);
      }

      // 12. Jagged pixel lightning arcs!
      for (const arc of this.lightningArcs) {
        const a = arc.life / arc.maxLife;
        pctx.save();
        pctx.globalAlpha = a;
        let px0 = arc.x0 * s;
        let py0 = arc.y0 * s;
        for (let k = 1; k <= 5; k++) {
          const t = k / 5;
          const px1 = M.lerp(arc.x0, arc.x1, t) * s + (k < 5 ? (Math.random() - 0.5) * 14 : 0);
          const py1 = M.lerp(arc.y0, arc.y1, t) * s + (k < 5 ? (Math.random() - 0.5) * 14 : 0);
          MR.Art.pxLine(pctx, px0, py0, px1, py1, '#38bdf8', 3);
          MR.Art.pxLine(pctx, px0, py0, px1, py1, '#fef08a', 1);
          px0 = px1;
          py0 = py1;
        }
        pctx.restore();
      }

      // 13. Expressive animated pixel insect fighters!
      for (const f of this.fighters) {
        if (!f.alive) continue;
        const bobY = this.state === 'countdown' ? Math.sin(this.time * 7 + f.team * 2) * 5 : 0;
        const scarfPx = f.scarfNodes ? f.scarfNodes.map((n) => ({ x: n.x * s, y: (n.y + bobY) * s })) : null;
        MR.Art.drawInsect(pctx, {
          charDef: f.charDef,
          team: MR.TEAMS[f.team],
          x: f.x * s,
          y: (f.y + bobY) * s,
          aimAngle: f.aimAngle,
          facing: f.facing,
          time: this.time,
          wingPhase: f.wingPhase,
          squashX: f.squashX,
          squashY: f.squashY,
          flash: f.flash,
          poisoned: f.poisonTimer > 0,
          slowed: f.slowTimer > 0,
          blocking: f.blocking,
          parryWindow: f.parryWindow > 0,
          alive: f.alive,
          recoil: f.recoil,
          scarfNodes: scarfPx,
          pixelZoom: 1,
          hpRatio: f.stats.maxHp > 0 ? f.hp / f.stats.maxHp : 1,
          grounded: f.grounded,
        });
        if (this.state !== 'attract') {
          MR.Art.drawFighterDiegetic(pctx, { ...f, y: f.y + bobY }, s);
        }
      }

      // 14. Crisp pixel starburst muzzle flares & hit sparks!
      for (const mf of this.muzzleFlashes) {
        const t = mf.life / mf.maxLife;
        const mx = ri(mf.x * s);
        const my = ri(mf.y * s);
        const len = Math.max(2, ri(mf.size * s * 0.9 * t));
        pctx.fillStyle = mf.color;
        pctx.fillRect(mx - len, my - 1, len * 2 + 1, 2);
        pctx.fillRect(mx - 1, my - len, 2, len * 2 + 1);
        pctx.fillStyle = '#ffffff';
        pctx.fillRect(mx - 1, my - 1, 3, 3);
      }

      // 14.5 Golden radial diamond parry flare bursts!
      for (const pf of this.parryFlares) {
        const t = 1 - pf.life / pf.maxLife;
        const fx = ri(pf.x * s);
        const fy = ri(pf.y * s);
        const rad = ri((12 + t * 38) * s * 0.9);
        pctx.save();
        pctx.globalAlpha = 1 - t;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + t * 0.4;
          MR.Art.pxLine(pctx, fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, fx + Math.cos(a) * rad, fy + Math.sin(a) * rad, k % 2 === 0 ? '#fef08a' : '#ffffff', k % 2 === 0 ? 2 : 1);
        }
        pctx.restore();
      }

      // 15. Crisp pixel particles (pollen, petals, bubbles, drops)
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        pctx.save();
        pctx.globalAlpha = a;
        const sz = Math.max(1, ri(p.size * s * (0.4 + a * 0.8)));
        const px = ri(p.x * s - sz * 0.5);
        const py = ri(p.y * s - sz * 0.5);
        pctx.fillStyle = p.color;
        if (p.kind === 'petal') {
          pctx.fillRect(px, py, sz + 1, sz);
        } else if (p.kind === 'bubble') {
          MR.Art.pxRing(pctx, p.x * s, p.y * s, Math.max(1, sz), '#ecfccb');
        } else {
          pctx.fillRect(px, py, sz, sz);
        }
        pctx.restore();
      }

      // 16. Pixel aiming dots & crosshair in 1P and Online playing mode
      const localTeam = this.onlineRole === 'guest' ? 1 : 0;
      const showAim = (this.mode === '1p' || this.onlineRole !== null) && this.state === 'playing' && this.mouseWorld.active;
      if (showAim) {
        const me = this.fighters[localTeam];
        if (me && me.alive) {
          for (let d = 1; d <= 3; d++) {
            const dist = me.radius + 26 + d * 24;
            const dx = ri((me.x + Math.cos(me.aimAngle) * dist) * s);
            const dy = ri((me.y + Math.sin(me.aimAngle) * dist) * s);
            pctx.fillStyle = MR.Art.INK;
            pctx.fillRect(dx - 1, dy - 1, 3, 3);
            pctx.fillStyle = '#fef08a';
            pctx.fillRect(dx, dy, 1, 1);
          }
        }
        const cx = ri(this.mouseWorld.x * s);
        const cy = ri(this.mouseWorld.y * s);
        pctx.fillStyle = MR.Art.INK;
        pctx.fillRect(cx - 5, cy - 1, 4, 3);
        pctx.fillRect(cx + 2, cy - 1, 4, 3);
        pctx.fillRect(cx - 1, cy - 5, 3, 4);
        pctx.fillRect(cx - 1, cy + 2, 3, 4);
        pctx.fillStyle = '#fde047';
        pctx.fillRect(cx - 4, cy, 3, 1);
        pctx.fillRect(cx + 2, cy, 3, 1);
        pctx.fillRect(cx, cy - 4, 1, 3);
        pctx.fillRect(cx, cy + 2, 1, 3);
        pctx.fillStyle = MR.TEAMS[localTeam].accentLight;
        pctx.fillRect(cx, cy, 1, 1);
      }

      // 17. Crisp pop-animated pixel floating text!
      for (const pop of this.popups) {
        const t = 1 - pop.life / pop.maxLife;
        const a = Math.min(1, (1 - t) * 1.8);
        const popScale = t < 0.14 ? 1.45 - (t / 0.14) * 0.45 : 1.0;
        const px = ri(pop.x * s);
        const py = ri(pop.y * s);
        pctx.save();
        pctx.globalAlpha = a;
        pctx.translate(px, py);
        pctx.scale(popScale, popScale);
        pctx.font = `700 ${Math.max(7, ri(pop.size * 0.72))}px "Press Start 2P", "Pixelify Sans", monospace`;
        pctx.textAlign = 'center';
        pctx.textBaseline = 'middle';
        pctx.fillStyle = MR.Art.INK;
        pctx.fillText(pop.text, 1, 1);
        pctx.fillText(pop.text, -1, 1);
        pctx.fillText(pop.text, 1, -1);
        pctx.fillText(pop.text, -1, -1);
        pctx.fillStyle = pop.color;
        pctx.fillText(pop.text, 0, 0);
        pctx.restore();
      }

      // 18. Crisp bouncy pixel countdown numeral!
      if (this.state === 'countdown') {
        const num = Math.ceil(this.stateTimer * 2.5);
        const text = num > 0 ? String(Math.min(3, num)) : 'В БОЙ!';
        const pulse = 1 + Math.sin(this.time * 18) * 0.1;
        pctx.save();
        pctx.translate(ri(MR.WORLD_W * 0.5 * s), ri(190 * s));
        pctx.scale(pulse, pulse);
        pctx.font = '700 28px "Press Start 2P", "Pixelify Sans", monospace';
        pctx.textAlign = 'center';
        pctx.textBaseline = 'middle';
        pctx.fillStyle = MR.Art.INK;
        pctx.fillText(text, 2, 2);
        pctx.fillText(text, -1, 1);
        pctx.fillText(text, 1, -1);
        pctx.fillStyle = '#fef08a';
        pctx.fillText(text, 0, 0);
        pctx.restore();
      }

      pctx.restore();

      // 19. Subtle atmospheric edge vignette framing arena & making fighters pop!
      const vig = pctx.createRadialGradient(pw * 0.5, ph * 0.48, Math.min(pw, ph) * 0.36, pw * 0.5, ph * 0.5, Math.max(pw, ph) * 0.72);
      vig.addColorStop(0, 'rgba(15, 22, 18, 0)');
      vig.addColorStop(1, 'rgba(15, 22, 18, 0.38)');
      pctx.fillStyle = vig;
      pctx.fillRect(0, 0, pw, ph);

      // Brief golden/white screen flash on parry, explosion, KO!
      if (this.screenFlash > 0.02) {
        pctx.save();
        pctx.globalAlpha = this.screenFlash * 0.45;
        pctx.fillStyle = this.screenFlashColor;
        pctx.fillRect(0, 0, pw, ph);
        pctx.restore();
      }

      // 20. Blit low-res pixel buffer onto main display canvas with crisp nearest-neighbor!
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.pxCanvas, 0, 0, pw, ph, 0, 0, this.viewW, this.viewH);
    }
  }

  MR.GameEngine = GameEngine;
})(window);
