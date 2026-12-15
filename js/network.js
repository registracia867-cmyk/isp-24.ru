window.BeeGame = window.BeeGame || {};

(function (G) {
    const PEER_PREFIX = 'bee3d-isp24-room-';
    const PLAYER_COLORS = [
        '#FBBF24', '#38BDF8', '#FB7185', '#A78BFA',
        '#34D399', '#F97316', '#F472B6', '#FACC15'
    ];

    const remotePlayers = new Map();
    const hostClients = new Map(); // Только у хоста: peerId -> { conn, id, name, color, x, y, z, yaw, nectar, maxNectar, boosting, contributed, invulnUntil }

    let peer = null;
    let hostConn = null; // Только у клиента
    let tickTimer = 0;
    let colorCounter = 1;

    const hostHive = {
        level: 1,
        cells: new Array(19).fill(0),
        totalCellsFilled: 0,
        resetting: false,
        hostContributed: 0
    };

    const network = {
        myId: null,
        isHost: false,
        connected: false,
        roomCode: 'ISP24'
    };

    function sanitizeRoomCode(raw) {
        const clean = String(raw || 'ISP24').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14);
        return clean || 'ISP24';
    }

    function createRemoteBee(pData) {
        const built = G.player.createBeeMesh(pData.color || '#38BDF8');
        const nameTag = G.textures.createNameTagSprite(pData.name || 'Пчёлка', pData.color || '#38BDF8');
        nameTag.position.set(0, 1.15, 0);
        built.group.add(nameTag);
        built.group.position.set(pData.x || 0, pData.y || 4, pData.z || 10);
        G.world.scene.add(built.group);

        return {
            id: pData.id,
            name: pData.name,
            color: pData.color,
            ...built,
            targetPos: new THREE.Vector3(pData.x || 0, pData.y || 4, pData.z || 10),
            targetYaw: pData.yaw || 0,
            boosting: false,
            nectarRatio: 0
        };
    }

    function removeRemoteBee(id) {
        const rp = remotePlayers.get(id);
        if (rp) {
            G.world.scene.remove(rp.group);
            remotePlayers.delete(id);
        }
    }

    function hostBroadcast(payload, excludeId = null) {
        for (const [pid, client] of hostClients.entries()) {
            if (pid !== excludeId && client.conn && client.conn.open) {
                try { client.conn.send(payload); } catch (e) {}
            }
        }
    }

    function getHostFullRoster() {
        const list = [{
            id: network.myId,
            name: G.state.nickname,
            color: '#FBBF24',
            x: Number(G.player.pos.x.toFixed(2)),
            y: Number(G.player.pos.y.toFixed(2)),
            z: Number(G.player.pos.z.toFixed(2)),
            yaw: Number(G.player.yaw.toFixed(2)),
            nectar: Math.round(G.player.nectar),
            maxNectar: G.player.maxNectar,
            boosting: G.player.boosting,
            contributed: Math.round(hostHive.hostContributed)
        }];

        for (const c of hostClients.values()) {
            list.push({
                id: c.id,
                name: c.name,
                color: c.color,
                x: c.x,
                y: c.y,
                z: c.z,
                yaw: c.yaw,
                nectar: c.nectar,
                maxNectar: c.maxNectar,
                boosting: c.boosting,
                contributed: Math.round(c.contributed)
            });
        }
        return list;
    }

    function hostApplyDeposit(amount, playerName, clientObj) {
        if (amount <= 0 || hostHive.resetting) return;
        if (clientObj) clientObj.contributed += amount;
        else hostHive.hostContributed += amount;

        const idx = hostHive.cells.findIndex(v => v < 0.999);
        if (idx === -1) return;

        const wasComplete = hostHive.cells[idx] >= 0.999;
        hostHive.cells[idx] = Math.min(1, hostHive.cells[idx] + amount / G.CONFIG.CELL_NECTAR_COST);
        let completedCellIndex = -1;
        if (!wasComplete && hostHive.cells[idx] >= 0.999) {
            hostHive.cells[idx] = 1;
            hostHive.totalCellsFilled = hostHive.cells.filter(v => v >= 0.999).length;
            completedCellIndex = idx;
        }

        // Обновляем локально у хоста
        G.world.setCellFill(idx, hostHive.cells[idx]);
        G.player.totalCellsFilled = hostHive.totalCellsFilled;
        G.player.level = hostHive.level;
        if (completedCellIndex >= 0) {
            G.audio.playCellComplete();
            const cell = G.world.honeycombCells[completedCellIndex];
            if (cell) G.player.spawnCellBurst(cell.worldPos);
        }

        hostBroadcast({
            type: 'hive_update',
            cellIndex: idx,
            cellFill: hostHive.cells[idx],
            completedCellIndex,
            totalCellsFilled: hostHive.totalCellsFilled,
            level: hostHive.level,
            byPlayer: playerName
        });

        if (hostHive.totalCellsFilled >= G.CONFIG.TOTAL_CELLS && !hostHive.resetting) {
            hostHive.resetting = true;
            hostHive.level++;
            G.player.level = hostHive.level;
            G.player.maxNectar = 100 + (hostHive.level - 1) * 25;
            G.player.speed = Math.min(22, 14.5 + (hostHive.level - 1) * 1.2);
            G.audio.playHarvestFanfare();
            G.player.spawnFrameSalute();
            G.ui.showToast(`👑 РАМКА ЗАПОЛНЕНА! Последнюю соту закрыл(а) ${playerName}!`);

            hostBroadcast({
                type: 'frame_complete',
                newLevel: hostHive.level,
                byPlayer: playerName
            });

            setTimeout(() => {
                hostHive.cells = new Array(19).fill(0);
                hostHive.totalCellsFilled = 0;
                hostHive.resetting = false;
                G.player.totalCellsFilled = 0;
                G.world.resetHoneycombs();
                G.hornets.syncSoloCount(hostHive.level);
                hostBroadcast({
                    type: 'hive_reset',
                    level: hostHive.level,
                    hornets: G.hornets.serializeHornets()
                });
            }, 2400);
        }
    }

    // =========================================================================
    // СОЗДАТЬ КОМНАТУ (ХОСТ)
    // =========================================================================
    function createRoom(nickname, rawRoomCode, onSuccess, onError) {
        if (typeof Peer === 'undefined') {
            onError('Библиотека PeerJS не загрузилась. Проверьте подключение к интернету.');
            return;
        }
        const roomCode = sanitizeRoomCode(rawRoomCode);
        const peerId = PEER_PREFIX + roomCode;

        if (peer) {
            try { peer.destroy(); } catch (e) {}
        }

        let settled = false;
        peer = new Peer(peerId, { debug: 1 });

        const timeout = setTimeout(() => {
            if (!settled) {
                settled = true;
                try { peer.destroy(); } catch (e) {}
                onError('Не удалось создать комнату. Попробуйте другой код комнаты.');
            }
        }, 8000);

        peer.on('open', (id) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);

            network.myId = id;
            network.isHost = true;
            network.connected = true;
            network.roomCode = roomCode;
            G.state.roomCode = roomCode;
            G.state.nickname = nickname;

            hostHive.level = 1;
            hostHive.cells = new Array(19).fill(0);
            hostHive.totalCellsFilled = 0;
            hostHive.resetting = false;
            hostHive.hostContributed = 0;

            G.hornets.syncSoloCount(1);
            G.ui.updatePlayersPanel(getHostFullRoster(), network.myId);
            onSuccess({ room: roomCode, isHost: true });
        });

        peer.on('connection', (conn) => {
            conn.on('data', (msg) => {
                if (!msg || typeof msg !== 'object') return;

                if (msg.type === 'join') {
                    const color = PLAYER_COLORS[(colorCounter++) % PLAYER_COLORS.length];
                    const name = String(msg.name || 'Пчёлка').trim().slice(0, 16) || 'Пчёлка';
                    const clientObj = {
                        conn,
                        id: conn.peer,
                        name,
                        color,
                        x: (Math.random() - 0.5) * 6,
                        y: 4.2,
                        z: 10 + Math.random() * 3,
                        yaw: Math.PI,
                        nectar: 0,
                        maxNectar: 100 + (hostHive.level - 1) * 25,
                        boosting: false,
                        contributed: 0,
                        invulnUntil: 0
                    };
                    hostClients.set(conn.peer, clientObj);

                    if (!remotePlayers.has(conn.peer)) {
                        remotePlayers.set(conn.peer, createRemoteBee(clientObj));
                    }

                    conn.send({
                        type: 'welcome',
                        id: conn.peer,
                        room: network.roomCode,
                        color,
                        hive: {
                            level: hostHive.level,
                            cells: hostHive.cells,
                            totalCellsFilled: hostHive.totalCellsFilled
                        },
                        players: getHostFullRoster(),
                        hornets: G.hornets.serializeHornets()
                    });

                    hostBroadcast({
                        type: 'player_joined',
                        player: {
                            id: clientObj.id,
                            name: clientObj.name,
                            color: clientObj.color,
                            x: clientObj.x,
                            y: clientObj.y,
                            z: clientObj.z,
                            yaw: clientObj.yaw
                        }
                    }, conn.peer);

                    G.ui.showToast(`🐝 ${name} присоединился к комнате!`);
                    G.ui.updatePlayersPanel(getHostFullRoster(), network.myId);
                } else if (msg.type === 'state') {
                    const c = hostClients.get(conn.peer);
                    if (!c) return;
                    c.x = Number(msg.x) || 0;
                    c.y = Number(msg.y) || 4;
                    c.z = Number(msg.z) || 10;
                    c.yaw = Number(msg.yaw) || 0;
                    c.nectar = Number(msg.nectar) || 0;
                    c.maxNectar = Number(msg.maxNectar) || 100;
                    c.boosting = Boolean(msg.boosting);

                    const rp = remotePlayers.get(conn.peer);
                    if (rp) {
                        rp.targetPos.set(c.x, c.y, c.z);
                        rp.targetYaw = c.yaw;
                        rp.boosting = c.boosting;
                        rp.nectarRatio = c.maxNectar > 0 ? c.nectar / c.maxNectar : 0;
                    }
                } else if (msg.type === 'deposit') {
                    const c = hostClients.get(conn.peer);
                    if (!c) return;
                    const amt = Math.max(0, Math.min(20, Number(msg.amount) || 0));
                    hostApplyDeposit(amt, c.name, c);
                }
            });

            conn.on('close', () => {
                const c = hostClients.get(conn.peer);
                if (c) {
                    hostClients.delete(conn.peer);
                    removeRemoteBee(conn.peer);
                    hostBroadcast({ type: 'player_left', id: conn.peer, name: c.name });
                    G.ui.showToast(`👋 ${c.name} покинул(а) луг`);
                    G.ui.updatePlayersPanel(getHostFullRoster(), network.myId);
                }
            });
        });

        peer.on('error', (err) => {
            if (!settled) {
                settled = true;
                clearTimeout(timeout);
                if (err.type === 'unavailable-id') {
                    onError(`Комната "${roomCode}" уже создана! Нажмите «Войти в комнату» или выберите другой код.`);
                } else {
                    onError('Ошибка сети: ' + (err.message || err.type));
                }
            }
        });
    }

    // =========================================================================
    // ВОЙТИ В КОМНАТУ (КЛИЕНТ)
    // =========================================================================
    function joinRoom(nickname, rawRoomCode, onSuccess, onError) {
        if (typeof Peer === 'undefined') {
            onError('Библиотека PeerJS не загрузилась. Проверьте подключение к интернету.');
            return;
        }
        const roomCode = sanitizeRoomCode(rawRoomCode);
        const hostPeerId = PEER_PREFIX + roomCode;

        if (peer) {
            try { peer.destroy(); } catch (e) {}
        }

        let settled = false;
        peer = new Peer({ debug: 1 });

        const timeout = setTimeout(() => {
            if (!settled) {
                settled = true;
                try { peer.destroy(); } catch (e) {}
                onError(`Комната "${roomCode}" не найдена. Проверьте код или создайте её сами.`);
            }
        }, 8500);

        peer.on('open', (myId) => {
            network.myId = myId;
            network.isHost = false;
            network.roomCode = roomCode;
            G.state.nickname = nickname;

            hostConn = peer.connect(hostPeerId, { reliable: true });

            hostConn.on('open', () => {
                hostConn.send({ type: 'join', name: nickname });
            });

            hostConn.on('data', (msg) => {
                if (!msg || typeof msg !== 'object') return;

                if (msg.type === 'welcome') {
                    if (!settled) {
                        settled = true;
                        clearTimeout(timeout);
                    }
                    network.connected = true;
                    G.state.roomCode = msg.room;
                    G.player.level = msg.hive.level;
                    G.player.totalCellsFilled = msg.hive.totalCellsFilled;
                    G.player.maxNectar = 100 + (msg.hive.level - 1) * 25;

                    msg.hive.cells.forEach((fill, idx) => G.world.setCellFill(idx, fill));
                    G.hornets.clearHornets();
                    G.hornets.applyNetworkHornets(msg.hornets || []);
                    syncRemotePlayersList(msg.players || []);
                    onSuccess({ room: msg.room, isHost: false });
                } else if (msg.type === 'player_joined') {
                    if (msg.player && msg.player.id !== network.myId) {
                        if (!remotePlayers.has(msg.player.id)) {
                            remotePlayers.set(msg.player.id, createRemoteBee(msg.player));
                        }
                        G.ui.showToast(`🐝 ${msg.player.name} прилетел(а) на луг!`);
                    }
                } else if (msg.type === 'player_left') {
                    removeRemoteBee(msg.id);
                    G.ui.showToast(`👋 ${msg.name || 'Пчёлка'} покинул(а) луг`);
                } else if (msg.type === 'world_tick') {
                    syncRemotePlayersList(msg.players || []);
                    if (msg.hornets) G.hornets.applyNetworkHornets(msg.hornets);
                } else if (msg.type === 'hive_update') {
                    G.world.setCellFill(msg.cellIndex, msg.cellFill);
                    G.player.totalCellsFilled = msg.totalCellsFilled;
                    G.player.level = msg.level;
                    if (msg.completedCellIndex >= 0) {
                        G.audio.playCellComplete();
                        const cell = G.world.honeycombCells[msg.completedCellIndex];
                        if (cell) G.player.spawnCellBurst(cell.worldPos);
                    }
                } else if (msg.type === 'frame_complete') {
                    G.player.level = msg.newLevel;
                    G.player.maxNectar = 100 + (msg.newLevel - 1) * 25;
                    G.player.speed = Math.min(22, 14.5 + (msg.newLevel - 1) * 1.2);
                    G.audio.playHarvestFanfare();
                    G.player.spawnFrameSalute();
                    G.ui.showToast(`👑 РАМКА ЗАПОЛНЕНА! Последнюю соту закрыл(а) ${msg.byPlayer}!`);
                } else if (msg.type === 'hive_reset') {
                    G.player.totalCellsFilled = 0;
                    G.world.resetHoneycombs();
                    if (msg.hornets) G.hornets.applyNetworkHornets(msg.hornets);
                } else if (msg.type === 'player_stung') {
                    if (msg.playerId === network.myId) {
                        G.player.onStung(msg.hx, msg.hz);
                    }
                }
            });

            hostConn.on('close', () => {
                network.connected = false;
                if (G.state.started && G.state.multiplayer) {
                    G.ui.showToast('⚠️ Создатель комнаты вышел из игры');
                }
            });
        });

        peer.on('error', (err) => {
            if (!settled) {
                settled = true;
                clearTimeout(timeout);
                if (err.type === 'peer-unavailable') {
                    onError(`Комната "${roomCode}" не найдена. Пусть друг сначала нажмёт «Создать комнату».`);
                } else {
                    onError('Ошибка подключения: ' + (err.message || err.type));
                }
            }
        });
    }

    function syncRemotePlayersList(playersArr) {
        const activeIds = new Set();
        for (const p of playersArr) {
            activeIds.add(p.id);
            if (p.id === network.myId) continue;
            let rp = remotePlayers.get(p.id);
            if (!rp) {
                rp = createRemoteBee(p);
                remotePlayers.set(p.id, rp);
            }
            rp.targetPos.set(p.x, p.y, p.z);
            rp.targetYaw = p.yaw;
            rp.boosting = Boolean(p.boosting);
            rp.nectarRatio = p.maxNectar > 0 ? p.nectar / p.maxNectar : 0;
        }
        for (const id of Array.from(remotePlayers.keys())) {
            if (!activeIds.has(id)) removeRemoteBee(id);
        }
        G.ui.updatePlayersPanel(playersArr, network.myId);
    }

    function sendDeposit(amount) {
        if (network.isHost) {
            hostApplyDeposit(amount, G.state.nickname, null);
        } else if (hostConn && hostConn.open) {
            try { hostConn.send({ type: 'deposit', amount }); } catch (e) {}
        }
    }

    function getHostClients() {
        return Array.from(hostClients.values());
    }

    function notifyClientStung(clientId, hx, hz) {
        const c = hostClients.get(clientId);
        if (c) {
            c.invulnUntil = Date.now() + 2600;
            if (c.conn && c.conn.open) {
                try {
                    c.conn.send({ type: 'player_stung', playerId: clientId, hx, hz });
                } catch (e) {}
            }
        }
    }

    function updateNetwork(dt, elapsed) {
        if (!G.state.multiplayer || !G.state.started) return;

        tickTimer -= dt;
        if (tickTimer <= 0) {
            tickTimer = 0.05; // 20 Гц

            if (network.isHost) {
                const roster = getHostFullRoster();
                G.ui.updatePlayersPanel(roster, network.myId);
                if (hostClients.size > 0) {
                    hostBroadcast({
                        type: 'world_tick',
                        players: roster,
                        hornets: G.hornets.serializeHornets()
                    });
                }
            } else if (hostConn && hostConn.open) {
                try {
                    hostConn.send({
                        type: 'state',
                        x: Number(G.player.pos.x.toFixed(2)),
                        y: Number(G.player.pos.y.toFixed(2)),
                        z: Number(G.player.pos.z.toFixed(2)),
                        yaw: Number(G.player.yaw.toFixed(2)),
                        nectar: Math.round(G.player.nectar),
                        maxNectar: G.player.maxNectar,
                        boosting: G.player.boosting
                    });
                } catch (e) {}
            }
        }

        // Плавная анимация других игроков
        for (const rp of remotePlayers.values()) {
            rp.group.position.lerp(rp.targetPos, Math.min(1, dt * 11));
            rp.group.rotation.y += G.angleDiff(rp.targetYaw, rp.group.rotation.y) * Math.min(1, dt * 11);

            const wingAngle = Math.sin(elapsed * (rp.boosting ? 56 : 38)) * 0.7;
            rp.wingL.rotation.z = -wingAngle + 0.15;
            rp.wingR.rotation.z = wingAngle - 0.15;

            const bagScale = 0.01 + rp.nectarRatio * 1.15;
            rp.pollenBags.forEach(b => b.scale.setScalar(bagScale));
        }
    }

    network.createRoom = createRoom;
    network.joinRoom = joinRoom;
    network.sendDeposit = sendDeposit;
    network.getHostClients = getHostClients;
    network.notifyClientStung = notifyClientStung;
    network.updateNetwork = updateNetwork;

    G.network = network;
})(window.BeeGame);
