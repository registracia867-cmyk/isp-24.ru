window.BeeGame = window.BeeGame || {};

(function (G) {
    function showToast(text) {
        const box = document.getElementById('toastBox');
        if (!box) return;
        const el = document.createElement('div');
        el.className = 'glass-hud px-4 py-2.5 rounded-2xl text-amber-200 font-display font-bold text-xs sm:text-sm text-center transition-all duration-300 transform -translate-y-3 opacity-0';
        el.textContent = text;
        box.appendChild(el);
        requestAnimationFrame(() => el.classList.remove('-translate-y-3', 'opacity-0'));
        setTimeout(() => {
            el.classList.add('-translate-y-2', 'opacity-0');
            setTimeout(() => el.remove(), 300);
        }, 2600);
    }

    function flashDamage() {
        const v = document.getElementById('damageVignette');
        if (!v) return;
        v.classList.add('flash');
        setTimeout(() => v.classList.remove('flash'), 260);
    }

    function toggleHelpModal() {
        document.getElementById('helpModal').classList.toggle('hidden');
    }

    function updateHUD() {
        const p = G.player;
        const pct = Math.min(100, Math.round((p.nectar / p.maxNectar) * 100));
        document.getElementById('nectarText').textContent = `${Math.floor(p.nectar)} / ${p.maxNectar}`;
        document.getElementById('nectarBar').style.width = `${pct}%`;
        document.getElementById('cellsText').textContent = p.totalCellsFilled;
        document.getElementById('levelText').textContent = p.level;

        const nectarCard = document.getElementById('nectarCard');
        const actionIcon = document.getElementById('actionIcon');
        const actionText = document.getElementById('actionText');
        const dangerBanner = document.getElementById('dangerBanner');

        if (G.state.isChased) {
            dangerBanner.classList.remove('hidden');
        } else {
            dangerBanner.classList.add('hidden');
        }

        if (p.nectar >= p.maxNectar * 0.98) {
            nectarCard.classList.add('nectar-full-glow');
            actionIcon.textContent = '🍯';
            actionText.textContent = 'Корзинки полны! Лети к улью по золотому лучу и наполни соты!';
        } else {
            nectarCard.classList.remove('nectar-full-glow');
            if (p.nectar > 0) {
                actionIcon.textContent = '🌼';
                actionText.textContent = 'Собирай ещё нектар или отнеси собранный в улей! Остерегайся шершней!';
            } else {
                actionIcon.textContent = '🌸';
                actionText.textContent = 'Подлетай к светящимся цветам, чтобы собрать нектар!';
            }
        }
    }

    function updatePlayersPanel(playersArr, myId) {
        const list = document.getElementById('playersList');
        const countEl = document.getElementById('onlineCountText');
        const panelCount = document.getElementById('playersPanelCount');
        if (!list) return;

        countEl.textContent = playersArr.length;
        panelCount.textContent = playersArr.length;

        list.innerHTML = playersArr
            .slice()
            .sort((a, b) => (b.contributed || 0) - (a.contributed || 0))
            .map(p => {
                const isMe = p.id === myId;
                return `<li class="flex items-center justify-between gap-2 ${isMe ? 'text-amber-300 font-bold' : ''}">
                    <span class="truncate flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full inline-block" style="background:${p.color || '#FBBF24'}"></span>
                        ${escapeHtml(p.name)}${isMe ? ' (вы)' : ''}
                    </span>
                    <span class="text-amber-200/75 text-[11px]">🍯 ${p.contributed || 0}</span>
                </li>`;
            })
            .join('');
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function showGameHUD(isMultiplayer, roomCode) {
        document.getElementById('startOverlay').classList.add('hidden');
        document.getElementById('hudLayer').classList.remove('hidden');
        if (isMultiplayer) {
            const netBadge = document.getElementById('netBadge');
            netBadge.classList.remove('hidden');
            netBadge.classList.add('flex');
            document.getElementById('roomCodeBadge').textContent = roomCode;
            document.getElementById('playersPanel').classList.remove('hidden');
        }
    }

    function setNetError(text) {
        const el = document.getElementById('netErrorText');
        if (!el) return;
        if (!text) {
            el.classList.add('hidden');
            el.textContent = '';
        } else {
            el.classList.remove('hidden');
            el.textContent = text;
        }
    }

    G.ui = {
        showToast,
        flashDamage,
        toggleHelpModal,
        updateHUD,
        updatePlayersPanel,
        showGameHUD,
        setNetError
    };
})(window.BeeGame);
