(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});
  const PREFIX = 'pollen-sting-v1-';
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function genCode(len = 5) {
    let out = '';
    for (let i = 0; i < len; i++) {
      out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    return out;
  }

  function cleanCode(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  }

  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  };

  class NetworkClient {
    constructor() {
      this.peer = null;
      this.conn = null;
      this.role = null; // 'host' | 'guest' | null
      this.roomCode = '';
      this.connected = false;
      this.pingMs = null;
      this._pingTimer = null;
      this.handlers = {};
    }

    on(event, fn) {
      this.handlers[event] = fn;
    }

    _emit(event, data) {
      if (this.handlers[event]) this.handlers[event](data);
    }

    isAvailable() {
      return typeof root.Peer === 'function';
    }

    destroy() {
      if (this._pingTimer) {
        clearInterval(this._pingTimer);
        this._pingTimer = null;
      }
      if (this.conn) {
        try { this.conn.close(); } catch (_) {}
        this.conn = null;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch (_) {}
        this.peer = null;
      }
      this.role = null;
      this.roomCode = '';
      this.connected = false;
      this.pingMs = null;
    }

    createRoom(initialCharId, roundsToWin) {
      this.destroy();
      if (!this.isAvailable()) {
        this._emit('error', 'Нет подключения к серверу PeerJS. Проверьте интернет.');
        return;
      }
      const code = genCode(5);
      this.role = 'host';
      this.roomCode = code;
      this._emit('status', 'Создаём комнату...');

      const peer = new root.Peer(PREFIX + code, {
        debug: 0,
        config: ICE_CONFIG,
      });
      this.peer = peer;

      peer.on('open', () => {
        this._emit('roomReady', { code });
        this._emit('status', 'Ждём подключения соперника...');
      });

      peer.on('connection', (conn) => {
        if (this.conn && this.connected) {
          conn.close();
          return;
        }
        this._attachConn(conn, { charId: initialCharId, roundsToWin });
      });

      peer.on('error', (err) => {
        if (err && err.type === 'unavailable-id') {
          this._emit('error', 'Код занят, попробуйте ещё раз.');
        } else {
          this._emit('error', `Ошибка сети: ${err && err.type ? err.type : 'нет связи'}`);
        }
      });

      peer.on('disconnected', () => {
        if (!this.connected) {
          this._emit('status', 'Потеряна связь с сервером сигнализации...');
        }
      });
    }

    joinRoom(rawCode, initialCharId) {
      this.destroy();
      if (!this.isAvailable()) {
        this._emit('error', 'Нет подключения к серверу PeerJS. Проверьте интернет.');
        return;
      }
      const code = cleanCode(rawCode);
      if (code.length < 4) {
        this._emit('error', 'Введите код комнаты (5 символов).');
        return;
      }
      this.role = 'guest';
      this.roomCode = code;
      this._emit('status', `Подключаемся к ${code}...`);

      const peer = new root.Peer({
        debug: 0,
        config: ICE_CONFIG,
      });
      this.peer = peer;

      peer.on('open', () => {
        const conn = peer.connect(PREFIX + code, { reliable: true });
        this._attachConn(conn, { charId: initialCharId });
      });

      peer.on('error', (err) => {
        if (err && err.type === 'peer-unavailable') {
          this._emit('error', `Комната ${code} не найдена.`);
        } else {
          this._emit('error', `Ошибка подключения: ${err && err.type ? err.type : 'тайм-аут'}`);
        }
      });
    }

    _attachConn(conn, helloMeta) {
      this.conn = conn;

      conn.on('open', () => {
        this.connected = true;
        this._emit('connected', { role: this.role, code: this.roomCode });
        this._emit('status', 'Соперник подключён!');
        this.send({ type: 'hello', ...helloMeta });
        this._startPing();
      });

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'ping') {
          this.send({ type: 'pong', ts: msg.ts });
          return;
        }
        if (msg.type === 'pong') {
          this.pingMs = Math.max(1, Math.round(performance.now() - msg.ts));
          this._emit('ping', this.pingMs);
          return;
        }
        this._emit('message', msg);
      });

      conn.on('close', () => {
        const wasConnected = this.connected;
        this.connected = false;
        if (this._pingTimer) {
          clearInterval(this._pingTimer);
          this._pingTimer = null;
        }
        if (wasConnected) {
          this._emit('disconnected', 'Соперник отключился.');
        }
      });

      conn.on('error', () => {
        this._emit('error', 'Ошибка передачи данных WebRTC.');
      });
    }

    _startPing() {
      if (this._pingTimer) clearInterval(this._pingTimer);
      this._pingTimer = setInterval(() => {
        if (this.connected) this.send({ type: 'ping', ts: performance.now() });
      }, 2000);
      this.send({ type: 'ping', ts: performance.now() });
    }

    send(payload) {
      if (this.conn && this.conn.open) {
        try {
          this.conn.send(payload);
        } catch (_) {}
      }
    }
  }

  MR.net = new NetworkClient();
  MR.cleanRoomCode = cleanCode;
})(window);
