// drawGameServer.js
// Подключение в app.js:
// const initDrawGame = require('./drawGameServer');
// initDrawGame(io);

const MIN_PLAYERS = 4; // Для теста вдвоём можно временно поменять на 2
const MAX_PLAYERS = 6;
const TOTAL_ROUNDS = 3;
const GUESS_TIME = 45;

const SINGLE_WORDS = [
  'Кот', 'Кактус', 'Самолёт', 'Пицца', 'Робот', 'Дракон', 'Гитара', 'Космонавт',
  'Пингвин', 'Холодильник', 'Вулкан', 'Велосипед', 'Привидение', 'Банан', 'Замок',
  'Осьминог', 'Снеговик', 'Телевизор', 'Черепаха', 'Микроволновка', 'Динозавр', 'Зонт',
  'Пельмень', 'Единорог', 'Кактус', 'Светофор', 'Компас', 'Паровоз', 'Подводная лодка'
];

const DOUBLE_WORDS = [
  'Летающий кот', 'Злой кактус', 'Сонный программист', 'Танцующий медведь',
  'Горячий снеговик', 'Космический пират', 'Грустный банан', 'Робот-пылесос',
  'Пингвин в очках', 'Дракон на велосипеде', 'Осьминог-повар', 'Призрак в шапке',
  'Черепаха-ниндзя', 'Кот на скейте', 'Собака-космонавт', 'Поющий холодильник',
  'Умный тостер', 'Динозавр с зонтом', 'Кот в сапогах', 'Бегущий будильник'
];

const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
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
  let pool = room.settings.onlyCustom && custom.length > 0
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

function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    round: room.round,
    totalRounds: TOTAL_ROUNDS,
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    settings: room.settings,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      score: p.score,
      ready: p.ready
    }))
  };
}

function attachHandlers(nsp) {
  function broadcastState(room) {
    nsp.to(room.code).emit('draw:room_state', serializeRoom(room));
  }

  function clearRoomTimer(room) {
    if (room.timer) {
      clearInterval(room.timer);
      room.timer = null;
    }
  }

  function startRound(room) {
    clearRoomTimer(room);
    room.status = 'drawing';
    room.drawings = [];
    room.timeLeft = room.settings.drawTime;

    room.players.forEach(player => {
      player.ready = false;
      player.currentWord = pickWordForRoom(room);
      nsp.to(player.id).emit('draw:your_word', {
        word: player.currentWord,
        round: room.round,
        totalRounds: TOTAL_ROUNDS,
        drawTime: room.settings.drawTime
      });
    });

    broadcastState(room);

    room.timer = setInterval(() => {
      room.timeLeft -= 1;
      nsp.to(room.code).emit('draw:timer_tick', {
        timeLeft: room.timeLeft,
        totalTime: room.settings.drawTime,
        phase: 'drawing'
      });

      if (room.timeLeft <= 0) {
        clearRoomTimer(room);
        nsp.to(room.code).emit('draw:force_submit');
        setTimeout(() => {
          if (room.status === 'drawing') {
            startGuessingPhase(room);
          }
        }, 1200);
      }
    }, 1000);
  }

  function startGuessingPhase(room) {
    clearRoomTimer(room);
    if (!room.drawings || room.drawings.length === 0) {
      advanceRoundOrFinish(room);
      return;
    }
    room.status = 'guessing';
    room.currentGuessIndex = 0;
    broadcastState(room);
    showCurrentDrawing(room);
  }

  function showCurrentDrawing(room) {
    clearRoomTimer(room);
    const drawing = room.drawings[room.currentGuessIndex];
    if (!drawing) {
      advanceRoundOrFinish(room);
      return;
    }

    room.timeLeft = GUESS_TIME;
    room.advancing = false;

    nsp.to(room.code).emit('draw:guess_stage', {
      imageData: drawing.imageData,
      authorId: drawing.authorId,
      authorName: drawing.authorName,
      drawingIndex: room.currentGuessIndex + 1,
      totalDrawings: room.drawings.length,
      round: room.round,
      totalRounds: TOTAL_ROUNDS,
      wordMask: makeWordMask(drawing.word),
      timeLeft: room.timeLeft,
      totalTime: GUESS_TIME
    });

    nsp.to(drawing.authorId).emit('draw:guess_author_secret', { word: drawing.word });

    room.timer = setInterval(() => {
      room.timeLeft -= 1;
      nsp.to(room.code).emit('draw:timer_tick', {
        timeLeft: room.timeLeft,
        totalTime: GUESS_TIME,
        phase: 'guessing'
      });

      if (room.timeLeft <= 0) {
        revealAndNextDrawing(room);
      }
    }, 1000);
  }

  function revealAndNextDrawing(room) {
    if (room.advancing) return;
    room.advancing = true;
    clearRoomTimer(room);

    const drawing = room.drawings[room.currentGuessIndex];
    if (drawing) {
      nsp.to(room.code).emit('draw:word_revealed', { word: drawing.word });
    }

    setTimeout(() => {
      room.currentGuessIndex += 1;
      if (room.currentGuessIndex < room.drawings.length) {
        showCurrentDrawing(room);
      } else {
        advanceRoundOrFinish(room);
      }
    }, 3200);
  }

  function advanceRoundOrFinish(room) {
    clearRoomTimer(room);
    if (room.round < TOTAL_ROUNDS) {
      room.round += 1;
      startRound(room);
    } else {
      room.status = 'finished';
      const leaderboard = [...room.players]
        .sort((a, b) => b.score - a.score)
        .map((p, idx) => ({ rank: idx + 1, id: p.id, name: p.name, score: p.score }));

      broadcastState(room);
      nsp.to(room.code).emit('draw:game_finished', {
        leaderboard,
        allImages: room.allDrawingsHistory
      });
    }
  }

  nsp.on('connection', socket => {
    let currentRoomCode = null;

    socket.on('draw:create_room', ({ playerName } = {}) => {
      const cleanName = String(playerName || '').trim().slice(0, 18) || 'Игрок 1';
      const code = generateRoomCode();
      const room = {
        code,
        hostId: socket.id,
        status: 'lobby',
        round: 1,
        settings: {
          drawTime: 60,
          wordMode: 'single',
          customWords: [],
          onlyCustom: false
        },
        players: [{ id: socket.id, name: cleanName, score: 0, ready: false, currentWord: '' }],
        usedWords: new Set(),
        drawings: [],
        allDrawingsHistory: [],
        currentGuessIndex: 0,
        timer: null,
        timeLeft: 0,
        advancing: false
      };

      rooms.set(code, room);
      currentRoomCode = code;
      socket.join(code);
      broadcastState(room);
    });

    socket.on('draw:join_room', ({ roomCode, playerName } = {}) => {
      const code = String(roomCode || '').toUpperCase().trim();
      const room = rooms.get(code);
      if (!room) return socket.emit('draw:error', 'Лобби с таким кодом не найдено.');
      if (room.status !== 'lobby') return socket.emit('draw:error', 'Игра в этом лобби уже идёт.');
      if (room.players.length >= MAX_PLAYERS) return socket.emit('draw:error', 'Лобби заполнено (максимум 6 игроков).');

      const cleanName = String(playerName || '').trim().slice(0, 18) || `Игрок ${room.players.length + 1}`;
      room.players.push({ id: socket.id, name: cleanName, score: 0, ready: false, currentWord: '' });
      currentRoomCode = code;
      socket.join(code);
      broadcastState(room);
    });

    socket.on('draw:update_settings', (newSettings = {}) => {
      const room = rooms.get(currentRoomCode);
      if (!room || room.hostId !== socket.id || room.status !== 'lobby') return;

      if (typeof newSettings.drawTime === 'number') {
        room.settings.drawTime = Math.min(180, Math.max(30, newSettings.drawTime));
      }
      if (newSettings.wordMode === 'single' || newSettings.wordMode === 'double') {
        room.settings.wordMode = newSettings.wordMode;
      }
      if (Array.isArray(newSettings.customWords)) {
        room.settings.customWords = newSettings.customWords
          .map(w => String(w).trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 100);
      }
      if (typeof newSettings.onlyCustom === 'boolean') {
        room.settings.onlyCustom = newSettings.onlyCustom;
      }

      broadcastState(room);
    });

    socket.on('draw:start_game', () => {
      const room = rooms.get(currentRoomCode);
      if (!room || room.hostId !== socket.id || room.status !== 'lobby') return;
      if (room.players.length < MIN_PLAYERS) {
        return socket.emit('draw:error', `Для старта нужно минимум ${MIN_PLAYERS} игрока.`);
      }

      room.round = 1;
      room.usedWords.clear();
      room.allDrawingsHistory = [];
      room.players.forEach(p => { p.score = 0; p.ready = false; });
      startRound(room);
    });

    socket.on('draw:submit_drawing', ({ imageData } = {}) => {
      const room = rooms.get(currentRoomCode);
      if (!room || room.status !== 'drawing') return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player || player.ready) return;

      player.ready = true;
      const safeImage = typeof imageData === 'string' && imageData.startsWith('data:image/png;base64,')
        ? imageData
        : '';

      room.drawings.push({
        authorId: player.id,
        authorName: player.name,
        word: player.currentWord,
        imageData: safeImage,
        guessedBy: []
      });

      if (safeImage) {
        room.allDrawingsHistory.push(safeImage);
      }

      broadcastState(room);

      if (room.drawings.length >= room.players.length) {
        startGuessingPhase(room);
      }
    });

    socket.on('draw:send_guess', ({ text } = {}) => {
      const room = rooms.get(currentRoomCode);
      if (!room || room.status !== 'guessing' || room.advancing) return;

      const drawing = room.drawings[room.currentGuessIndex];
      const player = room.players.find(p => p.id === socket.id);
      if (!drawing || !player) return;

      if (player.id === drawing.authorId) return;

      if (drawing.guessedBy.includes(player.id)) {
        return socket.emit('draw:error', 'Вы уже отгадали это слово! Подождите остальных.');
      }

      const cleanMsg = String(text || '').trim().slice(0, 60);
      if (!cleanMsg) return;

      if (normalizeText(cleanMsg) === normalizeText(drawing.word)) {
        drawing.guessedBy.push(player.id);

        const guesserPoints = 100 + Math.max(0, room.timeLeft * 2);
        player.score += guesserPoints;

        const author = room.players.find(p => p.id === drawing.authorId);
        if (author) author.score += 75;

        nsp.to(room.code).emit('draw:chat_message', {
          type: 'guessed',
          author: player.name,
          text: `отгадал(а) слово! (+${guesserPoints} очков)`
        });

        broadcastState(room);

        const nonAuthorsCount = Math.max(1, room.players.length - 1);
        if (drawing.guessedBy.length >= nonAuthorsCount) {
          revealAndNextDrawing(room);
        }
      } else {
        nsp.to(room.code).emit('draw:chat_message', {
          type: 'guess',
          author: player.name,
          text: cleanMsg
        });
      }
    });

    socket.on('draw:return_to_lobby', () => {
      const room = rooms.get(currentRoomCode);
      if (!room || room.hostId !== socket.id) return;
      clearRoomTimer(room);
      room.status = 'lobby';
      room.round = 1;
      room.players.forEach(p => { p.score = 0; p.ready = false; });
      broadcastState(room);
    });

    socket.on('disconnect', () => {
      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;

      room.players = room.players.filter(p => p.id !== socket.id);
      if (room.players.length === 0) {
        clearRoomTimer(room);
        rooms.delete(currentRoomCode);
        return;
      }

      if (room.hostId === socket.id) {
        room.hostId = room.players[0].id;
      }

      if (room.status === 'drawing' && room.drawings.length >= room.players.length) {
        startGuessingPhase(room);
      } else if (room.status === 'guessing') {
        const drawing = room.drawings[room.currentGuessIndex];
        const nonAuthorsCount = Math.max(1, room.players.length - 1);
        if (drawing && drawing.guessedBy.length >= nonAuthorsCount) {
          revealAndNextDrawing(room);
        }
      }

      broadcastState(room);
    });
  });
}

module.exports = function initDrawGame(io) {
  // Работает и на основном io, и на /draw-game, чтобы не было конфликтов при любом подключении
  attachHandlers(io);
  attachHandlers(io.of('/draw-game'));
};
