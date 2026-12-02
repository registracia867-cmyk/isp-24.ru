const DEFAULT_MIN_PLAYERS = 4;
const MAX_PLAYERS = 6;
const TOTAL_ROUNDS = 3;
const GUESS_TIME = 45;

const MQTT_BROKERS = [
  'wss://test.mosquitto.org:8081/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt'
];
const TOPIC_PREFIX = 'isp24/draw-game/v2/';
const PEER_PREFIX = 'isp24-draw-v2-';

const SINGLE_WORDS = [
  'Кот', 'Кактус', 'Самолёт', 'Пицца', 'Робот', 'Дракон', 'Гитара', 'Космонавт',
  'Пингвин', 'Холодильник', 'Вулкан', 'Велосипед', 'Привидение', 'Банан', 'Замок',
  'Осьминог', 'Снеговик', 'Телевизор', 'Черепаха', 'Микроволновка', 'Динозавр', 'Зонт',
  'Пельмень', 'Единорог', 'Светофор', 'Компас', 'Паровоз', 'Подводная лодка'
];

const DOUBLE_WORDS = [
  'Летающий кот', 'Злой кактус', 'Сонный программист', 'Танцующий медведь',
  'Горячий снеговик', 'Космический пират', 'Грустный банан', 'Робот-пылесос',
  'Пингвин в очках', 'Дракон на велосипеде', 'Осьминог-повар', 'Призрак в шапке',
  'Черепаха-ниндзя', 'Кот на скейте', 'Собака-космонавт', 'Поющий холодильник',
  'Умный тостер', 'Динозавр с зонтом', 'Кот в сапогах', 'Бегущий будильник'
];

const myId = 'p_' + Math.random().toString(36).slice(2, 10);
let isDemoMode = false;
let isHost = false;
let roomState = null;
let hostRoom = null;
let fireworksLoopId = null;
let demoTimer = null;
let joinRetryTimer = null;
let joinTimeoutTimer = null;

// --- Утилиты интерфейса ---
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
  el._hideTimer = setTimeout(() => el.classList.add('hidden'), 3800);
}

function setConnectionStatus(online, label) {
  const pill = document.getElementById('server-status');
  const helper = document.getElementById('offline-helper');
  if (online) {
    pill.className = 'status-pill online';
    pill.textContent = label;
    helper.classList.add('hidden');
  } else {
    pill.className = 'status-pill offline';
    pill.textContent = label;
    helper.classList.remove('hidden');
  }
}

// Автоподстановка кода комнаты из URL (?room=XXXXX)
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('room')) {
  document.getElementById('room-code-input').value = urlParams.get('room').toUpperCase().slice(0, 5);
}

// --- Гибридная сеть: PeerJS (WebRTC P2P, порт 443) + Multi-Broker MQTT + BroadcastChannel ---
class HybridGameNetwork {
  constructor() {
    this.role = null; // 'host' | 'guest'
    this.currentRoom = null;
    this.channel = null;

    // PeerJS (WebRTC)
    this.peer = null;
    this.peerReady = false;
    this.peerConns = new Map(); // host: peerId -> DataConnection
    this.hostConn = null;       // guest: DataConnection to host

    // MQTT
    this.mqttClient = null;
    this.mqttConnected = false;
    this.mqttBrokerIdx = 0;
    this.mqttBootTimer = null;

    this.seenPackets = new Set();
    this.pendingJoinName = null;
  }

  init() {
    this.connectMqtt(0);
    this.initGuestPeer();
  }

  refreshStatusBadge() {
    if (isDemoMode) return;
    if (this.peerReady && this.mqttConnected) {
      setConnectionStatus(true, '🟢 Онлайн (P2P + Облако)');
    } else if (this.peerReady) {
      setConnectionStatus(true, '🟢 Онлайн (WebRTC P2P)');
    } else if (this.mqttConnected) {
      setConnectionStatus(true, '🟢 Онлайн (Облачный канал)');
    } else {
      setConnectionStatus(false, '🟡 Подключение к сети...');
    }
  }

  // 1. MQTT с жёстким таймаутом переключения (3.5 сек)
  connectMqtt(index) {
    if (typeof window.mqtt === 'undefined' || index >= MQTT_BROKERS.length) {
      this.mqttConnected = false;
      this.refreshStatusBadge();
      return;
    }

    this.mqttBrokerIdx = index;
    const brokerUrl = MQTT_BROKERS[index];
    let settled = false;

    clearTimeout(this.mqttBootTimer);
    if (this.mqttClient) {
      try { this.mqttClient.end(true); } catch (_) {}
      this.mqttClient = null;
    }

    const client = window.mqtt.connect(brokerUrl, {
      clientId: `isp24_${myId}_${Math.random().toString(16).slice(2, 6)}`,
      clean: true,
      connectTimeout: 3500,
      reconnectPeriod: 0 // Управляем переключением брокеров сами
    });

    this.mqttBootTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { client.end(true); } catch (_) {}
        this.connectMqtt(index + 1);
      }
    }, 3600);

    client.on('connect', () => {
      if (settled) return;
      settled = true;
      clearTimeout(this.mqttBootTimer);

      this.mqttClient = client;
      this.mqttConnected = true;
      this.refreshStatusBadge();
      this.bindMqttRoomTopics();
    });

    client.on('message', (_topic, payload) => {
      try {
        const packet = JSON.parse(payload.toString());
        this.handleIncoming(packet);
      } catch (_) {}
    });

    client.on('close', () => {
      if (!settled) {
        settled = true;
        clearTimeout(this.mqttBootTimer);
        this.connectMqtt(index + 1);
      } else if (this.mqttConnected) {
        this.mqttConnected = false;
        this.refreshStatusBadge();
        setTimeout(() => this.connectMqtt(0), 2500);
      }
    });

    client.on('error', () => {
      if (!settled) {
        settled = true;
        clearTimeout(this.mqttBootTimer);
        try { client.end(true); } catch (_) {}
        this.connectMqtt(index + 1);
      }
    });
  }

  bindMqttRoomTopics() {
    if (!this.mqttClient || !this.mqttConnected || !this.currentRoom) return;
    const base = TOPIC_PREFIX + this.currentRoom;

    if (this.role === 'host') {
      this.mqttClient.subscribe(base + '/to-host');
    } else if (this.role === 'guest') {
      this.mqttClient.subscribe(base + '/from-host', (err) => {
        if (!err && this.pendingJoinName && !roomState) {
          this.send('JOIN_REQUEST', { name: this.pendingJoinName });
        }
      });
    }
  }

  // 2. PeerJS (WebRTC P2P через стандартный порт 443)
  initGuestPeer() {
    if (typeof window.Peer === 'undefined') return;
    this.destroyPeer();

    const peer = new window.Peer({
      debug: 0,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    this.peer = peer;

    peer.on('open', () => {
      this.peerReady = true;
      this.refreshStatusBadge();
      if (this.role === 'guest' && this.currentRoom && !this.hostConn) {
        this.openPeerToHost(this.currentRoom);
      }
    });

    peer.on('error', (err) => {
      if (err && err.type === 'peer-unavailable' && this.role === 'guest') {
        // Если P2P не нашёл хоста, даём шанс MQTT/BroadcastChannel доработать таймаут
        return;
      }
      this.peerReady = false;
      this.refreshStatusBadge();
    });
  }

  initHostPeer(roomCode) {
    if (typeof window.Peer === 'undefined') return;
    this.destroyPeer();

    const peer = new window.Peer(PEER_PREFIX + roomCode, {
      debug: 0,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    this.peer = peer;

    peer.on('open', () => {
      this.peerReady = true;
      this.refreshStatusBadge();
      if (isHost && hostRoom) {
        hostBroadcastState();
      }
    });

    peer.on('connection', (conn) => {
      this.peerConns.set(conn.peer, conn);
      conn.on('data', (data) => {
        if (data && data.senderId) {
          conn._playerId = data.senderId;
        }
        this.handleIncoming(data);
      });
      conn.on('close', () => {
        this.peerConns.delete(conn.peer);
        if (conn._playerId && isHost) {
          hostHandlePlayerLeave(conn._playerId);
        }
      });
    });

    peer.on('error', () => {
      this.peerReady = false;
      this.refreshStatusBadge();
    });
  }

  openPeerToHost(roomCode) {
    if (!this.peer || !this.peerReady) return;
    if (this.hostConn && this.hostConn.open) return;

    const conn = this.peer.connect(PEER_PREFIX + roomCode, { reliable: true });
    this.hostConn = conn;

    conn.on('open', () => {
      if (this.pendingJoinName && !roomState) {
        this.send('JOIN_REQUEST', { name: this.pendingJoinName });
      }
    });

    conn.on('data', (data) => {
      this.handleIncoming(data);
    });

    conn.on('close', () => {
      this.hostConn = null;
    });
  }

  destroyPeer() {
    this.peerReady = false;
    this.peerConns.clear();
    if (this.hostConn) {
      try { this.hostConn.close(); } catch (_) {}
      this.hostConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
  }

  // Управление комнатой
  setupHostRoom(roomCode) {
    this.leaveRoom();
    this.role = 'host';
    this.currentRoom = roomCode;

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel('isp24_draw_' + roomCode);
      this.channel.onmessage = (e) => this.handleIncoming(e.data);
    }

    this.initHostPeer(roomCode);
    this.bindMqttRoomTopics();
  }

  setupGuestRoom(roomCode, playerName) {
    this.leaveRoom();
    this.role = 'guest';
    this.currentRoom = roomCode;
    this.pendingJoinName = playerName;

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel('isp24_draw_' + roomCode);
      this.channel.onmessage = (e) => this.handleIncoming(e.data);
    }

    if (!this.peer || this.peer.destroyed) {
      this.initGuestPeer();
    } else if (this.peerReady) {
      this.openPeerToHost(roomCode);
    }

    this.bindMqttRoomTopics();
  }

  leaveRoom() {
    if (this.currentRoom && this.mqttClient && this.mqttConnected) {
      const base = TOPIC_PREFIX + this.currentRoom;
      this.mqttClient.unsubscribe(base + '/to-host');
      this.mqttClient.unsubscribe(base + '/from-host');
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    if (this.role === 'host') {
      this.initGuestPeer();
    } else if (this.hostConn) {
      try { this.hostConn.close(); } catch (_) {}
      this.hostConn = null;
    }
    this.role = null;
    this.currentRoom = null;
    this.pendingJoinName = null;
  }

  send(type, payload = {}, options = {}) {
    if (!this.currentRoom) return;
    const packetId = `${myId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const packet = {
      id: packetId,
      type,
      senderId: myId,
      targetId: options.targetId || null,
      payload
    };

    // 1. BroadcastChannel (соседние вкладки браузера)
    if (this.channel) {
      try { this.channel.postMessage(packet); } catch (_) {}
    }

    // 2. WebRTC P2P (PeerJS)
    if (this.role === 'host') {
      this.peerConns.forEach((conn) => {
        if (!conn.open) return;
        if (options.targetId && conn._playerId && conn._playerId !== options.targetId) return;
        try { conn.send(packet); } catch (_) {}
      });
    } else if (this.role === 'guest' && this.hostConn && this.hostConn.open) {
      try { this.hostConn.send(packet); } catch (_) {}
    }

    // 3. MQTT облачный канал
    if (this.mqttClient && this.mqttConnected) {
      const mqttPacket = options.mqttPayload
        ? { ...packet, payload: options.mqttPayload }
        : packet;
      const suffix = this.role === 'host' ? '/from-host' : '/to-host';
      try {
        this.mqttClient.publish(
          TOPIC_PREFIX + this.currentRoom + suffix,
          JSON.stringify(mqttPacket)
        );
      } catch (_) {}
    }
  }

  handleIncoming(packet) {
    if (!packet || !packet.type) return;
    if (packet.senderId === myId) return;
    if (packet.targetId && packet.targetId !== myId) return;

    if (packet.id) {
      if (this.seenPackets.has(packet.id)) return;
      this.seenPackets.add(packet.id);
      if (this.seenPackets.size > 500) {
        const first = this.seenPackets.values().next().value;
        this.seenPackets.delete(first);
      }
    }

    onNetworkPacket(packet);
  }
}

const net = new HybridGameNetwork();
net.init();

window.addEventListener('beforeunload', () => {
  if (net.currentRoom) {
    net.send('PLAYER_LEAVE', {});
  }
});

// --- Логика хоста комнаты ---
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s-]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function makeWordMask(word) {
  return word
    .split(' ')
    .map(part => '_ '.repeat(part.length).trim())
    .join('   ');
}

function pickWordForRoom(room) {
  const basePool = room.settings.wordMode === 'double' ? DOUBLE_WORDS : SINGLE_WORDS;
  const custom = room.settings.customWords || [];
  const pool = room.settings.onlyCustom && custom.length > 0
    ? [...custom]
    : [...custom, ...basePool];

  let available = pool.filter(w => !room.usedWords.has(normalizeText(w)));
  if (available.length === 0) {
    room.usedWords.clear();
    available = pool;
  }

  const chosen = available[Math.floor(Math.random() * available.length)];
  room.usedWords.add(normalizeText(chosen));
  return chosen;
}

function getEffectiveMinPlayers(room) {
  return room && room.settings && room.settings.allowTwoPlayers ? 2 : DEFAULT_MIN_PLAYERS;
}

function serializeHostRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    round: room.round,
    totalRounds: TOTAL_ROUNDS,
    minPlayers: getEffectiveMinPlayers(room),
    maxPlayers: MAX_PLAYERS,
    settings: { ...room.settings, customWords: [...room.settings.customWords] },
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      score: p.score,
      ready: p.ready
    }))
  };
}

function clearHostTimer() {
  if (hostRoom && hostRoom.timer) {
    clearInterval(hostRoom.timer);
    hostRoom.timer = null;
  }
}

function hostBroadcastState() {
  if (!isHost || !hostRoom) return;
  const state = serializeHostRoom(hostRoom);
  handleRoomState(state);
  net.send('ROOM_STATE', state);
}

function compressDataUrlForMqtt(dataUrl, width, height, quality, callback) {
  if (!dataUrl) return callback('');
  const img = new Image();
  img.onload = () => {
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d');
    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, width, height);
    octx.drawImage(img, 0, 0, width, height);
    callback(off.toDataURL('image/jpeg', quality));
  };
  img.onerror = () => callback('');
  img.src = dataUrl;
}

function hostStartRound() {
  if (!isHost || !hostRoom) return;
  clearHostTimer();
  hostRoom.status = 'drawing';
  hostRoom.drawings = [];
  hostRoom.timeLeft = hostRoom.settings.drawTime;

  hostRoom.players.forEach(player => {
    player.ready = false;
    player.currentWord = pickWordForRoom(hostRoom);
    const wordPayload = {
      word: player.currentWord,
      round: hostRoom.round,
      totalRounds: TOTAL_ROUNDS,
      drawTime: hostRoom.settings.drawTime
    };

    if (player.id === myId) {
      handleYourWord(wordPayload);
    } else {
      net.send('YOUR_WORD', wordPayload, { targetId: player.id });
    }
  });

  hostBroadcastState();

  hostRoom.timer = setInterval(() => {
    if (!hostRoom) return;
    hostRoom.timeLeft -= 1;
    const tickPayload = {
      timeLeft: hostRoom.timeLeft,
      totalTime: hostRoom.settings.drawTime,
      phase: 'drawing'
    };
    handleTimerTick(tickPayload);
    net.send('TIMER_TICK', tickPayload);

    if (hostRoom.timeLeft <= 0) {
      clearHostTimer();
      sendDrawingToServer();
      net.send('FORCE_SUBMIT', {});
      setTimeout(() => {
        if (hostRoom && hostRoom.status === 'drawing') {
          hostStartGuessingPhase();
        }
      }, 1500);
    }
  }, 1000);
}

function hostStartGuessingPhase() {
  if (!isHost || !hostRoom) return;
  clearHostTimer();
  if (!hostRoom.drawings || hostRoom.drawings.length === 0) {
    hostAdvanceRoundOrFinish();
    return;
  }
  hostRoom.status = 'guessing';
  hostRoom.currentGuessIndex = 0;
  hostBroadcastState();
  hostShowCurrentDrawing();
}

function hostShowCurrentDrawing() {
  if (!isHost || !hostRoom) return;
  clearHostTimer();
  const drawing = hostRoom.drawings[hostRoom.currentGuessIndex];
  if (!drawing) {
    hostAdvanceRoundOrFinish();
    return;
  }

  hostRoom.timeLeft = GUESS_TIME;
  hostRoom.advancing = false;

  const basePayload = {
    imageData: drawing.imageData,
    authorId: drawing.authorId,
    authorName: drawing.authorName,
    drawingIndex: hostRoom.currentGuessIndex + 1,
    totalDrawings: hostRoom.drawings.length,
    round: hostRoom.round,
    totalRounds: TOTAL_ROUNDS,
    wordMask: makeWordMask(drawing.word),
    timeLeft: hostRoom.timeLeft,
    totalTime: GUESS_TIME
  };

  handleGuessStage(basePayload);

  // Для MQTT отправляем компактную копию изображения, чтобы брокер не отбросил пакет
  compressDataUrlForMqtt(drawing.imageData, 640, 426, 0.65, (mqttImg) => {
    const mqttStagePayload = { ...basePayload, imageData: mqttImg || drawing.imageData };
    net.send('GUESS_STAGE', basePayload, { mqttPayload: mqttStagePayload });

    if (drawing.authorId === myId) {
      document.getElementById('word-mask').textContent = `Ваше слово: ${drawing.word}`;
    } else {
      net.send('GUESS_AUTHOR_SECRET', { word: drawing.word }, { targetId: drawing.authorId });
    }
  });

  hostRoom.timer = setInterval(() => {
    if (!hostRoom) return;
    hostRoom.timeLeft -= 1;
    const tickPayload = {
      timeLeft: hostRoom.timeLeft,
      totalTime: GUESS_TIME,
      phase: 'guessing'
    };
    handleTimerTick(tickPayload);
    net.send('TIMER_TICK', tickPayload);

    if (hostRoom.timeLeft <= 0) {
      hostRevealAndNextDrawing();
    }
  }, 1000);
}

function hostRevealAndNextDrawing() {
  if (!isHost || !hostRoom || hostRoom.advancing) return;
  hostRoom.advancing = true;
  clearHostTimer();

  const drawing = hostRoom.drawings[hostRoom.currentGuessIndex];
  if (drawing) {
    handleWordRevealed({ word: drawing.word });
    net.send('WORD_REVEALED', { word: drawing.word });
  }

  setTimeout(() => {
    if (!hostRoom) return;
    hostRoom.currentGuessIndex += 1;
    if (hostRoom.currentGuessIndex < hostRoom.drawings.length) {
      hostShowCurrentDrawing();
    } else {
      hostAdvanceRoundOrFinish();
    }
  }, 3200);
}

function hostAdvanceRoundOrFinish() {
  if (!isHost || !hostRoom) return;
  clearHostTimer();
  if (hostRoom.round < TOTAL_ROUNDS) {
    hostRoom.round += 1;
    hostStartRound();
  } else {
    hostRoom.status = 'finished';
    const leaderboard = [...hostRoom.players]
      .sort((a, b) => b.score - a.score)
      .map((p, idx) => ({ rank: idx + 1, id: p.id, name: p.name, score: p.score }));

    const finishPayload = {
      leaderboard,
      allImages: hostRoom.allDrawingsHistory
    };

    hostBroadcastState();
    handleGameFinished(finishPayload);
    net.send('GAME_FINISHED', finishPayload);
  }
}

function hostHandleSubmitDrawing(playerId, imageData) {
  if (!isHost || !hostRoom || hostRoom.status !== 'drawing') return;
  const player = hostRoom.players.find(p => p.id === playerId);
  if (!player || player.ready) return;

  player.ready = true;
  const safeImage = typeof imageData === 'string' && imageData.startsWith('data:image/')
    ? imageData
    : '';

  hostRoom.drawings.push({
    authorId: player.id,
    authorName: player.name,
    word: player.currentWord,
    imageData: safeImage,
    guessedBy: []
  });

  if (safeImage) {
    compressDataUrlForMqtt(safeImage, 240, 160, 0.65, thumb => {
      if (hostRoom && thumb) {
        hostRoom.allDrawingsHistory.push(thumb);
      }
    });
  }

  hostBroadcastState();

  if (hostRoom.drawings.length >= hostRoom.players.length) {
    hostStartGuessingPhase();
  }
}

function hostHandleSendGuess(playerId, text) {
  if (!isHost || !hostRoom || hostRoom.status !== 'guessing' || hostRoom.advancing) return;
  const drawing = hostRoom.drawings[hostRoom.currentGuessIndex];
  const player = hostRoom.players.find(p => p.id === playerId);
  if (!drawing || !player || player.id === drawing.authorId) return;

  if (drawing.guessedBy.includes(player.id)) {
    if (player.id === myId) {
      showToast('Вы уже отгадали это слово! Подождите остальных.');
    } else {
      net.send('ERROR_MSG', { message: 'Вы уже отгадали это слово! Подождите остальных.' }, { targetId: player.id });
    }
    return;
  }

  const cleanMsg = String(text || '').trim().slice(0, 60);
  if (!cleanMsg) return;

  if (normalizeText(cleanMsg) === normalizeText(drawing.word)) {
    drawing.guessedBy.push(player.id);

    const guesserPoints = 100 + Math.max(0, hostRoom.timeLeft * 2);
    player.score += guesserPoints;

    const author = hostRoom.players.find(p => p.id === drawing.authorId);
    if (author) author.score += 75;

    const msgPayload = {
      type: 'guessed',
      author: player.name,
      text: `отгадал(а) слово! (+${guesserPoints} очков)`
    };
    appendChatMessage(msgPayload);
    net.send('CHAT_MESSAGE', msgPayload);
    hostBroadcastState();

    const nonAuthorsCount = Math.max(1, hostRoom.players.length - 1);
    if (drawing.guessedBy.length >= nonAuthorsCount) {
      hostRevealAndNextDrawing();
    }
  } else {
    const msgPayload = {
      type: 'guess',
      author: player.name,
      text: cleanMsg
    };
    appendChatMessage(msgPayload);
    net.send('CHAT_MESSAGE', msgPayload);
  }
}

function hostHandlePlayerJoin(senderId, playerName) {
  if (!isHost || !hostRoom) return;
  const existing = hostRoom.players.find(p => p.id === senderId);
  if (existing) {
    hostBroadcastState();
    return;
  }
  if (hostRoom.status !== 'lobby') {
    net.send('ERROR_MSG', { message: 'Игра в этом лобби уже идёт.' }, { targetId: senderId });
    return;
  }
  if (hostRoom.players.length >= MAX_PLAYERS) {
    net.send('ERROR_MSG', { message: 'Лобби заполнено (максимум 6 игроков).' }, { targetId: senderId });
    return;
  }

  const cleanName = String(playerName || '').trim().slice(0, 18) || `Игрок ${hostRoom.players.length + 1}`;
  hostRoom.players.push({ id: senderId, name: cleanName, score: 0, ready: false, currentWord: '' });
  hostBroadcastState();
}

function hostHandlePlayerLeave(senderId) {
  if (!isHost || !hostRoom) return;
  const before = hostRoom.players.length;
  hostRoom.players = hostRoom.players.filter(p => p.id !== senderId);
  if (hostRoom.players.length === before) return;

  if (hostRoom.status === 'drawing' && hostRoom.drawings.length >= hostRoom.players.length) {
    hostStartGuessingPhase();
  } else if (hostRoom.status === 'guessing') {
    const drawing = hostRoom.drawings[hostRoom.currentGuessIndex];
    const nonAuthorsCount = Math.max(1, hostRoom.players.length - 1);
    if (drawing && drawing.guessedBy.length >= nonAuthorsCount) {
      hostRevealAndNextDrawing();
    }
  }

  hostBroadcastState();
}

// --- Обработка входящих сетевых пакетов ---
function onNetworkPacket(packet) {
  const { type, senderId, payload } = packet;

  if (isHost) {
    if (type === 'JOIN_REQUEST') {
      hostHandlePlayerJoin(senderId, payload.name);
    } else if (type === 'SUBMIT_DRAWING') {
      hostHandleSubmitDrawing(senderId, payload.imageData);
    } else if (type === 'SEND_GUESS') {
      hostHandleSendGuess(senderId, payload.text);
    } else if (type === 'PLAYER_LEAVE') {
      hostHandlePlayerLeave(senderId);
    }
    return;
  }

  // Обработка пакетов на стороне участника (клиента)
  if (type === 'ERROR_MSG') {
    clearInterval(joinRetryTimer);
    clearTimeout(joinTimeoutTimer);
    resetJoinButton();
    showToast(payload.message, false);
  } else if (type === 'ROOM_STATE') {
    const amInRoom = payload.players && payload.players.some(p => p.id === myId);
    if (!amInRoom) return;

    clearInterval(joinRetryTimer);
    clearTimeout(joinTimeoutTimer);
    resetJoinButton();
    handleRoomState(payload);
  } else if (type === 'YOUR_WORD') {
    handleYourWord(payload);
  } else if (type === 'TIMER_TICK') {
    handleTimerTick(payload);
  } else if (type === 'FORCE_SUBMIT') {
    sendDrawingToServer();
  } else if (type === 'GUESS_STAGE') {
    handleGuessStage(payload);
  } else if (type === 'GUESS_AUTHOR_SECRET') {
    document.getElementById('word-mask').textContent = `Ваше слово: ${payload.word}`;
  } else if (type === 'CHAT_MESSAGE') {
    appendChatMessage(payload);
  } else if (type === 'WORD_REVEALED') {
    handleWordRevealed(payload);
  } else if (type === 'GAME_FINISHED') {
    handleGameFinished(payload);
  } else if (type === 'PLAYER_LEAVE' && roomState && senderId === roomState.hostId) {
    showToast('Ведущий закрыл комнату.', false);
    net.leaveRoom();
    roomState = null;
    document.getElementById('nav-room-badge').classList.add('hidden');
    showScreen('screen-auth');
  }
}

function resetJoinButton() {
  const btn = document.getElementById('btn-join');
  btn.disabled = false;
  btn.textContent = 'Войти';
}

// --- Локальный демо-режим (соло с ботами) ---
function startDemoMode() {
  isDemoMode = true;
  isHost = false;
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
      onlyCustom: false,
      allowTwoPlayers: false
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
  const playerName = document.getElementById('player-name').value.trim().slice(0, 18) || 'Игрок 1';
  isDemoMode = false;
  isHost = true;

  const code = generateRoomCode();
  hostRoom = {
    code,
    hostId: myId,
    status: 'lobby',
    round: 1,
    settings: {
      drawTime: 60,
      wordMode: 'single',
      customWords: [],
      onlyCustom: false,
      allowTwoPlayers: false
    },
    players: [{ id: myId, name: playerName, score: 0, ready: false, currentWord: '' }],
    usedWords: new Set(),
    drawings: [],
    allDrawingsHistory: [],
    currentGuessIndex: 0,
    timer: null,
    timeLeft: 0,
    advancing: false
  };

  net.setupHostRoom(code);
  hostBroadcastState();

  if (!net.peerReady && !net.mqttConnected) {
    showToast('Внимание: облачная сеть ещё подключается. Подождите зелёный индикатор сверху перед отправкой кода друзьям.', true);
  }
});

document.getElementById('btn-join').addEventListener('click', () => {
  const playerName = document.getElementById('player-name').value.trim().slice(0, 18) || 'Игрок';
  const roomCode = document.getElementById('room-code-input').value.trim().toUpperCase();
  if (roomCode.length !== 5) {
    return showToast('Введите 5-значный код комнаты.');
  }

  isDemoMode = false;
  isHost = false;
  roomState = null;

  const btn = document.getElementById('btn-join');
  btn.disabled = true;
  btn.textContent = '⏳ Вход...';

  net.setupGuestRoom(roomCode, playerName);
  net.send('JOIN_REQUEST', { name: playerName });

  clearInterval(joinRetryTimer);
  let attempts = 0;
  joinRetryTimer = setInterval(() => {
    attempts += 1;
    if (roomState || attempts >= 6) {
      clearInterval(joinRetryTimer);
      return;
    }
    net.send('JOIN_REQUEST', { name: playerName });
  }, 1200);

  clearTimeout(joinTimeoutTimer);
  joinTimeoutTimer = setTimeout(() => {
    if (!roomState) {
      clearInterval(joinRetryTimer);
      resetJoinButton();
      net.leaveRoom();
      const onlineHint = (net.peerReady || net.mqttConnected)
        ? 'Лобби не найдено. Проверьте код или убедитесь, что создатель не закрыл вкладку.'
        : 'Нет связи с серверами P2P/MQTT (проверьте интернет или отключите блокировщик WebRTC/WebSocket).';
      showToast(onlineHint);
    }
  }, 8000);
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
function updateHostSettings(patch) {
  if (!roomState) return;
  if (isDemoMode) {
    roomState.settings = { ...roomState.settings, ...patch };
    handleRoomState(roomState);
    return;
  }
  if (!isHost || !hostRoom || hostRoom.status !== 'lobby') return;

  if (typeof patch.drawTime === 'number') {
    hostRoom.settings.drawTime = Math.min(180, Math.max(30, patch.drawTime));
  }
  if (patch.wordMode === 'single' || patch.wordMode === 'double') {
    hostRoom.settings.wordMode = patch.wordMode;
  }
  if (Array.isArray(patch.customWords)) {
    hostRoom.settings.customWords = patch.customWords
      .map(w => String(w).trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 100);
  }
  if (typeof patch.onlyCustom === 'boolean') {
    hostRoom.settings.onlyCustom = patch.onlyCustom;
  }
  if (typeof patch.allowTwoPlayers === 'boolean') {
    hostRoom.settings.allowTwoPlayers = patch.allowTwoPlayers;
  }

  hostBroadcastState();
}

document.getElementById('btn-time-minus').addEventListener('click', () => {
  if (!roomState) return;
  updateHostSettings({ drawTime: Math.max(30, roomState.settings.drawTime - 15) });
});

document.getElementById('btn-time-plus').addEventListener('click', () => {
  if (!roomState) return;
  updateHostSettings({ drawTime: Math.min(180, roomState.settings.drawTime + 15) });
});

document.getElementById('btn-mode-single').addEventListener('click', () => {
  updateHostSettings({ wordMode: 'single' });
});

document.getElementById('btn-mode-double').addEventListener('click', () => {
  updateHostSettings({ wordMode: 'double' });
});

document.getElementById('btn-add-words').addEventListener('click', () => {
  if (!roomState) return;
  const input = document.getElementById('custom-word-input');
  const added = input.value.split(',').map(w => w.trim()).filter(Boolean);
  if (added.length === 0) return;

  const updated = [...roomState.settings.customWords, ...added];
  input.value = '';
  updateHostSettings({ customWords: updated });
});

document.getElementById('chk-only-custom').addEventListener('change', e => {
  updateHostSettings({ onlyCustom: e.target.checked });
});

document.getElementById('chk-test-two-players').addEventListener('change', e => {
  updateHostSettings({ allowTwoPlayers: e.target.checked });
});

document.getElementById('btn-start-game').addEventListener('click', () => {
  if (isDemoMode) {
    const word = roomState.settings.customWords[0] || (roomState.settings.wordMode === 'double' ? 'Летающий кот' : 'Дракон');
    handleYourWord({ word, round: 1, totalRounds: 3, drawTime: roomState.settings.drawTime });
    return;
  }
  if (!isHost || !hostRoom || hostRoom.status !== 'lobby') return;
  const minReq = getEffectiveMinPlayers(hostRoom);
  if (hostRoom.players.length < minReq) {
    return showToast(`Для старта нужно минимум ${minReq} игрока.`);
  }

  hostRoom.round = 1;
  hostRoom.usedWords.clear();
  hostRoom.allDrawingsHistory = [];
  hostRoom.players.forEach(p => { p.score = 0; p.ready = false; });
  hostStartRound();
});

document.getElementById('btn-back-lobby').addEventListener('click', () => {
  stopFireworks();
  if (isDemoMode) {
    roomState.status = 'lobby';
    handleRoomState(roomState);
    return;
  }
  if (!isHost || !hostRoom) return;
  clearHostTimer();
  hostRoom.status = 'lobby';
  hostRoom.round = 1;
  hostRoom.players.forEach(p => { p.score = 0; p.ready = false; });
  hostBroadcastState();
});

function handleRoomState(state) {
  roomState = state;
  const amHost = state.hostId === myId;

  const navRoom = document.getElementById('nav-room-badge');
  navRoom.classList.remove('hidden');
  document.getElementById('nav-room-code').textContent = state.code;

  document.querySelectorAll('.host-only').forEach(el => {
    el.disabled = !amHost;
  });

  if (state.status === 'lobby') {
    stopFireworks();
    clearInterval(demoTimer);
    showScreen('screen-lobby');

    document.getElementById('lobby-code').textContent = state.code;
    document.getElementById('players-count').textContent = state.players.length;
    document.getElementById('setting-time-val').textContent = state.settings.drawTime;
    document.getElementById('chk-only-custom').checked = Boolean(state.settings.onlyCustom);
    document.getElementById('chk-test-two-players').checked = Boolean(state.settings.allowTwoPlayers);
    document.getElementById('host-role-badge').textContent = amHost ? '👑 Вы создатель лобби' : 'Участник';

    document.getElementById('btn-mode-single').classList.toggle('active', state.settings.wordMode === 'single');
    document.getElementById('btn-mode-double').classList.toggle('active', state.settings.wordMode === 'double');

    const ul = document.getElementById('lobby-players');
    ul.innerHTML = '';
    for (let i = 0; i < MAX_PLAYERS; i++) {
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
      if (amHost) {
        const del = document.createElement('span');
        del.textContent = '×';
        del.onclick = () => {
          const next = state.settings.customWords.filter((_, i) => i !== idx);
          updateHostSettings({ customWords: next });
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

function getCompactMqttDrawing() {
  const off = document.createElement('canvas');
  off.width = 640;
  off.height = 426;
  const octx = off.getContext('2d');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, off.width, off.height);
  octx.drawImage(canvas, 0, 0, off.width, off.height);
  return off.toDataURL('image/jpeg', 0.65);
}

function sendDrawingToServer() {
  if (hasSubmittedDrawing) return;
  hasSubmittedDrawing = true;
  clearInterval(demoTimer);

  const btn = document.getElementById('btn-done-draw');
  btn.disabled = true;
  btn.textContent = '⏳ Отправлено, ждём остальных...';

  const fullImgData = canvas.toDataURL('image/png');

  if (isDemoMode) {
    setTimeout(() => {
      handleGuessStage({
        imageData: fullImgData,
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

  if (isHost) {
    hostHandleSubmitDrawing(myId, fullImgData);
  } else {
    const compactImg = getCompactMqttDrawing();
    net.send(
      'SUBMIT_DRAWING',
      { imageData: fullImgData },
      { mqttPayload: { imageData: compactImg } }
    );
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

  if (isHost) {
    hostHandleSendGuess(myId, val);
  } else {
    net.send('SEND_GUESS', { text: val });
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
      const tileSize = Math.max(20, Math.floor(img.width / 12));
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
