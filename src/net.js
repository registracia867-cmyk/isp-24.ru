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

  const RTC_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  };

  class HybridNetworkClient {
    constructor() {
      this.app = null;
      this.db = null;
      this.roomRef = null;
      this.role = null; // 'host' | 'guest' | null
      this.roomCode = '';
      this.connected = false;
      this.transport = 'firebase'; // 'firebase' | 'webrtc'
      this.pingMs = null;
      this._pingTimer = null;
      this._listeners = [];
      this.handlers = {};
      this._peerPresent = false;
      this._lastEventCut = 0;

      // Native WebRTC peer & dual data channels (no PeerJS needed!)
      this.pc = null;
      this.dcFast = null; // unordered, maxRetransmits=0 (UDP-like for snap/input/ping)
      this.dcRel = null;  // ordered reliable (roundStart/draft/matchEnd/hello/char)
      this._pendingIce = [];
      this._rtcStarted = false;
      this._rtcFallbackTimer = null;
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

    _closeRtc() {
      if (this._rtcFallbackTimer) {
        clearTimeout(this._rtcFallbackTimer);
        this._rtcFallbackTimer = null;
      }
      this._rtcStarted = false;
      this._pendingIce = [];
      if (this.dcFast) {
        try { this.dcFast.close(); } catch (_) {}
        this.dcFast = null;
      }
      if (this.dcRel) {
        try { this.dcRel.close(); } catch (_) {}
        this.dcRel = null;
      }
      if (this.pc) {
        try { this.pc.close(); } catch (_) {}
        this.pc = null;
      }
      if (this.transport === 'webrtc') {
        this.transport = 'firebase';
        this._emit('transport', 'firebase');
      }
    }

    destroy() {
      if (this._pingTimer) {
        clearInterval(this._pingTimer);
        this._pingTimer = null;
      }
      this._closeRtc();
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
      this.transport = 'firebase';
    }

    createRoom(initialCharId, roundsToWin) {
      this.destroy();
      if (!this._ensureDb()) return;

      const code = genCode(5);
      this.role = 'host';
      this.roomCode = code;
      this.roomRef = this.db.ref(`rooms/${code}`);
      this._lastEventCut = Date.now() - 500;
      this._emit('status', 'Создаём комнату...');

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

      this._listen(ref.child(`presence/${oppRole}`), 'value', (snap) => {
        const present = !!snap.val();
        if (present && !this.connected) {
          this.connected = true;
          this._peerPresent = true;
          this._emit('connected', { role: this.role, code: this.roomCode });
          this._emit('status', 'Соперник подключён! Устанавливаем прямой P2P-канал...');
          this.send({ type: 'hello', ...helloMeta });
          this._startPing();
          this._startWebRTC(ref);
        } else if (!present && this._peerPresent) {
          this._peerPresent = false;
          this.connected = false;
          if (this._pingTimer) {
            clearInterval(this._pingTimer);
            this._pingTimer = null;
          }
          this._closeRtc();
          this._emit('disconnected', 'Соперник отключился.');
        }
      });

      // Reliable Firebase fallback event stream
      this._listen(inEvRef.limitToLast(40), 'child_added', (snap) => {
        const msg = snap.val();
        if (!msg || typeof msg !== 'object') return;
        if (msg._ts && msg._ts < this._lastEventCut) return;
        this._emit('message', msg);
      });

      // Firebase fallback state channel (ignored automatically once direct WebRTC is live!)
      if (this.role === 'host') {
        this._listen(ref.child('input'), 'value', (snap) => {
          if (this.transport === 'webrtc') return;
          const inp = snap.val();
          if (inp) this._emit('message', { type: 'input', inp });
        });
        this._listen(ref.child('ping/req'), 'value', (snap) => {
          if (this.transport === 'webrtc') return;
          const ts = snap.val();
          if (ts) ref.child('ping/res').set(ts).catch(() => {});
        });
      } else {
        this._listen(ref.child('snap'), 'value', (snap) => {
          if (this.transport === 'webrtc') return;
          const s = snap.val();
          if (s) this._emit('message', { type: 'snap', snap: s });
        });
        this._listen(ref.child('ping/res'), 'value', (snap) => {
          if (this.transport === 'webrtc') return;
          const ts = snap.val();
          if (typeof ts === 'number' && ts > 0) {
            this.pingMs = Math.max(1, Math.round(Date.now() - ts));
            this._emit('ping', { ms: this.pingMs, transport: this.transport });
          }
        });
      }
    }

    _wireChannel(ch, isFast) {
      ch.onopen = () => {
        if (this.dcFast && this.dcFast.readyState === 'open' && this.dcRel && this.dcRel.readyState === 'open') {
          if (this._rtcFallbackTimer) {
            clearTimeout(this._rtcFallbackTimer);
            this._rtcFallbackTimer = null;
          }
          this.transport = 'webrtc';
          this._emit('transport', 'webrtc');
          this._emit('status', 'Прямой P2P (WebRTC UDP) активен — минимальный пинг!');
          // Trigger instant ping measurement over P2P
          if (this.role === 'guest') {
            try { this.dcFast.send(JSON.stringify({ type: 'rping', ts: performance.now() })); } catch (_) {}
          }
        }
      };

      ch.onclose = () => {
        if (this.transport === 'webrtc') {
          this.transport = 'firebase';
          this._emit('transport', 'firebase');
          this._emit('status', 'P2P прервался — переключено на резерв Firebase.');
        }
      };

      ch.onmessage = (ev) => {
        if (typeof ev.data !== 'string') return;
        let msg;
        try { msg = JSON.parse(ev.data); } catch (_) { return; }
        if (!msg || typeof msg !== 'object') return;

        if (isFast && msg.type === 'rping') {
          try { this.dcFast.send(JSON.stringify({ type: 'rpong', ts: msg.ts })); } catch (_) {}
          return;
        }
        if (isFast && msg.type === 'rpong') {
          this.pingMs = Math.max(1, Math.round(performance.now() - msg.ts));
          this._emit('ping', { ms: this.pingMs, transport: 'webrtc' });
          return;
        }
        this._emit('message', msg);
      };
    }

    async _flushIce() {
      if (!this.pc || !this.pc.remoteDescription) return;
      const q = this._pendingIce.splice(0, this._pendingIce.length);
      for (const cand of q) {
        try { await this.pc.addIceCandidate(cand); } catch (_) {}
      }
    }

    async _startWebRTC(ref) {
      if (this._rtcStarted) return;
      if (typeof root.RTCPeerConnection !== 'function') {
        this._emit('status', 'Браузер без WebRTC — играем через Firebase.');
        return;
      }
      this._rtcStarted = true;
      const rtcRef = ref.child('rtc');
      const myIceRef = rtcRef.child(`ice_${this.role}`);
      const oppRole = this.role === 'host' ? 'guest' : 'host';
      const oppIceRef = rtcRef.child(`ice_${oppRole}`);

      const pc = new root.RTCPeerConnection(RTC_CONFIG);
      this.pc = pc;

      pc.onicecandidate = (e) => {
        if (e.candidate && this.roomRef === ref) {
          myIceRef.push(e.candidate.toJSON()).catch(() => {});
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          if (this.transport === 'webrtc') {
            this.transport = 'firebase';
            this._emit('transport', 'firebase');
            this._emit('status', 'Сеть сменилась — работаем через резерв Firebase.');
          }
        }
      };

      this._rtcFallbackTimer = setTimeout(() => {
        if (this.transport !== 'webrtc' && this.connected) {
          this._emit('status', 'Прямой P2P заблокирован сетью — играем через Firebase.');
        }
      }, 6500);

      // Listen for remote ICE candidates (buffered safely until remoteDescription exists!)
      this._listen(oppIceRef, 'child_added', async (snap) => {
        const cand = snap.val();
        if (!cand || this.pc !== pc) return;
        if (pc.remoteDescription) {
          try { await pc.addIceCandidate(cand); } catch (_) {}
        } else {
          this._pendingIce.push(cand);
        }
      });

      try {
        if (this.role === 'host') {
          await rtcRef.remove().catch(() => {});
          // Host creates BOTH DataChannels: fast unreliable UDP + ordered reliable
          this.dcFast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 });
          this.dcRel = pc.createDataChannel('rel', { ordered: true });
          this._wireChannel(this.dcFast, true);
          this._wireChannel(this.dcRel, false);

          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await rtcRef.child('offer').set({ type: offer.type, sdp: offer.sdp });

          this._listen(rtcRef.child('answer'), 'value', async (snap) => {
            const ans = snap.val();
            if (!ans || this.pc !== pc || pc.remoteDescription) return;
            try {
              await pc.setRemoteDescription(ans);
              await this._flushIce();
            } catch (_) {}
          });
        } else {
          pc.ondatachannel = (ev) => {
            if (ev.channel.label === 'fast') {
              this.dcFast = ev.channel;
              this._wireChannel(this.dcFast, true);
            } else if (ev.channel.label === 'rel') {
              this.dcRel = ev.channel;
              this._wireChannel(this.dcRel, false);
            }
          };

          this._listen(rtcRef.child('offer'), 'value', async (snap) => {
            const offer = snap.val();
            if (!offer || this.pc !== pc || pc.remoteDescription) return;
            try {
              await pc.setRemoteDescription(offer);
              await this._flushIce();
              const ans = await pc.createAnswer();
              await pc.setLocalDescription(ans);
              await rtcRef.child('answer').set({ type: ans.type, sdp: ans.sdp });
            } catch (_) {}
          });
        }
      } catch (_) {
        this._emit('status', 'Не удалось поднять P2P — играем через Firebase.');
      }
    }

    _startPing() {
      if (this._pingTimer) clearInterval(this._pingTimer);
      if (this.role !== 'guest') return;
      const sendPing = () => {
        if (!this.connected) return;
        if (this.transport === 'webrtc' && this.dcFast && this.dcFast.readyState === 'open') {
          try { this.dcFast.send(JSON.stringify({ type: 'rping', ts: performance.now() })); } catch (_) {}
        } else if (this.roomRef) {
          this.roomRef.child('ping/req').set(Date.now()).catch(() => {});
        }
      };
      this._pingTimer = setInterval(sendPing, 2000);
      sendPing();
    }

    send(payload) {
      if (!payload || typeof payload !== 'object') return;
      const isFastMsg = payload.type === 'snap' || payload.type === 'input';

      // PRIMARY PATH: Direct WebRTC DataChannel (UDP, 10–40ms, zero Firebase quota!)
      if (this.transport === 'webrtc') {
        const ch = isFastMsg ? this.dcFast : this.dcRel;
        if (ch && ch.readyState === 'open') {
          try {
            ch.send(JSON.stringify(payload));
            return;
          } catch (_) {}
        }
      }

      // FALLBACK PATH: Firebase Realtime Database relay
      if (!this.roomRef) return;
      try {
        if (payload.type === 'snap' && this.role === 'host') {
          this.roomRef.child('snap').set(payload.snap);
          return;
        }
        if (payload.type === 'input' && this.role === 'guest') {
          this.roomRef.child('input').set(payload.inp);
          return;
        }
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

  MR.net = new HybridNetworkClient();
  MR.cleanRoomCode = cleanCode;
})(window);
