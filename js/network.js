window.BeeGame = window.BeeGame || {};

(function (G) {
    const PLAYER_COLORS = ['#FBBF24', '#38BDF8', '#FB7185', '#A78BFA', '#34D399', '#F97316', '#F472B6', '#FACC15'];
    const RU_MAP = {
        'А':'A','Б':'B','В':'V','Г':'G','Д':'D','Е':'E','Ё':'E','Ж':'ZH','З':'Z','И':'I','Й':'Y',
        'К':'K','Л':'L','М':'M','Н':'N','О':'O','П':'P','Р':'R','С':'S','Т':'T','У':'U','Ф':'F',
        'Х':'H','Ц':'C','Ч':'CH','Ш':'SH','Щ':'SCH','Ъ':'','Ы':'Y','Ь':'','Э':'E','Ю':'YU','Я':'YA'
    };

    function sanitizeRoomCode(raw) {
        const upper = String(raw || 'ISP24').trim().toUpperCase();
        let translit = '';
        for (const ch of upper) translit += RU_MAP[ch] !== undefined ? RU_MAP[ch] : ch;
        return translit.replace(/[^A-Z0-9_-]/g, '').slice(0, 14) || 'ISP24';
    }

    const remotePlayers = new Map();
    const playersDataMap = new Map();
    let db = null, roomRef = null, myPlayerRef = null;
    let stateSendTimer = 0, hornetSendTimer = 0, bossSendTimer = 0, uiPanelTimer = 0, hostCheckTimer = 0;
    let myContributed = 0, myColor = '#FBBF24';
    let lastKnownLevel = 1, lastCompletedCount = 0, lastStungTs = 0;

    const network = { myId: null, isHost: false, connected: false, roomCode: 'ISP24' };

    function initFirebaseApp() {
        if (db) return true;
        if (typeof firebase === 'undefined') return 'SDK Firebase не загрузился.';
        const cfg = window.FIREBASE_CONFIG;
        if (!cfg || !cfg.databaseURL) return 'Проверьте js/firebase-config.js.';
        try {
            if (!firebase.apps.length) firebase.initializeApp(cfg);
            db = firebase.database();
            return true;
        } catch (err) { return 'Ошибка Firebase: ' + (err.message || err); }
    }

    function createRemoteBee(pData) {
        const built = G.player.createBeeMesh(pData.color || '#38BDF8', pData.skin || 'classic');
        const nameTag = G.textures.createNameTagSprite(pData.name || 'Пчёлка', pData.color || '#38BDF8');
        nameTag.position.set(0, 1.15, 0);
        built.group.add(nameTag);
        built.group.position.set(pData.x || 0, pData.y || 4, pData.z || 10);
        G.world.scene.add(built.group);
        return {
            id: pData.id, name: pData.name, color: pData.color, skin: pData.skin || 'classic',
            ...built,
            targetPos: new THREE.Vector3(pData.x || 0, pData.y || 4, pData.z || 10),
            targetYaw: pData.yaw || 0,
            boosting: false,
            nectarRatio: 0
        };
    }

    function removeRemoteBee(id) {
        const rp = remotePlayers.get(id);
        if (rp) { G.world.scene.remove(rp.group); remotePlayers.delete(id); }
    }

    function recalculateHost() {
        const now = Date.now();
        const activeIds = [];
        for (const [id, p] of playersDataMap.entries()) {
            if (id === network.myId || (now - (p.localSeenAt || now)) < 15000) {
                activeIds.push(id);
            } else {
                removeRemoteBee(id);
                playersDataMap.delete(id);
            }
        }
        activeIds.sort();
        const wasHost = network.isHost;
        network.isHost = activeIds.length > 0 && activeIds[0] === network.myId;
        if (network.isHost && !wasHost) G.hornets.syncSoloCount(G.player.level);
    }

    function joinRoom(nickname, rawRoomCode, onSuccess, onError, onStatus) {
        const initRes = initFirebaseApp();
        if (initRes !== true) { onError(initRes); return; }

        const roomCode = sanitizeRoomCode(rawRoomCode);
        const myId = 'bee_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
        myColor = PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
        myContributed = 0;

        network.myId = myId;
        network.roomCode = roomCode;
        G.state.roomCode = roomCode;
        G.state.nickname = nickname;
        if (onStatus) onStatus(`Подключение к "${roomCode}"...`);

        roomRef = db.ref('rooms/' + roomCode);
        myPlayerRef = roomRef.child('players/' + myId);
        myPlayerRef.onDisconnect().remove();

        myPlayerRef.set({
            id: myId, name: nickname, color: myColor, skin: G.player.activeSkin,
            x: Number(G.player.pos.x.toFixed(1)), y: Number(G.player.pos.y.toFixed(1)), z: Number(G.player.pos.z.toFixed(1)),
            yaw: Number(G.player.yaw.toFixed(2)), nectar: 0, maxNectar: G.player.maxNectar,
            boosting: false, insideHive: false, contributed: 0,
            updatedAt: firebase.database.ServerValue.TIMESTAMP
        }).then(() => {
            network.connected = true;
            subscribeToRoom();
            onSuccess({ room: roomCode });
        }).catch(err => onError('Ошибка Firebase: ' + (err.message || err)));
    }

    function handlePlayerSnap(snap) {
        const p = snap.val();
        const id = snap.key;
        if (!p || !id) return;
        p.id = id;
        p.localSeenAt = Date.now();
        playersDataMap.set(id, p);

        if (id !== network.myId) {
            let rp = remotePlayers.get(id);
            if (!rp || rp.skin !== (p.skin || 'classic')) {
                if (rp) removeRemoteBee(id);
                rp = createRemoteBee(p);
                remotePlayers.set(id, rp);
                G.ui.addChatSystemMessage(`🐝 ${p.name || 'Пчёлка'} залетел(а) на луг`);
            }
            rp.targetPos.set(p.x || 0, p.y || 4, p.z || 10);
            rp.targetYaw = p.yaw || 0;
            rp.boosting = Boolean(p.boosting);
            rp.nectarRatio = p.maxNectar > 0 ? (p.nectar || 0) / p.maxNectar : 0;
        }
    }

    function subscribeToRoom() {
        const playersRef = roomRef.child('players');
        playersRef.on('child_added', (s) => { handlePlayerSnap(s); recalculateHost(); });
        playersRef.on('child_changed', (s) => { handlePlayerSnap(s); });
        playersRef.on('child_removed', (s) => {
            const left = remotePlayers.get(s.key);
            if (left) G.ui.addChatSystemMessage(`👋 ${left.name || 'Пчёлка'} вышел(ла)`);
            removeRemoteBee(s.key);
            playersDataMap.delete(s.key);
            recalculateHost();
        });

        roomRef.child('hive').on('value', (snap) => {
            const hive = snap.val();
            if (!hive) return;
            const cells = Array.isArray(hive.cells) ? hive.cells : new Array(19).fill(0);
            const level = hive.level || 1;
            const totalFilled = cells.filter(v => v >= 0.999).length;
            for (let i = 0; i < 19; i++) G.world.setCellFill(i, cells[i] || 0);

            if (totalFilled > lastCompletedCount && level === lastKnownLevel) {
                G.player.rewardCellComplete();
                G.audio.playCellComplete();
            }
            if (level > lastKnownLevel) {
                G.player.level = level;
                G.player.rewardFrameComplete(level);
                G.audio.playHarvestFanfare();
                G.player.spawnFrameSalute();
                if (network.isHost && !G.bosses.getActive()) G.bosses.spawnBossForLevel(level);
            }
            lastKnownLevel = level;
            lastCompletedCount = totalFilled;
            G.player.level = level;
            G.player.totalCellsFilled = totalFilled;
            G.world.syncHiveTiers(level);
        });

        roomRef.child('hiveMeta').on('value', (snap) => {
            const meta = snap.val();
            if (meta) G.player.applyNetworkHiveMeta(meta);
        });

        // Общая прочность улья для всей команды
        roomRef.child('hiveHp').on('value', (snap) => {
            const hpData = snap.val();
            if (!hpData) return;
            if (hpData.maxHp) G.state.hiveMaxHp = hpData.maxHp;
            if (hpData.hp !== undefined) G.state.hiveHp = hpData.hp;
        });

        // Общий Game Over (разрушение улья и смерть Королевы) и общий рестарт команды
        roomRef.child('gameOver').on('value', (snap) => {
            const go = snap.val();
            if (go && go.destroyed) {
                if (!G.state.gameOver) {
                    G.bosses.triggerHiveDestroyed(go.by || 'Враги', true);
                }
            } else if (!go && G.state.gameOver) {
                // Команда перезапустила игру!
                G.player.fullRestartAfterGameOver();
                G.ui.addChatSystemMessage('🔄 Команда начала новую оборону улья!');
            }
        });

        // Командный урон по шершням от всех пчёл (хост применяет и удаляет событие)
        roomRef.child('hornetHits').on('child_added', (snap) => {
            if (!network.isHost) return;
            const hit = snap.val();
            snap.ref.remove();
            if (hit && hit.hornetId !== undefined && hit.dmg > 0) {
                G.hornets.damageHornet(hit.hornetId, hit.dmg, false);
            }
        });

        roomRef.child('hornets').on('value', (snap) => {
            if (network.isHost) return;
            const list = snap.val();
            if (Array.isArray(list)) G.hornets.applyNetworkHornets(list);
        });

        roomRef.child('boss').on('value', (snap) => G.bosses.applyNetworkBoss(snap.val()));

        roomRef.child('stings/' + network.myId).on('value', (snap) => {
            const st = snap.val();
            if (st && st.ts && st.ts > lastStungTs) {
                lastStungTs = st.ts;
                G.player.onStung(st.hx || 0, st.hz || 0);
            }
        });

        roomRef.child('chat').limitToLast(30).on('child_added', (snap) => {
            const msg = snap.val();
            if (msg && msg.text) G.ui.appendChatMessage(msg);
        });
    }

    function sendChatMessage(text) {
        const clean = String(text || '').trim().slice(0, 140);
        if (!clean) return;
        const payload = { sender: G.state.nickname || 'Пчёлка', color: myColor, text: clean, ts: Date.now() };
        if (G.state.multiplayer && roomRef) roomRef.child('chat').push(payload);
        else G.ui.appendChatMessage(payload);
    }

    function syncHiveMeta(meta) {
        if (!roomRef || !meta) return;
        roomRef.child('hiveMeta').set(meta);
    }

    function syncHiveHp(hp, maxHp) {
        if (!roomRef) return;
        roomRef.child('hiveHp').set({
            hp: Math.max(0, Math.round(hp)),
            maxHp: Math.max(100, Math.round(maxHp || G.state.hiveMaxHp))
        });
    }

    function publishGameOver(byName) {
        if (!roomRef) return;
        roomRef.child('gameOver').set({
            destroyed: true,
            by: byName || 'Враги',
            ts: Date.now()
        });
    }

    function restartMultiplayerRoom() {
        if (!roomRef) return;
        roomRef.child('boss').remove();
        roomRef.child('hive').set({ level: 1, cells: new Array(19).fill(0) });
        roomRef.child('hiveMeta').set({ hiveUpgradeLevel: 1, structures: { turret: 0, sticky_trap: 0, palisade: 0, greenhouse: 0 } });
        roomRef.child('hiveHp').set({ hp: G.CONFIG.HIVE_MAX_HP, maxHp: G.CONFIG.HIVE_MAX_HP });
        roomRef.child('gameOver').remove();
        G.player.fullRestartAfterGameOver();
    }

    function sendHornetDamage(hornetId, dmg) {
        if (!roomRef || dmg <= 0) return;
        roomRef.child('hornetHits').push({ hornetId, dmg: Math.round(dmg), by: network.myId });
    }

    function sendSystemChat(text) {
        if (G.state.multiplayer && roomRef) {
            roomRef.child('chat').push({ sender: '', color: '#F87171', text, system: true, ts: Date.now() });
        } else {
            G.ui.addChatSystemMessage(text);
        }
    }

    function getTeamSynergy() {
        const online = getOnlineCount();
        return Number(Math.min(2.5, 1 + (online - 1) * 0.15).toFixed(2));
    }

    function sendDeposit(amount) {
        if (!roomRef || amount <= 0) return;
        myContributed += amount;
        const online = getOnlineCount();
        roomRef.child('hive').transaction((hive) => {
            if (!hive) hive = { level: 1, cells: new Array(19).fill(0) };
            if (!Array.isArray(hive.cells) || hive.cells.length < 19) hive.cells = new Array(19).fill(0);
            const idx = hive.cells.findIndex(v => v < 0.999);
            if (idx === -1) return hive;
            const cellCost = G.getCellNectarCost(hive.level || 1, G.state.hiveUpgradeLevel, online);
            hive.cells[idx] = Math.min(1, (hive.cells[idx] || 0) + amount / cellCost);
            if (hive.cells[idx] >= 0.999) hive.cells[idx] = 1;
            if (hive.cells.filter(v => v >= 0.999).length >= 19) {
                hive.level = (hive.level || 1) + 1;
                hive.cells = new Array(19).fill(0);
            }
            return hive;
        });
    }

    function publishBossSpawn(bossData) {
        if (roomRef && bossData) roomRef.child('boss').set(bossData);
    }

    function sendBossDamage(damage) {
        if (!roomRef || damage <= 0) return;
        roomRef.child('boss').transaction((b) => {
            if (!b || b.hp <= 0) return b;
            b.hp = Math.max(0, b.hp - damage);
            b.lastHitBy = G.state.nickname;
            return b;
        });
    }

    function getOnlineCount() { return Math.max(1, playersDataMap.size); }

    function getHostClients() {
        const list = [];
        for (const [id, p] of playersDataMap.entries()) if (id !== network.myId && p) list.push(p);
        return list;
    }

    function notifyClientStung(clientId, hx, hz) {
        if (roomRef) roomRef.child('stings/' + clientId).set({ hx: Number(hx.toFixed(1)), hz: Number(hz.toFixed(1)), ts: Date.now() });
    }

    function updateNetwork(dt, elapsed) {
        if (!G.state.multiplayer || !G.state.started || !network.connected) return;

        stateSendTimer -= dt;
        if (stateSendTimer <= 0 && myPlayerRef) {
            stateSendTimer = 0.13;
            myPlayerRef.update({
                x: Number(G.player.pos.x.toFixed(1)),
                y: Number(G.player.pos.y.toFixed(1)),
                z: Number(G.player.pos.z.toFixed(1)),
                yaw: Number(G.player.yaw.toFixed(2)),
                skin: G.player.activeSkin,
                nectar: Math.round(G.player.nectar),
                maxNectar: G.player.maxNectar,
                boosting: G.player.boosting,
                insideHive: G.state.isInsideHive,
                contributed: Math.round(myContributed),
                updatedAt: firebase.database.ServerValue.TIMESTAMP
            });
        }

        hostCheckTimer -= dt;
        if (hostCheckTimer <= 0) { hostCheckTimer = 3.0; recalculateHost(); }

        uiPanelTimer -= dt;
        if (uiPanelTimer <= 0) {
            uiPanelTimer = 1.0;
            G.ui.updatePlayersPanel(Array.from(playersDataMap.values()), network.myId);
        }

        if (network.isHost && roomRef) {
            hornetSendTimer -= dt;
            if (hornetSendTimer <= 0) {
                hornetSendTimer = 0.15;
                roomRef.child('hornets').set(G.hornets.serializeHornets());
            }
            const activeBoss = G.bosses.getActive();
            if (activeBoss && activeBoss.hp > 0) {
                bossSendTimer -= dt;
                if (bossSendTimer <= 0) {
                    bossSendTimer = 0.15;
                    roomRef.child('boss').update({
                        x: Number(activeBoss.pos.x.toFixed(1)),
                        y: Number(activeBoss.pos.y.toFixed(1)),
                        z: Number(activeBoss.pos.z.toFixed(1)),
                        yaw: Number(activeBoss.yaw.toFixed(2))
                    });
                }
            }
        }

        const lf = Math.min(1, dt * 10);
        for (const rp of remotePlayers.values()) {
            rp.group.position.lerp(rp.targetPos, lf);
            rp.group.rotation.y += G.angleDiff(rp.targetYaw, rp.group.rotation.y) * lf;
            const wa = Math.sin(elapsed * (rp.boosting ? 56 : 38)) * 0.7;
            rp.wingL.rotation.z = -wa + 0.15;
            rp.wingR.rotation.z = wa - 0.15;
            const bs = 0.01 + rp.nectarRatio * 1.1;
            rp.pollenBags.forEach(b => b.scale.setScalar(bs));
        }
    }

    network.sanitizeRoomCode = sanitizeRoomCode;
    network.joinRoom = joinRoom;
    network.sendChatMessage = sendChatMessage;
    network.syncHiveMeta = syncHiveMeta;
    network.syncHiveHp = syncHiveHp;
    network.publishGameOver = publishGameOver;
    network.restartMultiplayerRoom = restartMultiplayerRoom;
    network.sendHornetDamage = sendHornetDamage;
    network.sendSystemChat = sendSystemChat;
    network.getTeamSynergy = getTeamSynergy;
    network.sendDeposit = sendDeposit;
    network.publishBossSpawn = publishBossSpawn;
    network.sendBossDamage = sendBossDamage;
    network.getOnlineCount = getOnlineCount;
    network.getHostClients = getHostClients;
    network.getRemotePlayersList = function () {
        const arr = [];
        for (const rp of remotePlayers.values()) {
            arr.push({ x: rp.group.position.x, z: rp.group.position.z, color: rp.color || '#38BDF8' });
        }
        return arr;
    };
    network.notifyClientStung = notifyClientStung;
    network.updateNetwork = updateNetwork;

    G.network = network;
})(window.BeeGame);
