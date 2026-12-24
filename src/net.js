(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});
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

  function isConfigReady(cfg) {
    return !!(
      cfg &&
      typeof cfg.databaseURL === 'string' &&
      cfg.databaseURL.startsWith('https://') &&
      typeof cfg.apiKey === 'string' &&
      cfg.apiKey.length > 5
    );
  }

  class FirebaseNetworkClient {
    constructor() {
      this.app = null;
      this.db = null;
      this.roomRef = null;
      this.role = null; // 'host' | 'guest' | null
      this.roomCode = '';
      this.connected = false;
      this.pingMs = null;
      this._pingTimer = null;
      this._listeners = [];
      this.handlers = {};
      this._peerPresent = false;
      this._lastEventCut = 0;
    }

    on(event, fn) {
      this.handlers[event] = fn;
    }

    _emit(event, data) {
      if (this.handlers[event]) this.handlers[event](data);
    }

    _ensureDb() {
      if (!root.firebase || typeof root.firebase.initializeApp !== 'function') {
        this._emit('error', 'Firebase SDK не загрузился. Проверьте доступ в интернет.');
        return false;
      }
      const cfg = root.FIREBASE_CONFIG;
      if (!isConfigReady(cfg)) {
        this._emit('error', 'Вставьте firebaseConfig в src/firebase-config.js (нужен databaseURL и apiKey).');
        return false;
      }
      if (!this.app) {
        this.app = root.firebase.apps && root.firebase.apps.length
          ? root.firebase.apps[0]
          : root.firebase.initializeApp(cfg);
      }
      if (!this.db) {
        this.db = root.firebase.database(this.app);
      }
      return true;
    }

    isConfigured() {
      return isConfigReady(root.FIREBASE_CONFIG);
    }

    _detachListeners() {
      for (const [ref, evt, fn] of this._listeners) {
        try { ref.off(evt, fn); } catch (_) {}
      }
      this._listeners = [];
    }

    _listen(ref, evt, fn) {
      ref.on(evt, fn);
      this._listeners.push([ref, evt, fn]);
    }

    destroy() {
      if (this._pingTimer) {
        clearInterval(this._pingTimer);
        this._pingTimer = null;
      }
      this._detachListeners();
      if (this.roomRef && this.role) {
        try {
          this.roomRef.child(`presence/${this.role}`).set(false);
        } catch (_) {}
      }
      this.roomRef = null;
      this.role = null;
      this.roomCode = '';
      this.connected = false;
      this._peerPresent = false;
      this.pingMs = null;
    }

    createRoom(initialCharId, roundsToWin) {
      this.destroy();
      if (!this._ensureDb()) return;

      const code = genCode(5);
      this.role = 'host';
      this.roomCode = code;
      this.roomRef = this.db.ref(`rooms/${code}`);
      this._lastEventCut = Date.now() - 500;
      this._emit('status', 'Создаём комнату в Firebase...');

      const ref = this.roomRef;
      ref.set({
        meta: {
          createdAt: Date.now(),
          roundsToWin: roundsToWin || 5,
          hostChar: initialCharId || 'bee',
        },
        presence: { host: true, guest: false },
      }).then(() => {
        if (this.roomRef !== ref) return;
        ref.child('presence/host').onDisconnect().set(false);
        this._emit('roomReady', { code });
        this._emit('status', 'Ждём подключения соперника...');
        this._attachRoomListeners(ref, { charId: initialCharId, roundsToWin });
      }).catch((err) => {
        this._emit('error', `Ошибка Firebase: ${err && err.message ? err.message : 'проверьте правила Realtime Database'}`);
      });
    }

    joinRoom(rawCode, initialCharId) {
      this.destroy();
      if (!this._ensureDb()) return;

      const code = cleanCode(rawCode);
      if (code.length < 4) {
        this._emit('error', 'Введите код комнаты (5 символов).');
        return;
      }
      this.role = 'guest';
      this.roomCode = code;
      this.roomRef = this.db.ref(`rooms/${code}`);
      this._lastEventCut = Date.now() - 500;
      this._emit('status', `Ищем комнату ${code}...`);

      const ref = this.roomRef;
      ref.child('presence/host').once('value').then((snap) => {
        if (this.roomRef !== ref) return;
        if (!snap.val()) {
          this._emit('error', `Комната ${code} не найдена или хост уже вышел.`);
          this.roomRef = null;
          this.role = null;
          return;
        }
        return ref.child('presence/guest').set(true).then(() => {
          if (this.roomRef !== ref) return;
          ref.child('presence/guest').onDisconnect().set(false);
          this._attachRoomListeners(ref, { charId: initialCharId });
        });
      }).catch((err) => {
        this._emit('error', `Ошибка подключения: ${err && err.message ? err.message : 'проверьте сеть'}`);
      });
    }

    _attachRoomListeners(ref, helloMeta) {
      const oppRole = this.role === 'host' ? 'guest' : 'host';
      const inEvRef = ref.child(`ev_${oppRole}`);

      // Watch opponent presence for instant connect / disconnect detection
      this._listen(ref.child(`presence/${oppRole}`), 'value', (snap) => {
        const present = !!snap.val();
        if (present && !this.connected) {
          this.connected = true;
          this._peerPresent = true;
          this._emit('connected', { role: this.role, code: this.roomCode });
          this._emit('status', 'Соперник подключён через Firebase!');
          this.send({ type: 'hello', ...helloMeta });
          this._startPing();
        } else if (!present && this._peerPresent) {
          this._peerPresent = false;
          this.connected = false;
          if (this._pingTimer) {
            clearInterval(this._pingTimer);
            this._pingTimer = null;
          }
          this._emit('disconnected', 'Соперник отключился.');
        }
      });

      // Reliable event stream from opponent
      this._listen(inEvRef.limitToLast(40), 'child_added', (snap) => {
        const msg = snap.val();
        if (!msg || typeof msg !== 'object') return;
        if (msg._ts && msg._ts < this._lastEventCut) return;
        this._emit('message', msg);
      });

      // Low-latency state channel
      if (this.role === 'host') {
        this._listen(ref.child('input'), 'value', (snap) => {
          const inp = snap.val();
          if (inp) this._emit('message', { type: 'input', inp });
        });
        this._listen(ref.child('ping/req'), 'value', (snap) => {
          const ts = snap.val();
          if (ts) ref.child('ping/res').set(ts).catch(() => {});
        });
      } else {
        this._listen(ref.child('snap'), 'value', (snap) => {
          const s = snap.val();
          if (s) this._emit('message', { type: 'snap', snap: s });
        });
        this._listen(ref.child('ping/res'), 'value', (snap) => {
          const ts = snap.val();
          if (typeof ts === 'number' && ts > 0) {
            this.pingMs = Math.max(1, Math.round(Date.now() - ts));
            this._emit('ping', this.pingMs);
          }
        });
      }
    }

    _startPing() {
      if (this._pingTimer) clearInterval(this._pingTimer);
      if (this.role !== 'guest') return;
      const sendPing = () => {
        if (this.connected && this.roomRef) {
          this.roomRef.child('ping/req').set(Date.now()).catch(() => {});
        }
      };
      this._pingTimer = setInterval(sendPing, 2200);
      sendPing();
    }

    send(payload) {
      if (!this.roomRef || !payload || typeof payload !== 'object') return;
      try {
        if (payload.type === 'snap' && this.role === 'host') {
          this.roomRef.child('snap').set(payload.snap);
          return;
        }
        if (payload.type === 'input' && this.role === 'guest') {
          this.roomRef.child('input').set(payload.inp);
          return;
        }
        // Prune old round event spam when starting a fresh round
        if (payload.type === 'roundStart' && this.role === 'host') {
          this.roomRef.child('ev_host').remove().catch(() => {});
          this.roomRef.child('ev_guest').remove().catch(() => {});
        }
        this.roomRef.child(`ev_${this.role}`).push({
          ...payload,
          _ts: Date.now(),
        });
      } catch (_) {}
    }
  }

  MR.net = new FirebaseNetworkClient();
  MR.cleanRoomCode = cleanCode;
})(window);
