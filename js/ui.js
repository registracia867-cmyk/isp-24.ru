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
        const cmBtn = document.getElementById('combatModeBtn');
        if (cmBtn) cmBtn.addEventListener('click', () => G.player.toggleCombatMode());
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

        const shopModalEl = document.getElementById('shopModal');
        if (shopModalEl) {
            shopModalEl.addEventListener('click', (e) => {
                if (e.target === shopModalEl) toggleShopModal();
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

    function updateCombatModeUI(mode) {
        const isRanged = mode === 'ranged';
        const btn = document.getElementById('combatModeBtn');
        const icon = document.getElementById('combatModeIcon');
        const label = document.getElementById('combatModeLabel');
        const mobAtk = document.getElementById('btnAttack');
        const crosshair = document.getElementById('crosshairOverlay');

        if (btn) btn.classList.toggle('active-toggle', isRanged);
        if (icon) icon.textContent = isRanged ? '🌼' : '🗡️';
        if (label) label.textContent = isRanged ? 'Пыльца' : 'Жало';
        if (mobAtk) mobAtk.textContent = isRanged ? '🌼' : '🗡️';
        if (crosshair) {
            const showCrosshair = isRanged && G.state.started && !G.state.gameOver && !G.state.isInsideHive;
            crosshair.classList.toggle('hidden', !showCrosshair);
        }
    }

    function pulseCrosshair() {
        const ret = document.getElementById('crosshairReticle');
        if (!ret) return;
        ret.classList.add('shoot-pulse');
        setTimeout(() => ret.classList.remove('shoot-pulse'), 90);
    }

    function flashCrosshairHit() {
        const ret = document.getElementById('crosshairReticle');
        if (!ret) return;
        ret.classList.add('hit-flash');
        setTimeout(() => ret.classList.remove('hit-flash'), 140);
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
                return `<div class="bg-black/40 border border-amber-400/25 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-9 h-9 rounded-lg bg-amber-400/15 flex items-center justify-center text-xl shrink-0">${item.icon}</div>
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
                return `<div class="${border} border rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-9 h-9 rounded-lg flex items-center justify-center text-xl shrink-0" style="background:${skin.color}33;border:1px solid ${skin.color}">${skin.icon}</div>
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

            let html = `<div class="col-span-full bg-amber-950/45 border border-amber-400/50 rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div class="min-w-0">
                    <div class="font-display font-black text-sm text-amber-300">🏰 Уровень Улья: ${curH} / ${G.HIVE_UPGRADES.length} (${G.HIVE_UPGRADES[curH - 1].name})</div>
                    <div class="text-[11px] text-amber-100/80">${nextH ? nextH.desc : 'Улей улучшен до максимума!'}</div>
                </div>
                <button id="btnBuyHiveUp" ${canUpH ? '' : 'disabled'} class="${canUpH ? 'bee-btn' : 'dark-btn opacity-50'} px-3 py-2 rounded-xl font-display font-black text-xs shrink-0">${nextH ? `🪙 ${nextH.cost}` : 'МАКС'}</button>
            </div>`;

            html += `<div class="col-span-full text-[11px] font-bold uppercase text-amber-300/85 pt-0.5">👑 Обустройство ВНУТРИ улья</div>`;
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

            html += `<div class="col-span-full text-[11px] font-bold uppercase text-emerald-300/85 pt-0.5">🏗️ Постройки СНАРУЖИ вокруг улья</div>`;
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

    function drawMinimap() {
        const wrap = document.getElementById('minimapWrap');
        const canvas = document.getElementById('minimapCanvas');
        if (!wrap || !canvas) return;

        const visible = G.state.started && !G.state.isInsideHive && !G.state.gameOver;
        wrap.classList.toggle('hidden', !visible);
        if (!visible) return;

        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const radius = cx - 4;
        const range = 135; // радиус обзора миникарты в метрах
        const scale = radius / range;

        const px = G.player.pos.x;
        const pz = G.player.pos.z;

        ctx.clearRect(0, 0, w, h);

        // Фон радара
        ctx.fillStyle = 'rgba(22, 36, 18, 0.84)';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        // Концентрические кольца дистанции
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.lineWidth = 1;
        [0.33, 0.66].forEach(f => {
            ctx.beginPath();
            ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
            ctx.stroke();
        });

        // Перекрестие
        ctx.beginPath();
        ctx.moveTo(cx, cy - radius); ctx.lineTo(cx, cy + radius);
        ctx.moveTo(cx - radius, cy); ctx.lineTo(cx + radius, cy);
        ctx.stroke();

        // Золотые цветы рядом
        if (G.world && G.world.flowers) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
            for (const f of G.world.flowers) {
                if (!f.isGolden) continue;
                const dx = (f.worldPos.x - px) * scale;
                const dz = (f.worldPos.z - pz) * scale;
                if (dx * dx + dz * dz < (radius - 4) * (radius - 4)) {
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dz, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // НПС пчёлы-боты
        if (G.world && G.world.npcBees) {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
            for (const nb of G.world.npcBees) {
                const dx = (nb.group.position.x - px) * scale;
                const dz = (nb.group.position.z - pz) * scale;
                if (dx * dx + dz * dz < (radius - 4) * (radius - 4)) {
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dz, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // Союзники по команде (в сети)
        if (G.state.multiplayer && G.network && G.network.getRemotePlayersList) {
            for (const rp of G.network.getRemotePlayersList()) {
                let dx = (rp.x - px) * scale;
                let dz = (rp.z - pz) * scale;
                const d = Math.hypot(dx, dz);
                if (d > radius - 6) { dx = (dx / d) * (radius - 6); dz = (dz / d) * (radius - 6); }
                ctx.fillStyle = rp.color || '#38BDF8';
                ctx.beginPath();
                ctx.arc(cx + dx, cy + dz, 3.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Шершни (оранжево-красные точки)
        if (G.hornets && G.hornets.list) {
            ctx.fillStyle = '#FB7185';
            for (const hor of G.hornets.list) {
                if (hor.dead) continue;
                const dx = (hor.pos.x - px) * scale;
                const dz = (hor.pos.z - pz) * scale;
                if (dx * dx + dz * dz < (radius - 4) * (radius - 4)) {
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dz, 2.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // УЛЕЙ (0, 0) — всегда виден (прижимается к краю радара, если далеко!)
        let hx = (0 - px) * scale;
        let hz = (0 - pz) * scale;
        const hd = Math.hypot(hx, hz);
        const clampedHive = hd > radius - 8;
        if (clampedHive) {
            hx = (hx / hd) * (radius - 8);
            hz = (hz / hd) * (radius - 8);
        }
        // Золотой шестиугольник улья
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const rx = cx + hx + Math.cos(a) * 6.5;
            const ry = cy + hz + Math.sin(a) * 6.5;
            if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Активный Супер-Босс (красный маркер, тоже прижимается к краю)
        const boss = G.bosses ? G.bosses.getActive() : null;
        if (boss && boss.hp > 0) {
            let bx = (boss.pos.x - px) * scale;
            let bz = (boss.pos.z - pz) * scale;
            const bd = Math.hypot(bx, bz);
            if (bd > radius - 8) { bx = (bx / bd) * (radius - 8); bz = (bz / bd) * (radius - 8); }
            ctx.fillStyle = '#EF4444';
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx + bx, cy + bz, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        // Игрок в центре (стрелка направления полёта)
        ctx.save();
        ctx.translate(cx, cy);
        // В Three.js yaw=0 смотрит на +Z (вниз на карте), поэтому поворачиваем соответственно
        ctx.rotate(-G.player.yaw + Math.PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1C1308';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(4.5, 5);
        ctx.lineTo(0, 2.5);
        ctx.lineTo(-4.5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const distHive = Math.round(Math.hypot(px, pz));
        const coordsEl = document.getElementById('minimapCoords');
        if (coordsEl) coordsEl.textContent = `🏠 ${distHive}м • ${G.state.currentBiome || 'Луг'}`;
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
        const ultMobBtn = document.getElementById('btnUltMobile');
        const ultMobPct = document.getElementById('ultMobPctText');
        if (ultMobPct) ultMobPct.textContent = p.ultActiveTimer > 0 ? 'АКТ' : `${ultPct}%`;
        if (ultMobBtn) ultMobBtn.classList.toggle('ult-ready', ultPct >= 100 || p.ultActiveTimer > 0);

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

        const crosshair = document.getElementById('crosshairOverlay');
        if (crosshair) {
            const showCrosshair = p.combatMode === 'ranged' && G.state.started && !G.state.gameOver && !G.state.isInsideHive;
            crosshair.classList.toggle('hidden', !showCrosshair);
        }

        const hiveDistBadge = document.getElementById('hiveDistBadge');
        if (hiveDistBadge) {
            const distHive = Math.round(Math.hypot(p.pos.x, p.pos.z));
            const showDist = !G.state.isInsideHive && distHive > 32;
            hiveDistBadge.classList.toggle('hidden', !showDist);
            hiveDistBadge.classList.toggle('flex', showDist);
            if (showDist) {
                const txt = document.getElementById('hiveDistText');
                if (txt) txt.textContent = `${distHive}м`;
            }
        }

        const nectarCard = document.getElementById('nectarCard');
        if (nectarCard) nectarCard.classList.toggle('nectar-full-glow', p.nectar >= p.maxNectar * 0.98);

        drawMinimap();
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
        updateCombatModeUI, pulseCrosshair, flashCrosshairHit, showDeathBanner, showGameOverModal, hideGameOverModal, flashDamage, setMobileMode, toggleMobileMode, toggleHelpModal, toggleShopModal,
        renderShop, updateHUD, updatePlayersPanel, showGameHUD, setNetStatus, setNetError
    };
})(window.BeeGame);
