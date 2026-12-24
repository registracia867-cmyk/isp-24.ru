(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});

  const els = {
    canvas: document.getElementById('game-canvas'),
    hud: document.getElementById('hud'),
    hudP1Icon: document.getElementById('hud-p1-icon'),
    hudP2Icon: document.getElementById('hud-p2-icon'),
    hudP1Name: document.getElementById('hud-p1-name'),
    hudP2Name: document.getElementById('hud-p2-name'),
    hudP1HpText: document.getElementById('hud-p1-hp-text'),
    hudP2HpText: document.getElementById('hud-p2-hp-text'),
    hudP1HpFill: document.getElementById('hud-p1-hp-fill'),
    hudP2HpFill: document.getElementById('hud-p2-hp-fill'),
    hudP1HpLag: document.getElementById('hud-p1-hp-lag'),
    hudP2HpLag: document.getElementById('hud-p2-hp-lag'),
    hudP1Pips: document.getElementById('hud-p1-pips'),
    hudP2Pips: document.getElementById('hud-p2-pips'),
    hudP1Cards: document.getElementById('hud-p1-cards'),
    hudP2Cards: document.getElementById('hud-p2-cards'),
    hudRoundLabel: document.getElementById('hud-round-label'),
    hudArenaName: document.getElementById('hud-arena-name'),
    hudPing: document.getElementById('hud-ping'),
    btnMuteHud: document.getElementById('btn-mute-hud'),
    btnMuteTitle: document.getElementById('btn-mute-title'),
    btnPause: document.getElementById('btn-pause'),
    titleScreen: document.getElementById('title-screen'),
    btnPlay: document.getElementById('btn-play'),
    btnOpenOnline: document.getElementById('btn-open-online'),
    onlineScreen: document.getElementById('online-screen'),
    onlinePingBadge: document.getElementById('online-ping-badge'),
    onlineEntry: document.getElementById('online-entry'),
    onlineLobby: document.getElementById('online-lobby'),
    btnHostCreate: document.getElementById('btn-host-create'),
    hostCodeWrap: document.getElementById('host-code-wrap'),
    hostRoomCode: document.getElementById('host-room-code'),
    btnCopyCode: document.getElementById('btn-copy-code'),
    btnCopyLink: document.getElementById('btn-copy-link'),
    inputRoomCode: document.getElementById('input-room-code'),
    btnJoinRoom: document.getElementById('btn-join-room'),
    lobbyP1Icon: document.getElementById('lobby-p1-icon'),
    lobbyP2Icon: document.getElementById('lobby-p2-icon'),
    lobbyP1Name: document.getElementById('lobby-p1-name'),
    lobbyP2Name: document.getElementById('lobby-p2-name'),
    lobbyCharStrip: document.getElementById('lobby-char-strip'),
    lobbyHostOpts: document.getElementById('lobby-host-opts'),
    btnOnlineStart: document.getElementById('btn-online-start'),
    onlineStatus: document.getElementById('online-status'),
    btnOnlineBack: document.getElementById('btn-online-back'),
    touchControls: document.getElementById('touch-controls'),
    diffGroup: document.getElementById('diff-group'),
    rosterP1: document.getElementById('roster-p1'),
    rosterP2: document.getElementById('roster-p2'),
    rosterP2Label: document.getElementById('roster-p2-label'),
    traitP1: document.getElementById('trait-p1'),
    traitP2: document.getElementById('trait-p2'),
    controlsHint: document.getElementById('controls-hint'),
    draftScreen: document.getElementById('draft-screen'),
    draftHeader: document.getElementById('draft-header'),
    draftCharIcon: document.getElementById('draft-char-icon'),
    draftSubtitle: document.getElementById('draft-subtitle'),
    draftTitle: document.getElementById('draft-title'),
    draftCards: document.getElementById('draft-cards'),
    draftHint: document.getElementById('draft-hint'),
    btnBotContinue: document.getElementById('btn-bot-continue'),
    pauseScreen: document.getElementById('pause-screen'),
    pauseControls: document.getElementById('pause-controls'),
    btnResume: document.getElementById('btn-resume'),
    btnRestart: document.getElementById('btn-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    victoryScreen: document.getElementById('victory-screen'),
    victoryCrownIcon: document.getElementById('victory-crown-icon'),
    victoryCharIcon: document.getElementById('victory-char-icon'),
    victoryTitle: document.getElementById('victory-title'),
    victoryScore: document.getElementById('victory-score'),
    vdeckP1Label: document.getElementById('vdeck-p1-label'),
    vdeckP2Label: document.getElementById('vdeck-p2-label'),
    vdeckP1Cards: document.getElementById('vdeck-p1-cards'),
    vdeckP2Cards: document.getElementById('vdeck-p2-cards'),
    btnRematch: document.getElementById('btn-rematch'),
    btnChangeChars: document.getElementById('btn-change-chars'),
    btnVictoryMenu: document.getElementById('btn-victory-menu'),
  };

  let mode = '1p';
  let difficulty = 'medium';
  let roundsToWin = 5;
  const selectedChars = ['bee', 'bumblebee'];
  let botDraftTimer = null;
  let lastHudCardSig = ['', ''];
  let lastHudScoreSig = '';

  function renderPortrait(canvas, charId, teamIdx) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const charDef = MR.CHAR_BY_ID[charId] || MR.CHAR_BY_ID.bee;
    MR.Art.drawInsect(ctx, {
      charDef,
      team: MR.TEAMS[teamIdx],
      x: Math.round(canvas.width * 0.5),
      y: Math.round(canvas.height * 0.58),
      aimAngle: 0,
      facing: 1,
      time: 0.4,
      wingPhase: 0.4,
      isPortrait: true,
      drawWeapon: false,
      alive: true,
      pixelZoom: 1,
    });
  }

  function makeMiniCardBadge(cardId) {
    const card = MR.CARD_BY_ID[cardId];
    const div = document.createElement('div');
    div.className = `card-badge-mini ${card ? card.rarity : 'common'}`;
    if (card) {
      div.title = `${card.name} (${card.stats.map((s) => s.text).join(', ')})`;
      const c = document.createElement('canvas');
      c.width = 18;
      c.height = 18;
      c.style.width = '20px';
      c.style.height = '20px';
      MR.Art.drawCardIcon(c.getContext('2d'), card.icon, 18);
      div.appendChild(c);
    }
    return div;
  }

  function buildRoster(container, teamIdx) {
    container.innerHTML = '';
    for (const ch of MR.CHARACTERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `char-btn ${teamIdx === 0 ? 'p1' : 'p2'}${selectedChars[teamIdx] === ch.id ? ' selected' : ''}`;
      btn.dataset.char = ch.id;
      const cv = document.createElement('canvas');
      cv.width = 34;
      cv.height = 28;
      renderPortrait(cv, ch.id, teamIdx);
      const label = document.createElement('span');
      label.textContent = ch.name;
      btn.appendChild(cv);
      btn.appendChild(label);
      btn.addEventListener('click', () => {
        MR.audio.unlock();
        MR.audio.uiHover();
        selectedChars[teamIdx] = ch.id;
        engine.selectedChars[teamIdx] = ch.id;
        if (engine.state === 'attract') engine.startAttract();
        refreshRosters();
      });
      container.appendChild(btn);
    }
  }

  function refreshRosters() {
    for (const [idx, cont] of [[0, els.rosterP1], [1, els.rosterP2]]) {
      const btns = cont.querySelectorAll('.char-btn');
      btns.forEach((b) => {
        b.classList.toggle('selected', b.dataset.char === selectedChars[idx]);
      });
    }
    const c1 = MR.CHAR_BY_ID[selectedChars[0]];
    const c2 = MR.CHAR_BY_ID[selectedChars[1]];
    els.traitP1.textContent = `${c1.title}: ${c1.traits.join(' · ')}`;
    els.traitP2.textContent = `${c2.title}: ${c2.traits.join(' · ')}`;
    els.rosterP2Label.textContent = mode === '1p' ? 'Соперник (ИИ)' : 'Игрок 2';
  }

  function refreshControlsText() {
    if (mode === '1p') {
      els.controlsHint.innerHTML =
        '<span><kbd>WASD</kbd> движение</span>' +
        '<span><kbd>Пробел</kbd> прыжок / взмах</span>' +
        '<span><kbd>Мышь</kbd> прицел</span>' +
        '<span><kbd>ЛКМ</kbd> выстрел</span>' +
        '<span><kbd>ПКМ</kbd>/<kbd>Shift</kbd> блок-пари</span>' +
        '<span><kbd>R</kbd> перезарядка</span>';
      els.pauseControls.innerHTML =
        '<div><strong>Движение:</strong> A / D или ← / → &nbsp;•&nbsp; <strong>Прыжок/полёт:</strong> W / Пробел / ↑</div>' +
        '<div><strong>Выстрел:</strong> ЛКМ (мышь) &nbsp;•&nbsp; <strong>Блок/Пари:</strong> ПКМ / Shift / E &nbsp;•&nbsp; <strong>Перезарядка:</strong> R</div>';
    } else {
      els.controlsHint.innerHTML =
        '<span><strong>И1:</strong> <kbd>WASD</kbd> · <kbd>F</kbd> выстрел · <kbd>G</kbd>/<kbd>LShift</kbd> блок · <kbd>R</kbd> перез.</span>' +
        '<span><strong>И2:</strong> <kbd>←↑↓→</kbd> · <kbd>K</kbd>/<kbd>Enter</kbd> выстрел · <kbd>L</kbd>/<kbd>RShift</kbd> блок · <kbd>O</kbd> перез.</span>';
      els.pauseControls.innerHTML =
        '<div><strong>Игрок 1:</strong> W/A/D движение, F выстрел, G или Left Shift блок, R перезарядка</div>' +
        '<div><strong>Игрок 2:</strong> Стрелки движение, K / Enter выстрел, L или Right Shift блок, O перезарядка</div>' +
        '<div><em>Прицел автоматически наводится на соперника с упреждением.</em></div>';
    }
  }

  // Crisp pixel mute & pause icons
  function updateMuteIcons() {
    const svg = MR.audio.muted
      ? '<svg width="18" height="18" viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#2b1d14" d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM7 4h1v1H7zM8 5h1v1H8zM9 4h1v1H9zM8 6h1v1H8zM7 7h1v1H7zM9 7h1v1H9z"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#2b1d14" d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM7 4h1v4H7zM9 3h1v6H9zM10 2h1v1h-1zM10 9h1v1h-1z"/></svg>';
    els.btnMuteHud.innerHTML = svg;
    els.btnMuteTitle.innerHTML = svg;
  }

  let onlineActive = false;
  let onlineSnapshotTimer = null;
  let guestInputTimer = null;
  let guestSeq = { su: 0, ss: 0, sb: 0, sr: 0 };
  let lastGuestInputSig = '';
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  let touchAimActive = false;

  function aimAtTouchOpponent() {
    const myIdx = onlineActive && MR.net.role === 'guest' ? 1 : 0;
    const me = engine.fighters[myIdx];
    const foe = engine.fighters[1 - myIdx];
    if (!me || !foe || !foe.alive) return;
    const screenX = (foe.x - engine.cam.x) * engine.cam.zoom + engine.viewW * 0.5;
    const screenY = (foe.y - engine.cam.y) * engine.cam.zoom + engine.viewH * 0.5;
    engine.setMouseScreen(screenX, screenY);
  }

  function showOnly(section) {
    els.titleScreen.classList.toggle('hidden', section !== 'title');
    els.onlineScreen.classList.toggle('hidden', section !== 'online');
    els.draftScreen.classList.toggle('hidden', section !== 'draft');
    els.pauseScreen.classList.toggle('hidden', section !== 'pause');
    els.victoryScreen.classList.toggle('hidden', section !== 'victory');
    els.hud.classList.toggle('hidden', section === 'title' || section === 'online');
    if (els.touchControls) {
      els.touchControls.classList.toggle('hidden', !(isTouchDevice && section === 'hud'));
    }
  }

  const engine = new MR.GameEngine(els.canvas, {
    onStateChange(state) {
      if (state === 'countdown' || state === 'playing') {
        showOnly('hud');
      } else if (state === 'paused') {
        showOnly('pause');
      }
      els.canvas.classList.toggle('hide-cursor', (mode === '1p' || onlineActive) && state === 'playing' && !isTouchDevice);
    },
    onHudUpdate(data) {
      if (data.state === 'attract') return;
      els.hudRoundLabel.textContent = `РАУНД ${data.roundNumber}`;
      els.hudArenaName.textContent = data.arenaName;

      const f1 = data.fighters[0];
      const f2 = data.fighters[1];
      if (f1 && f2) {
        els.hudP1Name.textContent = f1.name;
        els.hudP2Name.textContent = f2.isBot ? `${f2.name} (ИИ)` : f2.name;
        els.hudP1HpText.textContent = `${f1.hp}/${f1.maxHp}`;
        els.hudP2HpText.textContent = `${f2.hp}/${f2.maxHp}`;
        const p1Pct = `${Math.max(0, Math.min(100, (f1.hp / f1.maxHp) * 100))}%`;
        const p2Pct = `${Math.max(0, Math.min(100, (f2.hp / f2.maxHp) * 100))}%`;
        els.hudP1HpFill.style.width = p1Pct;
        els.hudP2HpFill.style.width = p2Pct;
        els.hudP1HpLag.style.width = p1Pct;
        els.hudP2HpLag.style.width = p2Pct;
      }

      const scoreSig = `${data.scores[0]}:${data.scores[1]}:${data.roundsToWin}`;
      if (scoreSig !== lastHudScoreSig) {
        lastHudScoreSig = scoreSig;
        for (const [idx, cont, cls] of [[0, els.hudP1Pips, 'p1'], [1, els.hudP2Pips, 'p2']]) {
          cont.innerHTML = '';
          for (let i = 0; i < data.roundsToWin; i++) {
            const pip = document.createElement('div');
            pip.className = `round-pip ${cls}${i < data.scores[idx] ? ' won' : ''}`;
            cont.appendChild(pip);
          }
        }
      }

      for (const [idx, cont] of [[0, els.hudP1Cards], [1, els.hudP2Cards]]) {
        const sig = data.cards[idx].join(',');
        if (sig !== lastHudCardSig[idx]) {
          lastHudCardSig[idx] = sig;
          cont.innerHTML = '';
          for (const cid of data.cards[idx]) {
            cont.appendChild(makeMiniCardBadge(cid));
          }
        }
      }
    },
    onDraftStart(info) {
      if (botDraftTimer) {
        clearTimeout(botDraftTimer);
        botDraftTimer = null;
      }
      showOnly('draft');
      els.canvas.classList.remove('hide-cursor');
      const teamCls = info.team === 0 ? 'p1' : 'p2';
      els.draftHeader.className = `draft-header ${teamCls}`;
      renderPortrait(els.draftCharIcon, info.charDef.id, info.team, 52);

      if (info.isBot) {
        els.draftSubtitle.textContent = 'СОПЕРНИК ПОЛУЧАЕТ УСИЛЕНИЕ';
        els.draftTitle.textContent = `${info.charDef.name} (ИИ) выбирает карту`;
        els.draftHint.textContent = 'Скоро начнётся следующий раунд…';
        els.btnBotContinue.classList.remove('hidden');
      } else if (onlineActive) {
        const myTeam = MR.net.role === 'guest' ? 1 : 0;
        const isMyPick = info.team === myTeam;
        if (MR.net.role === 'host') {
          MR.net.send({ type: 'draft', team: info.team, charId: info.charDef.id, choiceIds: info.choices.map((c) => c.id) });
        }
        els.draftSubtitle.textContent = isMyPick ? 'ВЫ ВЫБИРАЕТЕ УСИЛЕНИЕ' : 'СОПЕРНИК ВЫБИРАЕТ КАРТУ';
        els.draftTitle.textContent = isMyPick ? `${info.charDef.name}, выберите карту` : `${info.charDef.name} думает…`;
        els.draftHint.textContent = isMyPick ? 'Нажмите на карту или клавиши 1–4' : 'Ожидание выбора соперника…';
        els.btnBotContinue.classList.add('hidden');
        info.remoteWait = !isMyPick;
      } else {
        els.draftSubtitle.textContent = 'ПРОИГРАВШИЙ ВЫБИРАЕТ КАРТУ';
        els.draftTitle.textContent = `${MR.TEAMS[info.team].name} (${info.charDef.name}) выбирает карту`;
        els.draftHint.textContent = isTouchDevice ? 'Нажмите на карту' : 'Нажмите на карту или клавиши 1–4';
        els.btnBotContinue.classList.add('hidden');
      }

      els.draftCards.innerHTML = '';
      info.choices.forEach((card, idx) => {
        const rar = MR.RARITIES[card.rarity] || MR.RARITIES.common;
        const el = document.createElement('button');
        el.type = 'button';
        const locked = info.isBot || info.remoteWait;
        el.className = `upgrade-card ${card.rarity}${locked ? ' disabled' : ''}`;
        if (info.isBot) {
          if (card.id === info.botPickedId) el.classList.add('bot-picked');
          else el.classList.add('dimmed');
        }

        const keyBadge = document.createElement('div');
        keyBadge.className = 'card-hotkey';
        keyBadge.textContent = String(idx + 1);
        el.appendChild(keyBadge);

        if (info.isBot && card.id === info.botPickedId) {
          const stamp = document.createElement('div');
          stamp.className = 'bot-stamp';
          stamp.textContent = 'ВЗЯЛ ИИ';
          el.appendChild(stamp);
        }

        const rarBadge = document.createElement('div');
        rarBadge.className = 'card-rarity';
        rarBadge.style.background = rar.badgeBg;
        rarBadge.style.color = rar.badgeText;
        rarBadge.textContent = rar.label;
        el.appendChild(rarBadge);

        const artBox = document.createElement('div');
        artBox.className = 'card-art-box';
        const artCanvas = document.createElement('canvas');
        artCanvas.width = 20;
        artCanvas.height = 20;
        MR.Art.drawCardIcon(artCanvas.getContext('2d'), card.icon, 20);
        artBox.appendChild(artCanvas);
        el.appendChild(artBox);

        const title = document.createElement('div');
        title.className = 'card-title';
        title.textContent = card.name;
        el.appendChild(title);

        const statsBox = document.createElement('div');
        statsBox.className = 'card-stats';
        for (const st of card.stats) {
          const s = document.createElement('div');
          s.className = `card-stat ${st.kind}`;
          s.textContent = st.text;
          statsBox.appendChild(s);
        }
        el.appendChild(statsBox);

        if (!info.isBot && !info.remoteWait) {
          el.addEventListener('mouseenter', () => MR.audio.uiHover());
          el.addEventListener('click', () => {
            MR.audio.unlock();
            if (onlineActive && MR.net.role === 'guest') {
              MR.net.send({ type: 'draftPick', cardId: card.id });
            } else {
              engine.chooseDraftCard(card.id);
            }
          });
        }
        els.draftCards.appendChild(el);
      });

      if (info.isBot) {
        botDraftTimer = setTimeout(() => {
          botDraftTimer = null;
          if (engine.state === 'draft') engine.confirmBotDraft();
        }, 2100);
      }
    },
    onMatchEnd(info) {
      if (onlineActive && MR.net.role === 'host') {
        MR.net.send({
          type: 'matchEnd',
          winner: info.winner,
          scores: info.scores,
          cards: info.cards,
          charIds: info.chars.map((c) => c.id),
        });
      }
      els.canvas.classList.remove('hide-cursor');
      showOnly('victory');
      const winChar = info.chars[info.winner];
      if (els.victoryCrownIcon) {
        const cr = els.victoryCrownIcon.getContext('2d');
        cr.clearRect(0, 0, els.victoryCrownIcon.width, els.victoryCrownIcon.height);
        MR.Art.drawCrown(cr, 9, 6, 2);
      }
      renderPortrait(els.victoryCharIcon, winChar.id, info.winner);
      const who = info.isBot[info.winner] ? `${winChar.name} (ИИ)` : winChar.name;
      els.victoryTitle.textContent = `${who} побеждает!`;
      els.victoryScore.textContent = `${info.scores[0]} : ${info.scores[1]}`;
      els.vdeckP1Label.textContent = `И1 • ${info.chars[0].name}`;
      els.vdeckP2Label.textContent = info.isBot[1] ? `ИИ • ${info.chars[1].name}` : `И2 • ${info.chars[1].name}`;

      for (const [idx, cont] of [[0, els.vdeckP1Cards], [1, els.vdeckP2Cards]]) {
        cont.innerHTML = '';
        if (info.cards[idx].length === 0) {
          const none = document.createElement('span');
          none.style.fontSize = '12px';
          none.style.color = '#78716c';
          none.textContent = 'Без карт';
          cont.appendChild(none);
        } else {
          for (const cid of info.cards[idx]) cont.appendChild(makeMiniCardBadge(cid));
        }
      }
    },
  });

  function beginMatch() {
    MR.audio.unlock();
    MR.audio.uiSelect();
    lastHudCardSig = ['', ''];
    lastHudScoreSig = '';
    if (onlineActive) {
      if (MR.net.role === 'host') {
        mode = 'online';
        renderPortrait(els.hudP1Icon, selectedChars[0], 0);
        renderPortrait(els.hudP2Icon, selectedChars[1], 1);
        engine.setOnlineRole('host', (evt) => MR.net.send({ type: evt.type || 'fx', evt }));
        engine.startMatch({ mode: 'online', difficulty, roundsToWin, selectedChars });
        showOnly('hud');
      }
      return;
    }
    engine.setOnlineRole(null, null);
    renderPortrait(els.hudP1Icon, selectedChars[0], 0);
    renderPortrait(els.hudP2Icon, selectedChars[1], 1);
    engine.startMatch({ mode, difficulty, roundsToWin, selectedChars });
    showOnly('hud');
  }

  function stopOnlineLoops() {
    if (onlineSnapshotTimer) {
      clearTimeout(onlineSnapshotTimer);
      onlineSnapshotTimer = null;
    }
    if (guestInputTimer) {
      clearTimeout(guestInputTimer);
      guestInputTimer = null;
    }
  }

  function buildGuestPacket() {
    const me = engine.fighters[1];
    const aimAngle = me && engine.mouseWorld.active ? Number(Math.atan2(engine.mouseWorld.y - me.y, engine.mouseWorld.x - me.x).toFixed(2)) : 0;
    const l = keys.has('KeyA') || keys.has('ArrowLeft') || touchHeld.left ? 1 : 0;
    const r = keys.has('KeyD') || keys.has('ArrowRight') || touchHeld.right ? 1 : 0;
    const u = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space') || touchHeld.up ? 1 : 0;
    const d = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
    const s = mouseDownLeft || touchHeld.shoot ? 1 : 0;
    // Mirror locally into engine.inputs[1] for instant client-side feel
    engine.inputs[1].left = !!l;
    engine.inputs[1].right = !!r;
    engine.inputs[1].up = !!u;
    engine.inputs[1].down = !!d;
    return {
      l, r, u, d, s, a: aimAngle,
      su: guestSeq.su, ss: guestSeq.ss, sb: guestSeq.sb, sr: guestSeq.sr,
    };
  }

  function startOnlineLoops() {
    stopOnlineLoops();
    guestSeq = { su: 0, ss: 0, sb: 0, sr: 0 };
    lastGuestInputSig = '';
    if (MR.net.role === 'host') {
      const tick = () => {
        if (!onlineActive || MR.net.role !== 'host') return;
        if (MR.net.connected && (engine.state === 'playing' || engine.state === 'countdown' || engine.state === 'round_end')) {
          MR.net.send({ type: 'snap', snap: engine.exportSnapshot() });
        }
        // Ultra-fast 30 Hz over direct WebRTC P2P; gentle 15 Hz on Firebase fallback!
        onlineSnapshotTimer = setTimeout(tick, MR.net.transport === 'webrtc' ? 33 : 66);
      };
      onlineSnapshotTimer = setTimeout(tick, 33);
    } else if (MR.net.role === 'guest') {
      const tick = () => {
        if (!onlineActive || MR.net.role !== 'guest') return;
        if (MR.net.connected && (engine.state === 'playing' || engine.state === 'countdown')) {
          const pkt = buildGuestPacket();
          const sig = `${pkt.l}${pkt.r}${pkt.u}${pkt.d}${pkt.s}|${Math.round(pkt.a * 14)}|${pkt.su},${pkt.ss},${pkt.sb},${pkt.sr}`;
          if (sig !== lastGuestInputSig) {
            lastGuestInputSig = sig;
            MR.net.send({ type: 'input', inp: pkt });
          }
        }
        guestInputTimer = setTimeout(tick, MR.net.transport === 'webrtc' ? 28 : 60);
      };
      guestInputTimer = setTimeout(tick, 28);
    }
  }

  function flushGuestEdge(key) {
    const map = { upPressed: 'su', shootPressed: 'ss', blockPressed: 'sb', reloadPressed: 'sr' };
    const sk = map[key];
    if (sk) guestSeq[sk] += 1;
    if (onlineActive && MR.net.role === 'guest' && MR.net.connected) {
      const pkt = buildGuestPacket();
      lastGuestInputSig = `${pkt.l}${pkt.r}${pkt.u}${pkt.d}${pkt.s}|${Math.round(pkt.a * 14)}|${pkt.su},${pkt.ss},${pkt.sb},${pkt.sr}`;
      MR.net.send({ type: 'input', inp: pkt });
    }
  }

  function refreshLobbyView() {
    const myIdx = MR.net.role === 'guest' ? 1 : 0;
    renderPortrait(els.lobbyP1Icon, selectedChars[0], 0);
    renderPortrait(els.lobbyP2Icon, selectedChars[1], 1);
    els.lobbyP1Name.textContent = MR.CHAR_BY_ID[selectedChars[0]].name;
    els.lobbyP2Name.textContent = MR.CHAR_BY_ID[selectedChars[1]].name;
    els.lobbyHostOpts.classList.toggle('hidden', MR.net.role !== 'host');
    els.btnOnlineStart.classList.toggle('hidden', MR.net.role !== 'host');
    els.lobbyCharStrip.innerHTML = '';
    for (const ch of MR.CHARACTERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `char-btn ${myIdx === 0 ? 'p1' : 'p2'}${selectedChars[myIdx] === ch.id ? ' selected' : ''}`;
      const cv = document.createElement('canvas');
      cv.width = 34;
      cv.height = 28;
      renderPortrait(cv, ch.id, myIdx);
      const lb = document.createElement('span');
      lb.textContent = ch.name;
      btn.appendChild(cv);
      btn.appendChild(lb);
      btn.addEventListener('click', () => {
        MR.audio.unlock();
        MR.audio.uiHover();
        selectedChars[myIdx] = ch.id;
        MR.net.send({ type: 'char', charId: ch.id });
        refreshLobbyView();
      });
      els.lobbyCharStrip.appendChild(btn);
    }
  }

  function bindNetwork() {
    MR.net.on('status', (txt) => {
      els.onlineStatus.textContent = txt;
    });
    MR.net.on('error', (err) => {
      els.onlineStatus.textContent = err;
    });
    MR.net.on('roomReady', ({ code }) => {
      els.hostCodeWrap.classList.remove('hidden');
      els.hostRoomCode.textContent = code;
    });
    MR.net.on('transport', (tr) => {
      const tag = tr === 'webrtc' ? 'P2P' : 'FB';
      const txt = MR.net.pingMs ? `${tag} · ${MR.net.pingMs} мс` : tag;
      els.onlinePingBadge.classList.remove('hidden');
      els.onlinePingBadge.textContent = txt;
      els.hudPing.classList.remove('hidden');
      els.hudPing.textContent = txt;
    });
    MR.net.on('ping', (info) => {
      const ms = typeof info === 'object' ? info.ms : info;
      const tr = typeof info === 'object' ? info.transport : MR.net.transport;
      const label = `${tr === 'webrtc' ? 'P2P' : 'FB'} · ${ms} мс`;
      els.onlinePingBadge.classList.remove('hidden');
      els.onlinePingBadge.textContent = label;
      els.hudPing.classList.remove('hidden');
      els.hudPing.textContent = label;
    });
    MR.net.on('connected', () => {
      onlineActive = true;
      MR.audio.uiSelect();
      els.onlineEntry.classList.add('hidden');
      els.onlineLobby.classList.remove('hidden');
      refreshLobbyView();
      startOnlineLoops();
    });
    MR.net.on('disconnected', (msg) => {
      stopOnlineLoops();
      onlineActive = false;
      engine.setOnlineRole(null, null);
      els.hudPing.classList.add('hidden');
      els.onlinePingBadge.classList.add('hidden');
      els.onlineEntry.classList.remove('hidden');
      els.onlineLobby.classList.add('hidden');
      els.hostCodeWrap.classList.add('hidden');
      els.onlineStatus.textContent = msg || 'Соединение потеряно.';
      showOnly('online');
    });
    MR.net.on('message', (msg) => {
      if (msg.type === 'hello') {
        if (MR.net.role === 'host') {
          if (msg.charId) selectedChars[1] = msg.charId;
          MR.net.send({ type: 'hello', charId: selectedChars[0], roundsToWin });
        } else {
          if (msg.charId) selectedChars[0] = msg.charId;
          if (msg.roundsToWin) roundsToWin = msg.roundsToWin;
        }
        refreshLobbyView();
      } else if (msg.type === 'char') {
        const oppIdx = MR.net.role === 'host' ? 1 : 0;
        if (MR.CHAR_BY_ID[msg.charId]) {
          selectedChars[oppIdx] = msg.charId;
          refreshLobbyView();
        }
      } else if (msg.type === 'input' && MR.net.role === 'host') {
        engine.applyRemoteInput(msg.inp || {});
      } else if (msg.type === 'snap' && MR.net.role === 'guest') {
        engine.importSnapshot(msg.snap);
      } else if (msg.type === 'fx' && MR.net.role === 'guest') {
        engine.triggerNetFx(msg.evt);
      } else if (msg.type === 'roundStart' && MR.net.role === 'guest') {
        const ev = msg.evt;
        lastHudCardSig = ['', ''];
        lastHudScoreSig = '';
        if (ev.selectedChars) {
          selectedChars[0] = ev.selectedChars[0];
          selectedChars[1] = ev.selectedChars[1];
        }
        mode = 'online';
        engine.setOnlineRole('guest', null);
        engine.selectedChars = [...selectedChars];
        engine.cards = ev.cards || [[], []];
        engine.scores = ev.scores || [0, 0];
        engine.roundNumber = ev.roundNumber || 1;
        engine.roundsToWin = ev.roundsToWin || roundsToWin;
        engine.arenaIndex = ev.arenaIndex || 0;
        engine._loadArena(MR.ARENAS[engine.arenaIndex] || MR.ARENAS[0]);
        engine._clearRoundEntities();
        engine.fighters = [
          engine._makeFighter(0, selectedChars[0], false),
          engine._makeFighter(1, selectedChars[1], false),
        ];
        engine.state = 'countdown';
        engine.stateTimer = 1.15;
        renderPortrait(els.hudP1Icon, selectedChars[0], 0);
        renderPortrait(els.hudP2Icon, selectedChars[1], 1);
        showOnly('hud');
      } else if (msg.type === 'draft' && MR.net.role === 'guest') {
        engine.state = 'draft';
        engine.draftingTeam = msg.team;
        engine.draftChoices = msg.choiceIds.map((id) => MR.CARD_BY_ID[id]).filter(Boolean);
        engine.callbacks.onDraftStart({
          team: msg.team,
          charDef: MR.CHAR_BY_ID[msg.charId] || MR.CHAR_BY_ID.bee,
          choices: engine.draftChoices,
          isBot: false,
          botPickedId: null,
        });
      } else if (msg.type === 'draftPick' && MR.net.role === 'host') {
        engine.chooseDraftCard(msg.cardId);
      } else if (msg.type === 'matchEnd' && MR.net.role === 'guest') {
        engine.state = 'match_end';
        engine.callbacks.onMatchEnd({
          winner: msg.winner,
          scores: msg.scores,
          cards: msg.cards,
          chars: msg.charIds.map((id) => MR.CHAR_BY_ID[id] || MR.CHAR_BY_ID.bee),
          isBot: [false, false],
        });
      }
    });
  }
  bindNetwork();

  // UI listeners
  els.btnPlay.addEventListener('click', () => {
    onlineActive = false;
    engine.setOnlineRole(null, null);
    if (mode === 'online') mode = '1p';
    beginMatch();
  });
  els.btnOpenOnline.addEventListener('click', () => {
    MR.audio.unlock();
    MR.audio.uiSelect();
    els.onlineEntry.classList.remove('hidden');
    els.onlineLobby.classList.add('hidden');
    els.hostCodeWrap.classList.add('hidden');
    els.onlineStatus.textContent = MR.net.isConfigured()
      ? 'Выберите «Создать» или введите код друга'
      : 'Нужен Firebase: вставьте firebaseConfig в src/firebase-config.js';
    showOnly('online');
  });
  els.btnHostCreate.addEventListener('click', () => {
    MR.audio.unlock();
    MR.audio.uiSelect();
    MR.net.createRoom(selectedChars[0], roundsToWin);
  });
  els.btnJoinRoom.addEventListener('click', () => {
    MR.audio.unlock();
    MR.audio.uiSelect();
    MR.net.joinRoom(els.inputRoomCode.value, selectedChars[1]);
  });
  els.inputRoomCode.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') els.btnJoinRoom.click();
  });
  els.btnCopyCode.addEventListener('click', () => {
    const code = els.hostRoomCode.textContent.trim();
    if (navigator.clipboard && code) navigator.clipboard.writeText(code).catch(() => {});
    els.onlineStatus.textContent = `Код ${code} скопирован! Отправьте другу.`;
  });
  els.btnCopyLink.addEventListener('click', () => {
    const code = els.hostRoomCode.textContent.trim();
    if (!code) return;
    if (location.protocol === 'file:') {
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      els.onlineStatus.textContent = `Код ${code} скопирован! (Для ссылок ?room= разместите папку на GitHub Pages / Netlify)`;
      return;
    }
    const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}`;
    if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    els.onlineStatus.textContent = `Ссылка-приглашение скопирована!`;
  });
  els.btnOnlineStart.addEventListener('click', beginMatch);
  els.btnOnlineBack.addEventListener('click', () => {
    stopOnlineLoops();
    MR.net.destroy();
    onlineActive = false;
    engine.setOnlineRole(null, null);
    els.hudPing.classList.add('hidden');
    els.onlinePingBadge.classList.add('hidden');
    if (mode === 'online') mode = '1p';
    engine.startAttract();
    showOnly('title');
  });
  document.querySelectorAll('[data-orounds]').forEach((btn) => {
    btn.addEventListener('click', () => {
      MR.audio.uiHover();
      roundsToWin = Number(btn.dataset.orounds);
      document.querySelectorAll('[data-orounds]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  els.btnRematch.addEventListener('click', () => {
    if (onlineActive && MR.net.role !== 'host') {
      els.victoryTitle.textContent = 'Ждём реванш от хоста…';
      return;
    }
    beginMatch();
  });
  els.btnRestart.addEventListener('click', () => {
    if (onlineActive && MR.net.role !== 'host') return;
    beginMatch();
  });

  const goToMenu = () => {
    MR.audio.unlock();
    MR.audio.uiSelect();
    if (botDraftTimer) {
      clearTimeout(botDraftTimer);
      botDraftTimer = null;
    }
    stopOnlineLoops();
    if (onlineActive) {
      MR.net.destroy();
      onlineActive = false;
      engine.setOnlineRole(null, null);
      els.hudPing.classList.add('hidden');
    }
    if (mode === 'online') mode = '1p';
    engine.startAttract();
    showOnly('title');
    els.canvas.classList.remove('hide-cursor');
  };
  els.btnPauseMenu.addEventListener('click', goToMenu);
  els.btnVictoryMenu.addEventListener('click', goToMenu);
  els.btnChangeChars.addEventListener('click', goToMenu);

  els.btnPause.addEventListener('click', () => {
    MR.audio.unlock();
    engine.togglePause();
  });
  els.btnResume.addEventListener('click', () => {
    MR.audio.unlock();
    engine.togglePause();
  });
  els.btnBotContinue.addEventListener('click', () => {
    if (botDraftTimer) {
      clearTimeout(botDraftTimer);
      botDraftTimer = null;
    }
    MR.audio.uiSelect();
    engine.confirmBotDraft();
  });

  const handleMute = () => {
    MR.audio.toggleMute();
    updateMuteIcons();
  };
  els.btnMuteHud.addEventListener('click', handleMute);
  els.btnMuteTitle.addEventListener('click', handleMute);

  // Pill toggles
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      MR.audio.unlock();
      MR.audio.uiHover();
      mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      els.diffGroup.classList.toggle('hidden', mode !== '1p');
      refreshRosters();
      refreshControlsText();
    });
  });

  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      MR.audio.unlock();
      MR.audio.uiHover();
      difficulty = btn.dataset.diff;
      document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.querySelectorAll('[data-rounds]').forEach((btn) => {
    btn.addEventListener('click', () => {
      MR.audio.unlock();
      MR.audio.uiHover();
      roundsToWin = Number(btn.dataset.rounds);
      document.querySelectorAll('[data-rounds]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // Keyboard, Touch & Mouse input
  const keys = new Set();
  const touchHeld = { left: false, right: false, up: false, shoot: false };
  let mouseDownLeft = false;

  if (els.touchControls) {
    els.touchControls.querySelectorAll('[data-touch]').forEach((btn) => {
      const action = btn.dataset.touch;
      const down = (e) => {
        e.preventDefault();
        MR.audio.unlock();
        if (action === 'left' || action === 'right' || action === 'up' || action === 'shoot') {
          touchHeld[action] = true;
          if (action === 'up') {
            if (onlineActive && MR.net.role === 'guest') flushGuestEdge('upPressed');
            else engine.inputs[0].upPressed = true;
          }
          if (action === 'shoot') {
            if (!touchAimActive) aimAtTouchOpponent();
            if (onlineActive && MR.net.role === 'guest') flushGuestEdge('shootPressed');
            else {
              engine.inputs[0].shoot = true;
              engine.inputs[0].shootPressed = true;
            }
          }
        } else if (action === 'block') {
          if (onlineActive && MR.net.role === 'guest') flushGuestEdge('blockPressed');
          else engine.inputs[0].blockPressed = true;
        } else if (action === 'reload') {
          if (onlineActive && MR.net.role === 'guest') flushGuestEdge('reloadPressed');
          else engine.inputs[0].reloadPressed = true;
        }
        syncKeyboardState();
      };
      const up = (e) => {
        e.preventDefault();
        if (action in touchHeld) touchHeld[action] = false;
        if (action === 'shoot') engine.inputs[0].shoot = false;
        syncKeyboardState();
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    });
  }

  function syncKeyboardState() {
    const i1 = engine.inputs[0];
    const i2 = engine.inputs[1];
    if (mode === '1p' || (onlineActive && MR.net.role === 'host')) {
      i1.left = keys.has('KeyA') || keys.has('ArrowLeft') || touchHeld.left;
      i1.right = keys.has('KeyD') || keys.has('ArrowRight') || touchHeld.right;
      i1.up = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space') || touchHeld.up;
      i1.down = keys.has('KeyS') || keys.has('ArrowDown');
    } else if (mode === '2p') {
      i1.left = keys.has('KeyA');
      i1.right = keys.has('KeyD');
      i1.up = keys.has('KeyW') || keys.has('Space');
      i1.down = keys.has('KeyS');
      i1.shoot = keys.has('KeyF') || keys.has('KeyQ');

      i2.left = keys.has('ArrowLeft');
      i2.right = keys.has('ArrowRight');
      i2.up = keys.has('ArrowUp');
      i2.down = keys.has('ArrowDown');
      i2.shoot = keys.has('KeyK') || keys.has('Enter') || keys.has('Period');
    }
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (engine.state !== 'attract') e.preventDefault();
    }
    MR.audio.unlock();

    const firstPress = !keys.has(e.code);
    keys.add(e.code);
    syncKeyboardState();

    if (firstPress && e.code === 'KeyM') {
      handleMute();
      return;
    }

    if (firstPress && (e.code === 'Escape' || e.code === 'KeyP')) {
      if (engine.state === 'playing' || engine.state === 'countdown' || engine.state === 'paused') {
        engine.togglePause();
        return;
      }
    }

    // Draft hotkeys 1-4
    if (firstPress && engine.state === 'draft' && !engine.fighters[engine.draftingTeam].isBot) {
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (idx >= 0 && engine.draftChoices[idx]) {
        if (onlineActive) {
          const myTeam = MR.net.role === 'guest' ? 1 : 0;
          if (engine.draftingTeam !== myTeam) return;
          if (MR.net.role === 'guest') MR.net.send({ type: 'draftPick', cardId: engine.draftChoices[idx].id });
          else engine.chooseDraftCard(engine.draftChoices[idx].id);
        } else {
          engine.chooseDraftCard(engine.draftChoices[idx].id);
        }
        return;
      }
    } else if (firstPress && engine.state === 'draft' && engine.fighters[engine.draftingTeam].isBot && (e.code === 'Space' || e.code === 'Enter')) {
      if (botDraftTimer) {
        clearTimeout(botDraftTimer);
        botDraftTimer = null;
      }
      engine.confirmBotDraft();
      return;
    }

    if (!firstPress) return;
    const i1 = engine.inputs[0];
    const i2 = engine.inputs[1];

    if (onlineActive && MR.net.role === 'guest') {
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') flushGuestEdge('upPressed');
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') flushGuestEdge('blockPressed');
      if (e.code === 'KeyR') flushGuestEdge('reloadPressed');
    } else if (mode === '1p' || (onlineActive && MR.net.role === 'host')) {
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') i1.upPressed = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') i1.blockPressed = true;
      if (e.code === 'KeyR') i1.reloadPressed = true;
    } else {
      if (e.code === 'KeyW' || e.code === 'Space') i1.upPressed = true;
      if (e.code === 'KeyF' || e.code === 'KeyQ') i1.shootPressed = true;
      if (e.code === 'KeyG' || e.code === 'ShiftLeft' || e.code === 'KeyE') i1.blockPressed = true;
      if (e.code === 'KeyR') i1.reloadPressed = true;

      if (e.code === 'ArrowUp') i2.upPressed = true;
      if (e.code === 'KeyK' || e.code === 'Enter' || e.code === 'Period') i2.shootPressed = true;
      if (e.code === 'KeyL' || e.code === 'ShiftRight' || e.code === 'Slash') i2.blockPressed = true;
      if (e.code === 'KeyO' || e.code === 'KeyI') i2.reloadPressed = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    syncKeyboardState();
  });

  window.addEventListener('blur', () => {
    keys.clear();
    engine.inputs[0].shoot = false;
    syncKeyboardState();
  });

  els.canvas.addEventListener('mousemove', (e) => {
    const rect = els.canvas.getBoundingClientRect();
    engine.setMouseScreen(e.clientX - rect.left, e.clientY - rect.top);
  });

  els.canvas.addEventListener('mousedown', (e) => {
    MR.audio.unlock();
    if ((mode !== '1p' && !onlineActive) || (engine.state !== 'playing' && engine.state !== 'countdown')) return;
    if (e.button === 0) {
      mouseDownLeft = true;
      if (onlineActive && MR.net.role === 'guest') flushGuestEdge('shootPressed');
      else {
        engine.inputs[0].shoot = true;
        engine.inputs[0].shootPressed = true;
      }
    } else if (e.button === 2) {
      if (onlineActive && MR.net.role === 'guest') flushGuestEdge('blockPressed');
      else engine.inputs[0].blockPressed = true;
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      mouseDownLeft = false;
      engine.inputs[0].shoot = false;
    }
  });

  els.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Smooth touch aiming directly on canvas for mobile/tablet players
  els.canvas.addEventListener('touchstart', (e) => {
    if (!e.touches.length) return;
    if ((mode !== '1p' && !onlineActive) || (engine.state !== 'playing' && engine.state !== 'countdown')) return;
    touchAimActive = true;
    const rect = els.canvas.getBoundingClientRect();
    engine.setMouseScreen(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
  }, { passive: true });
  els.canvas.addEventListener('touchmove', (e) => {
    if (!e.touches.length) return;
    if ((mode !== '1p' && !onlineActive) || (engine.state !== 'playing' && engine.state !== 'countdown')) return;
    const rect = els.canvas.getBoundingClientRect();
    engine.setMouseScreen(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
  }, { passive: true });
  els.canvas.addEventListener('touchend', () => {
    touchAimActive = false;
  }, { passive: true });

  window.addEventListener('resize', () => engine.resize());

  // Boot!
  buildRoster(els.rosterP1, 0);
  buildRoster(els.rosterP2, 1);
  refreshRosters();
  refreshControlsText();
  updateMuteIcons();
  engine.resize();
  engine.startLoop();

  // Auto-open invite room if friend opened ?room=CODE link!
  const urlRoom = new URLSearchParams(location.search).get('room');
  if (urlRoom) {
    els.inputRoomCode.value = MR.cleanRoomCode(urlRoom);
    showOnly('online');
    els.onlineStatus.textContent = `Найден код приглашения: ${els.inputRoomCode.value}. Нажмите «Войти»!`;
  }
})(window);
