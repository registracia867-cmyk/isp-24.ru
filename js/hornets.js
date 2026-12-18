window.BeeGame = window.BeeGame || {};

(function (G) {
    const hornetList = [];
    let hornetTex = null;

    function createHornetMesh() {
        if (!hornetTex) hornetTex = G.textures.createHornetStripeTexture(false);
        const group = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ map: hornetTex, roughness: 0.42 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x160C0A, roughness: 0.3 });
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0xFF1744, emissive: 0xFF1744, emissiveIntensity: 1.5 });

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), bodyMat);
        abdomen.scale.set(0.85, 0.85, 1.75);
        abdomen.position.set(0, 0, -0.62);
        group.add(abdomen);

        const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 6), darkMat);
        stinger.rotation.x = -Math.PI / 2;
        stinger.position.set(0, -0.04, -1.72);
        group.add(stinger);

        const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), darkMat);
        thorax.position.set(0, 0.08, 0.32);
        group.add(thorax);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), darkMat);
        head.position.set(0, 0.05, 0.86);
        group.add(head);

        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), eyeMat);
            eye.position.set(side * 0.22, 0.12, 1.06);
            group.add(eye);
        });

        const wingMat = new THREE.MeshStandardMaterial({
            color: 0xFED7AA, map: G.textures.createWingVeinTexture(), transparent: true, opacity: 0.72, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false
        });
        function makeWing(side) {
            const pivot = new THREE.Group();
            pivot.position.set(side * 0.28, 0.42, 0.24);
            const wGeo = new THREE.SphereGeometry(0.62, 8, 6);
            wGeo.scale(1.55, 0.04, 0.55);
            wGeo.translate(side * 0.65, 0, -0.15);
            pivot.add(new THREE.Mesh(wGeo, wingMat));
            group.add(pivot);
            return pivot;
        }
        const wingL = makeWing(-1);
        const wingR = makeWing(1);

        const alertSprite = G.textures.createAlertSprite();
        alertSprite.position.set(0, 1.75, 0.3);
        alertSprite.visible = false;
        group.add(alertSprite);

        // 3D полоска HP над шершнем
        const hpBarBg = new THREE.Mesh(
            new THREE.PlaneGeometry(1.5, 0.2),
            new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide })
        );
        hpBarBg.position.set(0, 1.25, 0);
        const hpBarFill = new THREE.Mesh(
            new THREE.PlaneGeometry(1.42, 0.14),
            new THREE.MeshBasicMaterial({ color: 0xEF4444, side: THREE.DoubleSide })
        );
        hpBarFill.position.set(0, 0, 0.01);
        hpBarBg.add(hpBarFill);
        hpBarBg.visible = false;
        group.add(hpBarBg);

        return { group, wingL, wingR, alertSprite, hpBarBg, hpBarFill };
    }

    function clearHornets() {
        for (const h of hornetList) G.world.scene.remove(h.group);
        hornetList.length = 0;
    }

    function spawnHornet(index, total) {
        const built = createHornetMesh();
        const angle = (index / Math.max(1, total)) * Math.PI * 2;
        const radius = 24 + (index % 3) * 10;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = G.getTerrainHeight(x, z) + 5.5;

        built.group.position.set(x, y, z);
        G.world.scene.add(built.group);

        const maxHp = 240 + (G.player.level - 1) * 90;
        hornetList.push({
            id: index,
            ...built,
            pos: new THREE.Vector3(x, y, z),
            targetPos: new THREE.Vector3(x, y, z),
            yaw: angle + Math.PI / 2,
            patrolAngle: angle,
            patrolRadius: radius,
            patrolSpeed: (0.28 + (index % 3) * 0.08) * (index % 2 === 0 ? 1 : -1),
            state: 'patrol',
            targetId: null,
            cooldown: 0,
            hiveHitTimer: 1.5,
            hp: maxHp,
            maxHp,
            dead: false,
            respawnTimer: 0
        });
    }

    function syncSoloCount(level) {
        const desired = Math.min(7, 3 + Math.floor(level * 0.7));
        let idx = hornetList.length;
        while (idx < desired) {
            spawnHornet(idx, desired);
            idx++;
        }
    }

    // Игрок бьёт шершней жалом или ультой!
    function hitHornetsInRadius(centerPos, radius, damage) {
        let hits = 0;
        for (const h of hornetList) {
            if (h.dead) continue;
            if (h.pos.distanceTo(centerPos) <= radius) {
                damageHornet(h.id, damage, true);
                hits++;
            }
        }
        return hits;
    }

    function damageHornet(hornetId, damage, fromLocalPlayer = true) {
        const h = hornetList.find(item => item.id === hornetId);
        if (!h || h.dead) return;

        // В мультиплеере клиенты отправляют урон хосту, чтобы вся команда била шершней сообща!
        if (G.state.multiplayer && !G.network.isHost && fromLocalPlayer) {
            G.network.sendHornetDamage(hornetId, damage);
            h.hp = Math.max(0, h.hp - damage);
            for (let k = 0; k < 4; k++) {
                G.world.spawnParticle(h.pos, new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 3, (Math.random() - 0.5) * 6), 0xEF4444, 0.4, 1.0);
            }
            return;
        }

        h.hp -= damage;
        // Отбрасывание шершня при ударе
        if (fromLocalPlayer) {
            const push = h.pos.clone().sub(G.player.pos).normalize();
            h.pos.addScaledVector(push, 3.2);
        }
        for (let k = 0; k < 5; k++) {
            G.world.spawnParticle(h.pos, new THREE.Vector3((Math.random() - 0.5) * 7, 2 + Math.random() * 3, (Math.random() - 0.5) * 7), 0xEF4444, 0.45, 1.1);
        }

        if (h.hp <= 0) {
            h.dead = true;
            h.respawnTimer = 10.0;
            h.group.visible = false;
            h.state = 'dead';
            h.targetId = null;
            if (fromLocalPlayer) {
                G.player.coins += 35;
                G.player.addUltCharge(16);
                G.player.saveSoloProgress();
                G.audio.playCellComplete();
                G.ui.showToast('⚔️ Шершень повержен! +35 🪙 мёда!');
            }
        }
    }

    function serializeHornets() {
        return hornetList.map(h => ({
            id: h.id,
            x: Number(h.pos.x.toFixed(1)),
            y: Number(h.pos.y.toFixed(1)),
            z: Number(h.pos.z.toFixed(1)),
            yaw: Number(h.yaw.toFixed(2)),
            state: h.state,
            targetId: h.targetId,
            hp: Math.max(0, Math.round(h.hp)),
            maxHp: Math.round(h.maxHp || 240),
            dead: Boolean(h.dead)
        }));
    }

    function applyNetworkHornets(serverHornets) {
        if (hornetList.length !== serverHornets.length) {
            clearHornets();
            for (const sh of serverHornets) {
                const built = createHornetMesh();
                built.group.position.set(sh.x, sh.y, sh.z);
                G.world.scene.add(built.group);
                hornetList.push({
                    id: sh.id,
                    ...built,
                    pos: new THREE.Vector3(sh.x, sh.y, sh.z),
                    targetPos: new THREE.Vector3(sh.x, sh.y, sh.z),
                    yaw: sh.yaw || 0,
                    state: sh.state || 'patrol',
                    targetId: sh.targetId || null,
                    hp: sh.hp !== undefined ? sh.hp : 240,
                    maxHp: sh.maxHp || 240,
                    dead: Boolean(sh.dead)
                });
            }
            return;
        }
        for (let i = 0; i < serverHornets.length; i++) {
            const sh = serverHornets[i];
            const h = hornetList[i];
            h.targetPos.set(sh.x, sh.y, sh.z);
            h.yaw = sh.yaw || 0;
            h.state = sh.state || 'patrol';
            h.targetId = sh.targetId || null;
            if (sh.hp !== undefined) h.hp = sh.hp;
            if (sh.maxHp) h.maxHp = sh.maxHp;
            h.dead = Boolean(sh.dead);
            h.group.visible = !h.dead;
        }
    }

    function updateHornetHpBar(h) {
        if (!h.hpBarBg || !h.hpBarFill) return;
        const ratio = Math.max(0, Math.min(1, h.hp / (h.maxHp || 240)));
        const show = !h.dead && (ratio < 0.999 || h.state === 'chase' || h.state === 'siege');
        h.hpBarBg.visible = show;
        if (show) {
            h.hpBarFill.scale.x = Math.max(0.01, ratio);
            h.hpBarFill.position.x = -(1 - ratio) * 0.71;
            if (G.world && G.world.camera) h.hpBarBg.lookAt(G.world.camera.position);
        }
    }

    function updateHornets(dt, elapsed) {
        if (G.state.gameOver) return;
        let chasingLocal = false;
        const isClient = G.state.multiplayer && !G.network.isHost;

        if (isClient) {
            for (const h of hornetList) {
                if (h.dead) { h.group.visible = false; continue; }
                h.group.visible = true;
                h.pos.lerp(h.targetPos, Math.min(1, dt * 10));
                h.group.position.set(h.pos.x, h.pos.y + Math.sin(elapsed * 6 + h.id) * 0.14, h.pos.z);
                h.group.rotation.y += G.angleDiff(h.yaw, h.group.rotation.y) * Math.min(1, dt * 10);
                const isChasing = h.state === 'chase';
                if (isChasing && h.targetId === G.network.myId) chasingLocal = true;
                h.alertSprite.visible = isChasing || h.state === 'siege';
                const flap = Math.sin(elapsed * (isChasing ? 60 : 42) + h.id) * 0.65;
                h.wingL.rotation.z = -flap;
                h.wingR.rotation.z = flap;
                updateHornetHpBar(h);
            }
        } else {
            const targets = [];
            const myId = G.state.multiplayer ? G.network.myId : 'local';

            if (G.state.started && !G.state.isInsideHive) {
                targets.push({
                    id: myId,
                    x: G.player.pos.x,
                    y: G.player.pos.y,
                    z: G.player.pos.z,
                    invuln: G.player.invulnTimer > 0
                });
            }

            if (G.state.multiplayer && G.network.isHost) {
                for (const cp of G.network.getHostClients()) {
                    if (cp.insideHive) continue;
                    targets.push({
                        id: cp.id,
                        x: cp.x || 0,
                        y: cp.y || 4,
                        z: cp.z || 10,
                        invuln: false
                    });
                }
            }

            const activeBoss = G.bosses ? G.bosses.getActive() : null;
            const hornetKingSiege = activeBoss && activeBoss.type === 'hornet_king' && activeBoss.hp > 0;
            const baseChaseSpeed = Math.min(14.5, 11.2 + (G.player.level - 1) * 0.45);

            for (const h of hornetList) {
                if (h.dead) {
                    h.respawnTimer -= dt;
                    if (h.respawnTimer <= 0) {
                        h.dead = false;
                        h.maxHp = 240 + (G.player.level - 1) * 90;
                        h.hp = h.maxHp;
                        const a = Math.random() * Math.PI * 2;
                        h.pos.set(Math.cos(a) * 38, 7, Math.sin(a) * 38);
                        h.group.visible = true;
                        h.state = 'patrol';
                    }
                    continue;
                }

                const trapSlow = G.world.isPointInStickyTrap(h.pos.x, h.pos.z) ? 0.55 : 1.0;

                // ОСОБАЯ МЕХАНИКА КОРОЛЯ ШЕРШНЕЙ: все шершни летят ломать улей!
                if (hornetKingSiege) {
                    h.state = 'siege';
                    h.targetId = null;
                    const hivePos = G.CONFIG.HIVE_POS;
                    const dx = hivePos.x - h.pos.x;
                    const dy = (hivePos.y + 1.5) - h.pos.y;
                    const dz = hivePos.z - h.pos.z;
                    const dist = Math.hypot(dx, dy, dz) || 1;
                    if (dist > 5.5) {
                        h.pos.x += (dx / dist) * baseChaseSpeed * trapSlow * dt;
                        h.pos.y += (dy / dist) * baseChaseSpeed * trapSlow * dt;
                        h.pos.z += (dz / dist) * baseChaseSpeed * trapSlow * dt;
                        h.yaw = Math.atan2(dx, dz);
                    } else {
                        h.hiveHitTimer -= dt;
                        if (h.hiveHitTimer <= 0) {
                            h.hiveHitTimer = 2.0;
                            G.bosses.damageHive(8);
                        }
                    }
                } else if (h.cooldown > 0) {
                    h.cooldown -= dt;
                    const tx = Math.cos(h.patrolAngle) * h.patrolRadius;
                    const tz = Math.sin(h.patrolAngle) * h.patrolRadius;
                    const dir = new THREE.Vector3(tx - h.pos.x, 6.0 - h.pos.y, tz - h.pos.z);
                    if (dir.length() > 0.2) {
                        dir.normalize();
                        h.pos.addScaledVector(dir, 10.0 * dt);
                        h.yaw = Math.atan2(dir.x, dir.z);
                    }
                    if (h.cooldown <= 0) h.state = 'patrol';
                } else {
                    let chosen = null;
                    let bestDist = G.CONFIG.HORNET_DETECT_RADIUS;
                    for (const t of targets) {
                        if (Math.hypot(t.x, t.z) < G.CONFIG.HIVE_SAFE_RADIUS || t.invuln) continue;
                        const d = Math.hypot(t.x - h.pos.x, t.y - h.pos.y, t.z - h.pos.z);
                        const range = h.targetId === t.id ? G.CONFIG.HORNET_LOSE_RADIUS : bestDist;
                        if (d < range) { bestDist = d; chosen = t; }
                    }

                    if (chosen) {
                        h.state = 'chase';
                        h.targetId = chosen.id;
                        if (chosen.id === myId) chasingLocal = true;

                        const dx = chosen.x - h.pos.x;
                        const dy = (chosen.y + 0.2) - h.pos.y;
                        const dz = chosen.z - h.pos.z;
                        const dist = Math.hypot(dx, dy, dz) || 1;
                        h.pos.x += (dx / dist) * baseChaseSpeed * trapSlow * dt;
                        h.pos.y += (dy / dist) * baseChaseSpeed * trapSlow * dt;
                        h.pos.z += (dz / dist) * baseChaseSpeed * trapSlow * dt;
                        h.yaw = Math.atan2(dx, dz);

                        const hHiveDist = Math.hypot(h.pos.x, h.pos.z);
                        if (hHiveDist < G.CONFIG.HIVE_SAFE_RADIUS - 0.3) {
                            h.pos.x = (h.pos.x / hHiveDist) * (G.CONFIG.HIVE_SAFE_RADIUS - 0.3);
                            h.pos.z = (h.pos.z / hHiveDist) * (G.CONFIG.HIVE_SAFE_RADIUS - 0.3);
                            h.state = 'cooldown';
                            h.targetId = null;
                            h.cooldown = 1.8;
                        } else if (dist < G.CONFIG.HORNET_STING_RADIUS) {
                            if (chosen.id === myId) G.player.onStung(h.pos.x, h.pos.z);
                            else if (G.state.multiplayer && G.network.isHost) G.network.notifyClientStung(chosen.id, h.pos.x, h.pos.z);
                            h.state = 'cooldown';
                            h.targetId = null;
                            h.cooldown = 3.0;
                        }
                    } else {
                        h.state = 'patrol';
                        h.targetId = null;
                        h.patrolAngle += h.patrolSpeed * dt;
                        const tx = Math.cos(h.patrolAngle) * h.patrolRadius;
                        const tz = Math.sin(h.patrolAngle) * h.patrolRadius;
                        const ty = G.getTerrainHeight(tx, tz) + 5.2 + Math.sin(elapsed * 2 + h.id) * 1.2;
                        h.pos.x += (tx - h.pos.x) * 2.2 * dt;
                        h.pos.y += (ty - h.pos.y) * 2.2 * dt;
                        h.pos.z += (tz - h.pos.z) * 2.2 * dt;
                        if (Math.hypot(tx - h.pos.x, tz - h.pos.z) > 0.1) h.yaw = Math.atan2(tx - h.pos.x, tz - h.pos.z);
                    }
                }

                const minGround = G.getTerrainHeight(h.pos.x, h.pos.z) + 1.2;
                if (h.pos.y < minGround) h.pos.y = minGround;

                h.group.position.set(h.pos.x, h.pos.y + Math.sin(elapsed * 6 + h.id) * 0.14, h.pos.z);
                h.group.rotation.y += G.angleDiff(h.yaw, h.group.rotation.y) * Math.min(1, dt * 8);
                h.alertSprite.visible = h.state === 'chase' || h.state === 'siege';
                const flap = Math.sin(elapsed * (h.state === 'chase' ? 60 : 42) + h.id) * 0.65;
                h.wingL.rotation.z = -flap;
                h.wingR.rotation.z = flap;
                updateHornetHpBar(h);
            }
        }

        if (chasingLocal && !G.state.isChased) G.audio.playHornetAlert();
        G.state.isChased = chasingLocal;
    }

    G.hornets = {
        list: hornetList,
        syncSoloCount,
        hitHornetsInRadius,
        damageHornet,
        clearHornets,
        serializeHornets,
        applyNetworkHornets,
        updateHornets
    };
})(window.BeeGame);
