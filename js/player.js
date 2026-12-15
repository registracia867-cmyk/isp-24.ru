window.BeeGame = window.BeeGame || {};

(function (G) {
    const player = {
        group: new THREE.Group(),
        pos: new THREE.Vector3(0, 4.2, 10),
        vel: new THREE.Vector3(),
        yaw: Math.PI,
        wingL: null,
        wingR: null,
        pollenBags: [],
        shieldMesh: null,
        nectar: 0,
        maxNectar: 100,
        totalCellsFilled: 0,
        lifetimeCells: 0,
        level: 1,
        coins: 0,
        speed: 14.5,
        collectRadius: 3.0,
        collectSpeed: 38,
        boosting: false,
        invulnTimer: 0,
        shieldCooldown: 0,
        upgrades: {
            wings: 0,
            bags: 0,
            magnet: 0,
            shield: 0,
            helpers: 0
        }
    };

    const UPGRADE_CATALOG = [
        {
            key: 'wings',
            icon: '⚡',
            title: 'Турбо-крылья',
            desc: '+1.6 к скорости полёта и ускорения',
            baseCost: 30,
            costMult: 1.55,
            maxLevel: 12
        },
        {
            key: 'bags',
            icon: '🌼',
            title: 'Большие корзинки',
            desc: '+40 к вместимости нектара',
            baseCost: 35,
            costMult: 1.5,
            maxLevel: 15
        },
        {
            key: 'magnet',
            icon: '🧲',
            title: 'Магнит пыльцы',
            desc: 'Собирает нектар дальше и быстрее',
            baseCost: 45,
            costMult: 1.6,
            maxLevel: 10
        },
        {
            key: 'shield',
            icon: '🛡️',
            title: 'Медовый щит',
            desc: 'Блокирует укус шершня (быстрее перезарядка)',
            baseCost: 60,
            costMult: 1.75,
            maxLevel: 6
        },
        {
            key: 'helpers',
            icon: '🐝',
            title: 'Пчёлы-помощники',
            desc: 'Нанимает пчёлку, которая сама носит мёд в улей',
            baseCost: 75,
            costMult: 1.65,
            maxLevel: 8
        }
    ];

    function getUpgradeCost(item) {
        const lvl = player.upgrades[item.key] || 0;
        return Math.round(item.baseCost * Math.pow(item.costMult, lvl));
    }

    function recalcStats() {
        player.speed = 14.5 + player.upgrades.wings * 1.6 + Math.min(4, (player.level - 1) * 0.4);
        player.maxNectar = 100 + player.upgrades.bags * 40 + (player.level - 1) * 15;
        player.collectRadius = 3.0 + player.upgrades.magnet * 0.75;
        player.collectSpeed = 38 + player.upgrades.magnet * 12;
        if (G.world && G.world.syncHelperBees) {
            G.world.syncHelperBees(player.upgrades.helpers);
        }
    }

    function buyUpgrade(key) {
        const item = UPGRADE_CATALOG.find(u => u.key === key);
        if (!item) return;
        const curLvl = player.upgrades[key] || 0;
        if (curLvl >= item.maxLevel) return;
        const cost = getUpgradeCost(item);
        if (player.coins < cost) {
            G.ui.showToast('🪙 Не хватает мёда! Заполняй соты и собирай бонусы!');
            return;
        }
        player.coins -= cost;
        player.upgrades[key] = curLvl + 1;
        recalcStats();
        if (key === 'shield' && curLvl === 0) {
            player.shieldCooldown = 0;
        }
        G.audio.playUpgradeSound();
        G.ui.showToast(`${item.icon} Куплено: ${item.title} (ур. ${player.upgrades[key]})!`);
        G.ui.renderShop();
        G.ui.updateHUD();
    }

    function hasAffordableUpgrade() {
        return UPGRADE_CATALOG.some(item => {
            const lvl = player.upgrades[item.key] || 0;
            return lvl < item.maxLevel && player.coins >= getUpgradeCost(item);
        });
    }

    const keys = {};
    const joyInput = { x: 0, y: 0, up: false, down: false, boost: false };

    const camOrbit = {
        yaw: 0,
        pitch: 0.34,
        distance: 7.4,
        isDragging: false,
        lastX: 0,
        lastY: 0,
        autoFollow: true,
        manualCooldown: 0
    };

    function createBeeMesh(baseColor = '#FBBF24') {
        const group = new THREE.Group();
        const stripeTex = G.textures.createBeeStripeTexture(baseColor);
        const bodyMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.55, metalness: 0.05 });
        const furMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.78 });
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x181410, roughness: 0.25, metalness: 0.2 });

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), bodyMat);
        abdomen.scale.set(0.88, 0.85, 1.38);
        abdomen.position.set(0, 0, -0.42);
        abdomen.castShadow = true;
        group.add(abdomen);

        const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), blackMat);
        stinger.rotation.x = -Math.PI / 2;
        stinger.position.set(0, -0.02, -1.12);
        group.add(stinger);

        const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), furMat);
        thorax.position.set(0, 0.05, 0.22);
        thorax.castShadow = true;
        group.add(thorax);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), blackMat);
        head.position.set(0, 0.06, 0.66);
        head.castShadow = true;
        group.add(head);

        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0A0A0A, roughness: 0.08, metalness: 0.6 });
        const glintMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), eyeMat);
            eye.scale.set(0.85, 1.2, 0.9);
            eye.position.set(side * 0.18, 0.12, 0.82);
            group.add(eye);

            const glint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), glintMat);
            glint.position.set(side * 0.21, 0.17, 0.90);
            group.add(glint);

            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.34, 6), blackMat);
            ant.position.set(side * 0.11, 0.31, 0.84);
            ant.rotation.set(0.55, 0, -side * 0.35);
            group.add(ant);
        });

        const wingMat = new THREE.MeshStandardMaterial({
            color: 0xE0F7FA,
            emissive: 0x80DEEA,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.62,
            roughness: 0.1,
            side: THREE.DoubleSide
        });

        function makeWing(side) {
            const pivot = new THREE.Group();
            pivot.position.set(side * 0.22, 0.34, 0.18);
            const wGeo = new THREE.SphereGeometry(0.45, 14, 10);
            wGeo.scale(1.35, 0.05, 0.65);
            wGeo.translate(side * 0.45, 0, -0.05);
            pivot.add(new THREE.Mesh(wGeo, wingMat));
            group.add(pivot);
            return pivot;
        }

        const wingL = makeWing(-1);
        const wingR = makeWing(1);

        const pollenMat = new THREE.MeshStandardMaterial({
            color: 0xFDE047,
            emissive: 0xF59E0B,
            emissiveIntensity: 0.85,
            roughness: 0.2
        });
        const pollenBags = [];
        [-1, 1].forEach(side => {
            const bag = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), pollenMat);
            bag.position.set(side * 0.28, -0.32, -0.22);
            bag.scale.set(0.01, 0.01, 0.01);
            group.add(bag);
            pollenBags.push(bag);
        });

        return { group, wingL, wingR, pollenBags };
    }

    function initPlayer() {
        const built = createBeeMesh('#FBBF24');
        player.group = built.group;
        player.wingL = built.wingL;
        player.wingR = built.wingR;
        player.pollenBags = built.pollenBags;

        // Полупрозрачная сфера медового щита вокруг пчёлки
        player.shieldMesh = new THREE.Mesh(
            new THREE.SphereGeometry(1.22, 18, 14),
            new THREE.MeshBasicMaterial({
                color: 0x38BDF8,
                transparent: true,
                opacity: 0.22,
                wireframe: false,
                depthWrite: false
            })
        );
        player.shieldMesh.visible = false;
        player.group.add(player.shieldMesh);

        const beeLight = new THREE.PointLight(0xFDE047, 0.6, 6);
        beeLight.position.set(0, -0.3, 0);
        player.group.add(beeLight);

        player.group.position.copy(player.pos);
        G.world.scene.add(player.group);

        bindControls();
    }

    function bindControls() {
        const canvas = document.getElementById('gameCanvas');

        canvas.addEventListener('mousedown', (e) => {
            camOrbit.isDragging = true;
            camOrbit.lastX = e.clientX;
            camOrbit.lastY = e.clientY;
        });
        window.addEventListener('mouseup', () => {
            camOrbit.isDragging = false;
        });
        window.addEventListener('mousemove', (e) => {
            if (!camOrbit.isDragging) return;
            const dx = e.clientX - camOrbit.lastX;
            const dy = e.clientY - camOrbit.lastY;
            camOrbit.lastX = e.clientX;
            camOrbit.lastY = e.clientY;
            camOrbit.yaw -= dx * 0.0065;
            camOrbit.pitch = Math.max(0.08, Math.min(1.15, camOrbit.pitch + dy * 0.0055));
            camOrbit.manualCooldown = 2.0;
        });
        canvas.addEventListener('wheel', (e) => {
            camOrbit.distance = Math.max(4.0, Math.min(15.0, camOrbit.distance + e.deltaY * 0.006));
        }, { passive: true });

        let touchCamId = null;
        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                touchCamId = e.touches[0].identifier;
                camOrbit.lastX = e.touches[0].clientX;
                camOrbit.lastY = e.touches[0].clientY;
            }
        }, { passive: true });
        canvas.addEventListener('touchmove', (e) => {
            for (const t of e.touches) {
                if (t.identifier === touchCamId) {
                    const dx = t.clientX - camOrbit.lastX;
                    const dy = t.clientY - camOrbit.lastY;
                    camOrbit.lastX = t.clientX;
                    camOrbit.lastY = t.clientY;
                    camOrbit.yaw -= dx * 0.007;
                    camOrbit.pitch = Math.max(0.08, Math.min(1.15, camOrbit.pitch + dy * 0.006));
                    camOrbit.manualCooldown = 2.0;
                }
            }
        }, { passive: true });
        canvas.addEventListener('touchend', () => { touchCamId = null; });

        window.addEventListener('keydown', (e) => {
            if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
            keys[e.code] = true;
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
            if (e.code === 'KeyC' && G.state.started) toggleAutoCamera();
            if (e.code === 'KeyU' && G.state.started) G.ui.toggleShopModal();
        });
        window.addEventListener('keyup', (e) => {
            keys[e.code] = false;
        });

        const joyBase = document.getElementById('joystickBase');
        const joyKnob = document.getElementById('joystickKnob');
        function handleJoyMove(clientX, clientY) {
            const rect = joyBase.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxR = rect.width * 0.38;
            let dx = clientX - cx;
            let dy = clientY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > maxR) {
                dx = (dx / dist) * maxR;
                dy = (dy / dist) * maxR;
            }
            joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
            joyInput.x = dx / maxR;
            joyInput.y = dy / maxR;
        }
        joyBase.addEventListener('touchstart', (e) => {
            e.stopPropagation();
            handleJoyMove(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        joyBase.addEventListener('touchmove', (e) => {
            e.stopPropagation();
            handleJoyMove(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        joyBase.addEventListener('touchend', () => {
            joyKnob.style.transform = 'translate(0px, 0px)';
            joyInput.x = 0;
            joyInput.y = 0;
        });

        function bindHoldBtn(id, prop) {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('touchstart', (e) => { e.preventDefault(); joyInput[prop] = true; });
            el.addEventListener('touchend', () => { joyInput[prop] = false; });
        }
        bindHoldBtn('btnUp', 'up');
        bindHoldBtn('btnDown', 'down');
        bindHoldBtn('btnBoost', 'boost');
    }

    function resetCamera() {
        camOrbit.yaw = player.yaw + Math.PI;
        camOrbit.pitch = 0.32;
        camOrbit.distance = 7.4;
        camOrbit.manualCooldown = 0;
        G.ui.showToast('🎥 Камера выровнена за пчёлкой');
    }

    function toggleAutoCamera() {
        camOrbit.autoFollow = !camOrbit.autoFollow;
        const btn = document.getElementById('autoCamBtn');
        if (btn) btn.classList.toggle('active-toggle', camOrbit.autoFollow);
        G.ui.showToast(camOrbit.autoFollow ? '🔄 Автоповорот камеры ВКЛ' : '✋ Автоповорот камеры ВЫКЛ');
    }

    function onStung(hornetX, hornetZ) {
        if (player.invulnTimer > 0) return;

        // Если есть готовый Медовый щит — блокируем укус!
        if (player.upgrades.shield > 0 && player.shieldCooldown <= 0) {
            player.shieldCooldown = Math.max(8, 28 - (player.upgrades.shield - 1) * 3.5);
            player.invulnTimer = 1.6;
            const away = new THREE.Vector3(player.pos.x - hornetX, 1.4, player.pos.z - hornetZ).normalize();
            player.vel.copy(away.multiplyScalar(14));
            for (let i = 0; i < 14; i++) {
                const v = new THREE.Vector3((Math.random() - 0.5) * 7, 1 + Math.random() * 4, (Math.random() - 0.5) * 7);
                G.world.spawnParticle(player.pos, v, 0x38BDF8, 0.7, 1.3);
            }
            G.audio.playUpgradeSound();
            G.ui.showToast('🛡️ Медовый щит отразил укус шершня!');
            return;
        }

        player.invulnTimer = 2.6;
        const lost = Math.min(player.nectar, Math.max(15, Math.round(player.nectar * 0.4)));
        player.nectar = Math.max(0, player.nectar - lost);

        const away = new THREE.Vector3(player.pos.x - hornetX, 1.8, player.pos.z - hornetZ).normalize();
        player.vel.copy(away.multiplyScalar(18));

        for (let i = 0; i < 16; i++) {
            const v = new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8);
            G.world.spawnParticle(player.pos, v, i % 2 ? 0xFDE047 : 0xEF4444, 0.9, 1.3);
        }

        G.audio.playStingSound();
        G.ui.flashDamage();
        G.ui.showToast(lost > 0
            ? `🐝 Ай! Шершень ужалил! Потеряно ${Math.round(lost)} нектара!`
            : '🐝 Ай! Шершень ужалил! Улетай к улью!');
    }

    function rewardCellComplete() {
        const bonus = (G.state.activeEvent && G.state.activeEvent.type === 'boss_raid') ? 20 : 10;
        player.coins += bonus;
        player.lifetimeCells++;
    }

    function rewardFrameComplete(newLevel) {
        const bonus = 80 + newLevel * 25;
        player.coins += bonus;
        recalcStats();
        G.world.syncHiveTiers(newLevel);
    }

    function depositHelperNectar(amount) {
        if (G.state.multiplayer) {
            G.network.sendDeposit(amount);
        } else {
            applySoloDeposit(amount);
        }
    }

    function applySoloDeposit(amount) {
        const targetCell = G.world.honeycombCells.find(c => !c.completed);
        if (!targetCell) return;
        const newFill = Math.min(1, targetCell.fill + amount / G.CONFIG.CELL_NECTAR_COST);
        const wasDone = targetCell.completed;
        G.world.setCellFill(targetCell.index, newFill);

        if (!wasDone && targetCell.completed) {
            player.totalCellsFilled++;
            rewardCellComplete();
            G.audio.playCellComplete();
            spawnCellBurst(targetCell.worldPos);
            if (player.totalCellsFilled >= G.CONFIG.TOTAL_CELLS) {
                completeSoloFrame();
            }
        }
    }

    let depositSoundTimer = 0;
    let netDepositAccum = 0;
    let netDepositSendTimer = 0;

    function handleNectarAndHive(dt) {
        // 1. Сбор нектара с цветов (учитываем радиус магнита и x2 события)
        if (player.nectar < player.maxNectar) {
            for (const f of G.world.flowers) {
                if (f.nectar <= 0.5) continue;
                if (player.pos.distanceTo(f.worldPos) < player.collectRadius) {
                    const mult = G.state.nectarMultiplier || 1;
                    const take = Math.min(f.nectar, (player.maxNectar - player.nectar) / mult, player.collectSpeed * dt);
                    f.nectar -= take;
                    player.nectar = Math.min(player.maxNectar, player.nectar + take * mult);

                    if (Math.random() < 0.65) {
                        const dir = player.pos.clone().sub(f.worldPos).normalize().multiplyScalar(6.5);
                        G.world.spawnParticle(f.worldPos, dir, f.isGolden ? 0xFFF066 : 0xFBBF24, 0.55, 1.15);
                    }
                    G.audio.playNectarTick(player.nectar / player.maxNectar);

                    if (player.nectar >= player.maxNectar - 0.1) {
                        player.nectar = player.maxNectar;
                        G.ui.showToast('🍯 Корзинки полны! Лети к улью наполнять соты!');
                    }
                }
            }
        }

        // 2. Маяк-луч над ульем
        if (G.world.hiveBeaconMesh) {
            const targetOp = player.nectar >= player.maxNectar * 0.5 ? 0.24 : 0.0;
            G.world.hiveBeaconMesh.material.opacity += (targetOp - G.world.hiveBeaconMesh.material.opacity) * 3 * dt;
            G.world.hiveBeaconMesh.rotation.y += dt * 0.8;
        }

        // 3. Сдача нектара в улей
        const distToHive = player.pos.distanceTo(G.CONFIG.HIVE_DEPOSIT_POS);
        if (distToHive < G.CONFIG.HIVE_DEPOSIT_RADIUS && player.nectar > 0.2) {
            const targetCell = G.world.honeycombCells.find(c => !c.completed);
            if (targetCell) {
                const transferRate = 55 + player.upgrades.bags * 12;
                const transfer = Math.min(player.nectar, transferRate * dt);
                player.nectar -= transfer;

                if (Math.random() < 0.75) {
                    const dir = targetCell.worldPos.clone().sub(player.pos).normalize().multiplyScalar(7.0);
                    G.world.spawnParticle(player.pos, dir, 0xFF9F1C, 0.45, 1.3);
                }

                depositSoundTimer -= dt;
                if (depositSoundTimer <= 0) {
                    G.audio.playHoneyDeposit();
                    depositSoundTimer = 0.22;
                }

                if (G.state.multiplayer) {
                    netDepositAccum += transfer;
                    netDepositSendTimer -= dt;
                    if (netDepositSendTimer <= 0 && netDepositAccum > 0.5) {
                        G.network.sendDeposit(netDepositAccum);
                        netDepositAccum = 0;
                        netDepositSendTimer = 0.12;
                    }
                } else {
                    applySoloDeposit(transfer);
                }
            }
        } else if (G.state.multiplayer && netDepositAccum > 0.1) {
            G.network.sendDeposit(netDepositAccum);
            netDepositAccum = 0;
        }

        const bagScale = 0.01 + (player.nectar / player.maxNectar) * 1.15;
        player.pollenBags.forEach(b => b.scale.setScalar(bagScale));
    }

    function spawnCellBurst(worldPos) {
        for (let k = 0; k < 8; k++) {
            const v = new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, 1.5 + Math.random() * 3);
            G.world.spawnParticle(worldPos, v, 0xFDE047, 0.8, 1.3);
        }
    }

    function spawnFrameSalute() {
        for (let i = 0; i < 45; i++) {
            const v = new THREE.Vector3((Math.random() - 0.5) * 10, 4 + Math.random() * 8, (Math.random() - 0.5) * 10);
            G.world.spawnParticle(new THREE.Vector3(0, 4.5, 2.2), v, i % 2 ? 0xFDE047 : 0xF59E0B, 1.5, 1.6);
        }
    }

    function completeSoloFrame() {
        player.level++;
        rewardFrameComplete(player.level);
        G.audio.playHarvestFanfare();
        G.ui.showToast(`👑 РАМКА #${player.level - 1} ЗАПОЛНЕНА! +${80 + player.level * 25} 🪙 мёда! Улей вырос!`);
        spawnFrameSalute();

        setTimeout(() => {
            player.totalCellsFilled = 0;
            G.world.resetHoneycombs();
            G.hornets.syncSoloCount(player.level);
            G.ui.updateHUD();
        }, 2000);
    }

    function updatePlayerAndCamera(dt, elapsed) {
        const wingSpeed = player.boosting ? 56 : 38;
        const wingAngle = Math.sin(elapsed * wingSpeed) * 0.72;
        if (player.wingL && player.wingR) {
            player.wingL.rotation.z = -wingAngle + 0.15;
            player.wingR.rotation.z = wingAngle - 0.15;
        }

        if (player.shieldCooldown > 0) {
            player.shieldCooldown = Math.max(0, player.shieldCooldown - dt);
        }
        if (player.shieldMesh) {
            const shieldReady = player.upgrades.shield > 0 && player.shieldCooldown <= 0;
            player.shieldMesh.visible = shieldReady;
            if (shieldReady) {
                player.shieldMesh.material.opacity = 0.18 + Math.sin(elapsed * 4) * 0.06;
            }
        }

        if (player.invulnTimer > 0) {
            player.invulnTimer -= dt;
            player.group.visible = Math.floor(elapsed * 18) % 2 === 0;
            if (player.invulnTimer <= 0) player.group.visible = true;
        }

        if (G.state.started) {
            let forward = 0;
            let strafe = 0;
            let vertical = 0;

            if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
            if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
            if (keys['KeyA'] || keys['ArrowLeft']) strafe -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) strafe += 1;
            if (keys['Space'] || keys['KeyE']) vertical += 1;
            if (keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyQ']) vertical -= 1;

            forward -= joyInput.y;
            strafe += joyInput.x;
            if (joyInput.up) vertical += 1;
            if (joyInput.down) vertical -= 1;

            player.boosting = Boolean(keys['KeyF'] || joyInput.boost);
            const curSpeed = player.speed * (player.boosting ? 1.65 : 1.0);

            const camForward = new THREE.Vector3(-Math.sin(camOrbit.yaw), 0, -Math.cos(camOrbit.yaw));
            const camRight = new THREE.Vector3(Math.cos(camOrbit.yaw), 0, -Math.sin(camOrbit.yaw));

            const moveDir = new THREE.Vector3();
            moveDir.addScaledVector(camForward, forward);
            moveDir.addScaledVector(camRight, strafe);
            if (moveDir.lengthSq() > 1) moveDir.normalize();

            const targetVel = new THREE.Vector3(
                moveDir.x * curSpeed,
                vertical * (curSpeed * 0.65),
                moveDir.z * curSpeed
            );

            player.vel.lerp(targetVel, Math.min(1, dt * 6.5));
            player.pos.addScaledVector(player.vel, dt);

            const distXZ = Math.hypot(player.pos.x, player.pos.z);
            if (distXZ > G.CONFIG.MAX_RADIUS) {
                player.pos.x = (player.pos.x / distXZ) * G.CONFIG.MAX_RADIUS;
                player.pos.z = (player.pos.z / distXZ) * G.CONFIG.MAX_RADIUS;
            }

            const groundY = G.getTerrainHeight(player.pos.x, player.pos.z);
            player.pos.y = Math.max(groundY + 0.85, Math.min(28, player.pos.y));

            const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
            if (horizSpeed > 0.6) {
                const desiredYaw = Math.atan2(player.vel.x, player.vel.z);
                player.yaw += G.angleDiff(desiredYaw, player.yaw) * Math.min(1, dt * 8);
            }

            if (camOrbit.manualCooldown > 0) {
                camOrbit.manualCooldown -= dt;
            }
            if (camOrbit.autoFollow && !camOrbit.isDragging && camOrbit.manualCooldown <= 0) {
                if (horizSpeed > 1.2 && forward >= -0.25) {
                    const desiredCamYaw = player.yaw + Math.PI;
                    const diff = G.angleDiff(desiredCamYaw, camOrbit.yaw);
                    const turnStrength = Math.abs(strafe) > 0.1 ? 2.6 : 1.9;
                    camOrbit.yaw += diff * Math.min(1, dt * turnStrength);
                }
            }

            const hoverY = Math.sin(elapsed * 4.5) * 0.11;
            player.group.position.set(player.pos.x, player.pos.y + hoverY, player.pos.z);
            player.group.rotation.y = player.yaw;
            player.group.rotation.x = Math.min(0.35, horizSpeed * 0.018);

            if (player.boosting && Math.random() < 0.55) {
                G.world.spawnParticle(
                    player.pos.clone().add(new THREE.Vector3(0, -0.1, 0)),
                    new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.4, (Math.random() - 0.5) * 1.5),
                    0xFEF08A, 0.45, 0.8
                );
            }

            handleNectarAndHive(dt);
        } else {
            camOrbit.yaw = elapsed * 0.22;
            player.group.position.set(
                Math.cos(elapsed * 0.9) * 3.8,
                3.8 + Math.sin(elapsed * 2.2) * 0.45,
                4.5 + Math.sin(elapsed * 0.9) * 2.0
            );
            player.group.rotation.y = Math.atan2(
                -Math.sin(elapsed * 0.9) * 3.8,
                Math.cos(elapsed * 0.9) * 2.0
            );
        }

        const focusTarget = G.state.started ? player.pos : new THREE.Vector3(0, 3.6, 1.2);
        const camX = focusTarget.x + Math.sin(camOrbit.yaw) * Math.cos(camOrbit.pitch) * camOrbit.distance;
        const camY = focusTarget.y + Math.sin(camOrbit.pitch) * camOrbit.distance + 1.1;
        const camZ = focusTarget.z + Math.cos(camOrbit.yaw) * Math.cos(camOrbit.pitch) * camOrbit.distance;

        const minCamY = G.getTerrainHeight(camX, camZ) + 0.8;
        G.world.camera.position.lerp(
            new THREE.Vector3(camX, Math.max(minCamY, camY), camZ),
            Math.min(1, dt * 9)
        );
        G.world.camera.lookAt(focusTarget.x, focusTarget.y + 0.35, focusTarget.z);
    }

    G.player = player;
    G.player.UPGRADE_CATALOG = UPGRADE_CATALOG;
    G.player.getUpgradeCost = getUpgradeCost;
    G.player.buyUpgrade = buyUpgrade;
    G.player.hasAffordableUpgrade = hasAffordableUpgrade;
    G.player.recalcStats = recalcStats;
    G.player.rewardCellComplete = rewardCellComplete;
    G.player.rewardFrameComplete = rewardFrameComplete;
    G.player.depositHelperNectar = depositHelperNectar;
    G.player.initPlayer = initPlayer;
    G.player.createBeeMesh = createBeeMesh;
    G.player.updatePlayerAndCamera = updatePlayerAndCamera;
    G.player.resetCamera = resetCamera;
    G.player.toggleAutoCamera = toggleAutoCamera;
    G.player.onStung = onStung;
    G.player.spawnCellBurst = spawnCellBurst;
    G.player.spawnFrameSalute = spawnFrameSalute;
})(window.BeeGame);
