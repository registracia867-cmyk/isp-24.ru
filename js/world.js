window.BeeGame = window.BeeGame || {};

(function (G) {
    const MAX_PARTICLES = 120;
    const particleGeo = new THREE.SphereGeometry(0.09, 5, 5);
    const sharedParticleMats = new Map();

    const world = {
        renderer: null,
        scene: null,
        camera: null,
        sunLight: null,
        hemiLight: null,
        skyMat: null,
        sunGlow: null,
        hiveGroup: new THREE.Group(),
        hiveTierGroup: new THREE.Group(),
        hiveUpgradeGroup: new THREE.Group(),
        interiorGroup: new THREE.Group(),
        interiorFurnitureGroup: new THREE.Group(),
        outdoorStructGroup: new THREE.Group(),
        queenMesh: null,
        honeycombCells: [],
        hiveBeaconMesh: null,
        safeRingMesh: null,
        flowers: [],
        trees: [],
        chunks: new Map(),
        lastPlayerChunkKey: '',
        frustum: new THREE.Frustum(),
        projScreenMatrix: new THREE.Matrix4(),
        clouds: [],
        npcBees: [],
        helperBees: [],
        turrets: [],
        stickyTraps: [],
        greenhouseFlowers: [],
        particles: [],
        hiveDebris: [],
        queenFallMesh: null,
        dustPoints: null,
        currentHiveTiers: 0,
        currentHiveUpgradeVisual: 1
    };

    function getParticleMat(colorHex) {
        if (!sharedParticleMats.has(colorHex)) {
            sharedParticleMats.set(colorHex, new THREE.MeshBasicMaterial({
                color: colorHex,
                transparent: true,
                opacity: 0.9
            }));
        }
        return sharedParticleMats.get(colorHex);
    }

    function spawnParticle(pos, vel, colorHex, life = 0.75, scale = 1) {
        if (world.particles.length >= MAX_PARTICLES) {
            const oldest = world.particles.shift();
            world.scene.remove(oldest.mesh);
        }
        const m = new THREE.Mesh(particleGeo, getParticleMat(colorHex));
        m.position.copy(pos);
        m.scale.setScalar(scale);
        world.scene.add(m);
        world.particles.push({ mesh: m, vel: vel.clone(), life, maxLife: life, baseScale: scale });
    }

    function initWorld() {
        const canvas = document.getElementById('gameCanvas');
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.outputEncoding = THREE.sRGBEncoding;

        const scene = new THREE.Scene();
        // Туман плавно скрывает границу прорисовки чанков
        scene.fog = new THREE.Fog(0xFFE4B5, 95, 205);

        const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 250);

        world.renderer = renderer;
        world.scene = scene;
        world.camera = camera;

        buildSkyDome();
        buildLights();
        buildClouds();
        buildHiveAndHoneycombs();
        buildHiveInterior();
        world.scene.add(world.outdoorStructGroup);
        // Генерируем стартовые чанки вокруг улья (0, 0)
        updateOpenWorldChunks(0, 0, true);
        spawnNpcBees();
        buildDust();

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    function buildSkyDome() {
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 256;
        const ctx = c.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0.0, '#1E6091');
        grad.addColorStop(0.35, '#52A5D8');
        grad.addColorStop(0.62, '#FBD38D');
        grad.addColorStop(0.82, '#F6AD55');
        grad.addColorStop(1.0, '#ED8936');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 256);
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;

        world.skyMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, color: 0xFFFFFF });
        const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 20, 14), world.skyMat);
        world.skyDome = sky;
        world.scene.add(sky);

        world.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: G.textures.createGlowSpriteTexture('rgba(255,255,240,1)', 'rgba(255,210,110,0.65)'),
            transparent: true,
            blending: THREE.AdditiveBlending,
            fog: false
        }));
        world.sunGlow.position.set(160, 120, -210);
        world.sunGlow.scale.set(110, 110, 1);
        world.scene.add(world.sunGlow);
    }

    function buildLights() {
        world.hemiLight = new THREE.HemisphereLight(0xFFF5D6, 0x3A6B35, 0.85);
        world.scene.add(world.hemiLight);

        const sunLight = new THREE.DirectionalLight(0xFFE5A8, 1.45);
        sunLight.position.set(55, 65, -65);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 1024;
        sunLight.shadow.mapSize.height = 1024;
        sunLight.shadow.camera.near = 5;
        sunLight.shadow.camera.far = 190;
        const d = 66;
        sunLight.shadow.camera.left = -d;
        sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d;
        sunLight.shadow.camera.bottom = -d;
        sunLight.shadow.bias = -0.0005;
        world.sunLight = sunLight;
        world.scene.add(sunLight);
    }

    function buildEndlessTerrain() {
        const innerGeo = new THREE.PlaneGeometry(160, 160, 72, 72);
        innerGeo.rotateX(-Math.PI / 2);
        applyTerrainGeometry(innerGeo, true);
        const innerMesh = new THREE.Mesh(innerGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
        innerMesh.receiveShadow = true;
        world.scene.add(innerMesh);

        const outerGeo = new THREE.RingGeometry(74, 440, 72, 24);
        outerGeo.rotateX(-Math.PI / 2);
        applyTerrainGeometry(outerGeo, false);
        const outerMesh = new THREE.Mesh(outerGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
        world.scene.add(outerMesh);
    }

    function applyTerrainGeometry(geo, isInner) {
        const pos = geo.attributes.position;
        const colors = [];
        const cLow = new THREE.Color(0x3B7A28);
        const cMid = new THREE.Color(0x5DA632);
        const cHigh = new THREE.Color(0x88C43F);
        const cPath = new THREE.Color(0x8E7347);
        const cHill = new THREE.Color(0x4A8239);
        const cMountain = new THREE.Color(0x6B7D6A);
        const cPeak = new THREE.Color(0xC8B89A);

        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            let y = G.getTerrainHeight(x, z);
            if (!isInner) y -= 0.15;
            pos.setY(i, y);

            const dist = Math.hypot(x, z);
            let col = cMid.clone();
            if (dist < 75) {
                if (y > 0.8) col.lerp(cHigh, Math.min(1, (y - 0.8) / 2.2));
                else if (y < -0.3) col.lerp(cLow, Math.min(1, (-y - 0.3) / 1.8));
                if (dist < 8.5) col.lerp(cPath, (1 - dist / 8.5) * 0.55);
            } else {
                col.lerp(cHill, Math.min(1, (dist - 75) / 140) * 0.75);
                if (y > 10) col.lerp(cMountain, Math.min(1, (y - 10) / 18));
                if (y > 26) col.lerp(cPeak, Math.min(0.7, (y - 26) / 18));
            }
            const noise = (Math.sin(x * 0.65) * Math.cos(z * 0.65)) * 0.03;
            col.offsetHSL(0, 0, noise);
            colors.push(col.r, col.g, col.b);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.computeVertexNormals();
    }

    function buildGrass() {
        const count = 650;
        const bladeGeo = new THREE.ConeGeometry(0.11, 0.75, 4);
        bladeGeo.translate(0, 0.37, 0);
        const inst = new THREE.InstancedMesh(bladeGeo, new THREE.MeshStandardMaterial({ color: 0x6AB836, roughness: 0.85 }), count);
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        for (let i = 0; i < count; i++) {
            const r = 8 + Math.random() * 60;
            const a = Math.random() * Math.PI * 2;
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            dummy.position.set(x, G.getTerrainHeight(x, z) - 0.05, z);
            dummy.rotation.set(0, Math.random() * Math.PI, 0);
            const s = 0.7 + Math.random() * 1.0;
            dummy.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
            color.setHSL(0.24 + (Math.random() - 0.5) * 0.05, 0.56, 0.38 + Math.random() * 0.14);
            inst.setColorAt(i, color);
        }
        world.scene.add(inst);
    }

    // Деревья сохраняются в world.trees — Гигантский Пчеловод может их ломать!
    function buildTrees() {
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6B4423, roughness: 0.9 });
        const leafMats = [
            new THREE.MeshStandardMaterial({ color: 0x2F7D32, roughness: 0.8 }),
            new THREE.MeshStandardMaterial({ color: 0x43A047, roughness: 0.8 }),
            new THREE.MeshStandardMaterial({ color: 0x558B2F, roughness: 0.8 })
        ];

        // Кольцо деревьев вокруг луга + деревья вдоль северного пути Пчеловода
        const coords = [];
        for (let i = 0; i < 38; i++) {
            const angle = (i / 38) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
            const radius = 56 + Math.random() * 24;
            coords.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius });
        }
        // Несколько деревьев на пути Пчеловода (z от -35 до -95)
        for (let k = 0; k < 10; k++) {
            coords.push({
                x: (Math.random() - 0.5) * 26,
                z: -32 - k * 6.5
            });
        }

        coords.forEach((pt, i) => {
            const y = G.getTerrainHeight(pt.x, pt.z);
            const tree = new THREE.Group();
            tree.position.set(pt.x, y, pt.z);

            const h = 4.6 + Math.random() * 3.8;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, h, 6), trunkMat);
            trunk.position.y = h / 2;
            trunk.castShadow = true;
            tree.add(trunk);

            const lm = leafMats[i % leafMats.length];
            for (let j = 0; j < 3; j++) {
                const cr = 1.9 + Math.random() * 1.4;
                const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 0), lm);
                crown.position.set((Math.random() - 0.5) * 1.6, h + (Math.random() - 0.2) * 1.5, (Math.random() - 0.5) * 1.6);
                crown.castShadow = true;
                tree.add(crown);
            }
            world.scene.add(tree);
            world.trees.push({
                group: tree,
                x: pt.x,
                y,
                z: pt.z,
                alive: true,
                falling: false,
                fallProgress: 0,
                fallAxisX: 0,
                fallAxisZ: 1
            });
        });
    }

    function smashTreesNear(x, z, radius = 10.5) {
        let smashedAny = false;
        for (const t of world.trees) {
            if (!t.alive) continue;
            const d = Math.hypot(t.x - x, t.z - z);
            if (d < radius) {
                t.alive = false;
                t.falling = true;
                t.fallProgress = 0;
                const ang = Math.atan2(t.z - z, t.x - x);
                t.fallAxisX = -Math.sin(ang);
                t.fallAxisZ = Math.cos(ang);
                smashedAny = true;

                for (let k = 0; k < 8; k++) {
                    spawnParticle(
                        new THREE.Vector3(t.x, t.y + 3.5, t.z),
                        new THREE.Vector3((Math.random() - 0.5) * 10, 3 + Math.random() * 6, (Math.random() - 0.5) * 10),
                        k % 2 ? 0x2F7D32 : 0x6B4423,
                        1.1,
                        1.6
                    );
                }
            }
        }
        if (smashedAny && G.audio) G.audio.playTreeSmashSound();
    }

    function regrowTrees() {
        for (const t of world.trees) {
            t.alive = true;
            t.falling = false;
            t.fallProgress = 0;
            t.group.rotation.set(0, 0, 0);
            t.group.visible = true;
        }
    }

    function buildDistantForest() {
        const count = 240;
        const coneGeo = new THREE.ConeGeometry(2.6, 10.5, 5);
        coneGeo.translate(0, 5.2, 0);
        const inst = new THREE.InstancedMesh(coneGeo, new THREE.MeshStandardMaterial({ color: 0x356E2C, roughness: 0.95 }), count);
        const dummy = new THREE.Object3D();
        const col = new THREE.Color();
        for (let i = 0; i < count; i++) {
            const r = 92 + Math.random() * 135;
            const a = Math.random() * Math.PI * 2;
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            dummy.position.set(x, G.getTerrainHeight(x, z) - 0.5, z);
            const s = 0.8 + Math.random() * 1.2;
            dummy.scale.set(s, s * (0.9 + Math.random() * 0.4), s);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
            col.setHSL(0.27 + (Math.random() - 0.5) * 0.04, 0.42, 0.26 + Math.random() * 0.09);
            inst.setColorAt(i, col);
        }
        world.scene.add(inst);
    }

    function buildClouds() {
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xFFF8EB, roughness: 1, emissive: 0xFFE8C2, emissiveIntensity: 0.2 });
        for (let i = 0; i < 14; i++) {
            const g = new THREE.Group();
            for (let p = 0; p < 3; p++) {
                const m = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2 + Math.random() * 3.5, 0), cloudMat);
                m.position.set((p - 1) * 4.5, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2.0);
                m.scale.set(1.3, 0.72, 1.0);
                g.add(m);
            }
            g.position.set((Math.random() - 0.5) * 340, 44 + Math.random() * 20, (Math.random() - 0.5) * 340);
            world.scene.add(g);
            world.clouds.push({ mesh: g, speed: 0.45 + Math.random() * 0.45 });
        }
    }

    function buildHiveAndHoneycombs() {
        const woodMat = new THREE.MeshStandardMaterial({ map: G.textures.createWoodTexture(), roughness: 0.78 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x5C3317, roughness: 0.7 });
        const goldRimMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.45, metalness: 0.15 });

        const stand = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.0, 1.3, 12), woodMat);
        stand.position.y = 0.65;
        stand.castShadow = true;
        stand.receiveShadow = true;
        world.hiveGroup.add(stand);

        const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.4, 4.0), woodMat);
        body.position.y = 3.5;
        body.castShadow = true;
        body.receiveShadow = true;
        world.hiveGroup.add(body);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.0, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 6.6;
        roof.castShadow = true;
        world.hiveGroup.add(roof);

        // Светящийся входной портал внутрь улья (внизу спереди)
        const portalArch = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.18, 8, 16, Math.PI),
            new THREE.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xD97706, emissiveIntensity: 0.55 })
        );
        portalArch.position.set(0, 1.65, 2.15);
        world.hiveGroup.add(portalArch);

        const portalGlow = new THREE.Mesh(
            new THREE.CircleGeometry(0.85, 16),
            new THREE.MeshBasicMaterial({ color: 0xFEF08A, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
        );
        portalGlow.position.set(0, 1.95, 2.1);
        world.hiveGroup.add(portalGlow);

        world.hiveGroup.add(world.hiveTierGroup);
        world.hiveGroup.add(world.hiveUpgradeGroup);

        const hiveGlowLight = new THREE.PointLight(0xFFB703, 1.8, 18);
        hiveGlowLight.position.set(0, 3.8, 3.4);
        world.hiveGroup.add(hiveGlowLight);

        const combFrame = new THREE.Mesh(new THREE.BoxGeometry(4.1, 3.6, 0.35), goldRimMat);
        combFrame.position.set(0, 3.7, 2.02);
        world.hiveGroup.add(combFrame);

        const combBack = new THREE.Mesh(
            new THREE.BoxGeometry(3.85, 3.35, 0.2),
            new THREE.MeshStandardMaterial({ color: 0x3B230B, roughness: 0.9 })
        );
        combBack.position.set(0, 3.7, 2.12);
        world.hiveGroup.add(combBack);

        const hexR = 0.35;
        const hexCoords = [];
        for (let q = -2; q <= 2; q++) {
            for (let r = -2; r <= 2; r++) {
                if (Math.abs(q + r) <= 2) {
                    const cx = hexR * 1.82 * (q + r * 0.5);
                    const cy = hexR * 1.58 * r;
                    hexCoords.push({ x: cx, y: cy, dist: Math.hypot(cx, cy) });
                }
            }
        }
        hexCoords.sort((a, b) => a.dist - b.dist);

        const cellWallMat = new THREE.MeshStandardMaterial({ color: 0xEAB308, roughness: 0.45 });
        hexCoords.forEach((coord, idx) => {
            const cellGroup = new THREE.Group();
            cellGroup.position.set(coord.x, 3.7 + coord.y, 2.25);

            const outerHex = new THREE.Mesh(new THREE.CylinderGeometry(hexR * 0.95, hexR * 0.95, 0.28, 6, 1, true), cellWallMat);
            outerHex.rotation.x = Math.PI / 2;
            cellGroup.add(outerHex);

            const honeyMat = new THREE.MeshStandardMaterial({
                color: 0xFF9F1C, emissive: 0xD97706, emissiveIntensity: 0.35, roughness: 0.15
            });
            const honeyFill = new THREE.Mesh(new THREE.CylinderGeometry(hexR * 0.82, hexR * 0.82, 0.26, 6), honeyMat);
            honeyFill.rotation.x = Math.PI / 2;
            honeyFill.scale.set(1, 0.01, 1);
            honeyFill.visible = false;
            cellGroup.add(honeyFill);

            world.hiveGroup.add(cellGroup);
            world.honeycombCells.push({
                index: idx,
                group: cellGroup,
                honeyMesh: honeyFill,
                honeyMat,
                fill: 0,
                completed: false,
                worldPos: new THREE.Vector3(coord.x, 3.7 + coord.y, 2.35)
            });
        });

        const beaconMat = new THREE.MeshBasicMaterial({
            color: 0xFCD34D, transparent: true, opacity: 0.0,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
        });
        world.hiveBeaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.8, 30, 12, 1, true), beaconMat);
        world.hiveBeaconMesh.position.set(0, 19, 0);
        world.hiveGroup.add(world.hiveBeaconMesh);

        const safeRingGeo = new THREE.RingGeometry(G.CONFIG.HIVE_SAFE_RADIUS - 0.25, G.CONFIG.HIVE_SAFE_RADIUS, 40);
        safeRingGeo.rotateX(-Math.PI / 2);
        world.safeRingMesh = new THREE.Mesh(safeRingGeo, new THREE.MeshBasicMaterial({
            color: 0x34D399, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false
        }));
        world.safeRingMesh.position.y = 0.08;
        world.hiveGroup.add(world.safeRingMesh);

        world.scene.add(world.hiveGroup);
    }

    // Визуальное увеличение и улучшение Улья при апгрейде (Ур. 1 -> 5)
    function syncHiveUpgradeVisual(hiveUpgradeLevel) {
        const lvl = Math.max(1, Math.min(5, hiveUpgradeLevel || 1));
        const spec = G.HIVE_UPGRADES[lvl - 1] || G.HIVE_UPGRADES[0];
        world.hiveGroup.scale.setScalar(spec.scale);

        while (world.hiveUpgradeGroup.children.length > 0) {
            world.hiveUpgradeGroup.remove(world.hiveUpgradeGroup.children[0]);
        }

        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xB45309, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.25 });
        const woodMat = new THREE.MeshStandardMaterial({ map: G.textures.createWoodTexture(), roughness: 0.75 });

        if (lvl >= 2) {
            // Золотые боковые колонны
            [-2.6, 2.6].forEach(sx => {
                const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.8, 8), goldMat);
                col.position.set(sx, 3.4, 1.8);
                world.hiveUpgradeGroup.add(col);
            });
        }
        if (lvl >= 3) {
            // Боковые башни-соты
            [-3.4, 3.4].forEach(sx => {
                const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4.2, 6), woodMat);
                tower.position.set(sx, 2.6, 0);
                world.hiveUpgradeGroup.add(tower);
                const cap = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.4, 6), goldMat);
                cap.position.set(sx, 5.4, 0);
                world.hiveUpgradeGroup.add(cap);
            });
        }
        if (lvl >= 4) {
            // Золотой купол на крыше
            const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), goldMat);
            dome.position.set(0, 7.6, 0);
            world.hiveUpgradeGroup.add(dome);
        }
        if (lvl >= 5) {
            // Королевский шпиль и сияющее кольцо
            const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 6), goldMat);
            spire.position.set(0, 10.1, 0);
            world.hiveUpgradeGroup.add(spire);
            const halo = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 24), goldMat);
            halo.rotation.x = Math.PI / 2;
            halo.position.set(0, 8.2, 0);
            world.hiveUpgradeGroup.add(halo);
        }
    }

    // =========================================================================
    // 3D ИНТЕРЬЕР УЛЬЯ С КОРОЛЕВОЙ ПЧЁЛ И ОБУСТРОЙСТВОМ
    // =========================================================================
    function buildHiveInterior() {
        const origin = G.CONFIG.INTERIOR_ORIGIN;
        world.interiorGroup.position.copy(origin);

        const wallMat = new THREE.MeshStandardMaterial({
            color: 0xB45309, emissive: 0x451A03, emissiveIntensity: 0.35, roughness: 0.6, side: THREE.BackSide
        });
        const floorMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.55 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xCA8A04, emissiveIntensity: 0.4, metalness: 0.45 });

        // Шестиугольный зал улья
        const chamber = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 14, 6), wallMat);
        chamber.position.y = 7;
        world.interiorGroup.add(chamber);

        const floor = new THREE.Mesh(new THREE.CylinderGeometry(15.8, 15.8, 0.5, 6), floorMat);
        floor.position.y = -0.25;
        world.interiorGroup.add(floor);

        // Тёплый свет внутри улья
        const mainLight = new THREE.PointLight(0xFDE047, 2.2, 36);
        mainLight.position.set(0, 11, 0);
        world.interiorGroup.add(mainLight);

        // Трон Королевы Пчёл (в глубине зала z = -8)
        const throneBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 1.4, 6), goldMat);
        throneBase.position.set(0, 0.7, -8.5);
        world.interiorGroup.add(throneBase);

        const throneBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.6, 0.6), goldMat);
        throneBack.position.set(0, 3.2, -10.2);
        world.interiorGroup.add(throneBack);

        // 3D-модель Королевы Пчёл
        const qGroup = new THREE.Group();
        const qBody = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 16, 12),
            new THREE.MeshStandardMaterial({ map: G.textures.createBeeStripeTexture('#FDE047'), roughness: 0.4 })
        );
        qBody.scale.set(0.9, 0.9, 1.65);
        qBody.position.set(0, 2.5, -8.4);
        qGroup.add(qBody);

        const qHead = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), new THREE.MeshStandardMaterial({ color: 0x1A140E, roughness: 0.25 }));
        qHead.position.set(0, 2.7, -6.7);
        qGroup.add(qHead);

        const qCrown = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.14, 8, 6), goldMat);
        qCrown.rotation.x = Math.PI / 2;
        qCrown.position.set(0, 3.55, -6.7);
        qGroup.add(qCrown);

        const qWingMat = new THREE.MeshStandardMaterial({ color: 0xFEF08A, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
        [-1, 1].forEach(side => {
            const w = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), qWingMat);
            w.scale.set(1.5, 0.05, 0.6);
            w.position.set(side * 1.4, 3.4, -8.2);
            qGroup.add(w);
        });
        const qTag = G.textures.createNameTagSprite('👑 Королева Пчёл', '#FDE047');
        qTag.position.set(0, 4.8, -8.0);
        qTag.scale.set(3.4, 0.85, 1);
        qGroup.add(qTag);

        world.queenMesh = qGroup;
        world.interiorGroup.add(qGroup);

        // Портал выхода наружу (у передней стены z = 11.5)
        const exitArch = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.28, 8, 20), new THREE.MeshStandardMaterial({
            color: 0x34D399, emissive: 0x059669, emissiveIntensity: 0.8
        }));
        exitArch.position.set(0, 2.4, 12.2);
        world.interiorGroup.add(exitArch);

        const exitTag = G.textures.createNameTagSprite('🌿 Выход [E]', '#34D399');
        exitTag.position.set(0, 5.0, 12.0);
        world.interiorGroup.add(exitTag);

        world.interiorGroup.add(world.interiorFurnitureGroup);
        world.scene.add(world.interiorGroup);
    }

    function syncInteriorFurniture(ownedMap) {
        while (world.interiorFurnitureGroup.children.length > 0) {
            world.interiorFurnitureGroup.remove(world.interiorFurnitureGroup.children[0]);
        }
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xB45309, emissiveIntensity: 0.35 });
        const honeyMat = new THREE.MeshStandardMaterial({ color: 0xFF9F1C, emissive: 0xEA580C, emissiveIntensity: 0.55 });
        const crystalMat = new THREE.MeshStandardMaterial({ color: 0xC084FC, emissive: 0x9333EA, emissiveIntensity: 0.7 });
        const woodMat = new THREE.MeshStandardMaterial({ map: G.textures.createWoodTexture(), roughness: 0.8 });

        if (ownedMap.nectar_vat) {
            const g = new THREE.Group();
            g.position.set(-8.5, 0, -2.5);
            const vat = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 2.8, 12), woodMat);
            vat.position.y = 1.4;
            g.add(vat);
            const liq = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.4, 12), honeyMat);
            liq.position.y = 2.75;
            g.add(liq);
            world.interiorFurnitureGroup.add(g);
        }
        if (ownedMap.royal_altar) {
            const g = new THREE.Group();
            g.position.set(8.5, 0, -2.5);
            const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 1.6, 6), goldMat);
            base.position.y = 0.8;
            g.add(base);
            const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), crystalMat);
            crystal.position.y = 2.9;
            g.add(crystal);
            world.interiorFurnitureGroup.add(g);
        }
        if (ownedMap.wax_forge) {
            const g = new THREE.Group();
            g.position.set(-8.0, 0, 5.5);
            const anvil = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 1.8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
            anvil.position.y = 0.8;
            g.add(anvil);
            const fire = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), honeyMat);
            fire.position.y = 2.1;
            g.add(fire);
            world.interiorFurnitureGroup.add(g);
        }
        if (ownedMap.nursery) {
            const g = new THREE.Group();
            g.position.set(8.0, 0, 5.5);
            for (let i = 0; i < 3; i++) {
                const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.2, 6), goldMat);
                pod.position.set((i - 1) * 1.9, 1.1, 0);
                g.add(pod);
            }
            world.interiorFurnitureGroup.add(g);
        }
    }

    // =========================================================================
    // ВНЕШНИЕ ПОСТРОЙКИ СНАРУЖИ ВОКРУГ УЛЬЯ
    // =========================================================================
    function syncOutdoorStructures(structLevels) {
        while (world.outdoorStructGroup.children.length > 0) {
            world.outdoorStructGroup.remove(world.outdoorStructGroup.children[0]);
        }
        world.turrets.length = 0;
        world.stickyTraps.length = 0;
        world.greenhouseFlowers.length = 0;

        const woodMat = new THREE.MeshStandardMaterial({ map: G.textures.createWoodTexture(), roughness: 0.8 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xD97706, emissiveIntensity: 0.35, metalness: 0.4 });
        const trapMat = new THREE.MeshBasicMaterial({ color: 0xF59E0B, transparent: true, opacity: 0.65, side: THREE.DoubleSide });

        // 1. Медовые турели (до 4 вокруг улья)
        const turretCount = Math.min(4, structLevels.turret || 0);
        for (let i = 0; i < turretCount; i++) {
            const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
            const r = 11.5;
            const x = Math.cos(ang) * r;
            const z = Math.sin(ang) * r;
            const y = G.getTerrainHeight(x, z);

            const g = new THREE.Group();
            g.position.set(x, y, z);
            const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.2, 3.2, 6), woodMat);
            base.position.y = 1.6;
            g.add(base);
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), goldMat);
            head.position.y = 3.5;
            g.add(head);
            world.outdoorStructGroup.add(g);

            world.turrets.push({
                pos: new THREE.Vector3(x, y + 3.6, z),
                head,
                cooldown: 0.6 + i * 0.25
            });
        }

        // 2. Липкие медовые ловушки (до 4 луж вокруг периметра)
        const trapCount = Math.min(4, structLevels.sticky_trap || 0);
        for (let i = 0; i < trapCount; i++) {
            const ang = (i / 4) * Math.PI * 2;
            const r = 15.5;
            const x = Math.cos(ang) * r;
            const z = Math.sin(ang) * r;
            const y = G.getTerrainHeight(x, z) + 0.12;

            const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 16), trapMat);
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(x, y, z);
            world.outdoorStructGroup.add(pool);

            world.stickyTraps.push({ x, z, radius: 4.5 });
        }

        // 3. Укреплённый частокол
        const palisadeLvl = structLevels.palisade || 0;
        if (palisadeLvl > 0) {
            const posts = palisadeLvl >= 2 ? 24 : 16;
            const r = 9.2;
            for (let i = 0; i < posts; i++) {
                const ang = (i / posts) * Math.PI * 2;
                // Оставляем проход спереди улья (z > 0)
                if (Math.abs(Math.sin(ang) - 1) < 0.08 && Math.abs(Math.cos(ang)) < 0.35) continue;
                const x = Math.cos(ang) * r;
                const z = Math.sin(ang) * r;
                const y = G.getTerrainHeight(x, z);
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, palisadeLvl >= 2 ? 2.8 : 2.1, 6), palisadeLvl >= 2 ? goldMat : woodMat);
                post.position.set(x, y + 1.1, z);
                world.outdoorStructGroup.add(post);
            }
        }

        // 4. Цветочная теплица рядом с ульем
        const ghLvl = structLevels.greenhouse || 0;
        if (ghLvl > 0) {
            const gx = 15.5, gz = 6.5;
            const gy = G.getTerrainHeight(gx, gz);
            const gh = new THREE.Group();
            gh.position.set(gx, gy, gz);
            const dome = new THREE.Mesh(
                new THREE.SphereGeometry(4.4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
                new THREE.MeshStandardMaterial({ color: 0xBAE6FD, transparent: true, opacity: 0.32, roughness: 0.1 })
            );
            gh.add(dome);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.22, 8, 20), woodMat);
            rim.rotation.x = Math.PI / 2;
            rim.position.y = 0.2;
            gh.add(rim);
            world.outdoorStructGroup.add(gh);

            // Золотые цветы внутри теплицы
            for (let f = 0; f < ghLvl * 3; f++) {
                const fa = (f / (ghLvl * 3)) * Math.PI * 2;
                const fx = gx + Math.cos(fa) * 2.1;
                const fz = gz + Math.sin(fa) * 2.1;
                const fl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), goldMat);
                fl.position.set(fx, gy + 1.4, fz);
                world.outdoorStructGroup.add(fl);
                world.greenhouseFlowers.push({
                    worldPos: new THREE.Vector3(fx, gy + 1.4, fz),
                    nectar: 60,
                    maxNectar: 60,
                    isGolden: true
                });
            }
        }
    }

    function isPointInStickyTrap(x, z) {
        for (const trap of world.stickyTraps) {
            if (Math.hypot(x - trap.x, z - trap.z) < trap.radius) return true;
        }
        return false;
    }

    function syncHiveTiers(level) {
        const targetTiers = Math.min(8, Math.max(0, level - 1));
        while (world.currentHiveTiers < targetTiers) {
            const tierIdx = world.currentHiveTiers;
            const goldMat = new THREE.MeshStandardMaterial({
                color: 0xFBBF24, emissive: 0xB45309, emissiveIntensity: 0.35, metalness: 0.4
            });
            const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1 - tierIdx * 0.08, 0.14, 6, 6), goldMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 7.6 + tierIdx * 0.42;
            world.hiveTierGroup.add(ring);
            world.currentHiveTiers++;
        }
    }

    function setCellFill(index, fill) {
        const cell = world.honeycombCells[index];
        if (!cell) return;
        cell.fill = Math.max(0, Math.min(1, fill));
        if (cell.fill > 0.005) {
            cell.honeyMesh.visible = true;
            cell.honeyMesh.scale.set(1, Math.max(0.05, cell.fill), 1);
            cell.honeyMesh.position.z = (cell.fill - 0.5) * 0.14;
        } else {
            cell.honeyMesh.visible = false;
            cell.honeyMesh.scale.set(1, 0.01, 1);
        }
        cell.completed = cell.fill >= 0.999;
        cell.honeyMat.emissiveIntensity = cell.completed ? 0.75 : 0.35;
    }

    function resetHoneycombs() {
        world.honeycombCells.forEach((_, idx) => setCellFill(idx, 0));
        world.flowers.forEach(f => { f.nectar = f.maxNectar; });
    }

    function spawnFlowers(count = 44) {
        const glowSpriteTex = G.textures.createGlowSpriteTexture('rgba(255,240,140,0.95)', 'rgba(255,190,30,0.45)');
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x2E7D32, roughness: 0.85 });
        const flowerPalettes = [
            { petal: 0xFACC15, center: 0x451A03, count: 8, scale: 1.2 },
            { petal: 0xF472B6, center: 0xFDE047, count: 6, scale: 1.05 },
            { petal: 0xA78BFA, center: 0xFBBF24, count: 7, scale: 1.1 },
            { petal: 0xFB7185, center: 0x1F140E, count: 6, scale: 1.15 },
            { petal: 0x60A5FA, center: 0xFEF08A, count: 7, scale: 1.0 }
        ];

        let seed = 1337;
        function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

        for (let i = 0; i < count; i++) {
            const r = 12 + rand() * 44;
            const a = rand() * Math.PI * 2;
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            const y = G.getTerrainHeight(x, z);

            const isGolden = i < 6;
            const pal = flowerPalettes[i % flowerPalettes.length];
            const flowerGroup = new THREE.Group();
            flowerGroup.position.set(x, y, z);

            const stemH = (1.2 + rand() * 1.0) * pal.scale;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, stemH, 5), stemMat);
            stem.position.y = stemH / 2;
            flowerGroup.add(stem);

            const head = new THREE.Group();
            head.position.y = stemH;

            const center = new THREE.Mesh(
                new THREE.SphereGeometry(0.32 * pal.scale, 8, 8),
                new THREE.MeshStandardMaterial({
                    color: isGolden ? 0xFFFBEB : pal.center,
                    emissive: isGolden ? 0xF59E0B : 0xB45309,
                    emissiveIntensity: isGolden ? 0.9 : 0.2
                })
            );
            center.scale.set(1, 0.55, 1);
            head.add(center);

            const petalMat = new THREE.MeshStandardMaterial({
                color: isGolden ? 0xFDE047 : pal.petal,
                emissive: isGolden ? 0xF59E0B : pal.petal,
                emissiveIntensity: isGolden ? 0.4 : 0.08
            });
            for (let p = 0; p < pal.count; p++) {
                const pa = (p / pal.count) * Math.PI * 2;
                const petal = new THREE.Mesh(new THREE.SphereGeometry(0.26 * pal.scale, 7, 6), petalMat);
                petal.scale.set(1.5, 0.22, 0.72);
                petal.position.set(Math.cos(pa) * 0.48 * pal.scale, 0.04, Math.sin(pa) * 0.48 * pal.scale);
                petal.rotation.y = -pa;
                head.add(petal);
            }

            const aura = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowSpriteTex, transparent: true, opacity: isGolden ? 0.9 : 0.6,
                blending: THREE.AdditiveBlending, depthWrite: false
            }));
            aura.position.y = 0.35;
            aura.scale.set(isGolden ? 2.4 : 1.6, isGolden ? 2.4 : 1.6, 1);
            head.add(aura);

            flowerGroup.add(head);
            world.scene.add(flowerGroup);

            world.flowers.push({
                group: flowerGroup,
                head,
                aura,
                worldPos: new THREE.Vector3(x, y + stemH + 0.3, z),
                nectar: isGolden ? 65 : 35,
                maxNectar: isGolden ? 65 : 35,
                isGolden,
                swayPhase: rand() * Math.PI * 2
            });
        }
    }

    function pickRandomFlowerWithNectar() {
        const available = world.flowers.filter(f => f.nectar > 5);
        const pool = available.length > 0 ? available : world.flowers;
        return pool[Math.floor(Math.random() * pool.length)];
    }

    function spawnNpcBees() {
        const botNames = ['🤖 Жужжик', '🤖 Медок', '🤖 Трудяга', '🤖 Сотик', '🤖 Пыльца', '🤖 Нектарка', '🤖 Золотко', '🤖 Ройка'];
        const stripeTex = G.textures.createBeeStripeTexture('#FBBF24');
        const matBody = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5 });
        const matHead = new THREE.MeshStandardMaterial({ color: 0x1A140E, roughness: 0.3 });
        const matWing = new THREE.MeshBasicMaterial({ color: 0xE0F2FE, transparent: true, opacity: 0.68, side: THREE.DoubleSide });
        const matPollen = new THREE.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xF59E0B, emissiveIntensity: 0.8 });

        for (let i = 0; i < botNames.length; i++) {
            const g = new THREE.Group();
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), matBody);
            body.scale.set(0.85, 0.85, 1.35);
            g.add(body);

            const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), matHead);
            head.position.set(0, 0.04, 0.42);
            g.add(head);

            const wing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.24), matWing);
            wing.position.set(0, 0.22, 0.08);
            g.add(wing);

            const pollenBags = [];
            [-1, 1].forEach(side => {
                const bag = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), matPollen);
                bag.position.set(side * 0.18, -0.2, -0.14);
                bag.scale.setScalar(0.01);
                g.add(bag);
                pollenBags.push(bag);
            });

            const tag = G.textures.createNameTagSprite(botNames[i], '#FBBF24');
            tag.position.set(0, 0.78, 0);
            tag.scale.set(1.65, 0.42, 1);
            g.add(tag);

            const startAng = (i / botNames.length) * Math.PI * 2;
            g.position.set(Math.cos(startAng) * 6, 3.8 + (i % 3) * 0.8, Math.sin(startAng) * 6);
            world.scene.add(g);

            world.npcBees.push({
                group: g,
                wing,
                pollenBags,
                name: botNames[i],
                angle: startAng,
                speed: 9.5 + (i % 3) * 1.4,
                state: 'to_flower',
                targetFlower: pickRandomFlowerWithNectar(),
                carry: 0,
                maxCarry: 18,
                gatherTimer: 0,
                depositTimer: 0,
                shootTimer: 1.0 + Math.random()
            });
        }
    }

    function syncHelperBees(count) {
        const targetCount = Math.max(0, count || 0);
        while (world.helperBees.length > targetCount) {
            const removed = world.helperBees.pop();
            if (removed && removed.group) world.scene.remove(removed.group);
        }
        const matBody = new THREE.MeshStandardMaterial({ color: 0x34D399, emissive: 0x059669, emissiveIntensity: 0.35 });
        const matWing = new THREE.MeshBasicMaterial({ color: 0xE0F2FE, transparent: true, opacity: 0.7 });

        while (world.helperBees.length < targetCount) {
            const g = new THREE.Group();
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), matBody);
            b.scale.set(0.85, 0.85, 1.35);
            g.add(b);
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.2), matWing);
            w.position.y = 0.2;
            g.add(w);
            g.position.set(0, 4, 4);
            world.scene.add(g);
            world.helperBees.push({
                group: g, wing: w,
                targetFlower: world.flowers[Math.floor(Math.random() * world.flowers.length)],
                returning: false
            });
        }
    }

    function buildDust() {
        const dustCount = 180;
        const dustGeo = new THREE.BufferGeometry();
        const dustPositions = new Float32Array(dustCount * 3);
        for (let i = 0; i < dustCount; i++) {
            dustPositions[i * 3] = (Math.random() - 0.5) * 120;
            dustPositions[i * 3 + 1] = 1 + Math.random() * 16;
            dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 120;
        }
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
        world.dustPoints = new THREE.Points(dustGeo, new THREE.PointsMaterial({
            color: 0xFFF3B0, size: 0.25, transparent: true, opacity: 0.6,
            blending: THREE.AdditiveBlending, depthWrite: false
        }));
        world.scene.add(world.dustPoints);
    }

    const fogDay = new THREE.Color(0xFFE4B5);
    const fogSunset = new THREE.Color(0xF6AD55);
    const fogNight = new THREE.Color(0x1E293B);
    const skyDay = new THREE.Color(0xFFFFFF);
    const skyNight = new THREE.Color(0x3B4B75);

    function updateDayCycle(dt) {
        G.state.dayTime = (G.state.dayTime + dt / 240) % 1;
        const t = G.state.dayTime;
        const sunPhase = Math.sin(t * Math.PI * 2) * 0.5 + 0.5;
        const isGolden = Math.abs(sunPhase - 0.5) < 0.25;

        const targetFog = fogNight.clone().lerp(isGolden ? fogSunset : fogDay, sunPhase);
        world.scene.fog.color.lerp(targetFog, dt * 1.5);
        if (world.skyMat) world.skyMat.color.lerp(skyNight.clone().lerp(skyDay, Math.pow(sunPhase, 0.7)), dt * 1.5);
        if (world.sunLight) {
            world.sunLight.intensity = 0.45 + sunPhase * 1.1;
            const angle = t * Math.PI * 2;
            world.sunLight.position.set(Math.cos(angle) * 80, 25 + sunPhase * 55, Math.sin(angle) * 80);
            if (world.sunGlow) {
                world.sunGlow.position.copy(world.sunLight.position).multiplyScalar(2.6);
                world.sunGlow.material.opacity = 0.2 + sunPhase * 0.8;
            }
        }
        if (world.hemiLight) world.hemiLight.intensity = 0.45 + sunPhase * 0.45;
    }

    // =========================================================================
    // РАЗРУШЕНИЕ УЛЬЯ НА ЧАСТИ И ГИБЕЛЬ КОРОЛЕВЫ ПЧЁЛ
    // =========================================================================
    function shatterHive() {
        world.hiveGroup.visible = false;
        if (world.queenMesh) world.queenMesh.visible = false;

        // Очищаем старые обломки если были
        clearHiveDebris();

        const woodMat = new THREE.MeshStandardMaterial({ map: G.textures.createWoodTexture(), roughness: 0.85 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x5C3317, roughness: 0.75 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xB45309, emissiveIntensity: 0.3 });
        const honeyMat = new THREE.MeshStandardMaterial({ color: 0xFF9F1C, roughness: 0.25 });

        const scale = world.hiveGroup.scale.x || 1;
        // 28 физических обломков: доски, куски крыши, соты, золотые балки
        for (let i = 0; i < 28; i++) {
            let geo, mat;
            if (i < 12) {
                geo = new THREE.BoxGeometry((1.0 + Math.random() * 1.4) * scale, (0.35 + Math.random() * 0.5) * scale, (0.4 + Math.random() * 0.7) * scale);
                mat = woodMat;
            } else if (i < 18) {
                geo = new THREE.ConeGeometry(1.1 * scale, 1.5 * scale, 4);
                mat = roofMat;
            } else if (i < 24) {
                geo = new THREE.CylinderGeometry(0.45 * scale, 0.45 * scale, 0.35 * scale, 6);
                mat = honeyMat;
            } else {
                geo = new THREE.CylinderGeometry(0.25 * scale, 0.25 * scale, 2.2 * scale, 6);
                mat = goldMat;
            }

            const mesh = new THREE.Mesh(geo, mat);
            const ang = Math.random() * Math.PI * 2;
            const r = Math.random() * 2.5 * scale;
            mesh.position.set(Math.cos(ang) * r, 1.5 + Math.random() * 4.5 * scale, Math.sin(ang) * r);
            mesh.castShadow = true;
            world.scene.add(mesh);

            const speedOut = 6 + Math.random() * 12;
            world.hiveDebris.push({
                mesh,
                vel: new THREE.Vector3(Math.cos(ang) * speedOut, 6 + Math.random() * 11, Math.sin(ang) * speedOut),
                rotVel: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9),
                settled: false
            });
        }

        // Королева Пчёл вылетает из разрушенного улья и падает замертво на землю!
        const qFall = new THREE.Group();
        const qBody = new THREE.Mesh(
            new THREE.SphereGeometry(1.05, 14, 10),
            new THREE.MeshStandardMaterial({ map: G.textures.createBeeStripeTexture('#FDE047'), roughness: 0.45 })
        );
        qBody.scale.set(0.9, 0.9, 1.6);
        qFall.add(qBody);

        const qHead = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1A140E }));
        qHead.position.set(0, 0.1, 1.5);
        qFall.add(qHead);

        const qCrown = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.13, 6, 6), goldMat);
        qCrown.rotation.x = Math.PI / 2;
        qCrown.position.set(0, 0.85, 1.5);
        qFall.add(qCrown);

        const qTag = G.textures.createNameTagSprite('💀 Королева погибла', '#EF4444');
        qTag.position.set(0, 2.2, 0);
        qTag.scale.set(3.2, 0.8, 1);
        qFall.add(qTag);

        qFall.position.set(0, 4.8 * scale, 1.2);
        world.scene.add(qFall);
        world.queenFallMesh = {
            group: qFall,
            vel: new THREE.Vector3(1.5, 9.5, 6.5),
            settled: false
        };

        // Мощный взрыв частиц щепок, огня и мёда
        for (let k = 0; k < 45; k++) {
            const c = k % 3 === 0 ? 0xEF4444 : (k % 3 === 1 ? 0xF59E0B : 0x6B4423);
            spawnParticle(
                new THREE.Vector3(0, 3.5, 0),
                new THREE.Vector3((Math.random() - 0.5) * 20, 4 + Math.random() * 14, (Math.random() - 0.5) * 20),
                c, 1.5, 1.8
            );
        }
    }

    function clearHiveDebris() {
        for (const d of world.hiveDebris) {
            world.scene.remove(d.mesh);
            if (d.mesh.geometry) d.mesh.geometry.dispose();
        }
        world.hiveDebris.length = 0;
        if (world.queenFallMesh) {
            world.scene.remove(world.queenFallMesh.group);
            world.queenFallMesh = null;
        }
    }

    function restoreHiveVisual() {
        clearHiveDebris();
        world.hiveGroup.visible = true;
        if (world.queenMesh) world.queenMesh.visible = true;
        resetHoneycombs();
        regrowTrees();
    }

    // =========================================================================
    // ОТКРЫТЫЙ МИР НА ЧАНКАХ + ПРОРИСОВКА ТОЛЬКО В ПОЛЕ ЗРЕНИЯ (FRUSTUM CULLING)
    // =========================================================================
    const sharedTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6B4423, roughness: 0.9 });
    const sharedLeafMats = [
        new THREE.MeshStandardMaterial({ color: 0x2F7D32, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x43A047, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x558B2F, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0x1E6049, roughness: 0.85 })
    ];
    const sharedGrassGeo = new THREE.ConeGeometry(0.11, 0.72, 4);
    sharedGrassGeo.translate(0, 0.36, 0);
    const sharedGrassMat = new THREE.MeshStandardMaterial({ color: 0x6AB836, roughness: 0.85 });
    const sharedStemMat = new THREE.MeshStandardMaterial({ color: 0x2E7D32, roughness: 0.85 });
    let sharedGlowTex = null;

    function chunkHash(cx, cz, salt) {
        let n = Math.imul(cx, 374761393) + Math.imul(cz, 668265263) + Math.imul(salt, 1442695041);
        n = (n ^ (n >>> 13)) * 1274126177;
        return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }

    function createChunk(cx, cz) {
        const size = G.CONFIG.CHUNK_SIZE || 44;
        const originX = cx * size;
        const originZ = cz * size;
        const group = new THREE.Group();
        const chunkFlowers = [];
        const chunkTrees = [];

        // Определяем биом по координатам чанка
        const distFromHive = Math.hypot(originX, originZ);
        const biomeVal = Math.sin(cx * 0.45) * Math.cos(cz * 0.45);
        const isForest = distFromHive > 45 && biomeVal > 0.25;
        const isLavender = distFromHive > 45 && biomeVal < -0.25;

        // 1. Ландшафт чанка (лёгкая сетка 10x10)
        const geo = new THREE.PlaneGeometry(size, size, 10, 10);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const colors = [];
        const cBase = new THREE.Color(isLavender ? 0x4E8C44 : (isForest ? 0x3A6E2C : 0x5DA632));
        const cHigh = new THREE.Color(0x88C43F);
        const cPath = new THREE.Color(0x8E7347);

        for (let i = 0; i < pos.count; i++) {
            const wx = pos.getX(i) + originX;
            const wz = pos.getZ(i) + originZ;
            const wy = G.getTerrainHeight(wx, wz);
            pos.setXYZ(i, wx, wy, wz);

            const d = Math.hypot(wx, wz);
            const col = cBase.clone();
            if (wy > 1.5) col.lerp(cHigh, Math.min(0.65, (wy - 1.5) / 5));
            if (d < 9.5) col.lerp(cPath, (1 - d / 9.5) * 0.6);
            colors.push(col.r, col.g, col.b);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        const terrainMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
        terrainMesh.receiveShadow = true;
        group.add(terrainMesh);

        // 2. Трава чанка (InstancedMesh — 1 draw call на весь чанк!)
        const grassCount = 34;
        const grassInst = new THREE.InstancedMesh(sharedGrassGeo, sharedGrassMat, grassCount);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < grassCount; i++) {
            const gx = originX + (chunkHash(cx, cz, i * 3 + 1) - 0.5) * size;
            const gz = originZ + (chunkHash(cx, cz, i * 3 + 2) - 0.5) * size;
            if (Math.hypot(gx, gz) < 10) continue;
            dummy.position.set(gx, G.getTerrainHeight(gx, gz) - 0.05, gz);
            dummy.rotation.set(0, chunkHash(cx, cz, i * 3 + 3) * Math.PI, 0);
            const s = 0.75 + chunkHash(cx, cz, i * 3 + 4) * 0.9;
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            grassInst.setMatrixAt(i, dummy.matrix);
        }
        group.add(grassInst);

        // 3. Деревья чанка
        const treeCount = isForest ? 5 : 2;
        for (let i = 0; i < treeCount; i++) {
            const tx = originX + (chunkHash(cx, cz, 200 + i * 5) - 0.5) * (size - 6);
            const tz = originZ + (chunkHash(cx, cz, 201 + i * 5) - 0.5) * (size - 6);
            if (Math.hypot(tx, tz) < 24) continue;
            const ty = G.getTerrainHeight(tx, tz);

            const tree = new THREE.Group();
            tree.position.set(tx, ty, tz);
            const h = 4.6 + chunkHash(cx, cz, 202 + i * 5) * 3.8;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.52, h, 5), sharedTrunkMat);
            trunk.position.y = h / 2;
            tree.add(trunk);

            const lm = sharedLeafMats[Math.floor(chunkHash(cx, cz, 203 + i * 5) * sharedLeafMats.length)];
            const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4 + chunkHash(cx, cz, 204 + i * 5) * 1.2, 0), lm);
            crown.position.y = h + 1.2;
            tree.add(crown);

            group.add(tree);
            const tObj = { group: tree, x: tx, y: ty, z: tz, alive: true, falling: false, fallProgress: 0, fallAxisX: 0, fallAxisZ: 1 };
            chunkTrees.push(tObj);
            world.trees.push(tObj);
        }

        // 4. Цветы чанка (можно собирать нектар по всему открытому миру!)
        if (!sharedGlowTex) sharedGlowTex = G.textures.createGlowSpriteTexture('rgba(255,240,140,0.95)', 'rgba(255,190,30,0.45)');
        const flowerPalettes = isLavender
            ? [0xA78BFA, 0xC084FC, 0xF472B6]
            : [0xFACC15, 0xF472B6, 0xA78BFA, 0xFB7185, 0x60A5FA];
        const flowerCount = (cx === 0 && cz === 0) ? 10 : (isLavender ? 7 : 5);

        for (let i = 0; i < flowerCount; i++) {
            const fx = originX + (chunkHash(cx, cz, 500 + i * 7) - 0.5) * (size - 4);
            const fz = originZ + (chunkHash(cx, cz, 501 + i * 7) - 0.5) * (size - 4);
            if (Math.hypot(fx, fz) < 12) continue;
            const fy = G.getTerrainHeight(fx, fz);
            const isGolden = chunkHash(cx, cz, 502 + i * 7) < (distFromHive > 80 ? 0.28 : 0.14);
            const pColor = flowerPalettes[Math.floor(chunkHash(cx, cz, 503 + i * 7) * flowerPalettes.length)];

            const fg = new THREE.Group();
            fg.position.set(fx, fy, fz);
            const stemH = 1.4 + chunkHash(cx, cz, 504 + i * 7) * 0.9;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, stemH, 5), sharedStemMat);
            stem.position.y = stemH / 2;
            fg.add(stem);

            const head = new THREE.Group();
            head.position.y = stemH;
            const petal = new THREE.Mesh(
                new THREE.CylinderGeometry(0.68, 0.25, 0.25, 6),
                new THREE.MeshStandardMaterial({
                    color: isGolden ? 0xFDE047 : pColor,
                    emissive: isGolden ? 0xF59E0B : pColor,
                    emissiveIntensity: isGolden ? 0.55 : 0.12
                })
            );
            head.add(petal);

            const aura = new THREE.Sprite(new THREE.SpriteMaterial({
                map: sharedGlowTex, transparent: true, opacity: isGolden ? 0.9 : 0.55,
                blending: THREE.AdditiveBlending, depthWrite: false
            }));
            aura.position.y = 0.35;
            aura.scale.set(isGolden ? 2.4 : 1.5, isGolden ? 2.4 : 1.5, 1);
            head.add(aura);

            fg.add(head);
            group.add(fg);

            const fObj = {
                group: fg, head, aura,
                worldPos: new THREE.Vector3(fx, fy + stemH + 0.3, fz),
                nectar: isGolden ? 70 : 38,
                maxNectar: isGolden ? 70 : 38,
                isGolden,
                swayPhase: chunkHash(cx, cz, 505 + i * 7) * Math.PI * 2
            };
            chunkFlowers.push(fObj);
            world.flowers.push(fObj);
        }

        world.scene.add(group);
        const center = new THREE.Vector3(originX, G.getTerrainHeight(originX, originZ) + 4, originZ);
        const boundingSphere = new THREE.Sphere(center, size * 0.9);
        return { key: `${cx},${cz}`, cx, cz, group, terrainGeo: geo, flowers: chunkFlowers, trees: chunkTrees, boundingSphere };
    }

    function disposeChunk(chunk) {
        world.scene.remove(chunk.group);
        if (chunk.terrainGeo) chunk.terrainGeo.dispose();
        if (chunk.flowers.length) {
            const fSet = new Set(chunk.flowers);
            world.flowers = world.flowers.filter(f => !fSet.has(f));
        }
        if (chunk.trees.length) {
            const tSet = new Set(chunk.trees);
            world.trees = world.trees.filter(t => !tSet.has(t));
        }
    }

    function updateOpenWorldChunks(px, pz, force = false) {
        const size = G.CONFIG.CHUNK_SIZE || 44;
        const viewR = G.CONFIG.VIEW_CHUNKS || 2;
        const pcx = Math.round(px / size);
        const pcz = Math.round(pz / size);
        const curKey = `${pcx},${pcz}`;
        if (!force && curKey === world.lastPlayerChunkKey) return;
        world.lastPlayerChunkKey = curKey;

        const needed = new Set();
        for (let dx = -viewR; dx <= viewR; dx++) {
            for (let dz = -viewR; dz <= viewR; dz++) {
                if (Math.hypot(dx, dz) > viewR + 0.55) continue;
                const cx = pcx + dx;
                const cz = pcz + dz;
                const key = `${cx},${cz}`;
                needed.add(key);
                if (!world.chunks.has(key)) {
                    world.chunks.set(key, createChunk(cx, cz));
                }
            }
        }
        // Всегда держим центральный чанк (0,0) с ульем, если игрок не слишком далеко
        if (Math.hypot(pcx, pcz) <= viewR + 1) {
            needed.add('0,0');
            if (!world.chunks.has('0,0')) world.chunks.set('0,0', createChunk(0, 0));
        }

        // Выгружаем дальние чанки, чтобы память и FPS не проседали
        for (const [key, ch] of world.chunks.entries()) {
            if (!needed.has(key)) {
                disposeChunk(ch);
                world.chunks.delete(key);
            }
        }
    }

    // Прорисовка только того, что реально находится в поле зрения камеры (Frustum Culling)
    function applyViewFrustumCulling() {
        if (!world.camera || G.state.isInsideHive) return;
        world.camera.updateMatrixWorld();
        world.projScreenMatrix.multiplyMatrices(world.camera.projectionMatrix, world.camera.matrixWorldInverse);
        world.frustum.setFromProjectionMatrix(world.projScreenMatrix);

        const pPos = G.player ? G.player.pos : G.CONFIG.HIVE_POS;
        const size = G.CONFIG.CHUNK_SIZE || 44;
        const pcx = Math.round(pPos.x / size);
        const pcz = Math.round(pPos.z / size);

        for (const ch of world.chunks.values()) {
            // Чанк прямо под игроком всегда видим (без мерцания при резком повороте)
            const isUnderPlayer = Math.abs(ch.cx - pcx) <= 0 && Math.abs(ch.cz - pcz) <= 0;
            ch.group.visible = isUnderPlayer || world.frustum.intersectsSphere(ch.boundingSphere);
        }
    }

    function updateWorld(dt, elapsed) {
        updateDayCycle(dt);

        if (G.player && !G.state.isInsideHive) {
            updateOpenWorldChunks(G.player.pos.x, G.player.pos.z, false);
            if (world.skyDome) world.skyDome.position.copy(world.camera.position);
            if (world.dustPoints) {
                world.dustPoints.position.set(G.player.pos.x, 0, G.player.pos.z);
            }
        }
        applyViewFrustumCulling();

        // Физика разлетающихся обломков разрушенного улья
        for (const d of world.hiveDebris) {
            if (d.settled) continue;
            d.vel.y -= 24 * dt;
            d.mesh.position.addScaledVector(d.vel, dt);
            d.mesh.rotation.x += d.rotVel.x * dt;
            d.mesh.rotation.y += d.rotVel.y * dt;
            d.mesh.rotation.z += d.rotVel.z * dt;
            const gy = G.getTerrainHeight(d.mesh.position.x, d.mesh.position.z) + 0.35;
            if (d.mesh.position.y <= gy) {
                d.mesh.position.y = gy;
                d.vel.y *= -0.32;
                d.vel.x *= 0.65;
                d.vel.z *= 0.65;
                d.rotVel.multiplyScalar(0.5);
                if (Math.abs(d.vel.y) < 0.6 && Math.hypot(d.vel.x, d.vel.z) < 0.4) {
                    d.settled = true;
                }
            }
        }

        // Падение Королевы Пчёл при разрушении улья
        if (world.queenFallMesh && !world.queenFallMesh.settled) {
            const qf = world.queenFallMesh;
            qf.vel.y -= 20 * dt;
            qf.group.position.addScaledVector(qf.vel, dt);
            qf.group.rotation.z = Math.min(Math.PI, qf.group.rotation.z + 5.5 * dt);
            const gy = G.getTerrainHeight(qf.group.position.x, qf.group.position.z) + 0.75;
            if (qf.group.position.y <= gy) {
                qf.group.position.y = gy;
                qf.group.rotation.z = Math.PI; // лежит кверху лапками
                qf.settled = true;
                for (let k = 0; k < 14; k++) {
                    spawnParticle(qf.group.position, new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8), 0xEF4444, 1.1, 1.3);
                }
            }
        }

        // Анимация падающих деревьев (сломанных Пчеловодом)
        for (const t of world.trees) {
            if (t.falling) {
                t.fallProgress = Math.min(1, t.fallProgress + dt * 1.6);
                const ang = t.fallProgress * (Math.PI / 2.05);
                t.group.rotation.x = t.fallAxisX * ang;
                t.group.rotation.z = t.fallAxisZ * ang;
                if (t.fallProgress >= 1) t.falling = false;
            }
        }

        // Анимация Королевы Пчёл внутри улья
        if (world.queenMesh) {
            world.queenMesh.position.y = Math.sin(elapsed * 2.5) * 0.25;
        }

        const isGoldRain = G.state.activeEvent && G.state.activeEvent.type === 'golden_rain';
        for (const f of world.flowers) {
            f.group.rotation.z = Math.sin(elapsed * 1.5 + f.swayPhase) * 0.05;
            const regen = isGoldRain ? 6.5 : 2.2;
            if (f.nectar < f.maxNectar) f.nectar = Math.min(f.maxNectar, f.nectar + regen * dt);
            const ratio = f.nectar / f.maxNectar;
            f.aura.material.opacity = ratio * ((f.isGolden || isGoldRain) ? 0.92 : 0.6);
        }

        for (const gf of world.greenhouseFlowers) {
            if (gf.nectar < gf.maxNectar) gf.nectar = Math.min(gf.maxNectar, gf.nectar + 7.5 * dt);
        }

        for (const c of world.clouds) {
            c.mesh.position.x += c.speed * dt;
            if (c.mesh.position.x > 180) c.mesh.position.x = -180;
        }

        const boss = G.bosses ? G.bosses.getActive() : null;

        // Медовые турели автоматически стреляют по боссам и шершням!
        if (G.state.started && world.turrets.length > 0) {
            for (const tur of world.turrets) {
                tur.cooldown -= dt;
                if (tur.cooldown > 0) continue;

                let targetPos = null;
                let targetHornet = null;
                if (boss && boss.hp > 0 && tur.pos.distanceTo(boss.pos) < 42) {
                    targetPos = boss.pos.clone().add(new THREE.Vector3(0, boss.aimOffsetY, 0));
                } else if (G.hornets && G.hornets.list) {
                    let bestD = 32;
                    for (const h of G.hornets.list) {
                        if (h.dead) continue;
                        const d = tur.pos.distanceTo(h.pos);
                        if (d < bestD) { bestD = d; targetHornet = h; targetPos = h.pos.clone(); }
                    }
                }

                if (targetPos) {
                    tur.cooldown = 1.1;
                    const dir = targetPos.sub(tur.pos).normalize();
                    if (targetHornet) {
                        G.hornets.damageHornet(targetHornet.id, 18, false);
                        spawnParticle(tur.pos, dir.multiplyScalar(22), 0xFDE047, 0.35, 1.3);
                    } else if (boss) {
                        G.bosses.spawnBeeStinger(tur.pos, dir, 16, false, true);
                    }
                }
            }
        }

        // НПС Пчёлы-боты: летают по цветам, собирают нектар и носят мёд в улей (а при боссе — защищают улей!)
        const canNpcDeposit = !G.state.multiplayer || (G.network && G.network.isHost);
        const hiveDepositPos = G.CONFIG.HIVE_DEPOSIT_POS;

        for (let idx = 0; idx < world.npcBees.length; idx++) {
            const nb = world.npcBees[idx];
            nb.wing.rotation.z = Math.sin(elapsed * 48 + idx * 1.3) * 0.65;

            if (boss && G.state.started && !G.state.gameOver) {
                // Защита улья от босса
                nb.angle += 2.1 * dt;
                const orbitR = 7.2 + (idx % 3) * 1.6;
                const tx = boss.pos.x + Math.cos(nb.angle) * orbitR;
                const tz = boss.pos.z + Math.sin(nb.angle) * orbitR;
                const ty = boss.pos.y + boss.aimOffsetY + 1.5 + Math.sin(elapsed * 4 + idx) * 1.1;
                nb.group.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 4.5));
                nb.group.rotation.y = Math.atan2(boss.pos.x - nb.group.position.x, boss.pos.z - nb.group.position.z);

                nb.shootTimer -= dt;
                if (nb.shootTimer <= 0) {
                    nb.shootTimer = 1.5 + Math.random() * 0.8;
                    const aim = boss.pos.clone().add(new THREE.Vector3(0, boss.aimOffsetY, 0));
                    G.bosses.spawnBeeStinger(nb.group.position.clone(), aim.sub(nb.group.position).normalize(), 7, false, true);
                }
            } else if (!G.state.gameOver) {
                // Автономный сбор мёда
                if (!nb.targetFlower) nb.targetFlower = pickRandomFlowerWithNectar();

                if (nb.state === 'to_flower') {
                    const dest = nb.targetFlower.worldPos.clone().add(new THREE.Vector3(0, 0.75, 0));
                    const dir = dest.sub(nb.group.position);
                    const dist = dir.length();
                    if (dist < 1.15) {
                        nb.state = 'gathering';
                        nb.gatherTimer = 1.8 + Math.random() * 0.9;
                    } else {
                        dir.normalize();
                        nb.group.position.addScaledVector(dir, nb.speed * dt);
                        nb.group.position.y += Math.sin(elapsed * 6 + idx) * 0.015;
                        nb.group.rotation.y = Math.atan2(dir.x, dir.z);
                    }
                } else if (nb.state === 'gathering') {
                    nb.gatherTimer -= dt;
                    nb.group.position.y = nb.targetFlower.worldPos.y + 0.85 + Math.sin(elapsed * 9 + idx) * 0.16;
                    nb.group.rotation.y += dt * 2.5;

                    const take = Math.min(nb.targetFlower.nectar, nb.maxCarry - nb.carry, 10 * dt);
                    if (take > 0) {
                        nb.targetFlower.nectar -= take;
                        nb.carry += take;
                        if (Math.random() < 0.16) {
                            spawnParticle(nb.targetFlower.worldPos, new THREE.Vector3(0, 2.2, 0), 0xFDE047, 0.4, 0.85);
                        }
                    }

                    if (nb.carry >= nb.maxCarry - 0.2 || nb.gatherTimer <= 0 || nb.targetFlower.nectar < 1) {
                        if (nb.carry >= nb.maxCarry * 0.65) {
                            nb.state = 'to_hive';
                        } else {
                            nb.targetFlower = pickRandomFlowerWithNectar();
                            nb.state = 'to_flower';
                        }
                    }
                } else if (nb.state === 'to_hive') {
                    const dest = hiveDepositPos.clone().add(new THREE.Vector3((idx - 3.5) * 0.45, 0.4 + (idx % 2) * 0.5, 0.8));
                    const dir = dest.sub(nb.group.position);
                    const dist = dir.length();
                    if (dist < 1.35) {
                        nb.state = 'depositing';
                        nb.depositTimer = 0.7;
                    } else {
                        dir.normalize();
                        nb.group.position.addScaledVector(dir, nb.speed * 1.05 * dt);
                        nb.group.rotation.y = Math.atan2(dir.x, dir.z);
                    }
                } else if (nb.state === 'depositing') {
                    nb.depositTimer -= dt;
                    nb.group.rotation.y = Math.PI;
                    if (Math.random() < 0.25) {
                        spawnParticle(nb.group.position, new THREE.Vector3(0, 0.4, -2.5), 0xFF9F1C, 0.35, 0.9);
                    }
                    if (nb.depositTimer <= 0) {
                        if (G.state.started && nb.carry > 0 && canNpcDeposit) {
                            G.player.depositHelperNectar(nb.carry);
                        }
                        nb.carry = 0;
                        nb.targetFlower = pickRandomFlowerWithNectar();
                        nb.state = 'to_flower';
                    }
                }

                // Размер корзинок пыльцы у НПС-ботов
                const bagScale = 0.01 + Math.min(1, nb.carry / nb.maxCarry) * 1.1;
                nb.pollenBags.forEach(b => b.scale.setScalar(bagScale));
            }
        }

        // Пчёлы-помощники
        const hivePos = G.CONFIG.HIVE_DEPOSIT_POS;
        for (let idx = 0; idx < world.helperBees.length; idx++) {
            const hb = world.helperBees[idx];
            hb.wing.rotation.z = Math.sin(elapsed * 50) * 0.68;

            if (boss && G.state.started) {
                const ang = elapsed * 2.2 + idx * 1.1;
                const tx = boss.pos.x + Math.cos(ang) * 8.2;
                const tz = boss.pos.z + Math.sin(ang) * 8.2;
                const ty = boss.pos.y + boss.aimOffsetY + 2.0 + Math.cos(elapsed * 3.5 + idx) * 1.1;
                hb.group.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 5));
                hb.group.rotation.y = Math.atan2(boss.pos.x - hb.group.position.x, boss.pos.z - hb.group.position.z);

                hb.shootTimer = (hb.shootTimer || 1.1) - dt;
                if (hb.shootTimer <= 0) {
                    hb.shootTimer = 1.2 + Math.random() * 0.5;
                    const aim = boss.pos.clone().add(new THREE.Vector3(0, boss.aimOffsetY, 0));
                    G.bosses.spawnBeeStinger(hb.group.position.clone(), aim.sub(hb.group.position).normalize(), 9, false, true);
                }
            } else {
                if (!hb.targetFlower || !world.flowers.includes(hb.targetFlower)) hb.targetFlower = pickRandomFlowerWithNectar();
                const dest = hb.returning ? hivePos : (hb.targetFlower ? hb.targetFlower.worldPos : hivePos);
                const dir = dest.clone().sub(hb.group.position);
                if (dir.length() < 1.3) {
                    if (hb.returning) {
                        hb.returning = false;
                        if (G.state.started) G.player.depositHelperNectar(8);
                        hb.targetFlower = world.flowers[Math.floor(Math.random() * world.flowers.length)];
                    } else {
                        hb.returning = true;
                    }
                } else {
                    dir.normalize();
                    hb.group.position.addScaledVector(dir, 11.2 * dt);
                    hb.group.rotation.y = Math.atan2(dir.x, dir.z);
                }
            }
        }

        // Частицы (без пересоздания материалов)
        for (let i = world.particles.length - 1; i >= 0; i--) {
            const p = world.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                world.scene.remove(p.mesh);
                world.particles.splice(i, 1);
            } else {
                p.mesh.position.addScaledVector(p.vel, dt);
                p.mesh.scale.setScalar(Math.max(0.05, (p.life / p.maxLife) * p.baseScale));
            }
        }

        if (world.dustPoints) world.dustPoints.rotation.y = elapsed * 0.015;
    }

    world.initWorld = initWorld;
    world.spawnParticle = spawnParticle;
    world.setCellFill = setCellFill;
    world.resetHoneycombs = resetHoneycombs;
    world.syncHiveTiers = syncHiveTiers;
    world.syncHiveUpgradeVisual = syncHiveUpgradeVisual;
    world.syncInteriorFurniture = syncInteriorFurniture;
    world.syncOutdoorStructures = syncOutdoorStructures;
    world.isPointInStickyTrap = isPointInStickyTrap;
    world.smashTreesNear = smashTreesNear;
    world.regrowTrees = regrowTrees;
    world.shatterHive = shatterHive;
    world.restoreHiveVisual = restoreHiveVisual;
    world.syncHelperBees = syncHelperBees;
    world.updateWorld = updateWorld;

    G.world = world;
})(window.BeeGame);
