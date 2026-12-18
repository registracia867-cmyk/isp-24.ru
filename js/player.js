window.BeeGame = window.BeeGame || {};

(function (G) {
    const player = {
        group: new THREE.Group(),
        pos: new THREE.Vector3(0, 4.2, 11),
        vel: new THREE.Vector3(),
        yaw: Math.PI,
        wingL: null,
        wingR: null,
        pollenBags: [],
        shieldMesh: null,
        ultAuraMesh: null,
        slashRingMesh: null,
        slashAnimTimer: 0,
        comboStep: 0,
        comboResetTimer: 0,
        recoilTimer: 0,
        rollAngle: 0,
        hp: 100,
        maxHp: 100,
        nectar: 0,
        maxNectar: 100,
        totalCellsFilled: 0,
        lifetimeCells: 0,
        bossesDefeated: 0,
        level: 1,
        coins: 0,
        speed: 14.5,
        collectRadius: 3.0,
        collectSpeed: 36,
        attackDamage: 38,
        attackCooldownMax: 0.36,
        attackCooldown: 0,
        combatMode: 'melee', // 'melee' (жало) | 'ranged' (пыльца + прицел)
        ultCharge: 0,
        ultActiveTimer: 0,
        ultTickTimer: 0,
        boosting: false,
        invulnTimer: 0,
        shieldCooldown: 0,
        slowTimer: 0,
        smokeTimer: 0,
        activeSkin: 'classic',
        ownedSkins: { classic: true },
        hiveUpgradeLevel: 1,
        interiorOwned: {},
        structures: { turret: 0, sticky_trap: 0, palisade: 0, greenhouse: 0 },
        upgrades: {
            stinger: 0,
            wings: 0,
            bags: 0,
            magnet: 0,
            shield: 0,
            helpers: 0
        }
    };

    const UPGRADE_CATALOG = [
        { key: 'stinger', icon: '🗡️', title: 'Острое жало', desc: '+18 к урону жалом в ближнем бою и ульте', baseCost: 35, costMult: 1.65, maxLevel: 12 },
        { key: 'wings', icon: '⚡', title: 'Турбо-крылья', desc: '+1.3 к скорости полёта и рывка', baseCost: 40, costMult: 1.68, maxLevel: 10 },
        { key: 'bags', icon: '🌼', title: 'Корзинки нектара', desc: '+45 к вместимости нектара', baseCost: 45, costMult: 1.65, maxLevel: 12 },
        { key: 'magnet', icon: '🧲', title: 'Магнит пыльцы', desc: 'Собирает нектар дальше и быстрее', baseCost: 55, costMult: 1.72, maxLevel: 8 },
        { key: 'shield', icon: '🛡️', title: 'Броня и Щит', desc: '+30 к макс. HP и щит, блокирующий удар', baseCost: 75, costMult: 1.85, maxLevel: 8 },
        { key: 'helpers', icon: '🐝', title: 'Пчёлы-помощники', desc: 'Носят мёд и атакуют боссов вместе с вами', baseCost: 90, costMult: 1.75, maxLevel: 8 }
    ];

    function getUpgradeCost(item) {
        const lvl = player.upgrades[item.key] || 0;
        return Math.round(item.baseCost * Math.pow(item.costMult, lvl));
    }

    function getStructureCost(structDef) {
        const lvl = player.structures[structDef.id] || 0;
        return Math.round(structDef.baseCost * Math.pow(structDef.costMult, lvl));
    }

    function getActiveSkinDef() {
        return G.getSkinById(player.activeSkin);
    }

    function recalcStats() {
        const skin = getActiveSkinDef();
        const speedSkinMult = skin.id === 'cyber' ? 1.2 : 1.0;
        const collectSkinMult = skin.id === 'royal' ? 1.35 : 1.0;
        const altarMult = player.interiorOwned.royal_altar ? 1.25 : 1.0;

        const prevMaxHp = player.maxHp || 100;
        player.maxHp = 100 + (player.upgrades.shield || 0) * 30 + (player.level - 1) * 10 + (player.activeSkin === 'royal' ? 40 : 0);
        if (player.maxHp > prevMaxHp) player.hp = Math.min(player.maxHp, player.hp + (player.maxHp - prevMaxHp));
        player.hp = Math.min(player.maxHp, player.hp);
        player.speed = (14.5 + player.upgrades.wings * 1.3 + Math.min(3, (player.level - 1) * 0.3)) * speedSkinMult;
        player.maxNectar = 100 + player.upgrades.bags * 45 + (player.level - 1) * 20;
        player.collectRadius = 3.0 + player.upgrades.magnet * 0.65;
        player.collectSpeed = (36 + player.upgrades.magnet * 11) * collectSkinMult;
        player.attackDamage = Math.round((38 + player.upgrades.stinger * 18) * altarMult);
        player.attackCooldownMax = Math.max(0.20, 0.36 - player.upgrades.stinger * 0.012);

        const hiveSpec = G.HIVE_UPGRADES[Math.max(0, (player.hiveUpgradeLevel || 1) - 1)] || G.HIVE_UPGRADES[0];
        const forgeBonus = player.interiorOwned.wax_forge ? 400 : 0;
        G.state.hiveUpgradeLevel = player.hiveUpgradeLevel;
        G.state.hiveMaxHp = hiveSpec.hp + forgeBonus;
        G.state.hiveHp = Math.min(G.state.hiveMaxHp, Math.max(G.state.hiveHp, G.state.hiveMaxHp));

        const nurseryBonus = player.interiorOwned.nursery ? 3 : 0;
        if (G.world) {
            if (G.world.syncHelperBees) G.world.syncHelperBees((player.upgrades.helpers || 0) + nurseryBonus);
            if (G.world.syncHiveUpgradeVisual) G.world.syncHiveUpgradeVisual(player.hiveUpgradeLevel);
            if (G.world.syncInteriorFurniture) G.world.syncInteriorFurniture(player.interiorOwned);
            if (G.world.syncOutdoorStructures) G.world.syncOutdoorStructures(player.structures);
        }
    }

    function addUltCharge(amount) {
        if (player.ultActiveTimer > 0) return;
        const skinMult = player.activeSkin === 'cyber' ? 1.6 : (player.activeSkin === 'fire' ? 1.2 : 1.0);
        const altarMult = player.interiorOwned.royal_altar ? 1.25 : 1.0;
        player.ultCharge = Math.min(100, player.ultCharge + amount * skinMult * altarMult);
    }

    function activateUltimate() {
        if (!G.state.started || G.state.gameOver || G.state.isInsideHive) return;
        if (player.ultCharge < 100 || player.ultActiveTimer > 0) return;
        player.ultCharge = 0;
        player.ultActiveTimer = 5.5;
        player.ultTickTimer = 0;
        player.invulnTimer = Math.max(player.invulnTimer, 5.5);
        G.audio.playUltimateSound();
        G.ui.showToast('🌪️ УЛЬТА «РОЙ-ВИХРЬ» АКТИВИРОВАНА!');
        for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2;
            G.world.spawnParticle(player.pos, new THREE.Vector3(Math.cos(ang) * 14, 3 + Math.random() * 5, Math.sin(ang) * 14), i % 2 ? 0xFDE047 : 0xC084FC, 0.8, 1.5);
        }
    }

    function setCombatMode(mode) {
        player.combatMode = mode === 'ranged' ? 'ranged' : 'melee';
        if (G.ui && G.ui.updateCombatModeUI) G.ui.updateCombatModeUI(player.combatMode);
        G.audio.playUpgradeSound();
    }

    function toggleCombatMode() {
        setCombatMode(player.combatMode === 'melee' ? 'ranged' : 'melee');
    }

    // ДАЛЬНИЙ БОЙ: БРОСОК ПЫЛЬЦЫ ПО ПРИЦЕЛУ КАМЕРЫ
    function performPollenThrow() {
        if (!G.state.started || G.state.gameOver || G.state.isInsideHive || player.attackCooldown > 0) return;
        player.attackCooldown = Math.max(0.18, player.attackCooldownMax * 0.85);

        const empowered = player.nectar >= 2;
        if (empowered) player.nectar = Math.max(0, player.nectar - 2);

        let dmg = Math.round(player.attackDamage * (empowered ? 0.95 : 0.65));
        if (player.activeSkin === 'fire') dmg = Math.round(dmg * 1.35);
        if (player.activeSkin === 'royal' && Math.hypot(player.pos.x, player.pos.z) < 22) dmg = Math.round(dmg * 1.25);
        if (G.state.queenBlessingTimer > 0) dmg = Math.round(dmg * 1.25);
        if (G.state.multiplayer && G.network && G.network.getTeamSynergy) {
            dmg = Math.round(dmg * G.network.getTeamSynergy());
        }

        // Направление точно по центру экрана (прицелу)
        const camDir = new THREE.Vector3();
        G.world.camera.getWorldDirection(camDir);
        const aimPoint = G.world.camera.position.clone().addScaledVector(camDir, 45);
        const origin = player.pos.clone().add(new THREE.Vector3(0, 0.25, 0));
        let dir = aimPoint.sub(origin).normalize();

        // Разворачиваем пчелу в сторону выстрела
        player.yaw = Math.atan2(dir.x, dir.z);

        player.recoilTimer = 0.14;
        G.bosses.spawnBeeStinger(origin, dir, dmg, empowered, false, true);
        G.audio.playShootSound(empowered);
        if (G.ui && G.ui.pulseCrosshair) G.ui.pulseCrosshair();
    }

    // Универсальная атака (зависит от выбранного режима: жало или пыльца)
    function performAttack() {
        if (player.combatMode === 'ranged') performPollenThrow();
        else performStingerAttack();
    }

    // БЛИЖНЯЯ АТАКА ЖАЛОМ (РЫВОК + УДАР ПО ШЕРШНЯМ И БОССУ)
    function performStingerAttack() {
        if (!G.state.started || G.state.gameOver || G.state.isInsideHive || player.attackCooldown > 0) return;
        player.attackCooldown = player.attackCooldownMax;
        player.slashAnimTimer = 0.22;

        // Рывок вперёд
        const forward = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw)).normalize();
        player.vel.addScaledVector(forward, 13.5);

        player.comboStep = (player.comboStep % 3) + 1;
        player.comboResetTimer = 1.4;
        const isCrit = player.comboStep === 3;

        let dmg = Math.round(player.attackDamage * (isCrit ? 1.55 : 1.0));
        if (player.activeSkin === 'fire') dmg = Math.round(dmg * 1.35);
        if (player.activeSkin === 'royal' && Math.hypot(player.pos.x, player.pos.z) < 22) dmg = Math.round(dmg * 1.25);
        if (G.state.queenBlessingTimer > 0) dmg = Math.round(dmg * 1.25);
        if (G.state.multiplayer && G.network && G.network.getTeamSynergy) {
            dmg = Math.round(dmg * G.network.getTeamSynergy());
        }

        const strikeCenter = player.pos.clone().addScaledVector(forward, 2.6);
        let hitSomething = false;

        // 1. Удар по шершням (можно отбиваться от тех, кто гонится за тобой!)
        if (G.hornets && G.hornets.hitHornetsInRadius) {
            const hitCount = G.hornets.hitHornetsInRadius(strikeCenter, 6.2, dmg);
            if (hitCount > 0) {
                hitSomething = true;
                addUltCharge(12 * hitCount);
            }
        }

        // 2. Удар по Супер-Боссу
        const boss = G.bosses ? G.bosses.getActive() : null;
        if (boss && boss.hp > 0) {
            const bossCenter = boss.pos.clone().add(new THREE.Vector3(0, boss.aimOffsetY, 0));
            const dist = strikeCenter.distanceTo(bossCenter);
            if (dist < boss.hitRadius + 5.2) {
                G.bosses.applyBossDamage(dmg, false, player.activeSkin === 'fire');
                hitSomething = true;
                addUltCharge(10);
                for (let k = 0; k < 6; k++) {
                    G.world.spawnParticle(strikeCenter, new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 4, (Math.random() - 0.5) * 9), player.activeSkin === 'fire' ? 0xF97316 : 0xFDE047, 0.45, 1.3);
                }
            }
        }

        G.audio.playMeleeSlashSound();
        if (hitSomething) G.audio.playBossHitSound();
    }

    function saveSoloProgress() {
        if (G.state.multiplayer) return;
        try {
            const payload = {
                coins: Math.floor(player.coins),
                level: player.level,
                lifetimeCells: player.lifetimeCells,
                bossesDefeated: player.bossesDefeated || 0,
                upgrades: player.upgrades,
                activeSkin: player.activeSkin,
                ownedSkins: player.ownedSkins,
                hiveUpgradeLevel: player.hiveUpgradeLevel,
                interiorOwned: player.interiorOwned,
                structures: player.structures
            };
            localStorage.setItem(G.CONFIG.SOLO_SAVE_KEY, JSON.stringify(payload));
        } catch (e) {}
    }

    function loadSoloProgress() {
        try {
            const raw = localStorage.getItem(G.CONFIG.SOLO_SAVE_KEY);
            if (!raw) return false;
            const data = JSON.parse(raw);
            if (!data || typeof data !== 'object') return false;
            player.coins = Number(data.coins) || 0;
            player.level = Math.max(1, Number(data.level) || 1);
            player.lifetimeCells = Number(data.lifetimeCells) || 0;
            player.bossesDefeated = Number(data.bossesDefeated) || 0;
            player.activeSkin = data.activeSkin || 'classic';
            player.ownedSkins = Object.assign({ classic: true }, data.ownedSkins || {});
            player.hiveUpgradeLevel = Math.max(1, Number(data.hiveUpgradeLevel) || 1);
            player.interiorOwned = data.interiorOwned || {};
            player.structures = Object.assign({ turret: 0, sticky_trap: 0, palisade: 0, greenhouse: 0 }, data.structures || {});
            if (data.upgrades) {
                for (const k of Object.keys(player.upgrades)) {
                    player.upgrades[k] = Math.max(0, Number(data.upgrades[k]) || 0);
                }
            }
            rebuildLocalBeeMesh();
            recalcStats();
            if (G.world && G.world.syncHiveTiers) G.world.syncHiveTiers(player.level);
            return true;
        } catch (e) { return false; }
    }

    function fullRestartAfterGameOver() {
        G.state.gameOver = false;
        G.state.hiveDestroyed = false;
        G.state.queenDead = false;
        G.state.isInsideHive = false;
        G.state.queenBlessingTimer = 0;

        player.coins = 0;
        player.level = 1;
        player.lifetimeCells = 0;
        player.bossesDefeated = 0;
        player.totalCellsFilled = 0;
        player.nectar = 0;
        player.ultCharge = 0;
        player.ultActiveTimer = 0;
        player.hiveUpgradeLevel = 1;
        player.interiorOwned = {};
        player.structures = { turret: 0, sticky_trap: 0, palisade: 0, greenhouse: 0 };
        for (const k of Object.keys(player.upgrades)) player.upgrades[k] = 0;

        recalcStats();
        player.hp = player.maxHp;
        G.state.hiveHp = G.state.hiveMaxHp;
        player.pos.set(0, 4.2, 11);
        player.vel.set(0, 0, 0);
        player.invulnTimer = 2.0;

        if (G.world && G.world.restoreHiveVisual) G.world.restoreHiveVisual();
        if (G.hornets && G.hornets.clearHornets) {
            G.hornets.clearHornets();
            G.hornets.syncSoloCount(1);
        }
        saveSoloProgress();
        G.ui.hideGameOverModal();
        G.ui.renderShop();
        G.ui.updateHUD(true);
    }

    function resetSoloProgress() {
        try { localStorage.removeItem(G.CONFIG.SOLO_SAVE_KEY); } catch (e) {}
        player.coins = 0; player.level = 1; player.lifetimeCells = 0; player.bossesDefeated = 0;
        player.totalCellsFilled = 0; player.nectar = 0; player.ultCharge = 0;
        player.activeSkin = 'classic'; player.ownedSkins = { classic: true };
        player.hiveUpgradeLevel = 1; player.interiorOwned = {};
        player.structures = { turret: 0, sticky_trap: 0, palisade: 0, greenhouse: 0 };
        for (const k of Object.keys(player.upgrades)) player.upgrades[k] = 0;
        rebuildLocalBeeMesh();
        recalcStats();
        G.world.resetHoneycombs();
        saveSoloProgress();
        G.ui.renderShop();
        G.ui.updateHUD();
        G.ui.showToast('🗑️ Сохранение сброшено');
    }

    function buyUpgrade(key) {
        const item = UPGRADE_CATALOG.find(u => u.key === key);
        if (!item) return;
        const curLvl = player.upgrades[key] || 0;
        if (curLvl >= item.maxLevel) return;
        const cost = getUpgradeCost(item);
        if (player.coins < cost) return;
        player.coins -= cost;
        player.upgrades[key] = curLvl + 1;
        recalcStats();
        if (key === 'shield' && curLvl === 0) player.shieldCooldown = 0;
        G.audio.playUpgradeSound();
        saveSoloProgress();
        G.ui.renderShop();
        G.ui.updateHUD();
    }

    function buyOrEquipSkin(skinId) {
        const skin = G.getSkinById(skinId);
        if (!skin) return;
        if (!player.ownedSkins[skin.id]) {
            if (player.coins < skin.cost) return;
            player.coins -= skin.cost;
            player.ownedSkins[skin.id] = true;
            G.audio.playHarvestFanfare();
            G.ui.showToast(`🎨 Куплен скин: ${skin.icon} ${skin.name}!`);
        } else {
            G.audio.playUpgradeSound();
        }
        player.activeSkin = skin.id;
        rebuildLocalBeeMesh();
        recalcStats();
        saveSoloProgress();
        G.ui.renderShop();
    }

    function buyHiveUpgrade() {
        const nextLvl = (player.hiveUpgradeLevel || 1) + 1;
        if (nextLvl > G.HIVE_UPGRADES.length) return;
        const spec = G.HIVE_UPGRADES[nextLvl - 1];
        if (player.coins < spec.cost) return;
        player.coins -= spec.cost;
        player.hiveUpgradeLevel = nextLvl;
        recalcStats();
        G.state.hiveHp = G.state.hiveMaxHp;
        G.audio.playHarvestFanfare();
        G.ui.showToast(`🏰 Улей улучшен до ур. ${nextLvl}: ${spec.name}!`);
        if (G.state.multiplayer && G.network.syncHiveMeta) {
            G.network.syncHiveMeta({ hiveUpgradeLevel: nextLvl, structures: player.structures });
            G.network.syncHiveHp(G.state.hiveHp, G.state.hiveMaxHp);
        }
        saveSoloProgress();
        G.ui.renderShop();
    }

    function buyInteriorItem(itemId) {
        if (player.interiorOwned[itemId]) return;
        const item = G.INTERIOR_ITEMS.find(i => i.id === itemId);
        if (!item || player.coins < item.cost) return;
        player.coins -= item.cost;
        player.interiorOwned[itemId] = true;
        recalcStats();
        G.audio.playUpgradeSound();
        G.ui.showToast(`✨ В улье построено: ${item.icon} ${item.name}!`);
        saveSoloProgress();
        G.ui.renderShop();
    }

    function buyOutdoorStructure(structId) {
        const def = G.OUTDOOR_STRUCTURES.find(s => s.id === structId);
        if (!def) return;
        const cur = player.structures[structId] || 0;
        if (cur >= def.maxLevel) return;
        const cost = getStructureCost(def);
        if (player.coins < cost) return;
        player.coins -= cost;
        player.structures[structId] = cur + 1;
        recalcStats();
        G.audio.playUpgradeSound();
        G.ui.showToast(`🏗️ Построено снаружи: ${def.icon} ${def.name} (ур. ${cur + 1})!`);
        if (G.state.multiplayer && G.network.syncHiveMeta) {
            G.network.syncHiveMeta({ hiveUpgradeLevel: player.hiveUpgradeLevel, structures: player.structures });
        }
        saveSoloProgress();
        G.ui.renderShop();
    }

    function applyNetworkHiveMeta(meta) {
        if (!meta) return;
        if (meta.hiveUpgradeLevel && meta.hiveUpgradeLevel > player.hiveUpgradeLevel) {
            player.hiveUpgradeLevel = meta.hiveUpgradeLevel;
        }
        if (meta.structures) {
            for (const k of Object.keys(player.structures)) {
                player.structures[k] = Math.max(player.structures[k] || 0, meta.structures[k] || 0);
            }
        }
        recalcStats();
    }

    function hasAffordableUpgrade() {
        return UPGRADE_CATALOG.some(item => {
            const lvl = player.upgrades[item.key] || 0;
            return lvl < item.maxLevel && player.coins >= getUpgradeCost(item);
        });
    }

    // =========================================================================
    // ВХОД / ВЫХОД ИЗ УЛЬЯ К КОРОЛЕВЕ ПЧЁЛ
    // =========================================================================
    function toggleHiveInterior() {
        if (!G.state.started || G.state.gameOver) return;
        const origin = G.CONFIG.INTERIOR_ORIGIN;
        if (!G.state.isInsideHive) {
            if (player.pos.distanceTo(G.CONFIG.HIVE_ENTRANCE_POS) < 9.5) {
                G.state.isInsideHive = true;
                player.pos.set(origin.x, origin.y + 3.0, origin.z + 9.5);
                player.vel.set(0, 0, 0);
                player.yaw = Math.PI;
                G.audio.playUpgradeSound();
                G.ui.showToast('👑 Вы внутри улья! Подлетите к Королеве Пчёл за благословением.');
            }
        } else {
            G.state.isInsideHive = false;
            player.pos.set(0, 3.8, 7.5);
            player.vel.set(0, 0, 0);
            player.yaw = 0;
            G.audio.playUpgradeSound();
        }
    }

    function createBeeMesh(baseColor = '#FBBF24', skinId = 'classic') {
        const skin = G.getSkinById(skinId);
        const col = skin ? skin.color : baseColor;
        const group = new THREE.Group();
        const stripeTex = G.textures.createBeeStripeTexture(col);
        const fuzzBump = G.textures.createBeeFuzzBumpTexture();
        const wingTex = G.textures.createWingVeinTexture();

        const bodyMat = new THREE.MeshStandardMaterial({
            map: stripeTex,
            bumpMap: fuzzBump,
            bumpScale: 0.025,
            roughness: 0.62,
            metalness: 0.04,
            emissive: skin && skin.emissive ? skin.emissive : 0x000000,
            emissiveIntensity: skin && skin.emissive ? 0.35 : 0
        });
        const furMat = new THREE.MeshStandardMaterial({
            color: col,
            bumpMap: fuzzBump,
            bumpScale: 0.035,
            roughness: 0.82
        });
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x16120E, roughness: 0.32, metalness: 0.1 });

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), bodyMat);
        abdomen.scale.set(0.88, 0.84, 1.42);
        abdomen.position.set(0, 0, -0.44);
        abdomen.castShadow = true;
        group.add(abdomen);

        // Боевое жало СЗАДИ на кончике брюшка
        const stinger = new THREE.Mesh(
            new THREE.ConeGeometry(0.09, 0.54, 14),
            new THREE.MeshStandardMaterial({ color: 0x1A140E, emissive: 0xF59E0B, emissiveIntensity: 0.3, roughness: 0.18, metalness: 0.3 })
        );
        stinger.rotation.x = -Math.PI / 2;
        stinger.position.set(0, -0.03, -1.26);
        group.add(stinger);

        // Пушистая грудка
        const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.39, 22, 16), furMat);
        thorax.scale.set(1.0, 0.96, 1.08);
        thorax.position.set(0, 0.05, 0.22);
        thorax.castShadow = true;
        group.add(thorax);

        // Гладкая голова
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), blackMat);
        head.scale.set(0.96, 0.94, 0.92);
        head.position.set(0, 0.06, 0.66);
        head.castShadow = true;
        group.add(head);

        // Усики пчелы
        [-1, 1].forEach(side => {
            const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.24, 8), blackMat);
            ant1.position.set(side * 0.1, 0.28, 0.78);
            ant1.rotation.set(0.55, 0, -side * 0.35);
            group.add(ant1);
            const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.22, 8), blackMat);
            ant2.position.set(side * 0.17, 0.36, 0.92);
            ant2.rotation.set(1.15, 0, -side * 0.25);
            group.add(ant2);
        });

        // Лапки
        [-1, 1].forEach(side => {
            for (let l = 0; l < 2; l++) {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.34, 6), blackMat);
                leg.position.set(side * 0.24, -0.26, 0.18 - l * 0.28);
                leg.rotation.set(-0.35, 0, side * 0.35);
                group.add(leg);
            }
        });

        if (skin && skin.hasCrown) {
            const crown = new THREE.Mesh(
                new THREE.TorusGeometry(0.22, 0.055, 10, 20),
                new THREE.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xCA8A04, emissiveIntensity: 0.65, metalness: 0.7, roughness: 0.2 })
            );
            crown.rotation.x = Math.PI / 2;
            crown.position.set(0, 0.42, 0.66);
            group.add(crown);
        }

        // Глянцевые фасеточные глаза + живые блики
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090B, roughness: 0.06, metalness: 0.25 });
        const glintMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), eyeMat);
            eye.scale.set(0.82, 1.22, 0.92);
            eye.position.set(side * 0.185, 0.11, 0.81);
            group.add(eye);
            const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), glintMat);
            glint.position.set(side * 0.21, 0.16, 0.89);
            group.add(glint);
        });

        // Полупрозрачные переливающиеся крылья с биологическими жилками
        const wingMat = new THREE.MeshStandardMaterial({
            color: skin && skin.wingColor ? skin.wingColor : 0xF0FDFF,
            map: wingTex,
            transparent: true,
            opacity: 0.78,
            roughness: 0.12,
            metalness: 0.15,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        function makeWing(side) {
            const pivot = new THREE.Group();
            pivot.position.set(side * 0.20, 0.35, 0.18);
            const wGeo = new THREE.PlaneGeometry(1.18, 0.54, 6, 4);
            wGeo.rotateX(-Math.PI / 2);
            wGeo.translate(side * 0.56, 0, -0.06);
            const wMesh = new THREE.Mesh(wGeo, wingMat);
            if (side < 0) wMesh.scale.x = -1;
            pivot.add(wMesh);
            group.add(pivot);
            return pivot;
        }

        const wingL = makeWing(-1);
        const wingR = makeWing(1);

        const pollenMat = new THREE.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xF59E0B, emissiveIntensity: 0.7, roughness: 0.55 });
        const pollenBags = [];
        [-1, 1].forEach(side => {
            const bag = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), pollenMat);
            bag.position.set(side * 0.28, -0.32, -0.22);
            bag.scale.set(0.01, 0.01, 0.01);
            group.add(bag);
            pollenBags.push(bag);
        });

        return { group, wingL, wingR, pollenBags };
    }

    function rebuildLocalBeeMesh() {
        if (player.group && player.group.parent) {
            G.world.scene.remove(player.group);
        }
        const skin = getActiveSkinDef();
        const built = createBeeMesh(skin.color, skin.id);
        player.group = built.group;
        player.wingL = built.wingL;
        player.wingR = built.wingR;
        player.pollenBags = built.pollenBags;

        player.shieldMesh = new THREE.Mesh(
            new THREE.SphereGeometry(1.25, 14, 10),
            new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.22, depthWrite: false })
        );
        player.shieldMesh.visible = false;
        player.group.add(player.shieldMesh);

        // Визуальное кольцо атаки жалом
        const slashGeo = new THREE.RingGeometry(1.4, 2.8, 18, 1, -Math.PI * 0.55, Math.PI * 1.1);
        slashGeo.rotateX(-Math.PI / 2);
        player.slashRingMesh = new THREE.Mesh(slashGeo, new THREE.MeshBasicMaterial({
            color: skin.id === 'fire' ? 0xF97316 : 0xFDE047, transparent: true, opacity: 0.85, side: THREE.DoubleSide
        }));
        player.slashRingMesh.position.set(0, 0, 1.3);
        player.slashRingMesh.visible = false;
        player.group.add(player.slashRingMesh);

        // Аура ульты «Рой-Вихрь»
        player.ultAuraMesh = new THREE.Mesh(
            new THREE.TorusGeometry(2.6, 0.22, 8, 24),
            new THREE.MeshBasicMaterial({ color: 0xC084FC, transparent: true, opacity: 0.7 })
        );
        player.ultAuraMesh.rotation.x = Math.PI / 2;
        player.ultAuraMesh.visible = false;
        player.group.add(player.ultAuraMesh);

        player.group.position.copy(player.pos);
        G.world.scene.add(player.group);
    }

    function initPlayer() {
        rebuildLocalBeeMesh();
        bindControls();
    }

    const keys = {};
    const joyInput = { x: 0, y: 0, up: false, down: false, boost: false, firing: false };
    const camOrbit = {
        yaw: 0, pitch: 0.34, distance: 7.4,
        isDragging: false, dragDist: 0, lastX: 0, lastY: 0,
        autoFollow: true, manualCooldown: 0
    };

    function bindControls() {
        const canvas = document.getElementById('gameCanvas');
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        canvas.addEventListener('mousedown', (e) => {
            if (e.button === 2) { performAttack(); return; }
            camOrbit.isDragging = true;
            camOrbit.dragDist = 0;
            camOrbit.lastX = e.clientX;
            camOrbit.lastY = e.clientY;
        });
        window.addEventListener('mouseup', () => {
            if (camOrbit.isDragging && camOrbit.dragDist < 7 && G.state.started) performAttack();
            camOrbit.isDragging = false;
        });
        window.addEventListener('mousemove', (e) => {
            if (!camOrbit.isDragging) return;
            const dx = e.clientX - camOrbit.lastX;
            const dy = e.clientY - camOrbit.lastY;
            camOrbit.dragDist += Math.hypot(dx, dy);
            camOrbit.lastX = e.clientX;
            camOrbit.lastY = e.clientY;
            camOrbit.yaw -= dx * 0.0065;
            camOrbit.pitch = Math.max(0.08, Math.min(1.15, camOrbit.pitch + dy * 0.0055));
            camOrbit.manualCooldown = 2.0;
        });
        canvas.addEventListener('wheel', (e) => {
            camOrbit.distance = Math.max(4.0, Math.min(15.0, camOrbit.distance + e.deltaY * 0.006));
        }, { passive: true });

        let camTouchId = null;
        canvas.addEventListener('touchstart', (e) => {
            if (camTouchId === null && e.changedTouches.length > 0) {
                const t = e.changedTouches[0];
                camTouchId = t.identifier;
                camOrbit.lastX = t.clientX;
                camOrbit.lastY = t.clientY;
            }
        }, { passive: true });
        canvas.addEventListener('touchmove', (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === camTouchId) {
                    const dx = t.clientX - camOrbit.lastX;
                    const dy = t.clientY - camOrbit.lastY;
                    camOrbit.lastX = t.clientX;
                    camOrbit.lastY = t.clientY;
                    camOrbit.yaw -= dx * 0.0075;
                    camOrbit.pitch = Math.max(0.08, Math.min(1.15, camOrbit.pitch + dy * 0.0065));
                    camOrbit.manualCooldown = 2.0;
                }
            }
        }, { passive: true });
        canvas.addEventListener('touchend', (e) => {
            for (const t of e.changedTouches) if (t.identifier === camTouchId) camTouchId = null;
        }, { passive: true });

        window.addEventListener('keydown', (e) => {
            const tag = document.activeElement && document.activeElement.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;

            keys[e.code] = true;
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
            if (!G.state.started) return;

            if (e.code === 'KeyC') toggleAutoCamera();
            if (e.code === 'KeyB' || e.code === 'KeyU') { e.preventDefault(); G.ui.toggleShopModal(); }
            if (e.code === 'KeyG' || e.code === 'KeyX') performAttack();
            if (e.code === 'KeyV') toggleCombatMode();
            if (e.code === 'Digit1') setCombatMode('melee');
            if (e.code === 'Digit2') setCombatMode('ranged');
            if (e.code === 'KeyR') activateUltimate();
            if (e.code === 'KeyE') toggleHiveInterior();
            if (e.code === 'KeyT') { e.preventDefault(); G.ui.toggleChat(true); const ci = document.getElementById('chatInput'); if (ci) ci.focus(); }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        const joyBase = document.getElementById('joystickBase');
        const joyKnob = document.getElementById('joystickKnob');
        let joyTouchId = null;
        function handleJoyMove(cx, cy) {
            const rect = joyBase.getBoundingClientRect();
            const maxR = rect.width * 0.36;
            let dx = cx - (rect.left + rect.width / 2);
            let dy = cy - (rect.top + rect.height / 2);
            const dist = Math.hypot(dx, dy);
            if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
            joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
            joyInput.x = dx / maxR;
            joyInput.y = dy / maxR;
        }
        joyBase.addEventListener('touchstart', (e) => { e.stopPropagation(); e.preventDefault(); if (joyTouchId === null && e.changedTouches.length) { joyTouchId = e.changedTouches[0].identifier; handleJoyMove(e.changedTouches[0].clientX, e.changedTouches[0].clientY); } }, { passive: false });
        joyBase.addEventListener('touchmove', (e) => { e.stopPropagation(); e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyTouchId) handleJoyMove(t.clientX, t.clientY); }, { passive: false });
        const resetJoy = (e) => { for (const t of e.changedTouches) if (t.identifier === joyTouchId) { joyTouchId = null; joyKnob.style.transform = 'translate(0,0)'; joyInput.x = 0; joyInput.y = 0; } };
        joyBase.addEventListener('touchend', resetJoy, { passive: true });
        joyBase.addEventListener('touchcancel', resetJoy, { passive: true });

        function bindHoldBtn(id, prop) {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('touchstart', (e) => { e.stopPropagation(); e.preventDefault(); joyInput[prop] = true; }, { passive: false });
            el.addEventListener('touchend', (e) => { e.stopPropagation(); joyInput[prop] = false; });
            el.addEventListener('touchcancel', () => { joyInput[prop] = false; });
            el.addEventListener('mousedown', () => { joyInput[prop] = true; });
            el.addEventListener('mouseup', () => { joyInput[prop] = false; });
            el.addEventListener('mouseleave', () => { joyInput[prop] = false; });
        }
        bindHoldBtn('btnUp', 'up');
        bindHoldBtn('btnDown', 'down');
        bindHoldBtn('btnBoost', 'boost');
        bindHoldBtn('btnAttack', 'firing');
    }

    function toggleAutoCamera() {
        camOrbit.autoFollow = !camOrbit.autoFollow;
        const btn = document.getElementById('autoCamBtn');
        if (btn) btn.classList.toggle('active-toggle', camOrbit.autoFollow);
    }

    function takePlayerDamage(hpDamage, sourceX, sourceZ, nectarLossRatio, knockback) {
        if (player.invulnTimer > 0 || G.state.isInsideHive) return;
        if (player.upgrades.shield > 0 && player.shieldCooldown <= 0) {
            player.shieldCooldown = Math.max(8, 28 - (player.upgrades.shield - 1) * 3.0);
            player.invulnTimer = 1.4;
            const away = new THREE.Vector3(player.pos.x - sourceX, 2.0, player.pos.z - sourceZ).normalize();
            player.vel.copy(away.multiplyScalar(16));
            G.audio.playUpgradeSound();
            return;
        }

        player.hp = Math.max(0, player.hp - hpDamage);
        player.invulnTimer = 1.6;
        const lost = Math.min(player.nectar, Math.round(player.nectar * nectarLossRatio));
        player.nectar = Math.max(0, player.nectar - lost);

        const away = new THREE.Vector3(player.pos.x - sourceX, 2.4, player.pos.z - sourceZ).normalize();
        player.vel.copy(away.multiplyScalar(knockback));
        G.audio.playStingSound();
        G.ui.flashDamage();

        if (player.hp <= 0) {
            // ХАРДКОР: игрок теряет ВСЕ апгрейды и мёд и буквально начинает сначала!
            for (const k of Object.keys(player.upgrades)) {
                player.upgrades[k] = 0;
            }
            player.coins = 0;
            player.nectar = 0;
            player.ultCharge = 0;
            player.ultActiveTimer = 0;
            player.shieldCooldown = 0;
            player.slowTimer = 0;
            player.smokeTimer = 0;
            G.state.queenBlessingTimer = 0;

            recalcStats();
            player.hp = player.maxHp; // сбрасывается до базового 100
            player.pos.set(0, 4.5, 10.5);
            player.vel.set(0, 0, 0);
            player.invulnTimer = 3.5;

            for (let k = 0; k < 20; k++) {
                G.world.spawnParticle(player.pos, new THREE.Vector3((Math.random() - 0.5) * 12, 3 + Math.random() * 6, (Math.random() - 0.5) * 12), 0xEF4444, 1.0, 1.4);
            }

            saveSoloProgress();
            G.ui.showDeathBanner();
            G.ui.renderShop();
            G.ui.updateHUD(true);

            if (G.state.multiplayer && G.network && G.network.sendSystemChat) {
                G.network.sendSystemChat(`💀 ${G.state.nickname} погиб(ла) и потерял(а) все апгрейды! Начинает сначала.`);
            } else {
                G.ui.showToast('💀 Вы погибли! Все апгрейды и мёд потеряны — начинаете сначала!');
            }
        }
    }

    function onBossHit(sourceX, sourceZ, nectarLossRatio = 0.5) {
        takePlayerDamage(32 + Math.min(20, (player.level - 1) * 4), sourceX, sourceZ, nectarLossRatio, 23);
    }

    function onStung(hornetX, hornetZ) {
        takePlayerDamage(20 + Math.min(15, (player.level - 1) * 2), hornetX, hornetZ, 0.25, 16);
    }

    function applyWebSlow(duration = 3.0) {
        if (player.invulnTimer > 0) return;
        player.slowTimer = Math.max(player.slowTimer, duration);
        G.audio.playStingSound();
    }

    function applySmokeEffect(duration = 3.2) {
        if (player.invulnTimer > 0) return;
        player.smokeTimer = Math.max(player.smokeTimer, duration);
        player.slowTimer = Math.max(player.slowTimer, duration * 0.7);
        G.audio.playStingSound();
    }

    function rewardCellComplete() {
        const hiveBonus = 1 + (player.hiveUpgradeLevel - 1) * 0.25;
        const vatBonus = player.interiorOwned.nectar_vat ? 1.25 : 1.0;
        player.coins += Math.round(14 * hiveBonus * vatBonus);
        player.lifetimeCells++;
        saveSoloProgress();
    }

    function rewardFrameComplete(newLevel) {
        const bonus = Math.round((90 + newLevel * 30) * (1 + (player.hiveUpgradeLevel - 1) * 0.2));
        player.coins += bonus;
        recalcStats();
        G.world.syncHiveTiers(newLevel);
    }

    function depositHelperNectar(amount) {
        if (G.state.multiplayer) G.network.sendDeposit(amount);
        else applySoloDeposit(amount);
    }

    function applySoloDeposit(amount) {
        const targetCell = G.world.honeycombCells.find(c => !c.completed);
        if (!targetCell) return;
        const cellCost = G.getCellNectarCost(player.level, player.hiveUpgradeLevel, 1);
        const newFill = Math.min(1, targetCell.fill + amount / cellCost);
        const wasDone = targetCell.completed;
        G.world.setCellFill(targetCell.index, newFill);

        if (!wasDone && targetCell.completed) {
            player.totalCellsFilled++;
            rewardCellComplete();
            G.audio.playCellComplete();
            spawnCellBurst(targetCell.worldPos);
            if (player.totalCellsFilled >= G.CONFIG.TOTAL_CELLS) completeSoloFrame();
        }
    }

    let depositSoundTimer = 0;
    let netDepositAccum = 0;
    let netDepositSendTimer = 0;

    function handleNectarAndHive(dt) {
        if (G.state.isInsideHive) {
            player.hp = Math.min(player.maxHp, player.hp + 45 * dt);
            // Взаимодействие с Королевой Пчёл внутри улья
            const origin = G.CONFIG.INTERIOR_ORIGIN;
            const queenPos = new THREE.Vector3(origin.x, origin.y + 2.5, origin.z - 8.0);
            if (player.pos.distanceTo(queenPos) < 5.5 && G.state.queenBlessingTimer < 45) {
                G.state.queenBlessingTimer = 60;
                addUltCharge(35);
                G.audio.playHarvestFanfare();
                G.ui.showToast('👑 Королева благословила вас! +25% урона на 60 сек и +35% ульты!');
            }
            return;
        }

        const allFlowers = G.world.flowers.concat(G.world.greenhouseFlowers);
        if (player.nectar < player.maxNectar) {
            for (const f of allFlowers) {
                if (f.nectar <= 0.5) continue;
                if (player.pos.distanceTo(f.worldPos) < player.collectRadius) {
                    const mult = G.state.nectarMultiplier || 1;
                    const take = Math.min(f.nectar, (player.maxNectar - player.nectar) / mult, player.collectSpeed * dt);
                    f.nectar -= take;
                    player.nectar = Math.min(player.maxNectar, player.nectar + take * mult);
                    addUltCharge(take * 0.25);

                    if (Math.random() < 0.4) {
                        const dir = player.pos.clone().sub(f.worldPos).normalize().multiplyScalar(6.0);
                        G.world.spawnParticle(f.worldPos, dir, f.isGolden ? 0xFFF066 : 0xFBBF24, 0.5, 1.0);
                    }
                    G.audio.playNectarTick(player.nectar / player.maxNectar);
                }
            }
        }

        // Плавное восстановление HP пчелы рядом с безопасной зоной улья
        if (player.hp < player.maxHp) {
            const nearHive = Math.hypot(player.pos.x, player.pos.z) < G.CONFIG.HIVE_SAFE_RADIUS + 3;
            player.hp = Math.min(player.maxHp, player.hp + (nearHive ? 16 : 2.5) * dt);
        }

        // Королевский золотой скин и Восковая кузня регенерируют улей
        if (G.state.hiveHp < G.state.hiveMaxHp) {
            if (player.activeSkin === 'royal' && Math.hypot(player.pos.x, player.pos.z) < 16) {
                G.state.hiveHp = Math.min(G.state.hiveMaxHp, G.state.hiveHp + 10 * dt);
            }
            if (player.interiorOwned.wax_forge && (!G.bosses || !G.bosses.getActive())) {
                G.state.hiveHp = Math.min(G.state.hiveMaxHp, G.state.hiveHp + 15 * dt);
            }
        }

        if (G.world.hiveBeaconMesh) {
            const targetOp = player.nectar >= player.maxNectar * 0.6 ? 0.22 : 0.0;
            G.world.hiveBeaconMesh.material.opacity += (targetOp - G.world.hiveBeaconMesh.material.opacity) * 3 * dt;
        }

        const distToHive = player.pos.distanceTo(G.CONFIG.HIVE_DEPOSIT_POS);
        if (distToHive < G.CONFIG.HIVE_DEPOSIT_RADIUS + (player.hiveUpgradeLevel - 1) * 0.8 && player.nectar > 0.2) {
            const targetCell = G.world.honeycombCells.find(c => !c.completed);
            if (targetCell) {
                const transferRate = 55 + player.upgrades.bags * 12;
                const transfer = Math.min(player.nectar, transferRate * dt);
                player.nectar -= transfer;

                depositSoundTimer -= dt;
                if (depositSoundTimer <= 0) { G.audio.playHoneyDeposit(); depositSoundTimer = 0.24; }

                if (G.state.multiplayer) {
                    netDepositAccum += transfer;
                    netDepositSendTimer -= dt;
                    if (netDepositSendTimer <= 0 && netDepositAccum > 0.5) {
                        G.network.sendDeposit(netDepositAccum);
                        netDepositAccum = 0;
                        netDepositSendTimer = 0.14;
                    }
                } else {
                    applySoloDeposit(transfer);
                }
            }
        } else if (G.state.multiplayer && netDepositAccum > 0.1) {
            G.network.sendDeposit(netDepositAccum);
            netDepositAccum = 0;
        }

        const bagScale = 0.01 + (player.nectar / player.maxNectar) * 1.1;
        player.pollenBags.forEach(b => b.scale.setScalar(bagScale));
    }

    function spawnCellBurst(worldPos) {
        for (let k = 0; k < 6; k++) {
            G.world.spawnParticle(worldPos, new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, 1.5 + Math.random() * 3), 0xFDE047, 0.7, 1.2);
        }
    }

    function spawnFrameSalute() {
        for (let i = 0; i < 24; i++) {
            G.world.spawnParticle(new THREE.Vector3(0, 4.5, 2.2), new THREE.Vector3((Math.random() - 0.5) * 10, 4 + Math.random() * 7, (Math.random() - 0.5) * 10), i % 2 ? 0xFDE047 : 0xF59E0B, 1.2, 1.5);
        }
    }

    function completeSoloFrame() {
        player.level++;
        const reachedLevel = player.level;
        rewardFrameComplete(reachedLevel);
        saveSoloProgress();
        G.audio.playHarvestFanfare();
        const bossSpec = G.getBossSpecForLevel(reachedLevel, 1);
        G.ui.showToast(`🚨 Ур. ${reachedLevel}! На улей надвигается ${bossSpec.icon} ${bossSpec.displayName}!`);
        spawnFrameSalute();

        setTimeout(() => {
            player.totalCellsFilled = 0;
            G.world.resetHoneycombs();
            if (!G.bosses.getActive()) G.bosses.spawnBossForLevel(reachedLevel);
            G.ui.updateHUD();
        }, 1600);
    }

    function updatePlayerAndCamera(dt, elapsed) {
        const wingSpeed = (player.boosting || player.ultActiveTimer > 0) ? 58 : 38;
        const wingAngle = Math.sin(elapsed * wingSpeed) * 0.72;
        if (player.wingL && player.wingR) {
            player.wingL.rotation.z = -wingAngle + 0.15;
            player.wingR.rotation.z = wingAngle - 0.15;
        }

        if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt);
        if (player.shieldCooldown > 0) player.shieldCooldown = Math.max(0, player.shieldCooldown - dt);
        if (player.slowTimer > 0) player.slowTimer = Math.max(0, player.slowTimer - dt);
        if (player.smokeTimer > 0) player.smokeTimer = Math.max(0, player.smokeTimer - dt);
        if (G.state.queenBlessingTimer > 0) G.state.queenBlessingTimer = Math.max(0, G.state.queenBlessingTimer - dt);

        // Анимация удара жалом (разворот-укол хвостом)
        if (player.slashAnimTimer > 0) {
            player.slashAnimTimer -= dt;
            if (player.slashRingMesh) {
                player.slashRingMesh.visible = true;
                const s = 1 + (0.22 - player.slashAnimTimer) * 4.2;
                player.slashRingMesh.scale.setScalar(s);
            }
        } else if (player.slashRingMesh) {
            player.slashRingMesh.visible = false;
        }

        // Ульта «Рой-Вихрь»
        if (player.ultActiveTimer > 0) {
            player.ultActiveTimer -= dt;
            if (player.ultAuraMesh) {
                player.ultAuraMesh.visible = true;
                player.ultAuraMesh.rotation.z = elapsed * 10;
            }
            player.ultTickTimer -= dt;
            if (player.ultTickTimer <= 0) {
                player.ultTickTimer = 0.32;
                const ultDmg = Math.round(player.attackDamage * 0.9);
                if (G.hornets && G.hornets.hitHornetsInRadius) G.hornets.hitHornetsInRadius(player.pos, 14, ultDmg);
                const boss = G.bosses ? G.bosses.getActive() : null;
                if (boss && boss.hp > 0 && player.pos.distanceTo(boss.pos) < boss.hitRadius + 13) {
                    G.bosses.applyBossDamage(ultDmg, false, true);
                }
                G.world.spawnParticle(player.pos, new THREE.Vector3((Math.random() - 0.5) * 10, 2, (Math.random() - 0.5) * 10), 0xC084FC, 0.5, 1.3);
            }
        } else if (player.ultAuraMesh) {
            player.ultAuraMesh.visible = false;
        }

        const webVig = document.getElementById('webVignette');
        if (webVig) webVig.classList.toggle('active', player.slowTimer > 0 && player.smokeTimer <= 0);
        const smokeVig = document.getElementById('smokeVignette');
        if (smokeVig) smokeVig.classList.toggle('active', player.smokeTimer > 0);

        if (player.shieldMesh) {
            player.shieldMesh.visible = player.upgrades.shield > 0 && player.shieldCooldown <= 0;
        }

        if (player.invulnTimer > 0) {
            player.invulnTimer -= dt;
            player.group.visible = player.ultActiveTimer > 0 ? true : (Math.floor(elapsed * 18) % 2 === 0);
            if (player.invulnTimer <= 0) player.group.visible = true;
        }

        if (G.state.started && !G.state.gameOver) {
            if (joyInput.firing || keys['KeyG'] || keys['KeyX']) performAttack();

            let forward = 0, strafe = 0, vertical = 0;
            if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
            if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
            if (keys['KeyA'] || keys['ArrowLeft']) strafe -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) strafe += 1;
            if (keys['Space']) vertical += 1;
            if (keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyQ']) vertical -= 1;

            forward -= joyInput.y;
            strafe += joyInput.x;
            if (joyInput.up) vertical += 1;
            if (joyInput.down) vertical -= 1;

            player.boosting = Boolean(keys['KeyF'] || joyInput.boost);
            const slowMult = player.slowTimer > 0 ? 0.45 : 1.0;
            const ultMult = player.ultActiveTimer > 0 ? 1.45 : 1.0;
            const curSpeed = player.speed * (player.boosting ? 1.6 : 1.0) * slowMult * ultMult;

            const camForward = new THREE.Vector3(-Math.sin(camOrbit.yaw), 0, -Math.cos(camOrbit.yaw));
            const camRight = new THREE.Vector3(Math.cos(camOrbit.yaw), 0, -Math.sin(camOrbit.yaw));
            const moveDir = new THREE.Vector3().addScaledVector(camForward, forward).addScaledVector(camRight, strafe);
            if (moveDir.lengthSq() > 1) moveDir.normalize();

            const targetVel = new THREE.Vector3(moveDir.x * curSpeed, vertical * (curSpeed * 0.65), moveDir.z * curSpeed);
            player.vel.lerp(targetVel, Math.min(1, dt * 6.5));
            player.pos.addScaledVector(player.vel, dt);

            if (G.world && G.world.resolvePlayerCollisions) {
                G.world.resolvePlayerCollisions(player.pos, 0.65, G.state.isInsideHive);
            }
            if (G.state.isInsideHive) {
                const origin = G.CONFIG.INTERIOR_ORIGIN;
                const dx = player.pos.x - origin.x;
                const dz = player.pos.z - origin.z;
                const r = Math.hypot(dx, dz);
                if (r > 13.5) {
                    player.pos.x = origin.x + (dx / r) * 13.5;
                    player.pos.z = origin.z + (dz / r) * 13.5;
                }
                player.pos.y = Math.max(origin.y + 1.0, Math.min(origin.y + 11.5, player.pos.y));
            } else {
                const distXZ = Math.hypot(player.pos.x, player.pos.z);
                if (distXZ > G.CONFIG.MAX_RADIUS) {
                    player.pos.x = (player.pos.x / distXZ) * G.CONFIG.MAX_RADIUS;
                    player.pos.z = (player.pos.z / distXZ) * G.CONFIG.MAX_RADIUS;
                }
                const groundY = G.getTerrainHeight(player.pos.x, player.pos.z);
                player.pos.y = Math.max(groundY + 0.85, Math.min(30, player.pos.y));
            }

            const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
            if (horizSpeed > 0.6) {
                const desiredYaw = Math.atan2(player.vel.x, player.vel.z);
                player.yaw += G.angleDiff(desiredYaw, player.yaw) * Math.min(1, dt * 8);
            }

            if (camOrbit.manualCooldown > 0) camOrbit.manualCooldown -= dt;
            if (camOrbit.autoFollow && !camOrbit.isDragging && camOrbit.manualCooldown <= 0) {
                if (horizSpeed > 1.2 && forward >= -0.25) {
                    const desiredCamYaw = player.yaw + Math.PI;
                    camOrbit.yaw += G.angleDiff(desiredCamYaw, camOrbit.yaw) * Math.min(1, dt * 2.2);
                }
            }

            if (player.comboResetTimer > 0) {
                player.comboResetTimer -= dt;
                if (player.comboResetTimer <= 0) player.comboStep = 0;
            }
            if (player.recoilTimer > 0) player.recoilTimer = Math.max(0, player.recoilTimer - dt);

            const hoverY = Math.sin(elapsed * 4.5) * 0.1;
            player.group.position.set(player.pos.x, player.pos.y + hoverY, player.pos.z);

            // Крутые боевые и полётные анимации: крен при повороте, тангаж при наборе высоты, 3-ударное комбо!
            let spinOffset = 0;
            if (player.slashAnimTimer > 0) {
                const pSlash = 1 - (player.slashAnimTimer / 0.22);
                spinOffset = player.comboStep === 3
                    ? pSlash * Math.PI * 2
                    : (player.comboStep === 2 ? -1 : 1) * Math.sin(pSlash * Math.PI) * 1.85;
            }
            const targetRoll = -strafe * 0.34;
            player.rollAngle += (targetRoll - player.rollAngle) * Math.min(1, dt * 10);

            const pitchClimb = -Math.max(-0.42, Math.min(0.42, player.vel.y * 0.035));
            const recoilPitch = player.recoilTimer > 0 ? -0.28 * (player.recoilTimer / 0.14) : 0;
            player.group.rotation.y = player.yaw + spinOffset;
            player.group.rotation.x = Math.min(0.32, horizSpeed * 0.016) + pitchClimb + recoilPitch + (player.slashAnimTimer > 0 ? -0.32 : 0);
            player.group.rotation.z = player.rollAngle;

            if ((player.boosting || player.activeSkin === 'fire') && Math.random() < 0.35) {
                G.world.spawnParticle(
                    player.pos,
                    new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.3, (Math.random() - 0.5) * 1.4),
                    player.activeSkin === 'fire' ? 0xF97316 : 0xFEF08A, 0.4, 0.8
                );
            }

            handleNectarAndHive(dt);
        } else {
            camOrbit.yaw = elapsed * 0.22;
            player.group.position.set(Math.cos(elapsed * 0.9) * 3.8, 3.8 + Math.sin(elapsed * 2.2) * 0.45, 4.5 + Math.sin(elapsed * 0.9) * 2.0);
            player.group.rotation.y = Math.atan2(-Math.sin(elapsed * 0.9) * 3.8, Math.cos(elapsed * 0.9) * 2.0);
        }

        const focusTarget = (G.state.started && !G.state.gameOver) ? player.pos : new THREE.Vector3(0, 2.8, 2.5);
        const camX = focusTarget.x + Math.sin(camOrbit.yaw) * Math.cos(camOrbit.pitch) * camOrbit.distance;
        const camY = focusTarget.y + Math.sin(camOrbit.pitch) * camOrbit.distance + 1.1;
        const camZ = focusTarget.z + Math.cos(camOrbit.yaw) * Math.cos(camOrbit.pitch) * camOrbit.distance;

        const minCamY = G.state.isInsideHive
            ? G.CONFIG.INTERIOR_ORIGIN.y + 0.8
            : G.getTerrainHeight(camX, camZ) + 0.8;

        G.world.camera.position.lerp(new THREE.Vector3(camX, Math.max(minCamY, camY), camZ), Math.min(1, dt * 9));
        G.world.camera.lookAt(focusTarget.x, focusTarget.y + 0.35, focusTarget.z);
    }

    G.player = player;
    G.player.UPGRADE_CATALOG = UPGRADE_CATALOG;
    G.player.getUpgradeCost = getUpgradeCost;
    G.player.getStructureCost = getStructureCost;
    G.player.buyUpgrade = buyUpgrade;
    G.player.buyOrEquipSkin = buyOrEquipSkin;
    G.player.buyHiveUpgrade = buyHiveUpgrade;
    G.player.buyInteriorItem = buyInteriorItem;
    G.player.buyOutdoorStructure = buyOutdoorStructure;
    G.player.applyNetworkHiveMeta = applyNetworkHiveMeta;
    G.player.hasAffordableUpgrade = hasAffordableUpgrade;
    G.player.recalcStats = recalcStats;
    G.player.addUltCharge = addUltCharge;
    G.player.activateUltimate = activateUltimate;
    G.player.performStingerAttack = performStingerAttack;
    G.player.performPollenThrow = performPollenThrow;
    G.player.performAttack = performAttack;
    G.player.setCombatMode = setCombatMode;
    G.player.toggleCombatMode = toggleCombatMode;
    G.player.toggleHiveInterior = toggleHiveInterior;
    G.player.applyWebSlow = applyWebSlow;
    G.player.applySmokeEffect = applySmokeEffect;
    G.player.rewardCellComplete = rewardCellComplete;
    G.player.rewardFrameComplete = rewardFrameComplete;
    G.player.depositHelperNectar = depositHelperNectar;
    G.player.initPlayer = initPlayer;
    G.player.createBeeMesh = createBeeMesh;
    G.player.updatePlayerAndCamera = updatePlayerAndCamera;
    G.player.toggleAutoCamera = toggleAutoCamera;
    G.player.onStung = onStung;
    G.player.onBossHit = onBossHit;
    G.player.saveSoloProgress = saveSoloProgress;
    G.player.loadSoloProgress = loadSoloProgress;
    G.player.resetSoloProgress = resetSoloProgress;
    G.player.fullRestartAfterGameOver = fullRestartAfterGameOver;
    G.player.spawnCellBurst = spawnCellBurst;
    G.player.spawnFrameSalute = spawnFrameSalute;
})(window.BeeGame);
