window.BeeGame = window.BeeGame || {};

(function (G) {
    const hornetList = [];
    let hornetTex = null;

    function createHornetMesh() {
        if (!hornetTex) hornetTex = G.textures.createHornetStripeTexture();

        const group = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ map: hornetTex, roughness: 0.45, metalness: 0.12 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x160C0A, roughness: 0.3, metalness: 0.25 });
        const eyeMat = new THREE.MeshStandardMaterial({
            color: 0xFF1744,
            emissive: 0xFF1744,
            emissiveIntensity: 1.4,
            roughness: 0.1
        });

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 14), bodyMat);
        abdomen.scale.set(0.85, 0.85, 1.75);
        abdomen.position.set(0, 0, -0.62);
        abdomen.castShadow = true;
        group.add(abdomen);

        const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 8), darkMat);
        stinger.rotation.x = -Math.PI / 2;
        stinger.position.set(0, -0.04, -1.72);
        group.add(stinger);

        const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), darkMat);
        thorax.position.set(0, 0.08, 0.32);
        thorax.castShadow = true;
        group.add(thorax);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), darkMat);
        head.position.set(0, 0.05, 0.86);
        group.add(head);

        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), eyeMat);
            eye.scale.set(0.9, 1.3, 0.8);
            eye.position.set(side * 0.22, 0.12, 1.06);
            group.add(eye);

            const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), darkMat);
            jaw.position.set(side * 0.13, -0.18, 1.12);
            jaw.rotation.set(0.8, 0, side * 0.3);
            group.add(jaw);
        });

        const wingMat = new THREE.MeshStandardMaterial({
            color: 0xFED7AA,
            emissive: 0xEA580C,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.58,
            side: THREE.DoubleSide
        });

        function makeWing(side) {
            const pivot = new THREE.Group();
            pivot.position.set(side * 0.28, 0.42, 0.24);
            const wGeo = new THREE.SphereGeometry(0.62, 12, 8);
            wGeo.scale(1.55, 0.04, 0.55);
            wGeo.translate(side * 0.65, 0, -0.15);
            pivot.add(new THREE.Mesh(wGeo, wingMat));
            group.add(pivot);
            return pivot;
        }

        const wingL = makeWing(-1);
        const wingR = makeWing(1);

        const alertSprite = G.textures.createAlertSprite();
        alertSprite.position.set(0, 1.45, 0.3);
        alertSprite.visible = false;
        group.add(alertSprite);

        const chaseLight = new THREE.PointLight(0xEF4444, 0, 8);
        chaseLight.position.set(0, 0.2, 0.8);
        group.add(chaseLight);

        return { group, wingL, wingR, alertSprite, chaseLight };
    }

    function clearHornets() {
        for (const h of hornetList) {
            G.world.scene.remove(h.group);
        }
        hornetList.length = 0;
    }

    function spawnHornet(index, total) {
        const built = createHornetMesh();
        const angle = (index / Math.max(1, total)) * Math.PI * 2;
        const radius = 22 + (index % 3) * 9;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = G.getTerrainHeight(x, z) + 5.5;

        built.group.position.set(x, y, z);
        G.world.scene.add(built.group);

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
            cooldown: 0
        });
    }

    function syncSoloCount(level) {
        const desired = Math.min(6, 2 + level);
        while (hornetList.length < desired) {
            spawnHornet(hornetList.length, desired);
        }
    }

    function serializeHornets() {
        return hornetList.map(h => ({
            id: h.id,
            x: Number(h.pos.x.toFixed(2)),
            y: Number(h.pos.y.toFixed(2)),
            z: Number(h.pos.z.toFixed(2)),
            yaw: Number(h.yaw.toFixed(2)),
            state: h.state,
            targetId: h.targetId
        }));
    }

    // Применение данных о шершнях от хоста (у клиента)
    function applyNetworkHornets(serverHornets) {
        while (hornetList.length < serverHornets.length) {
            const built = createHornetMesh();
            G.world.scene.add(built.group);
            hornetList.push({
                id: hornetList.length,
                ...built,
                pos: new THREE.Vector3(25, 6, 0),
                targetPos: new THREE.Vector3(25, 6, 0),
                yaw: 0,
                state: 'patrol',
                targetId: null
            });
        }
        while (hornetList.length > serverHornets.length) {
            const rem = hornetList.pop();
            G.world.scene.remove(rem.group);
        }

        for (let i = 0; i < serverHornets.length; i++) {
            const sh = serverHornets[i];
            const h = hornetList[i];
            h.id = sh.id;
            h.targetPos.set(sh.x, sh.y, sh.z);
            h.yaw = sh.yaw;
            h.state = sh.state;
            h.targetId = sh.targetId;
        }
    }

    function updateHornets(dt, elapsed) {
        let chasingLocal = false;
        const isClient = G.state.multiplayer && !G.network.isHost;

        if (isClient) {
            // Клиент плавно интерполирует позиции шершней от хоста
            for (const h of hornetList) {
                h.pos.lerp(h.targetPos, Math.min(1, dt * 10));
                const hover = Math.sin(elapsed * 6 + h.id) * 0.16;
                h.group.position.set(h.pos.x, h.pos.y + hover, h.pos.z);
                h.group.rotation.y += G.angleDiff(h.yaw, h.group.rotation.y) * Math.min(1, dt * 10);

                const isChasing = h.state === 'chase';
                if (isChasing && h.targetId === G.network.myId) chasingLocal = true;

                h.alertSprite.visible = isChasing;
                h.chaseLight.intensity = isChasing ? 2.0 : 0;
                const flap = Math.sin(elapsed * (isChasing ? 65 : 44) + h.id) * 0.7;
                h.wingL.rotation.z = -flap + 0.1;
                h.wingR.rotation.z = flap - 0.1;
            }
        } else {
            // Одиночный режим ИЛИ Хост: симулируем ИИ шершней
            const targets = [];
            const myId = G.state.multiplayer ? G.network.myId : 'local';

            if (G.state.started) {
                targets.push({
                    id: myId,
                    x: G.player.pos.x,
                    y: G.player.pos.y,
                    z: G.player.pos.z,
                    invuln: G.player.invulnTimer > 0
                });
            }

            if (G.state.multiplayer && G.network.isHost) {
                const now = Date.now();
                for (const cp of G.network.getHostClients()) {
                    targets.push({
                        id: cp.id,
                        x: cp.x,
                        y: cp.y,
                        z: cp.z,
                        invuln: now < (cp.invulnUntil || 0)
                    });
                }
            }

            const chaseSpeed = Math.min(15.2, 11.8 + (G.player.level - 1) * 0.6);

            for (const h of hornetList) {
                if (h.cooldown > 0) {
                    h.cooldown -= dt;
                    const tx = Math.cos(h.patrolAngle) * h.patrolRadius;
                    const tz = Math.sin(h.patrolAngle) * h.patrolRadius;
                    const dir = new THREE.Vector3(tx - h.pos.x, 6.2 - h.pos.y, tz - h.pos.z);
                    if (dir.length() > 0.2) {
                        dir.normalize();
                        h.pos.addScaledVector(dir, 10.5 * dt);
                        h.yaw = Math.atan2(dir.x, dir.z);
                    }
                    if (h.cooldown <= 0) h.state = 'patrol';
                } else {
                    let chosen = null;
                    let bestDist = G.CONFIG.HORNET_DETECT_RADIUS;

                    for (const t of targets) {
                        const distHive = Math.hypot(t.x, t.z);
                        if (distHive < G.CONFIG.HIVE_SAFE_RADIUS || t.invuln) continue;
                        const d = Math.hypot(t.x - h.pos.x, t.y - h.pos.y, t.z - h.pos.z);
                        const range = h.targetId === t.id ? G.CONFIG.HORNET_LOSE_RADIUS : bestDist;
                        if (d < range) {
                            bestDist = d;
                            chosen = t;
                        }
                    }

                    if (chosen) {
                        h.state = 'chase';
                        h.targetId = chosen.id;
                        if (chosen.id === myId) chasingLocal = true;

                        const dx = chosen.x - h.pos.x;
                        const dy = (chosen.y + 0.25) - h.pos.y;
                        const dz = chosen.z - h.pos.z;
                        const dist = Math.hypot(dx, dy, dz) || 1;
                        h.pos.x += (dx / dist) * chaseSpeed * dt;
                        h.pos.y += (dy / dist) * chaseSpeed * dt;
                        h.pos.z += (dz / dist) * chaseSpeed * dt;
                        h.yaw = Math.atan2(dx, dz);

                        const hHiveDist = Math.hypot(h.pos.x, h.pos.z);
                        if (hHiveDist < G.CONFIG.HIVE_SAFE_RADIUS - 0.3) {
                            h.pos.x = (h.pos.x / hHiveDist) * (G.CONFIG.HIVE_SAFE_RADIUS - 0.3);
                            h.pos.z = (h.pos.z / hHiveDist) * (G.CONFIG.HIVE_SAFE_RADIUS - 0.3);
                            h.state = 'cooldown';
                            h.targetId = null;
                            h.cooldown = 2.0;
                        } else if (dist < G.CONFIG.HORNET_STING_RADIUS) {
                            if (chosen.id === myId) {
                                G.player.onStung(h.pos.x, h.pos.z);
                            } else if (G.state.multiplayer && G.network.isHost) {
                                G.network.notifyClientStung(chosen.id, h.pos.x, h.pos.z);
                            }
                            h.state = 'cooldown';
                            h.targetId = null;
                            h.cooldown = 3.5;
                        }
                    } else {
                        h.state = 'patrol';
                        h.targetId = null;
                        h.patrolAngle += h.patrolSpeed * dt;
                        const tx = Math.cos(h.patrolAngle) * h.patrolRadius;
                        const tz = Math.sin(h.patrolAngle) * h.patrolRadius;
                        const ty = G.getTerrainHeight(tx, tz) + 5.2 + Math.sin(elapsed * 2 + h.id) * 1.4;
                        const dx = tx - h.pos.x;
                        const dy = ty - h.pos.y;
                        const dz = tz - h.pos.z;
                        h.pos.x += dx * 2.2 * dt;
                        h.pos.y += dy * 2.2 * dt;
                        h.pos.z += dz * 2.2 * dt;
                        if (Math.hypot(dx, dz) > 0.1) h.yaw = Math.atan2(dx, dz);
                    }
                }

                const minGround = G.getTerrainHeight(h.pos.x, h.pos.z) + 1.2;
                if (h.pos.y < minGround) h.pos.y = minGround;

                const hover = Math.sin(elapsed * 6 + h.id) * 0.16;
                h.group.position.set(h.pos.x, h.pos.y + hover, h.pos.z);
                h.group.rotation.y += G.angleDiff(h.yaw, h.group.rotation.y) * Math.min(1, dt * 8);

                const isChasing = h.state === 'chase';
                h.alertSprite.visible = isChasing;
                h.chaseLight.intensity = isChasing ? 2.0 : 0;
                const flap = Math.sin(elapsed * (isChasing ? 65 : 44) + h.id) * 0.7;
                h.wingL.rotation.z = -flap + 0.1;
                h.wingR.rotation.z = flap - 0.1;
            }
        }

        if (chasingLocal && !G.state.isChased) {
            G.audio.playHornetAlert();
        }
        G.state.isChased = chasingLocal;
    }

    G.hornets = {
        list: hornetList,
        syncSoloCount,
        clearHornets,
        serializeHornets,
        applyNetworkHornets,
        updateHornets
    };
})(window.BeeGame);
