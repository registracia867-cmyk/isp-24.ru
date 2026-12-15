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
        }, 2800);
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

    function toggleShopModal() {
        const modal = document.getElementById('shopModal');
        const opening = modal.classList.contains('hidden');
        modal.classList.toggle('hidden');
        if (opening) renderShop();
    }

    function renderShop() {
        const p = G.player;
        document.getElementById('shopCoinsText').textContent = Math.floor(p.coins);
        document.getElementById('shopTotalCells').textContent = p.lifetimeCells;

        const container = document.getElementById('shopItemsList');
        container.innerHTML = p.UPGRADE_CATALOG.map(item => {
            const lvl = p.upgrades[item.key] || 0;
            const isMax = lvl >= item.maxLevel;
            const cost = p.getUpgradeCost(item);
            const canBuy = !isMax && p.coins >= cost;

            return `<div class="bg-black/40 border border-amber-400/25 rounded-2xl p-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-2xl shrink-0">${item.icon}</div>
                    <div class="min-w-0">
                        <div class="font-display font-bold text-sm text-amber-200 flex items-center gap-2">
                            <span>${item.title}</span>
                            <span class="text-[11px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">Ур. ${lvl}/${item.maxLevel}</span>
                        </div>
                        <div class="text-xs text-amber-100/70">${item.desc}</div>
                    </div>
                </div>
                <button data-upgrade="${item.key}" ${canBuy ? '' : 'disabled'}
                    class="${canBuy ? 'bee-btn' : 'dark-btn opacity-55'} px-3.5 py-2 rounded-xl font-display font-black text-xs shrink-0">
                    ${isMax ? 'МАКС' : `🪙 ${cost}`}
                </button>
            </div>`;
        }).join('');

        container.querySelectorAll('button[data-upgrade]').forEach(btn => {
            btn.addEventListener('click', () => {
                G.player.buyUpgrade(btn.getAttribute('data-upgrade'));
            });
        });
    }

    function updateHUD() {
        const p = G.player;
        const pct = Math.min(100, Math.round((p.nectar / p.maxNectar) * 100));
        document.getElementById('nectarText').textContent = `${Math.floor(p.nectar)} / ${p.maxNectar}`;
        document.getElementById('nectarBar').style.width = `${pct}%`;
        document.getElementById('cellsText').textContent = p.totalCellsFilled;
        document.getElementById('levelText').textContent = p.level;
        document.getElementById('coinsText').textContent = Math.floor(p.coins);
        document.getElementById('rankText').textContent = G.getRankName(p.lifetimeCells);

        // Индикатор доступного улучшения на кнопке магазина
        const shopDot = document.getElementById('shopDot');
        if (shopDot) {
            shopDot.classList.toggle('hidden', !p.hasAffordableUpgrade());
        }

        // Индикатор щита
        const shieldBadge = document.getElementById('shieldBadge');
        if (p.upgrades.shield > 0) {
            shieldBadge.classList.remove('hidden');
            shieldBadge.classList.add('flex');
            document.getElementById('shieldStatusText').textContent =
                p.shieldCooldown <= 0 ? 'Готов' : `${Math.ceil(p.shieldCooldown)}с`;
        }

        // Баннер активного события
        const evBanner = document.getElementById('eventBanner');
        if (G.state.activeEvent) {
            evBanner.classList.remove('hidden');
            document.getElementById('eventIcon').textContent = G.state.activeEvent.icon;
            document.getElementById('eventText').textContent = G.state.activeEvent.title;
            document.getElementById('eventTimer').textContent = `${Math.ceil(G.state.activeEvent.timeLeft)}с`;
        } else {
            evBanner.classList.add('hidden');
        }

        const dangerBanner = document.getElementById('dangerBanner');
        dangerBanner.classList.toggle('hidden', !G.state.isChased);

        const nectarCard = document.getElementById('nectarCard');
        const actionIcon = document.getElementById('actionIcon');
        const actionText = document.getElementById('actionText');

        if (p.nectar >= p.maxNectar * 0.98) {
            nectarCard.classList.add('nectar-full-glow');
            actionIcon.textContent = '🍯';
            actionText.textContent = 'Корзинки полны! Лети к улью по золотому лучу и наполни соты!';
        } else {
            nectarCard.classList.remove('nectar-full-glow');
            if (p.nectar > 0) {
                actionIcon.textContent = '🌼';
                actionText.textContent = 'Собирай нектар, копи мёд на улучшения (U) и берегись шершней!';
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

    function setNetStatus(text) {
        const el = document.getElementById('netStatusText');
        if (!el) return;
        if (!text) {
            el.classList.add('hidden');
            el.textContent = '';
        } else {
            el.classList.remove('hidden');
            el.textContent = text;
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
        toggleShopModal,
        renderShop,
        updateHUD,
        updatePlayersPanel,
        showGameHUD,
        setNetStatus,
        setNetError
    };
})(window.BeeGame);
