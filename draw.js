let socket = null;
let isDemoMode = false;
let roomState = null;
let myId = null;
let fireworksLoopId = null;
let demoTimer = null;

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
}

function showToast(msg, isInfo = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast' + (isInfo ? ' info' : '');
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add('hidden'), 3400);
}

function setConnectionStatus(online, label) {
  const pill = document.getElementById('server-status');
  const helper = document.getElementById('offline-helper');
  if (online) {
    pill.className = 'status-pill online';
    pill.textContent = label || '🟢 Сервер подключён';
    helper.classList.add('hidden');
  } else {
    pill.className = 'status-pill offline';
    pill.textContent = label || '🟡 Сервер не подключён';
    helper.classList.remove('hidden');
  }
}

// Автоподстановка кода комнаты из URL (?room=XXXXX)
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('room')) {
  document.getElementById('room-code-input').value = urlParams.get('room').toUpperCase().slice(0, 5);
}

// Безопасная инициализация Socket.IO
function initSocketConnection() {
  if (typeof window.io !== 'function') {
    setConnectionStatus(false, '🟡 Локальный режим (Socket.IO не загружен)');
    return;
  }

  try {
    socket = window.io({ reconnectionAttempts: 3, timeout: 3000 });

    socket.on('connect', () => {
      myId = socket.id;
      isDemoMode = false;
      setConnectionStatus(true, '🟢 Сервер онлайн');
    });

    socket.on('connect_error', () => {
      setConnectionStatus(false, '🟡 Нет связи с сервером игры');
    });

    socket.on('disconnect', () => {
      if (!isDemoMode) {
        setConnectionStatus(false, '🟡 Соединение прервано');
      }
    });

    socket.on('draw:error', msg => showToast(msg, false));
    socket.on('draw:room_state', handleRoomState);
    socket.on('draw:your_word', handleYourWord);
    socket.on('draw:timer_tick', handleTimerTick);
    socket.on('draw:force_submit', sendDrawingToServer);
    socket.on('draw:guess_stage', handleGuessStage);
    socket.on('draw:guess_author_secret', ({ word }) => {
      document.getElementById('word-mask').textContent = `Ваше слово: ${word}`;
    });
    socket.on('draw:chat_message', appendChatMessage);
    socket.on('draw:word_revealed', handleWordRevealed);
    socket.on('draw:game_finished', handleGameFinished);
  } catch (err) {
    setConnectionStatus(false, '🟡 Ошибка подключения');
  }
}

initSocketConnection();

// --- Локальный демо-режим для проверки на ПК без запущенного Node.js ---
function startDemoMode() {
  isDemoMode = true;
  myId = 'demo-host';
  setConnectionStatus(true, '🟣 Демо-режим (локальный тест)');

  const name = document.getElementById('player-name').value.trim() || 'Иван (Вы)';
  roomState = {
    code: 'DEMO1',
    hostId: myId,
    status: 'lobby',
    round: 1,
    totalRounds: 3,
    minPlayers: 4,
    maxPlayers: 6,
    settings: {
      drawTime: 60,
      wordMode: 'single',
      customWords: ['Сонный программист', 'Пельмень'],
      onlyCustom: false
    },
    players: [
      { id: myId, name, score: 0, ready: false },
      { id: 'bot-2', name: 'Алексей', score: 0, ready: false },
      { id: 'bot-3', name: 'Мария', score: 0, ready: false },
      { id: 'bot-4', name: 'Дмитрий', score: 0, ready: false }
    ]
  };
  handleRoomState(roomState);
  showToast('Демо-режим запущен! Можно тестировать лобби, рисование и чат.', true);
}

document.getElementById('btn-demo-mode').addEventListener('click', startDemoMode);

// --- 1. Кнопки входа и создания лобби ---
document.getElementById('btn-create').addEventListener('click', () => {
  const playerName = document.getElementById('player-name').value.trim() || 'Игрок';
  if (socket && socket.connected) {
    socket.emit('draw:create_room', { playerName });
  } else {
    showToast('Сервер Node.js не запущен. Запускаю локальный демо-режим...', true);
    startDemoMode();
  }
});

document.getElementById('btn-join').addEventListener('click', () => {
  const playerName = document.getElementById('player-name').value.trim() || 'Игрок';
  const roomCode = document.getElementById('room-code-input').value.trim().toUpperCase();
  if (!roomCode) {
    return showToast('Введите 5-значный код комнаты.');
  }
  if (socket && socket.connected) {
    socket.emit('draw:join_room', { roomCode, playerName });
  } else {
    showToast('Нет подключения к серверу. Проверьте запуск app.js.');
  }
});

document.getElementById('btn-copy-code').addEventListener('click', () => {
  if (!roomState) return;
  navigator.clipboard.writeText(roomState.code);
  showToast('Код лобби скопирован!', true);
});

document.getElementById('btn-copy-link').addEventListener('click', () => {
  if (!roomState) return;
  const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${roomState.code}`;
  navigator.clipboard.writeText(inviteUrl);
  showToast('Ссылка-приглашение скопирована!', true);
});

// --- 2. Настройки хоста ---
function emitSettingsUpdate(patch) {
  if (!roomState) return;
  if (isDemoMode) {
    roomState.settings = { ...roomState.settings, ...patch };
    handleRoomState(roomState);
    return;
  }
  if (socket && socket.connected) {
    socket.emit('draw:update_settings', patch);
  }
}

document.getElementById('btn-time-minus').addEventListener('click', () => {
  if (!roomState) return;
  emitSettingsUpdate({ drawTime: Math.max(30, roomState.settings.drawTime - 15) });
});

document.getElementById('btn-time-plus').addEventListener('click', () => {
  if (!roomState) return;
  emitSettingsUpdate({ drawTime: Math.min(180, roomState.settings.drawTime + 15) });
});

document.getElementById('btn-mode-single').addEventListener('click', () => {
  emitSettingsUpdate({ wordMode: 'single' });
});

document.getElementById('btn-mode-double').addEventListener('click', () => {
  emitSettingsUpdate({ wordMode: 'double' });
});

document.getElementById('btn-add-words').addEventListener('click', () => {
  if (!roomState) return;
  const input = document.getElementById('custom-word-input');
  const added = input.value.split(',').map(w => w.trim()).filter(Boolean);
  if (added.length === 0) return;

  const updated = [...roomState.settings.customWords, ...added];
  input.value = '';
  emitSettingsUpdate({ customWords: updated });
});

document.getElementById('chk-only-custom').addEventListener('change', e => {
  emitSettingsUpdate({ onlyCustom: e.target.checked });
});

document.getElementById('btn-start-game').addEventListener('click', () => {
  if (isDemoMode) {
    const word = roomState.settings.customWords[0] || (roomState.settings.wordMode === 'double' ? 'Летающий кот' : 'Дракон');
    handleYourWord({ word, round: 1, totalRounds: 3, drawTime: roomState.settings.drawTime });
    return;
  }
  if (socket && socket.connected) {
    socket.emit('draw:start_game');
  }
});

document.getElementById('btn-back-lobby').addEventListener('click', () => {
  stopFireworks();
  if (isDemoMode) {
    roomState.status = 'lobby';
    handleRoomState(roomState);
    return;
  }
  if (socket && socket.connected) {
    socket.emit('draw:return_to_lobby');
  }
});

function handleRoomState(state) {
  roomState = state;
  const isHost = state.hostId === myId;

  const navRoom = document.getElementById('nav-room-badge');
  navRoom.classList.remove('hidden');
  document.getElementById('nav-room-code').textContent = state.code;

  document.querySelectorAll('.host-only').forEach(el => {
    el.disabled = !isHost;
  });

  if (state.status === 'lobby') {
    stopFireworks();
    clearInterval(demoTimer);
    showScreen('screen-lobby');

    document.getElementById('lobby-code').textContent = state.code;
    document.getElementById('players-count').textContent = state.players.length;
    document.getElementById('setting-time-val').textContent = state.settings.drawTime;
    document.getElementById('chk-only-custom').checked = state.settings.onlyCustom;
    document.getElementById('host-role-badge').textContent = isHost ? '👑 Вы создатель лобби' : 'Участник';

    document.getElementById('btn-mode-single').classList.toggle('active', state.settings.wordMode === 'single');
    document.getElementById('btn-mode-double').classList.toggle('active', state.settings.wordMode === 'double');

    const ul = document.getElementById('lobby-players');
    ul.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const p = state.players[i];
      const li = document.createElement('li');
      if (p) {
        li.innerHTML = `<span>${p.name} ${p.id === state.hostId ? '👑' : ''}</span><strong>${p.score} очк.</strong>`;
      } else {
        li.className = 'empty-slot';
        li.innerHTML = `<span>Слот #${i + 1} — ожидание игрока...</span><span>—</span>`;
      }
      ul.appendChild(li);
    }

    const tagsEl = document.getElementById('custom-words-tags');
    tagsEl.innerHTML = '';
    state.settings.customWords.forEach((word, idx) => {
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.textContent = word;
      if (isHost) {
        const del = document.createElement('span');
        del.textContent = '×';
        del.onclick = () => {
          const next = state.settings.customWords.filter((_, i) => i !== idx);
          emitSettingsUpdate({ customWords: next });
        };
        tag.appendChild(del);
      }
      tagsEl.appendChild(tag);
    });

    const hint = document.getElementById('lobby-hint');
    hint.textContent = state.players.length < state.minPlayers
      ? `Для запуска нужно ещё ${state.minPlayers - state.players.length} игр. (минимум ${state.minPlayers}).`
      : 'Готово к старту! Создатель лобби может запускать игру.';
  }
}

// --- 3. Холст рисования для ПК ---
const canvas = document.getElementById('draw-canvas');
const ctx = canvas.getContext('2d');
const COLORS = [
  '#111827', '#4b5563', '#9ca3af', '#ffffff',
  '#ef4444', '#dc2626', '#f97316', '#f59e0b',
  '#eab308', '#84cc16', '#22c55e', '#10b981',
  '#06b6d4', '#0284c7', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#ec4899', '#78350f'
];

let brushColor = '#111827';
let brushSize = 4;
let isEraser = false;
let isDrawing = false;
let undoStack = [];
let hasSubmittedDrawing = false;
let demoCurrentWord = 'Дракон';

const paletteEl = document.getElementById('color-palette');
COLORS.forEach((c, i) => {
  const sw = document.createElement('div');
  sw.className = 'color-swatch' + (i === 0 ? ' active' : '');
  sw.style.background = c;
  sw.onclick = () => {
    setBrushMode();
    brushColor = c;
    document.getElementById('color-picker-input').value = c;
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
  };
  paletteEl.appendChild(sw);
});

document.getElementById('color-picker-input').addEventListener('input', e => {
  setBrushMode();
  brushColor = e.target.value;
});

function setBrushMode() {
  isEraser = false;
  document.getElementById('btn-tool-brush').classList.add('active');
  document.getElementById('btn-tool-eraser').classList.remove('active');
}

function setEraserMode() {
  isEraser = true;
  document.getElementById('btn-tool-eraser').classList.add('active');
  document.getElementById('btn-tool-brush').classList.remove('active');
}

document.getElementById('btn-tool-brush').addEventListener('click', setBrushMode);
document.getElementById('btn-tool-eraser').addEventListener('click', setEraserMode);

document.querySelectorAll('.size-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    brushSize = Number(btn.dataset.size);
    document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

function clearCanvasWhite() {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function saveUndoState() {
  if (undoStack.length > 25) undoStack.shift();
  undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

function performUndo() {
  if (undoStack.length > 0) {
    ctx.putImageData(undoStack.pop(), 0, 0);
  }
}

document.getElementById('btn-undo').addEventListener('click', performUndo);
document.getElementById('btn-clear').addEventListener('click', () => {
  saveUndoState();
  clearCanvasWhite();
});

// Горячие клавиши ПК
window.addEventListener('keydown', e => {
  if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    performUndo();
  } else if (e.key.toLowerCase() === 'b') {
    setBrushMode();
  } else if (e.key.toLowerCase() === 'e') {
    setEraserMode();
  }
});

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

canvas.addEventListener('pointerdown', e => {
  if (hasSubmittedDrawing) return;
  saveUndoState();
  isDrawing = true;
  const { x, y } = getCanvasCoords(e);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 0.1, y + 0.1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = isEraser ? '#ffffff' : brushColor;
  ctx.lineWidth = brushSize;
  ctx.stroke();
});

canvas.addEventListener('pointermove', e => {
  if (!isDrawing || hasSubmittedDrawing) return;
  const { x, y } = getCanvasCoords(e);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = isEraser ? '#ffffff' : brushColor;
  ctx.lineWidth = brushSize;
  ctx.lineTo(x, y);
  ctx.stroke();
});

window.addEventListener('pointerup', () => {
  isDrawing = false;
});

function sendDrawingToServer() {
  if (hasSubmittedDrawing) return;
  hasSubmittedDrawing = true;
  clearInterval(demoTimer);

  const btn = document.getElementById('btn-done-draw');
  btn.disabled = true;
  btn.textContent = '⏳ Отправлено, ждём остальных...';

  const imgData = canvas.toDataURL('image/png');

  if (isDemoMode) {
    setTimeout(() => {
      handleGuessStage({
        imageData: imgData,
        authorId: 'bot-2',
        authorName: 'Алексей (Бот)',
        drawingIndex: 1,
        totalDrawings: 4,
        round: 1,
        totalRounds: 3,
        wordMask: demoCurrentWord.replace(/[^ ]/g, '_ ').trim(),
        timeLeft: 45
      });
      setTimeout(() => appendChatMessage({ type: 'guess', author: 'Мария', text: 'Это какой-то зверь?' }), 1200);
    }, 600);
    return;
  }

  if (socket && socket.connected) {
    socket.emit('draw:submit_drawing', { imageData: imgData });
  }
}

document.getElementById('btn-done-draw').addEventListener('click', sendDrawingToServer);

function handleYourWord({ word, round, drawTime }) {
  hasSubmittedDrawing = false;
  demoCurrentWord = word;
  undoStack = [];
  clearCanvasWhite();

  const btn = document.getElementById('btn-done-draw');
  btn.disabled = false;
  btn.textContent = '✅ Готово';

  document.getElementById('draw-round').textContent = round;
  document.getElementById('secret-word').textContent = word;
  document.getElementById('draw-timer').textContent = drawTime;

  showScreen('screen-draw');

  if (isDemoMode) {
    clearInterval(demoTimer);
    let left = drawTime;
    demoTimer = setInterval(() => {
      left -= 1;
      document.getElementById('draw-timer').textContent = Math.max(0, left);
      if (left <= 0) sendDrawingToServer();
    }, 1000);
  }
}

function handleTimerTick({ timeLeft, phase }) {
  if (phase === 'drawing') {
    document.getElementById('draw-timer').textContent = Math.max(0, timeLeft);
  } else if (phase === 'guessing') {
    document.getElementById('guess-timer').textContent = Math.max(0, timeLeft);
  }
}

// --- 4. Полноэкранный чат угадывания ---
function handleGuessStage(data) {
  showScreen('screen-guess');
  document.getElementById('guess-round').textContent = data.round;
  document.getElementById('guess-idx').textContent = data.drawingIndex;
  document.getElementById('guess-total').textContent = data.totalDrawings;
  document.getElementById('guess-author').textContent = data.authorName;
  document.getElementById('word-mask').textContent = data.wordMask;
  document.getElementById('guess-timer').textContent = data.timeLeft;
  document.getElementById('guess-image').src = data.imageData;
  document.getElementById('revealed-banner').classList.add('hidden');

  const chatBox = document.getElementById('chat-messages');
  chatBox.innerHTML = '';

  const isAuthor = data.authorId === myId;
  const chatInput = document.getElementById('chat-input');
  chatInput.disabled = isAuthor;
  chatInput.value = '';
  chatInput.placeholder = isAuthor
    ? 'Это ваш рисунок! Ждём, пока остальные отгадают...'
    : 'Напишите слово и нажмите Enter...';
  if (!isAuthor) chatInput.focus();
}

function appendChatMessage(msg) {
  const chatBox = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'msg' + (msg.type === 'guessed' ? ' guessed' : '');
  div.textContent = msg.type === 'guessed'
    ? `✅ ${msg.author} ${msg.text}`
    : `${msg.author}: ${msg.text}`;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function handleWordRevealed({ word }) {
  document.getElementById('revealed-word').textContent = word;
  document.getElementById('revealed-banner').classList.remove('hidden');
  document.getElementById('chat-input').disabled = true;
}

document.getElementById('chat-form').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('chat-input');
  const val = input.value.trim();
  if (!val || input.disabled) return;
  input.value = '';

  if (isDemoMode) {
    if (val.toLowerCase() === demoCurrentWord.toLowerCase()) {
      appendChatMessage({ type: 'guessed', author: 'Вы', text: 'отгадал(а) слово! (+180 очков)' });
      handleWordRevealed({ word: demoCurrentWord });
      setTimeout(() => {
        handleGameFinished({
          leaderboard: [
            { rank: 1, name: 'Иван (Вы)', score: 420 },
            { rank: 2, name: 'Мария', score: 310 },
            { rank: 3, name: 'Алексей', score: 250 },
            { rank: 4, name: 'Дмитрий', score: 175 }
          ],
          allImages: [canvas.toDataURL('image/png')]
        });
      }, 2200);
    } else {
      appendChatMessage({ type: 'guess', author: 'Вы', text: val });
    }
    return;
  }

  if (socket && socket.connected) {
    socket.emit('draw:send_guess', { text: val });
  }
});

// --- 5. Финал: Лидеры + Фейерверк из фрагментов изображений ---
function handleGameFinished({ leaderboard, allImages }) {
  showScreen('screen-final');

  const list = document.getElementById('leaderboard-list');
  list.innerHTML = '';
  const medals = ['🥇', '🥈', '🥉'];

  leaderboard.forEach((item, idx) => {
    const li = document.createElement('li');
    const prefix = medals[idx] || `#${item.rank}`;
    li.innerHTML = `<span>${prefix} ${item.name}</span><span>${item.score} очк.</span>`;
    list.appendChild(li);
  });

  startImageShardFireworks(allImages);
}

function stopFireworks() {
  if (fireworksLoopId) {
    cancelAnimationFrame(fireworksLoopId);
    fireworksLoopId = null;
  }
}

function startImageShardFireworks(imageUrls) {
  stopFireworks();
  const fwCanvas = document.getElementById('fireworks-canvas');
  const fctx = fwCanvas.getContext('2d');

  function resize() {
    fwCanvas.width = window.innerWidth;
    fwCanvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const shards = [];
  (imageUrls || []).forEach(src => {
    const img = new Image();
    img.onload = () => {
      const tileSize = 44;
      for (let x = 0; x < img.width; x += tileSize * 2) {
        for (let y = 0; y < img.height; y += tileSize * 2) {
          const off = document.createElement('canvas');
          off.width = 28;
          off.height = 28;
          off.getContext('2d').drawImage(img, x, y, tileSize, tileSize, 0, 0, 28, 28);
          shards.push(off);
        }
      }
    };
    img.src = src;
  });

  const rockets = [];
  const particles = [];

  function launchRocket() {
    rockets.push({
      x: Math.random() * fwCanvas.width * 0.8 + fwCanvas.width * 0.1,
      y: fwCanvas.height,
      vy: -(Math.random() * 5 + 10),
      targetY: Math.random() * fwCanvas.height * 0.38 + 90,
      color: `hsl(${Math.random() * 360}, 90%, 65%)`
    });
  }

  function explode(x, y, fallbackColor) {
    const count = 48;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const speed = Math.random() * 7 + 2;
      const shard = shards.length > 0 ? shards[Math.floor(Math.random() * shards.length)] : null;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        shard,
        color: fallbackColor
      });
    }
  }

  let frame = 0;
  function animate() {
    fctx.fillStyle = 'rgba(8, 10, 18, 0.25)';
    fctx.fillRect(0, 0, fwCanvas.width, fwCanvas.height);

    if (frame % 35 === 0) launchRocket();
    frame++;

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy;
      fctx.fillStyle = r.color;
      fctx.fillRect(r.x - 2, r.y - 10, 4, 14);

      if (r.y <= r.targetY) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.vx *= 0.985;
      p.rotation += p.vRot;
      p.alpha -= 0.013;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      fctx.save();
      fctx.globalAlpha = p.alpha;
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rotation);

      if (p.shard) {
        fctx.drawImage(p.shard, -14, -14, 28, 28);
      } else {
        fctx.fillStyle = p.color;
        fctx.fillRect(-5, -5, 10, 10);
      }
      fctx.restore();
    }

    fireworksLoopId = requestAnimationFrame(animate);
  }

  launchRocket();
  animate();
}
