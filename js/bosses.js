window.BeeGame = window.BeeGame || {};

(function (G) {
    let activeBoss = null;
    const helperProjectiles = [];
    const bossProjectiles = [];
    const shockwaves = [];

    const projGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const bossProjGeo = new THREE.SphereGeometry(0.5, 8, 8);

    // 1. Паук-крестовик
    function buildGiantSpiderMesh() {
        const group = new THREE.Group();
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x18131A, roughness: 0.65 });
        const crossMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xCA8A04, emissiveIntensity: 0.8 });
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0xFF1744, emissive: 0xFF1744, emissiveIntensity: 1.5 });

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 12), darkMat);
        abdomen.scale.set(1.05, 0.9, 1.35);
        abdomen.position.set(0, 2.3, -2.2);
        group.add(abdomen);

        const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.15, 2.1), crossMat);
        cross1.position.set(0, 4.3, -2.2);
        group.add(cross1);
        const cross2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 0.55), crossMat);
        cross2.position.set(0, 4.3, -2.0);
        group.add(cross2);

        const thorax = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 10), darkMat);
        thorax.position.set(0, 1.9, 0.9);
        group.add(thorax);

        [[-0.45, 2.35, 2.15], [0.45, 2.35, 2.15]].forEach(([ex, ey, ez]) => {
            const e = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), eyeMat);
            e.position.set(ex, ey, ez);
            group.add(e);
        });

        const legs = [];
        for (let side of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
                const pivot = new THREE.Group();
                pivot.position.set(side * 1.15, 1.85, 1.3 - i * 0.78);
                const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.8, 6), darkMat);
                upper.position.set(side * 1.25, 0.75, 0);
                upper.rotation.z = -side * 1.05;
                pivot.add(upper);
                const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 3.3, 6), darkMat);
                lower.position.set(side * 2.8, -0.45, 0);
                lower.rotation.z = side * 0.35;
                pivot.add(lower);
                group.add(pivot);
                legs.push({ pivot, side, index: i });
            }
        }
        return { group, legs, hitRadius: 4.2, aimOffsetY: 2.4 };
    }

    // 2. Король Шершней
    function buildHornetKingMesh() {
        const group = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ map: G.textures.createHornetStripeTexture(true), roughness: 0.4 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x160910, roughness: 0.3 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xD97706, emissiveIntensity: 0.5 });

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 12), bodyMat);
        abdomen.scale.set(0.85, 0.85, 1.85);
        abdomen.position.set(0, 0, -1.7);
        group.add(abdomen);

        const thorax = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), darkMat);
        thorax.position.set(0, 0.2, 0.8);
        group.add(thorax);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), darkMat);
        head.position.set(0, 0.15, 2.2);
        group.add(head);

        const crown = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.16, 6, 6), goldMat);
        crown.rotation.x = Math.PI / 2;
        crown.position.set(0, 1.2, 2.2);
        group.add(crown);

        const wingMat = new THREE.MeshStandardMaterial({ color: 0xF5D0FE, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
        function makeWing(side) {
            const pivot = new THREE.Group();
            pivot.position.set(side * 0.7, 1.1, 0.6);
            const g = new THREE.SphereGeometry(1.7, 8, 6);
            g.scale(1.6, 0.05, 0.55);
            g.translate(side * 1.8, 0, -0.3);
            pivot.add(new THREE.Mesh(g, wingMat));
            group.add(pivot);
            return pivot;
        }
        return { group, wingL: makeWing(-1), wingR: makeWing(1), hitRadius: 4.0, aimOffsetY: 0.6 };
    }

    // 3. Жук-Носорог
    function buildRhinoBeetleMesh() {
        const group = new THREE.Group();
        const shellMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.3, metalness: 0.6 });
        const magmaMat = new THREE.MeshStandardMaterial({ map: G.textures.createMagmaTexture(), emissive: 0xEA580C, emissiveIntensity: 1.35, roughness: 0.3 });

        const shell = new THREE.Mesh(new THREE.SphereGeometry(2.7, 14, 12), shellMat);
        shell.scale.set(1.05, 0.8, 1.45);
        shell.position.set(0, 2.1, -0.4);
        group.add(shell);

        const core = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), magmaMat);
        core.scale.set(1, 0.45, 1.4);
        core.position.set(0, 3.85, -0.6);
        group.add(core);

        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.4, 7), shellMat);
        horn.position.set(0, 2.9, 4.1);
        horn.rotation.x = 0.55;
        group.add(horn);

        return { group, hitRadius: 4.6, aimOffsetY: 2.6 };
    }

    // 4. Болотная Жаба
    function buildSwampToadMesh() {
        const group = new THREE.Group();
        const skinMat = new THREE.MeshStandardMaterial({ color: 0x2E7D32, roughness: 0.65 });
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xEAB308, emissiveIntensity: 0.9 });
        const tongueMat = new THREE.MeshStandardMaterial({ color: 0xF472B6, emissive: 0xDB2777, emissiveIntensity: 0.5 });

        const body = new THREE.Mesh(new THREE.SphereGeometry(2.7, 14, 12), skinMat);
        body.scale.set(1.2, 0.85, 1.25);
        body.position.set(0, 2.1, 0);
        group.add(body);

        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), eyeMat);
            eye.position.set(side * 1.25, 3.65, 1.5);
            group.add(eye);
        });

        const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1, 6), tongueMat);
        tongue.rotation.x = Math.PI / 2;
        tongue.position.set(0, 1.75, 2.8);
        tongue.visible = false;
        group.add(tongue);

        return { group, tongue, hitRadius: 4.5, aimOffsetY: 2.3 };
    }

    // 5. ФИНАЛЬНЫЙ БОСС — ГИГАНТСКИЙ ПЧЕЛОВОД (выходит из-за горизонта и ломает деревья!)
    function buildGiantBeekeeperMesh() {
        const group = new THREE.Group();
        const suitMat = new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.75 });
        const bootMat = new THREE.MeshStandardMaterial({ color: 0xCA8A04, roughness: 0.6 });
        const hatMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.7 });
        const veilMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.9 });
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, metalness: 0.7, roughness: 0.3 });

        // Ноги (анимированные шаги гиганта)
        const legL = new THREE.Group();
        legL.position.set(-2.2, 8.5, 0);
        const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.2, 8.5, 8), suitMat);
        legLMesh.position.y = -4.2;
        legL.add(legLMesh);
        const bootL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 3.8), bootMat);
        bootL.position.set(0, -8.0, 0.7);
        legL.add(bootL);
        group.add(legL);

        const legR = new THREE.Group();
        legR.position.set(2.2, 8.5, 0);
        const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.2, 8.5, 8), suitMat);
        legRMesh.position.y = -4.2;
        legR.add(legRMesh);
        const bootR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 3.8), bootMat);
        bootR.position.set(0, -8.0, 0.7);
        legR.add(bootR);
        group.add(legR);

        // Огромное туловище в защитном костюме
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.0, 9.5, 10), suitMat);
        torso.position.y = 13.0;
        torso.castShadow = true;
        group.add(torso);

        // Голова с сетчатой шляпой пчеловода
        const veil = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 3.6, 10), veilMat);
        veil.position.y = 19.6;
        group.add(veil);

        const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.45, 14), hatMat);
        hatBrim.position.y = 21.4;
        group.add(hatBrim);

        const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 1.8, 12), hatMat);
        hatTop.position.y = 22.4;
        group.add(hatTop);

        // Правая рука с гигантским ДЫМАРЁМ
        const armR = new THREE.Group();
        armR.position.set(4.1, 16.5, 0);
        const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.9, 7.5, 8), suitMat);
        armRMesh.position.set(0, -3.0, 1.2);
        armRMesh.rotation.x = -0.4;
        armR.add(armRMesh);

        const smoker = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 3.2, 10), metalMat);
        smoker.position.set(0, -5.8, 3.4);
        smoker.rotation.x = Math.PI / 2;
        armR.add(smoker);
        group.add(armR);

        // Левая рука
        const armL = new THREE.Group();
        armL.position.set(-4.1, 16.5, 0);
        const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.9, 7.5, 8), suitMat);
        armLMesh.position.y = -3.4;
        armL.add(armLMesh);
        group.add(armL);

        const auraLight = new THREE.PointLight(0xF97316, 2.4, 30);
        auraLight.position.set(0, 15, 3);
        group.add(auraLight);

        return { group, legL, legR, armL, armR, hitRadius: 7.5, aimOffsetY: 12.0 };
    }

    function createBossVisual(type) {
        if (type === 'spider') return buildGiantSpiderMesh();
        if (type === 'hornet_king') return buildHornetKingMesh();
        if (type === 'rhino_beetle') return buildRhinoBeetleMesh();
        if (type === 'swamp_toad') return buildSwampToadMesh();
        return buildGiantBeekeeperMesh();
    }

    function spawnBossForLevel(level, fromNetworkData = null) {
        removeBossVisual();
        const online = G.state.multiplayer ? G.network.getOnlineCount() : 1;
        const spec = G.getBossSpecForLevel(level, online);
        const visual = createBossVisual(spec.type);

        const isFlying = spec.type === 'hornet_king';
        const startX = fromNetworkData ? fromNetworkData.x : 0;
        const startZ = fromNetworkData ? fromNetworkData.z : -(spec.spawnDist || 46);
        const startY = fromNetworkData
            ? fromNetworkData.y
            : (isFlying ? 11.5 : G.getTerrainHeight(startX, startZ));

        visual.group.position.set(startX, startY, startZ);
        G.world.scene.add(visual.group);

        activeBoss = {
            ...spec,
            ...visual,
            isFlying,
            hp: fromNetworkData ? fromNetworkData.hp : spec.maxHp,
            maxHp: fromNetworkData ? fromNetworkData.maxHp : spec.maxHp,
            pos: new THREE.Vector3(startX, startY, startZ),
            targetPos: new THREE.Vector3(startX, startY, startZ),
            yaw: fromNetworkData ? (fromNetworkData.yaw || 0) : 0,
            attackTimer: 2.0,
            hiveAttackTimer: 2.2,
            hopPhase: 0,
            flashTimer: 0,
            burnTimer: 0,
            id: fromNetworkData ? fromNetworkData.id : ('boss_' + Date.now())
        };

        G.audio.playBossRoarSound();
        G.ui.showToast(`🚨 ${spec.icon} ${spec.displayName} идёт на улей! ${spec.tip}`);

        if (G.state.multiplayer && !fromNetworkData) {
            G.network.publishBossSpawn(serializeBoss());
        }
    }

    function removeBossVisual() {
        if (activeBoss) {
            G.world.scene.remove(activeBoss.group);
            activeBoss = null;
        }
    }

    function serializeBoss() {
        if (!activeBoss) return null;
        return {
            id: activeBoss.id,
            level: activeBoss.level,
            type: activeBoss.type,
            hp: Math.max(0, Math.round(activeBoss.hp)),
            maxHp: activeBoss.maxHp,
            x: Number(activeBoss.pos.x.toFixed(1)),
            y: Number(activeBoss.pos.y.toFixed(1)),
            z: Number(activeBoss.pos.z.toFixed(1)),
            yaw: Number(activeBoss.yaw.toFixed(2))
        };
    }

    function applyNetworkBoss(data) {
        if (!data || data.hp <= 0) {
            if (activeBoss && data && data.hp <= 0) handleBossDefeatedLocal();
            else if (!data && activeBoss) removeBossVisual();
            return;
        }
        if (!activeBoss || activeBoss.id !== data.id) {
            spawnBossForLevel(data.level || G.player.level, data);
        } else {
            if (data.hp < activeBoss.hp) activeBoss.flashTimer = 0.1;
            activeBoss.hp = data.hp;
            activeBoss.maxHp = data.maxHp;
            if (!G.network.isHost) {
                activeBoss.targetPos.set(data.x, data.y, data.z);
                activeBoss.yaw = data.yaw || 0;
            }
        }
    }

    function spawnBeeStinger(origin, direction, damage, isEmpowered, isFromSwarm = true, isPollen = false) {
        const color = isPollen ? (isEmpowered ? 0xFEF08A : 0xFBBF24) : (isEmpowered ? 0xFDE047 : 0x34D399);
        const mat = new THREE.MeshBasicMaterial({ color });
        const mesh = new THREE.Mesh(projGeo, mat);
        mesh.position.copy(origin);
        if (isPollen) mesh.scale.setScalar(isEmpowered ? 1.85 : 1.35);
        G.world.scene.add(mesh);
        helperProjectiles.push({
            mesh,
            vel: direction.clone().normalize().multiplyScalar(isPollen ? 46 : 32),
            damage,
            isFromSwarm,
            isPollen,
            life: isPollen ? 1.8 : 2.0
        });
    }

    function applyBossDamage(damage, isFromSwarm = false, applyBurn = false) {
        if (!activeBoss || activeBoss.hp <= 0) return;
        const finalDmg = Math.max(1, Math.round(damage));
        activeBoss.flashTimer = 0.12;
        if (applyBurn) activeBoss.burnTimer = 3.0;

        if (G.state.multiplayer) {
            if (!isFromSwarm || G.network.isHost) G.network.sendBossDamage(finalDmg);
        } else {
            activeBoss.hp = Math.max(0, activeBoss.hp - finalDmg);
            if (activeBoss.hp <= 0) handleBossDefeatedLocal();
        }
    }

    function handleBossDefeatedLocal() {
        if (!activeBoss || G.state.gameOver) return;
        const bossPos = activeBoss.pos.clone();
        const reward = activeBoss.reward;
        const defeatedName = activeBoss.displayName;
        const nextLevel = activeBoss.level + 1;

        removeBossVisual();
        G.world.regrowTrees();

        for (let i = 0; i < 36; i++) {
            G.world.spawnParticle(
                bossPos.clone().add(new THREE.Vector3(0, 3, 0)),
                new THREE.Vector3((Math.random() - 0.5) * 18, 4 + Math.random() * 12, (Math.random() - 0.5) * 18),
                i % 2 ? 0xFDE047 : 0xF43F5E, 1.3, 1.6
            );
        }

        G.player.coins += reward;
        G.player.bossesDefeated = (G.player.bossesDefeated || 0) + 1;
        G.player.level = Math.max(G.player.level, nextLevel);
        G.player.recalcStats();
        G.world.syncHiveTiers(G.player.level);
        G.hornets.syncSoloCount(G.player.level);

        G.state.hiveHp = G.state.hiveMaxHp;
        G.player.saveSoloProgress();
        G.audio.playBossDefeatSound();
        G.ui.showToast(`🏆 ${defeatedName} ПОВЕРЖЕН! +${reward} 🪙 мёда!`);
    }

    function spawnBossProjectile(origin, targetPos, kind, spreadAngle = 0) {
        const colors = { web: 0xE2E8F0, venom: 0xC026D3, acid: 0x84CC16, smoke: 0x94A3B8 };
        const mat = new THREE.MeshBasicMaterial({ color: colors[kind] || 0xEF4444, transparent: kind === 'smoke', opacity: kind === 'smoke' ? 0.72 : 1 });
        const mesh = new THREE.Mesh(bossProjGeo, mat);
        mesh.position.copy(origin);
        mesh.scale.setScalar(kind === 'smoke' ? 2.6 : 1.15);
        G.world.scene.add(mesh);

        const dir = targetPos.clone().sub(origin).normalize();
        if (spreadAngle !== 0) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadAngle);
        const speed = kind === 'smoke' ? 18 : (kind === 'venom' ? 25 : 22);
        bossProjectiles.push({ mesh, kind, vel: dir.multiplyScalar(speed), life: kind === 'smoke' ? 4.5 : 3.6 });
    }

    function triggerHiveDestroyed(attackerName, fromNetwork = false) {
        if (G.state.gameOver) return;
        G.state.gameOver = true;
        G.state.hiveDestroyed = true;
        G.state.queenDead = true;
        G.state.hiveHp = 0;

        // Если игрок был внутри улья — выкидываем наружу, чтобы видел разгром
        if (G.state.isInsideHive) {
            G.state.isInsideHive = false;
            G.player.pos.set(0, 6.5, 13.0);
        }

        removeBossVisual();
        G.world.shatterHive();
        G.audio.playTreeSmashSound();
        G.audio.playStingSound();
        G.ui.flashDamage();
        G.ui.showToast(`💥 ${attackerName} РАЗРУШИЛ УЛЕЙ! Королева Пчёл погибла!`);

        if (G.state.multiplayer && !fromNetwork && G.network && G.network.publishGameOver) {
            G.network.publishGameOver(attackerName);
        }

        // Пауза 1.7 сек, чтобы игроки увидели, как улей разлетается на куски и падает Королева
        setTimeout(() => {
            if (G.state.gameOver) {
                G.ui.showGameOverModal(attackerName);
            }
        }, 1700);
    }

    function damageHive(amount) {
        if (G.state.hiveHp <= 0 || G.state.gameOver) return;
        const palisadeLvl = G.player.structures ? (G.player.structures.palisade || 0) : 0;
        const reduction = 1 - Math.min(0.4, palisadeLvl * 0.2);
        const dmg = Math.max(1, Math.round(amount * reduction));

        G.state.hiveHp = Math.max(0, G.state.hiveHp - dmg);
        G.audio.playBossHitSound();

        for (let i = 0; i < 8; i++) {
            G.world.spawnParticle(new THREE.Vector3(0, 3.6, 1.5), new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 5, (Math.random() - 0.5) * 9), 0xEF4444, 0.7, 1.3);
        }

        if (G.state.multiplayer && G.network && G.network.isHost && G.network.syncHiveHp) {
            G.network.syncHiveHp(G.state.hiveHp, G.state.hiveMaxHp);
        }

        if (G.state.hiveHp <= 0) {
            const bossName = activeBoss ? activeBoss.displayName : 'Враги';
            triggerHiveDestroyed(bossName, false);
        }
    }

    function spawnShockwave(x, z, maxR = 24) {
        const y = G.getTerrainHeight(x, z) + 0.35;
        const geo = new THREE.RingGeometry(1.5, 2.7, 24);
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xF97316, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
        mesh.position.set(x, y, z);
        G.world.scene.add(mesh);
        shockwaves.push({ mesh, x, y, z, radius: 2.2, maxRadius: maxR, hitPlayer: false });
    }

    function updateBosses(dt, elapsed) {
        // Снаряды пчёл-помощников, турелей и пыльца дальнего боя игрока
        for (let i = helperProjectiles.length - 1; i >= 0; i--) {
            const p = helperProjectiles[i];
            p.life -= dt;

            // Пыльца игрока оставляет золотой шлейф и попадает по шершням!
            if (p.isPollen) {
                if (Math.random() < 0.45) {
                    G.world.spawnParticle(p.mesh.position, new THREE.Vector3((Math.random() - 0.5) * 2, 0.5, (Math.random() - 0.5) * 2), 0xFDE047, 0.25, 0.7);
                }
                if (G.hornets && G.hornets.list) {
                    for (const h of G.hornets.list) {
                        if (h.dead) continue;
                        if (p.mesh.position.distanceTo(h.pos) < 2.2) {
                            G.hornets.damageHornet(h.id, p.damage, true);
                            G.player.addUltCharge(8);
                            G.audio.playBossHitSound();
                            if (G.ui && G.ui.flashCrosshairHit) G.ui.flashCrosshairHit();
                            p.life = 0;
                            break;
                        }
                    }
                }
            }

            if (p.life > 0 && activeBoss) {
                const aim = activeBoss.pos.clone().add(new THREE.Vector3(0, activeBoss.aimOffsetY, 0));
                const toBoss = aim.sub(p.mesh.position);
                if (toBoss.length() < activeBoss.hitRadius + (p.isPollen ? 1.0 : 0)) {
                    const burn = p.isPollen && G.player.activeSkin === 'fire';
                    applyBossDamage(p.damage, p.isFromSwarm, burn);
                    if (p.isPollen) {
                        G.player.addUltCharge(7);
                        G.audio.playBossHitSound();
                        if (G.ui && G.ui.flashCrosshairHit) G.ui.flashCrosshairHit();
                        for (let k = 0; k < 5; k++) {
                            G.world.spawnParticle(p.mesh.position, new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 4, (Math.random() - 0.5) * 8), 0xFDE047, 0.4, 1.2);
                        }
                    }
                    p.life = 0;
                }
            }
            if (p.life <= 0) {
                G.world.scene.remove(p.mesh);
                p.mesh.material.dispose();
                helperProjectiles.splice(i, 1);
            } else {
                p.mesh.position.addScaledVector(p.vel, dt);
            }
        }

        // Снаряды босса
        for (let i = bossProjectiles.length - 1; i >= 0; i--) {
            const bp = bossProjectiles[i];
            bp.life -= dt;
            bp.mesh.position.addScaledVector(bp.vel, dt);

            const hitR = bp.kind === 'smoke' ? 3.2 : 1.75;
            if (G.state.started && !G.state.isInsideHive && bp.mesh.position.distanceTo(G.player.pos) < hitR) {
                if (bp.kind === 'web') {
                    G.player.applyWebSlow(3.5);
                    G.player.onBossHit(bp.mesh.position.x, bp.mesh.position.z, 0.3);
                } else if (bp.kind === 'smoke') {
                    G.player.applySmokeEffect(3.5);
                    G.player.onBossHit(bp.mesh.position.x, bp.mesh.position.z, 0.5);
                } else {
                    G.player.onBossHit(bp.mesh.position.x, bp.mesh.position.z, 0.65);
                }
                bp.life = 0;
            }
            if (bp.life <= 0) {
                G.world.scene.remove(bp.mesh);
                bp.mesh.material.dispose();
                bossProjectiles.splice(i, 1);
            }
        }

        // Ударные волны
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.radius += 16 * dt;
            sw.mesh.scale.set(sw.radius / 2.2, 1, sw.radius / 2.2);
            sw.mesh.material.opacity = Math.max(0, 1 - sw.radius / sw.maxRadius);

            if (!sw.hitPlayer && G.state.started && !G.state.isInsideHive) {
                const distXZ = Math.hypot(G.player.pos.x - sw.x, G.player.pos.z - sw.z);
                if (Math.abs(distXZ - sw.radius) < 2.2 && (G.player.pos.y - sw.y) < 4.5) {
                    sw.hitPlayer = true;
                    G.player.onBossHit(sw.x, sw.z, 0.7);
                }
            }
            if (sw.radius >= sw.maxRadius) {
                G.world.scene.remove(sw.mesh);
                sw.mesh.geometry.dispose();
                sw.mesh.material.dispose();
                shockwaves.splice(i, 1);
            }
        }

        if (!activeBoss || G.state.gameOver) return;

        // Горение от Огненной пчелы
        if (activeBoss.burnTimer > 0 && (!G.state.multiplayer || G.network.isHost)) {
            activeBoss.burnTimer -= dt;
            if (Math.random() < 0.2) {
                applyBossDamage(4, true, false);
                G.world.spawnParticle(activeBoss.pos.clone().add(new THREE.Vector3(0, activeBoss.aimOffsetY, 0)), new THREE.Vector3(0, 4, 0), 0xF97316, 0.5, 1.4);
            }
        }

        const isClient = G.state.multiplayer && !G.network.isHost;

        if (isClient) {
            activeBoss.pos.lerp(activeBoss.targetPos, Math.min(1, dt * 8));
            if (activeBoss.type === 'beekeeper') G.world.smashTreesNear(activeBoss.pos.x, activeBoss.pos.z, 10.5);
        } else if (G.state.started) {
            const hivePos = G.CONFIG.HIVE_POS;
            const playerPos = G.player.pos;
            const distToHive = Math.hypot(activeBoss.pos.x - hivePos.x, activeBoss.pos.z - hivePos.z) || 1;
            const distToPlayer = Math.hypot(activeBoss.pos.x - playerPos.x, activeBoss.pos.z - playerPos.z) || 1;
            const trapSlow = G.world.isPointInStickyTrap(activeBoss.pos.x, activeBoss.pos.z) ? 0.6 : 1.0;

            const isEnraged = activeBoss.hp < activeBoss.maxHp * 0.42;
            const rageMult = isEnraged ? 1.28 : 1.0;
            if (isEnraged && Math.random() < 0.25) {
                G.world.spawnParticle(
                    activeBoss.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, activeBoss.aimOffsetY, (Math.random() - 0.5) * 4)),
                    new THREE.Vector3(0, 4.5, 0), 0xEF4444, 0.55, 1.4
                );
            }

            const siegeDist = activeBoss.type === 'beekeeper' ? 11.5 : (activeBoss.isFlying ? 8.5 : 6.8);
            if (distToHive > siegeDist) {
                const hx = hivePos.x - activeBoss.pos.x;
                const hz = hivePos.z - activeBoss.pos.z;
                activeBoss.pos.x += (hx / distToHive) * activeBoss.speed * trapSlow * rageMult * dt;
                activeBoss.pos.z += (hz / distToHive) * activeBoss.speed * trapSlow * rageMult * dt;
                activeBoss.yaw = Math.atan2(hx, hz);

                // ГИГАНТСКИЙ ПЧЕЛОВОД ЛОМАЕТ ДЕРЕВЬЯ ПО ПУТИ!
                if (activeBoss.type === 'beekeeper') {
                    G.world.smashTreesNear(activeBoss.pos.x, activeBoss.pos.z, 11.0);
                }
            } else {
                const orbitAng = Math.atan2(activeBoss.pos.z, activeBoss.pos.x) + dt * (activeBoss.isFlying ? 0.6 : 0.25);
                activeBoss.pos.x = Math.cos(orbitAng) * siegeDist;
                activeBoss.pos.z = Math.sin(orbitAng) * siegeDist;
                activeBoss.yaw = Math.atan2(-activeBoss.pos.x, -activeBoss.pos.z);

                activeBoss.hiveAttackTimer -= dt;
                if (activeBoss.hiveAttackTimer <= 0) {
                    activeBoss.hiveAttackTimer = 2.2;
                    damageHive(activeBoss.hiveDmg || 30);
                }
            }

            const groundY = G.getTerrainHeight(activeBoss.pos.x, activeBoss.pos.z);
            if (activeBoss.isFlying) {
                activeBoss.pos.y += ((Math.max(groundY + 5.5, 8.2 + Math.sin(elapsed * 2.5) * 2.0)) - activeBoss.pos.y) * 2.5 * dt;
            } else if (activeBoss.type === 'swamp_toad') {
                activeBoss.hopPhase += dt * 2.8;
                activeBoss.pos.y = groundY + Math.max(0, Math.sin(activeBoss.hopPhase)) * 5.0;
            } else {
                activeBoss.pos.y = groundY;
            }

            // Особые атаки боссов
            activeBoss.attackTimer -= dt;
            if (activeBoss.attackTimer <= 0 && !G.state.isInsideHive && distToPlayer < 65) {
                const origin = activeBoss.pos.clone().add(new THREE.Vector3(0, activeBoss.aimOffsetY, 0));
                const cdMult = isEnraged ? 0.72 : 1.0;
                if (activeBoss.type === 'spider') {
                    const angles = isEnraged ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.22, 0, 0.22];
                    angles.forEach(a => spawnBossProjectile(origin, playerPos, 'web', a));
                    activeBoss.attackTimer = 2.2 * cdMult;
                } else if (activeBoss.type === 'hornet_king') {
                    [-0.35, -0.17, 0, 0.17, 0.35].forEach(a => spawnBossProjectile(origin, playerPos, 'venom', a));
                    activeBoss.attackTimer = 1.9 * cdMult;
                } else if (activeBoss.type === 'rhino_beetle') {
                    spawnShockwave(activeBoss.pos.x, activeBoss.pos.z, isEnraged ? 32 : 25);
                    if (isEnraged) setTimeout(() => { if (activeBoss) spawnShockwave(activeBoss.pos.x, activeBoss.pos.z, 26); }, 350);
                    activeBoss.attackTimer = 2.5 * cdMult;
                } else if (activeBoss.type === 'swamp_toad') {
                    [-0.26, -0.1, 0.1, 0.26].forEach(a => spawnBossProjectile(origin, playerPos, 'acid', a));
                    if (activeBoss.tongue) {
                        activeBoss.tongue.visible = true;
                        activeBoss.tongue.scale.set(1, 20, 1);
                        activeBoss.tongue.position.z = 11.5;
                        setTimeout(() => { if (activeBoss && activeBoss.tongue) activeBoss.tongue.visible = false; }, 380);
                    }
                    activeBoss.attackTimer = 2.2 * cdMult;
                } else if (activeBoss.type === 'beekeeper') {
                    const angles = isEnraged ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.25, 0, 0.25];
                    angles.forEach(a => spawnBossProjectile(origin, playerPos, 'smoke', a));
                    spawnShockwave(activeBoss.pos.x, activeBoss.pos.z, isEnraged ? 36 : 30);
                    activeBoss.attackTimer = 2.3 * cdMult;
                }
            }
        }

        activeBoss.group.position.copy(activeBoss.pos);
        activeBoss.group.rotation.y += G.angleDiff(activeBoss.yaw, activeBoss.group.rotation.y) * Math.min(1, dt * 6);

        if (activeBoss.legs) {
            for (const l of activeBoss.legs) {
                l.pivot.rotation.y = Math.sin(elapsed * 10 + l.index * 1.4 + l.side) * 0.28;
            }
        }
        if (activeBoss.wingL && activeBoss.wingR) {
            const ang = Math.sin(elapsed * 44) * 0.7;
            activeBoss.wingL.rotation.z = -ang;
            activeBoss.wingR.rotation.z = ang;
        }
        if (activeBoss.type === 'swamp_toad') {
            const hopVal = Math.max(0, Math.sin(activeBoss.hopPhase || 0));
            activeBoss.group.scale.set(1.08 - hopVal * 0.14, 0.92 + hopVal * 0.24, 1.08 - hopVal * 0.14);
        }
        if (activeBoss.legL && activeBoss.legR) {
            const walk = Math.sin(elapsed * 4.2) * 0.46;
            activeBoss.legL.rotation.x = walk;
            activeBoss.legR.rotation.x = -walk;
            activeBoss.armL.rotation.x = -walk * 0.65;
            activeBoss.armR.rotation.x = -0.35 + Math.cos(elapsed * 4.2) * 0.35;
            if (Math.abs(walk) < 0.06 && Math.random() < 0.35) {
                G.world.spawnParticle(
                    new THREE.Vector3(activeBoss.pos.x + (Math.random() - 0.5) * 4, activeBoss.pos.y + 0.5, activeBoss.pos.z + (Math.random() - 0.5) * 4),
                    new THREE.Vector3((Math.random() - 0.5) * 5, 2.5, (Math.random() - 0.5) * 5),
                    0x9CA3AF, 0.7, 1.8
                );
            }
        }
        if (activeBoss.flashTimer > 0) {
            activeBoss.flashTimer -= dt;
            activeBoss.group.scale.setScalar(activeBoss.flashTimer > 0 ? 1.04 : 1.0);
        }
    }

    G.bosses = {
        getActive: () => activeBoss,
        spawnBossForLevel,
        serializeBoss,
        applyNetworkBoss,
        applyBossDamage,
        damageHive,
        triggerHiveDestroyed,
        removeBossVisual,
        spawnBeeStinger,
        updateBosses
    };
})(window.BeeGame);
