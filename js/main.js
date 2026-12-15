window.BeeGame = window.BeeGame || {};

(function (G) {
    const clock = new THREE.Clock();

    function startSolo() {
        G.state.multiplayer = false;
        G.state.started = true;
        G.audio.initAudio();
        G.hornets.syncSoloCount(G.player.level);
        G.ui.showGameHUD(false);
        G.audio.playHarvestFanfare();
        G.ui.showToast('🐝 Взлетаем! Копи мёд на улучшения (клавиша U) и берегись шершней!');
    }

    function setLobbyBusy(busy) {
        document.getElementById('btnCreateRoom').disabled = busy;
        document.getElementById('btnJoinRoom').disabled = busy;
    }

    function startCreateRoom() {
        const nickname = document.getElementById('inputNickname').value.trim() || `Пчёлка-${Math.floor(10 + Math.random() * 89)}`;
        const roomCode = document.getElementById('inputRoom').value.trim() || 'ISP24';

        G.ui.setNetError('');
        G.ui.setNetStatus('Создание комнаты...');
        setLobbyBusy(true);
        const btn = document.getElementById('btnCreateRoom');
        btn.textContent = 'Создание...';

        G.network.createRoom(
            nickname,
            roomCode,
            (info) => {
                setLobbyBusy(false);
                G.ui.setNetStatus('');
                btn.innerHTML = '<span>👑</span> <span>СОЗДАТЬ КОМНАТУ</span>';
                G.state.multiplayer = true;
                G.state.started = true;
                G.audio.initAudio();
                G.ui.showGameHUD(true, info.room);
                G.audio.playHarvestFanfare();
                G.ui.showToast(`👑 Комната ${info.room} создана! Жми «🔗 Ссылка», чтобы позвать друзей!`);
            },
            (errMsg) => {
                setLobbyBusy(false);
                G.ui.setNetStatus('');
                btn.innerHTML = '<span>👑</span> <span>СОЗДАТЬ КОМНАТУ</span>';
                G.ui.setNetError(errMsg);
            },
            (statusMsg) => G.ui.setNetStatus(statusMsg)
        );
    }

    function startJoinRoom() {
        const nickname = document.getElementById('inputNickname').value.trim() || `Пчёлка-${Math.floor(10 + Math.random() * 89)}`;
        const roomCode = document.getElementById('inputRoom').value.trim() || 'ISP24';

        G.ui.setNetError('');
        G.ui.setNetStatus('Поиск комнаты...');
        setLobbyBusy(true);
        const btn = document.getElementById('btnJoinRoom');
        btn.textContent = 'Подключение...';

        G.network.joinRoom(
            nickname,
            roomCode,
            (info) => {
                setLobbyBusy(false);
                G.ui.setNetStatus('');
                btn.innerHTML = '<span>🌐</span> <span>ВОЙТИ В КОМНАТУ</span>';
                G.state.multiplayer = true;
                G.state.started = true;
                G.audio.initAudio();
                G.ui.showGameHUD(true, info.room);
                G.audio.playHarvestFanfare();
                G.ui.showToast(`🌐 Подключено к комнате ${info.room}!`);
            },
            (errMsg) => {
                setLobbyBusy(false);
                G.ui.setNetStatus('');
                btn.innerHTML = '<span>🌐</span> <span>ВОЙТИ В КОМНАТУ</span>';
                G.ui.setNetError(errMsg);
            },
            (statusMsg) => G.ui.setNetStatus(statusMsg)
        );
    }

    function copyInviteLink() {
        const url = new URL(window.location.href);
        url.searchParams.set('room', G.state.roomCode);
        const link = url.toString();

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link)
                .then(() => G.ui.showToast('🔗 Ссылка скопирована! Отправь её друзьям'))
                .catch(() => G.ui.showToast(`Код комнаты: ${G.state.roomCode}`));
        } else {
            G.ui.showToast(`Код комнаты: ${G.state.roomCode}`);
        }
    }

    function bindUIEvents() {
        document.getElementById('inputNickname').value = `Пчёлка-${Math.floor(10 + Math.random() * 89)}`;

        const params = new URLSearchParams(window.location.search);
        const roomFromUrl = params.get('room');
        if (roomFromUrl) {
            document.getElementById('inputRoom').value = G.network.sanitizeRoomCode(roomFromUrl);
        }

        document.getElementById('btnStartSolo').addEventListener('click', startSolo);
        document.getElementById('btnCreateRoom').addEventListener('click', startCreateRoom);
        document.getElementById('btnJoinRoom').addEventListener('click', startJoinRoom);
        document.getElementById('copyInviteBtn').addEventListener('click', copyInviteLink);
        document.getElementById('shopBtn').addEventListener('click', () => G.ui.toggleShopModal());
        document.getElementById('closeShopBtn').addEventListener('click', () => G.ui.toggleShopModal());
        document.getElementById('okShopBtn').addEventListener('click', () => G.ui.toggleShopModal());
        document.getElementById('soundBtn').addEventListener('click', () => G.audio.toggleSound());
        document.getElementById('autoCamBtn').addEventListener('click', () => G.player.toggleAutoCamera());
        document.getElementById('resetCamBtn').addEventListener('click', () => G.player.resetCamera());
        document.getElementById('helpBtn').addEventListener('click', () => G.ui.toggleHelpModal());
        document.getElementById('closeHelpBtn').addEventListener('click', () => G.ui.toggleHelpModal());
        document.getElementById('okHelpBtn').addEventListener('click', () => G.ui.toggleHelpModal());
    }

    function animate() {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, clock.getDelta());
        const elapsed = clock.getElapsedTime();

        G.player.updatePlayerAndCamera(dt, elapsed);
        G.hornets.updateHornets(dt, elapsed);
        G.events.updateEvents(dt, elapsed);
        G.network.updateNetwork(dt, elapsed);
        G.world.updateWorld(dt, elapsed);

        if (G.state.started) {
            G.ui.updateHUD();
        }

        G.world.renderer.render(G.world.scene, G.world.camera);
    }

    window.addEventListener('load', () => {
        G.world.initWorld();
        G.player.initPlayer();
        G.hornets.syncSoloCount(1);
        bindUIEvents();
        G.ui.updateHUD();
        animate();
    });
})(window.BeeGame);
