window.BeeGame = window.BeeGame || {};

(function (G) {
    const clock = new THREE.Clock();

    function applySeedFromInput() {
        const inp = document.getElementById('inputSeed');
        const seed = G.setWorldSeed(inp ? inp.value : '');
        if (inp) inp.value = seed;
        G.world.resetAllChunksForSeed();
        return seed;
    }

    function startSolo() {
        const seed = applySeedFromInput();
        G.state.multiplayer = false;
        const loaded = G.player.loadSoloProgress();
        G.state.started = true;
        G.audio.initAudio();
        G.hornets.syncSoloCount(G.player.level);
        G.ui.showGameHUD(false);
        G.audio.playHarvestFanfare();
        G.ui.addChatSystemMessage(loaded
            ? `💾 Прогресс загружен! Ур. ${G.player.level}, 🪙 ${Math.floor(G.player.coins)} мёда.`
            : '🐝 Добро пожаловать! Бей шершней жалом (ЛКМ/G), копи ульту (R), залетай в улей (E)!');
    }

    function startFirebaseMultiplayer() {
        applySeedFromInput();
        const nickname = document.getElementById('inputNickname').value.trim() || `Пчёлка-${Math.floor(10 + Math.random() * 89)}`;
        const roomCode = document.getElementById('inputRoom').value.trim() || 'ISP24';

        G.ui.setNetError('');
        G.ui.setNetStatus('Подключение к Firebase...');
        const btn = document.getElementById('btnJoinFirebase');
        btn.disabled = true;
        btn.textContent = 'Подключение...';

        G.network.joinRoom(
            nickname,
            roomCode,
            (info) => {
                btn.disabled = false;
                G.ui.setNetStatus('');
                btn.innerHTML = '<span>🌐</span><span>ИГРАТЬ ПО СЕТИ</span>';
                G.state.multiplayer = true;
                G.state.started = true;
                G.audio.initAudio();
                G.ui.showGameHUD(true, info.room);
                G.audio.playHarvestFanfare();
                G.ui.addChatSystemMessage(`🌐 Вы в комнате ${info.room}! Чат доступен по кнопке 💬 или [T].`);
            },
            (errMsg) => {
                btn.disabled = false;
                G.ui.setNetStatus('');
                btn.innerHTML = '<span>🌐</span><span>ИГРАТЬ ПО СЕТИ</span>';
                G.ui.setNetError(errMsg);
            },
            (statusMsg) => G.ui.setNetStatus(statusMsg)
        );
    }

    function copyInviteLink() {
        const url = new URL(window.location.href);
        url.searchParams.set('room', G.state.roomCode);
        url.searchParams.set('seed', G.WORLD_SEED_STR);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url.toString())
                .then(() => G.ui.addChatSystemMessage('🔗 Ссылка на комнату скопирована!'))
                .catch(() => {});
        }
    }

    function bindUIEvents() {
        document.getElementById('inputNickname').value = `Пчёлка-${Math.floor(10 + Math.random() * 89)}`;
        const params = new URLSearchParams(window.location.search);
        const roomFromUrl = params.get('room');
        if (roomFromUrl) document.getElementById('inputRoom').value = G.network.sanitizeRoomCode(roomFromUrl);

        G.ui.setMobileMode(G.isMobileDevice());
        window.addEventListener('orientationchange', () => setTimeout(() => G.ui.setMobileMode(G.isMobileDevice()), 200));

        const rndSeedBtn = document.getElementById('btnRandomSeed');
        if (rndSeedBtn) {
            rndSeedBtn.addEventListener('click', () => {
                const words = ['SAKURA', 'FOREST', 'SWAMP', 'LAVENDER', 'DUNES', 'MEADOW', 'HONEY'];
                const s = words[Math.floor(Math.random() * words.length)] + '-' + Math.floor(100 + Math.random() * 899);
                const inp = document.getElementById('inputSeed');
                if (inp) inp.value = s;
            });
        }
        const seedFromUrl = params.get('seed');
        if (seedFromUrl) {
            const inp = document.getElementById('inputSeed');
            if (inp) inp.value = seedFromUrl.slice(0, 18);
        }
        document.getElementById('btnStartSolo').addEventListener('click', startSolo);
        document.getElementById('btnJoinFirebase').addEventListener('click', startFirebaseMultiplayer);
        document.getElementById('copyInviteBtn').addEventListener('click', copyInviteLink);
        document.getElementById('resetSaveBtn').addEventListener('click', () => {
            if (!G.state.multiplayer) G.player.resetSoloProgress();
        });
        document.getElementById('shopBtn').addEventListener('click', () => G.ui.toggleShopModal());
        document.getElementById('closeShopBtn').addEventListener('click', () => G.ui.toggleShopModal());
        document.getElementById('okShopBtn').addEventListener('click', () => G.ui.toggleShopModal());
        document.getElementById('mobileToggleBtn').addEventListener('click', () => G.ui.toggleMobileMode());
        document.getElementById('soundBtn').addEventListener('click', () => G.audio.toggleSound());
        document.getElementById('autoCamBtn').addEventListener('click', () => G.player.toggleAutoCamera());
        document.getElementById('helpBtn').addEventListener('click', () => G.ui.toggleHelpModal());
        document.getElementById('closeHelpBtn').addEventListener('click', () => G.ui.toggleHelpModal());
        document.getElementById('okHelpBtn').addEventListener('click', () => G.ui.toggleHelpModal());

        G.ui.bindExtraUIEvents();
    }

    function animate() {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, clock.getDelta());
        const elapsed = clock.getElapsedTime();

        G.player.updatePlayerAndCamera(dt, elapsed);
        G.hornets.updateHornets(dt, elapsed);
        G.bosses.updateBosses(dt, elapsed);
        G.events.updateEvents(dt, elapsed);
        G.network.updateNetwork(dt, elapsed);
        G.world.updateWorld(dt, elapsed);

        if (G.state.started) G.ui.updateHUD();
        G.world.renderer.render(G.world.scene, G.world.camera);
    }

    window.addEventListener('load', () => {
        G.world.initWorld();
        G.player.initPlayer();
        G.hornets.syncSoloCount(1);
        bindUIEvents();
        G.ui.updateHUD(true);
        animate();
    });
})(window.BeeGame);
