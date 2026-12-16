window.BeeGame = window.BeeGame || {};

(function (G) {
    let chatCollapsed = true;
    let unreadCount = 0;
    let activeShopTab = 'upgrades';
    let lastHudUpdate = 0;

    // Никаких всплывающих окон по центру экрана — всё идёт тихо в чат-ленту
    function showToast(text) {
        addChatSystemMessage(text);
    }

    function addChatSystemMessage(text) {
        appendChatMessage({ sender: '', color: '#FBBF24', text, system: true });
    }

    function appendChatMessage(msg) {
        const list = document.getElementById('chatMessages');
        if (!list) return;
        const row = document.createElement('div');
        row.className = msg.system ? 'text-[11px] text-amber-200/80 italic leading-snug' : 'text-xs text-amber-50 leading-snug break-words';
        if (msg.system) {
            row.textContent = msg.text;
        } else {
            const sp = document.createElement('span');
            sp.className = 'font-bold mr-1';
            sp.style.color = msg.color || '#FBBF24';
            sp.textContent = (msg.sender || 'Пчёлка') + ':';
            row.appendChild(sp);
            row.appendChild(document.createTextNode(msg.text));
        }
        list.appendChild(row);
        while (list.children.length > 40) list.removeChild(list.firstChild);
        list.scrollTop = list.scrollHeight;

        if (chatCollapsed && !msg.system) {
            unreadCount++;
            updateChatBadge();
        }
    }

    function updateChatBadge() {
        const b = document.getElementById('chatUnreadBadge');
        if (!b) return;
        b.classList.toggle('hidden', unreadCount <= 0);
        b.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
    }

    function toggleChat(forceOpen = null) {
        chatCollapsed = forceOpen !== null ? !forceOpen : !chatCollapsed;
        const panel = document.getElementById('chatPanel');
        const btn = document.getElementById('chatToggleBtn');
        if (panel) panel.classList.toggle('hidden', chatCollapsed);
        if (btn) btn.classList.toggle('active-toggle', !chatCollapsed);
        if (!chatCollapsed) {
            unreadCount = 0;
            updateChatBadge();
            const list = document.getElementById('chatMessages');
            if (list) list.scrollTop = list.scrollHeight;
        }
    }

    function bindExtraUIEvents() {
        document.getElementById('chatToggleBtn').addEventListener('click', () => toggleChat());
        document.getElementById('chatCloseBtn').addEventListener('click', () => toggleChat(false));
        document.getElementById('chatForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const inp = document.getElementById('chatInput');
            const val = inp.value.trim();
            if (!val) return;
            G.network.sendChatMessage(val);
            inp.value = '';
            inp.blur();
        });

        document.getElementById('moreMenuBtn').addEventListener('click', () => {
            document.getElementById('moreMenuPanel').classList.toggle('hidden');
            document.getElementById('playersPanel').classList.add('hidden');
        });

        document.getElementById('netBadge').addEventListener('click', (e) => {
            if (e.target.closest('#copyInviteBtn')) return;
            document.getElementById('playersPanel').classList.toggle('hidden');
            document.getElementById('moreMenuPanel').classList.add('hidden');
        });

        document.getElementById('ultHudBtn').addEventListener('click', () => G.player.activateUltimate());
        const btnUltMob = document.getElementById('btnUltMobile');
        if (btnUltMob) btnUltMob.addEventListener('click', () => G.player.activateUltimate());

        document.getElementById('hivePortalBtn').addEventListener('click', () => G.player.toggleHiveInterior());
        const btnRestart = document.getElementById('btnRestartGame');
        if (btnRestart) {
            btnRestart.addEventListener('click', () => {
                if (G.state.multiplayer) G.network.restartMultiplayerRoom();
                else G.player.fullRestartAfterGameOver();
            });
        }

        document.querySelectorAll('button[data-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeShopTab = btn.getAttribute('data-tab');
                document.querySelectorAll('button[data-tab]').forEach(b => b.classList.toggle('active', b === btn));
                renderShop();
            });
        });
    }

    let deathBannerTimer = null;
    function showDeathBanner() {
        const el = document.getElementById('deathBanner');
        if (!el) return;
        el.classList.remove('hidden');
        if (deathBannerTimer) clearTimeout(deathBannerTimer);
        deathBannerTimer = setTimeout(() => el.classList.add('hidden'), 3600);
    }

    function showGameOverModal(attackerName) {
        const modal = document.getElementById('gameOverModal');
        if (!modal) return;
        document.getElementById('gameOverDesc').textContent =
            `${attackerName || 'Враги'} разломал(и) улей на части, и Королева Пчёл погибла. Оборона прорвана!`;
        document.getElementById('goLevelText').textContent = G.player.level;
        document.getElementById('goBossesText').textContent = G.player.bossesDefeated || 0;
        const restartText = document.getElementById('btnRestartText');
        if (restartText) {
            restartText.textContent = G.state.multiplayer
                ? 'ПЕРЕЗАПУСТИТЬ ДЛЯ ВСЕЙ КОМАНДЫ'
                : 'НАЧАТЬ ЗАНОВО';
        }
        modal.classList.remove('hidden');
    }

    function hideGameOverModal() {
        const modal = document.getElementById('gameOverModal');
        if (modal) modal.classList.add('hidden');
    }

    function flashDamage() {
        const v = document.getElementById('damageVignette');
        if (!v) return;
        v.classList.add('flash');
        setTimeout(() => v.classList.remove('flash'), 240);
    }

    function setMobileMode(enabled) {
        G.state.isMobileMode = Boolean(enabled);
        document.body.classList.toggle('is-mobile', G.state.isMobileMode);
        const btn = document.getElementById('mobileToggleBtn');
        if (btn) btn.classList.toggle('active-toggle', G.state.isMobileMode);
    }

    function toggleMobileMode() { setMobileMode(!G.state.isMobileMode); }
    function toggleHelpModal() { document.getElementById('helpModal').classList.toggle('hidden'); }

    function toggleShopModal() {
        const modal = document.getElementById('shopModal');
        const opening = modal.classList.contains('hidden');
        modal.classList.toggle('hidden');
        if (opening) renderShop();
    }

    function renderShop() {
        const p = G.player;
        document.getElementById('shopCoinsText').textContent = Math.floor(p.coins);
        document.getElementById('shopBossesDefeated').textContent = p.bossesDefeated || 0;
        const box = document.getElementById('shopTabContent');
        if (!box) return;

        if (activeShopTab === 'upgrades') {
            box.innerHTML = p.UPGRADE_CATALOG.map(item => {
                const lvl = p.upgrades[item.key] || 0;
                const isMax = lvl >= item.maxLevel;
                const cost = p.getUpgradeCost(item);
                const canBuy = !isMax && p.coins >= cost;
                return `<div class="bg-black/40 border border-amber-400/25 rounded-2xl p-3 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-amber-400/15 flex items-center justify-center text-xl shrink-0">${item.icon}</div>
                        <div class="min-w-0">
                            <div class="font-display font-bold text-xs sm:text-sm text-amber-200">${item.title} <span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">${lvl}/${item.maxLevel}</span></div>
                            <div class="text-[11px] text-amber-100/70">${item.desc}</div>
                        </div>
                    </div>
                    <button data-upgrade="${item.key}" ${canBuy ? '' : 'disabled'} class="${canBuy ? 'bee-btn' : 'dark-btn opacity-50'} px-3 py-1.5 rounded-xl font-display font-black text-xs shrink-0">${isMax ? 'МАКС' : `🪙 ${cost}`}</button>
                </div>`;
            }).join('');
            box.querySelectorAll('button[data-upgrade]').forEach(btn => btn.addEventListener('click', () => G.player.buyUpgrade(btn.getAttribute('data-upgrade'))));
        } else if (activeShopTab === 'skins') {
            box.innerHTML = G.SKINS.map(skin => {
                const owned = Boolean(p.ownedSkins[skin.id]);
                const equipped = p.activeSkin === skin.id;
                const canBuy = !owned && p.coins >= skin.cost;
                const border = skin.legendary ? 'border-yellow-400/70 bg-amber-950/40' : 'border-amber-400/25 bg-black/40';
                return `<div class="${border} border rounded-2xl p-3 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0" style="background:${skin.color}33;border:1px solid ${skin.color}">${skin.icon}</div>
                        <div class="min-w-0">
                            <div class="font-display font-bold text-xs sm:text-sm text-amber-100 flex items-center gap-1.5">
                                <span>${skin.name}</span>
                                <span class="text-[9px] px-1.5 py-0.5 rounded ${skin.legendary ? 'bg-yellow-400 text-amber-950 font-black' : 'bg-white/10 text-amber-200'}">${skin.rarity}</span>
                            </div>
                            <div class="text-[11px] text-amber-100/75">${skin.desc}</div>
                        </div>
                    </div>
                    <button data-skin="${skin.id}" ${(owned || canBuy) ? '' : 'disabled'} class="${equipped ? 'dark-btn active-toggle' : (owned || canBuy ? 'bee-btn' : 'dark-btn opacity-50')} px-3 py-1.5 rounded-xl font-display font-black text-xs shrink-0">
                        ${equipped ? 'Надет' : (owned ? 'Надеть' : `🪙 ${skin.cost}`)}
                    </button>
                </div>`;
            }).join('');
            box.querySelectorAll('button[data-skin]').forEach(btn => btn.addEventListener('click', () => G.player.buyOrEquipSkin(btn.getAttribute('data-skin'))));
        } else if (activeShopTab === 'hive') {
            const curH = p.hiveUpgradeLevel || 1;
            const nextH = curH < G.HIVE_UPGRADES.length ? G.HIVE_UPGRADES[curH] : null;
            const canUpH = nextH && p.coins >= nextH.cost;

            let html = `<div class="bg-amber-950/45 border border-amber-400/50 rounded-2xl p-3 flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <div class="font-display font-black text-sm text-amber-300">🏰 Уровень Улья: ${curH} / ${G.HIVE_UPGRADES.length} (${G.HIVE_UPGRADES[curH - 1].name})</div>
                    <div class="text-[11px] text-amber-100/80">${nextH ? nextH.desc : 'Улей улучшен до максимума!'}</div>
                </div>
                <button id="btnBuyHiveUp" ${canUpH ? '' : 'disabled'} class="${canUpH ? 'bee-btn' : 'dark-btn opacity-50'} px-3 py-2 rounded-xl font-display font-black text-xs shrink-0">${nextH ? `🪙 ${nextH.cost}` : 'МАКС'}</button>
            </div>`;

            html += `<div class="text-[11px] font-bold uppercase text-amber-300/80 pt-1">👑 Обустройство ВНУТРИ улья</div>`;
            html += G.INTERIOR_ITEMS.map(it => {
                const owned = Boolean(p.interiorOwned[it.id]);
                const canBuy = !owned && p.coins >= it.cost;
                return `<div class="bg-black/40 border border-amber-400/20 rounded-2xl p-2.5 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="text-xl">${it.icon}</span>
                        <div class="min-w-0">
                            <div class="font-display font-bold text-xs text-amber-200">${it.name}</div>
                            <div class="text-[11px] text-amber-100/70">${it.desc}</div>
                        </div>
                    </div>
                    <button data-interior="${it.id}" ${canBuy ? '' : 'disabled'} class="${owned ? 'dark-btn active-toggle' : (canBuy ? 'bee-btn' : 'dark-btn opacity-50')} px-3 py-1.5 rounded-xl font-display font-black text-xs shrink-0">${owned ? 'Есть' : `🪙 ${it.cost}`}</button>
                </div>`;
            }).join('');

            html += `<div class="text-[11px] font-bold uppercase text-emerald-300/85 pt-1">🏗️ Постройки СНАРУЖИ вокруг улья</div>`;
            html += G.OUTDOOR_STRUCTURES.map(st => {
                const lvl = p.structures[st.id] || 0;
                const isMax = lvl >= st.maxLevel;
                const cost = p.getStructureCost(st);
                const canBuy = !isMax && p.coins >= cost;
                return `<div class="bg-black/40 border border-emerald-400/25 rounded-2xl p-2.5 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="text-xl">${st.icon}</span>
                        <div class="min-w-0">
                            <div class="font-display font-bold text-xs text-emerald-200">${st.name} <span class="text-[10px] text-emerald-300">(${lvl}/${st.maxLevel})</span></div>
                            <div class="text-[11px] text-amber-100/70">${st.desc}</div>
                        </div>
                    </div>
                    <button data-struct="${st.id}" ${canBuy ? '' : 'disabled'} class="${canBuy ? 'bee-btn' : 'dark-btn opacity-50'} px-3 py-1.5 rounded-xl font-display font-black text-xs shrink-0">${isMax ? 'МАКС' : `🪙 ${cost}`}</button>
                </div>`;
            }).join('');

            box.innerHTML = html;
            const upBtn = document.getElementById('btnBuyHiveUp');
            if (upBtn) upBtn.addEventListener('click', () => G.player.buyHiveUpgrade());
            box.querySelectorAll('button[data-interior]').forEach(b => b.addEventListener('click', () => G.player.buyInteriorItem(b.getAttribute('data-interior'))));
            box.querySelectorAll('button[data-struct]').forEach(b => b.addEventListener('click', () => G.player.buyOutdoorStructure(b.getAttribute('data-struct'))));
        }
    }

    function updateHUD(force = false) {
        const now = performance.now();
        if (!force && now - lastHudUpdate < 100) return; // 10 Hz вместо 60 Hz — убирает тормоза DOM
        lastHudUpdate = now;

        const p = G.player;
        const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)));
        const hpTextEl = document.getElementById('playerHpText');
        const hpBarEl = document.getElementById('playerHpBar');
        if (hpTextEl) hpTextEl.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
        if (hpBarEl) hpBarEl.style.width = `${hpPct}%`;

        const pct = Math.min(100, Math.round((p.nectar / p.maxNectar) * 100));
        document.getElementById('nectarText').textContent = `${Math.floor(p.nectar)}/${p.maxNectar}`;
        document.getElementById('nectarBar').style.width = `${pct}%`;
        document.getElementById('cellsText').textContent = p.totalCellsFilled;
        document.getElementById('levelText').textContent = p.level;
        document.getElementById('coinsText').textContent = Math.floor(p.coins);

        const ultPct = Math.round(p.ultCharge);
        document.getElementById('ultBar').style.width = `${ultPct}%`;
        document.getElementById('ultPctText').textContent = p.ultActiveTimer > 0 ? 'АКТ!' : `${ultPct}%`;
        const ultBtn = document.getElementById('ultHudBtn');
        if (ultBtn) ultBtn.classList.toggle('ult-ready', ultPct >= 100 || p.ultActiveTimer > 0);

        const shopDot = document.getElementById('shopDot');
        if (shopDot) shopDot.classList.toggle('hidden', !p.hasAffordableUpgrade());

        const activeBoss = G.bosses ? G.bosses.getActive() : null;
        const bossHud = document.getElementById('bossHudCard');
        const nextBadge = document.getElementById('nextBossBadge');
        const nextSpec = G.getBossSpecForLevel(p.level + 1, 1);

        if (activeBoss) {
            bossHud.classList.remove('hidden');
            nextBadge.classList.add('hidden');
            document.getElementById('bossIconHud').textContent = activeBoss.icon;
            document.getElementById('bossNameHud').textContent = activeBoss.displayName;
            document.getElementById('bossHpText').textContent = `${Math.max(0, Math.ceil(activeBoss.hp))} / ${activeBoss.maxHp}`;
            document.getElementById('bossHpBar').style.width = `${Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100))}%`;
            document.getElementById('hiveHpText').textContent = `${Math.max(0, Math.ceil(G.state.hiveHp))} / ${G.state.hiveMaxHp}`;
            document.getElementById('hiveHpBar').style.width = `${Math.max(0, Math.min(100, (G.state.hiveHp / G.state.hiveMaxHp) * 100))}%`;
        } else {
            bossHud.classList.add('hidden');
            nextBadge.classList.remove('hidden');
            document.getElementById('nextBossIcon').textContent = nextSpec.icon;
            document.getElementById('nextBossLabel').textContent = `Ур. ${p.level + 1}`;
        }

        // Контекстная кнопка входа/выхода из улья
        const portalBtn = document.getElementById('hivePortalBtn');
        if (portalBtn) {
            const nearOutside = !G.state.isInsideHive && p.pos.distanceTo(G.CONFIG.HIVE_ENTRANCE_POS) < 8.5;
            const showBtn = nearOutside || G.state.isInsideHive;
            portalBtn.classList.toggle('hidden', !showBtn);
            if (showBtn) {
                document.getElementById('hivePortalIcon').textContent = G.state.isInsideHive ? '🌿' : '👑';
                document.getElementById('hivePortalText').textContent = G.state.isInsideHive ? 'Вылететь наружу [E]' : 'Залететь в улей к Королеве [E]';
            }
        }

        const nectarCard = document.getElementById('nectarCard');
        if (nectarCard) nectarCard.classList.toggle('nectar-full-glow', p.nectar >= p.maxNectar * 0.98);
    }

    function updatePlayersPanel(playersArr, myId) {
        const list = document.getElementById('playersList');
        const countEl = document.getElementById('onlineCountText');
        const panelCount = document.getElementById('playersPanelCount');
        if (!list) return;
        countEl.textContent = playersArr.length;
        panelCount.textContent = playersArr.length;
        const synEl = document.getElementById('teamSynergyBadge');
        if (synEl && G.network && G.network.getTeamSynergy) {
            synEl.textContent = `x${G.network.getTeamSynergy()}`;
        }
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
                    <span class="text-amber-200/75 text-[10px]">🍯${p.contributed || 0}</span>
                </li>`;
            }).join('');
    }

    function escapeHtml(str) {
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function showGameHUD(isMultiplayer, roomCode) {
        document.getElementById('startOverlay').classList.add('hidden');
        document.getElementById('hudLayer').classList.remove('hidden');
        if (isMultiplayer) {
            const netBadge = document.getElementById('netBadge');
            netBadge.classList.remove('hidden');
            netBadge.classList.add('flex');
            document.getElementById('roomCodeBadge').textContent = roomCode;
        }
    }

    function setNetStatus(text) {
        const el = document.getElementById('netStatusText');
        if (el) { el.classList.toggle('hidden', !text); el.textContent = text || ''; }
    }

    function setNetError(text) {
        const el = document.getElementById('netErrorText');
        if (el) { el.classList.toggle('hidden', !text); el.textContent = text || ''; }
    }

    G.ui = {
        showToast, addChatSystemMessage, appendChatMessage, toggleChat, bindExtraUIEvents,
        showDeathBanner, showGameOverModal, hideGameOverModal, flashDamage, setMobileMode, toggleMobileMode, toggleHelpModal, toggleShopModal,
        renderShop, updateHUD, updatePlayersPanel, showGameHUD, setNetStatus, setNetError
    };
})(window.BeeGame);
