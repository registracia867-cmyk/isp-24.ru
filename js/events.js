window.BeeGame = window.BeeGame || {};

(function (G) {
    let nextEventCooldown = 36;
    let royalFlower = null;

    function spawnRoyalFlower() {
        removeRoyalFlower();
        const angle = Math.random() * Math.PI * 2;
        const r = 18 + Math.random() * 28;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const y = G.getTerrainHeight(x, z);

        const group = new THREE.Group();
        group.position.set(x, y, z);

        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.2, 3.2, 8),
            new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.7 })
        );
        stem.position.y = 1.6;
        group.add(stem);

        const head = new THREE.Group();
        head.position.y = 3.2;

        const center = new THREE.Mesh(
            new THREE.SphereGeometry(0.65, 14, 10),
            new THREE.MeshStandardMaterial({ color: 0xFFFFFF, emissive: 0xF59E0B, emissiveIntensity: 1.2 })
        );
        head.add(center);

        const petalColors = [0xF43F5E, 0xF59E0B, 0xFACC15, 0x34D399, 0x38BDF8, 0xA855F7];
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            const pMat = new THREE.MeshStandardMaterial({
                color: petalColors[i % petalColors.length],
                emissive: petalColors[i % petalColors.length],
                emissiveIntensity: 0.45
            });
            const p = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), pMat);
            p.scale.set(1.8, 0.22, 0.75);
            p.position.set(Math.cos(a) * 1.05, 0.08, Math.sin(a) * 1.05);
            p.rotation.y = -a;
            head.add(p);
        }

        const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 1.3, 30, 10, 1, true),
            new THREE.MeshBasicMaterial({
                color: 0xF472B6, transparent: true, opacity: 0.28,
                side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
            })
        );
        beam.position.y = 15;
        head.add(beam);

        group.add(head);
        G.world.scene.add(group);

        royalFlower = {
            group,
            head,
            worldPos: new THREE.Vector3(x, y + 3.4, z),
            claimed: false
        };
    }

    function removeRoyalFlower() {
        if (royalFlower) {
            G.world.scene.remove(royalFlower.group);
            royalFlower = null;
        }
    }

    function startRandomEvent() {
        if (G.bosses && G.bosses.getActive()) return;
        const roll = Math.random();
        if (roll < 0.5) {
            G.state.activeEvent = {
                type: 'golden_rain',
                icon: '🌟',
                title: 'Золотой дождь пыльцы (x2 нектара)',
                timeLeft: 24
            };
            G.state.nectarMultiplier = 2;
            G.audio.playHarvestFanfare();
            G.ui.showToast('🌟 Событие: Золотой дождь пыльцы (x2 нектара)!');
        } else {
            G.state.activeEvent = {
                type: 'royal_flower',
                icon: '🌺',
                title: 'Королевский цветок на лугу!',
                timeLeft: 30
            };
            spawnRoyalFlower();
            G.audio.playHarvestFanfare();
            G.ui.showToast('🌺 На лугу расцвёл Королевский цветок (+50 🪙 и полный нектар)!');
        }
    }

    function endCurrentEvent() {
        if (!G.state.activeEvent) return;
        const type = G.state.activeEvent.type;
        G.state.activeEvent = null;
        G.state.nectarMultiplier = 1;
        if (type === 'royal_flower') removeRoyalFlower();
        nextEventCooldown = 36 + Math.random() * 20;
    }

    function updateEvents(dt, elapsed) {
        if (!G.state.started) return;

        if (royalFlower && !royalFlower.claimed && !G.state.isInsideHive) {
            royalFlower.head.rotation.y = elapsed * 1.4;
            if (G.player.pos.distanceTo(royalFlower.worldPos) < 4.2) {
                royalFlower.claimed = true;
                G.player.nectar = G.player.maxNectar;
                G.player.coins += 50;
                G.player.addUltCharge(25);
                G.audio.playHarvestFanfare();
                G.ui.showToast('🌺 Королевский цветок собран! +50 🪙 и +25% ульты!');
                for (let i = 0; i < 16; i++) {
                    const v = new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9);
                    G.world.spawnParticle(royalFlower.worldPos, v, i % 2 ? 0xF472B6 : 0xFDE047, 1.0, 1.4);
                }
                endCurrentEvent();
                return;
            }
        }

        if (G.state.activeEvent) {
            G.state.activeEvent.timeLeft -= dt;
            if (G.state.activeEvent.timeLeft <= 0) endCurrentEvent();
        } else {
            nextEventCooldown -= dt;
            if (nextEventCooldown <= 0) startRandomEvent();
        }
    }

    G.events = { updateEvents };
})(window.BeeGame);
