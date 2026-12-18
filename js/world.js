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
        queenWingL: null,
        queenWingR: null,
        portalGlowMesh: null,
        exitPortalMesh: null,
        altarCrystalMesh: null,
        forgeFireMesh: null,
        colliders: [],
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
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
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
        const sky = new THREE.Mesh(new THREE.SphereGeometry(225, 32, 24), world.skyMat);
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
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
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
        const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xFFFDF8,
            roughness: 0.96,
            emissive: 0xFFEBD0,
            emissiveIntensity: 0.22,
            transparent: true,
            opacity: 0.92
        });
        const puffGeo = new THREE.SphereGeometry(1, 14, 10);
        for (let i = 0; i < 16; i++) {
            const g = new THREE.Group();
            const puffs = 5 + Math.floor(Math.random() * 3);
            for (let p = 0; p < puffs; p++) {
                const m = new THREE.Mesh(puffGeo, cloudMat);
                const r = 3.6 + Math.random() * 3.8;
                m.position.set((p - puffs / 2) * 3.4, Math.sin((p / puffs) * Math.PI) * 1.8 + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 2.8);
                m.scale.set(r * 1.35, r * 0.68, r * 1.05);
                g.add(m);
            }
            g.position.set((Math.random() - 0.5) * 360, 48 + Math.random() * 22, (Math.random() - 0.5) * 360);
            world.scene.add(g);
            world.clouds.push({ mesh: g, speed: 0.4 + Math.random() * 0.4 });
        }
    }

    function buildHiveAndHoneycombs() {
        const woodMat = new THREE.MeshStandardMaterial({ map: G.textures.createWoodTexture(), roughness: 0.78 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x5C3317, roughness: 0.7 });
        const goldRimMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.45, metalness: 0.15 });

        woodMat.bumpMap = G.textures.createWoodTexture();
        woodMat.bumpScale = 0.08;

        const stand = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.2, 1.3, 24), woodMat);
        stand.position.y = 0.65;
        stand.castShadow = true;
        stand.receiveShadow = true;
        world.hiveGroup.add(stand);

        // Скруглённый многоярусный корпус улья с рельефными поясами
        const body = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.05, 4.4, 24), woodMat);
        body.position.y = 3.5;
        body.castShadow = true;
        body.receiveShadow = true;
        world.hiveGroup.add(body);

        [2.0, 3.5, 5.0].forEach(ry => {
            const band = new THREE.Mesh(new THREE.TorusGeometry(2.96, 0.14, 10, 28), goldRimMat);
            band.rotation.x = Math.PI / 2;
            band.position.y = ry;
            world.hiveGroup.add(band);
        });

        // Плавная купольная деревянная крыша с козырьком
        const roofEave = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.9, 0.55, 24), roofMat);
        roofEave.position.y = 5.85;
        roofEave.castShadow = true;
        world.hiveGroup.add(roofEave);

        const roofDome = new THREE.Mesh(new THREE.SphereGeometry(3.35, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), roofMat);
        roofDome.scale.set(1, 0.68, 1);
        roofDome.position.y = 5.95;
        roofDome.castShadow = true;
        world.hiveGroup.add(roofDome);

        // Светящийся входной портал внутрь улья (внизу спереди)
        const portalArch = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.18, 8, 16, Math.PI),
            new THREE.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xD97706, emissiveIntensity: 0.55 })
        );
        portalArch.position.set(0, 1.65, 2.86);
        world.hiveGroup.add(portalArch);

        const portalGlow = new THREE.Mesh(
            new THREE.CircleGeometry(0.88, 24),
            new THREE.MeshBasicMaterial({
                map: G.textures.createPortalVortexTexture(),
                transparent: true, opacity: 0.92, side: THREE.DoubleSide
            })
        );
        portalGlow.position.set(0, 1.95, 2.82);
        world.portalGlowMesh = portalGlow;
        world.hiveGroup.add(portalGlow);

        world.hiveGroup.add(world.hiveTierGroup);
        world.hiveGroup.add(world.hiveUpgradeGroup);

        const hiveGlowLight = new THREE.PointLight(0xFFB703, 1.8, 18);
        hiveGlowLight.position.set(0, 3.8, 3.4);
        world.hiveGroup.add(hiveGlowLight);

        const combFrame = new THREE.Mesh(new THREE.BoxGeometry(4.1, 3.6, 0.35), goldRimMat);
        combFrame.position.set(0, 3.7, 2.68);
        world.hiveGroup.add(combFrame);

        const combBack = new THREE.Mesh(
            new THREE.BoxGeometry(3.85, 3.35, 0.2),
            new THREE.MeshStandardMaterial({ color: 0x3B230B, roughness: 0.9 })
        );
        combBack.position.set(0, 3.7, 2.78);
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
            cellGroup.position.set(coord.x, 3.7 + coord.y, 2.91);

            const outerHex = new THREE.Mesh(new THREE.CylinderGeometry(hexR * 0.95, hexR * 0.95, 0.28, 6, 1, true), cellWallMat);
            outerHex.rotation.x = Math.PI / 2;
            cellGroup.add(outerHex);

            const honeyMat = new THREE.MeshStandardMaterial({
                color: 0xFFAA1D, map: G.textures.createLiquidHoneyTexture(), emissive: 0xD97706, emissiveIntensity: 0.4, roughness: 0.14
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
                worldPos: new THREE.Vector3(coord.x, 3.7 + coord.y, 3.0)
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

        const hexTex = G.textures.createHoneycombWallTexture();
        const honeyTex = G.textures.createLiquidHoneyTexture();
        const wallMat = new THREE.MeshStandardMaterial({
            map: hexTex, bumpMap: hexTex, bumpScale: 0.22,
            emissive: 0x5C2804, emissiveIntensity: 0.42, roughness: 0.45, side: THREE.BackSide
        });
        const floorMat = new THREE.MeshStandardMaterial({
            map: hexTex, bumpMap: hexTex, bumpScale: 0.14,
            color: 0xF59E0B, roughness: 0.35, metalness: 0.1
        });
        const goldMat = new THREE.MeshStandardMaterial({
            color: 0xFACC15, emissive: 0xCA8A04, emissiveIntensity: 0.38, metalness: 0.65, roughness: 0.22
        });
        const velvetMat = new THREE.MeshStandardMaterial({ color: 0x991B1B, roughness: 0.85 });

        // Детализированный шестиугольный зал улья с сотовыми стенами
        const chamber = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 14, 12, 1, true), wallMat);
        chamber.position.y = 7;
        world.interiorGroup.add(chamber);

        const ceiling = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.4, 12), floorMat);
        ceiling.position.y = 14;
        world.interiorGroup.add(ceiling);

        const floor = new THREE.Mesh(new THREE.CylinderGeometry(15.8, 15.8, 0.5, 12), floorMat);
        floor.position.y = -0.25;
        world.interiorGroup.add(floor);

        // 6 резных золотых колонн по периметру зала + медовые факелы
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
            const px = Math.cos(a) * 14.2;
            const pz = Math.sin(a) * 14.2;
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 13.5, 12), goldMat);
            col.position.set(px, 6.75, pz);
            world.interiorGroup.add(col);
            const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ map: honeyTex }));
            sconce.position.set(Math.cos(a) * 13.4, 6.5, Math.sin(a) * 13.4);
            world.interiorGroup.add(sconce);
        }

        // Королевская ковровая дорожка к трону
        const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 16.5), velvetMat);
        carpet.position.set(0, 0.05, 1.8);
        world.interiorGroup.add(carpet);

        const mainLight = new THREE.PointLight(0xFDE047, 2.4, 40);
        mainLight.position.set(0, 11.5, 0);
        world.interiorGroup.add(mainLight);

        // Трон Королевы Пчёл
        const throneBase = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.6, 1.4, 12), goldMat);
        throneBase.position.set(0, 0.7, -8.5);
        world.interiorGroup.add(throneBase);

        const cushion = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.3, 0.4, 16), velvetMat);
        cushion.position.set(0, 1.5, -8.5);
        world.interiorGroup.add(cushion);

        const throneBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.8, 0.55), goldMat);
        throneBack.position.set(0, 3.3, -10.3);
        world.interiorGroup.add(throneBack);

        // Высокодетализированная Королева Пчёл с анимированными крыльями
        const qGroup = new THREE.Group();
        const qBody = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 24, 18),
            new THREE.MeshStandardMaterial({
                map: G.textures.createBeeStripeTexture('#FDE047'),
                bumpMap: G.textures.createBeeFuzzBumpTexture(), bumpScale: 0.03, roughness: 0.45
            })
        );
        qBody.scale.set(0.9, 0.9, 1.65);
        qBody.position.set(0, 2.6, -8.4);
        qGroup.add(qBody);

        const qHead = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 16), new THREE.MeshStandardMaterial({ color: 0x1A140E, roughness: 0.2 }));
        qHead.position.set(0, 2.8, -6.7);
        qGroup.add(qHead);

        const qCrown = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.14, 10, 20), goldMat);
        qCrown.rotation.x = Math.PI / 2;
        qCrown.position.set(0, 3.65, -6.7);
        qGroup.add(qCrown);

        const qWingMat = new THREE.MeshStandardMaterial({
            color: 0xFEF08A, map: G.textures.createWingVeinTexture(),
            transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false
        });
        function makeQueenWing(side) {
            const p = new THREE.Group();
            p.position.set(side * 0.75, 3.4, -8.0);
            const g = new THREE.PlaneGeometry(2.6, 1.2, 4, 4);
            g.rotateX(-Math.PI / 2);
            g.translate(side * 1.3, 0, -0.1);
            const m = new THREE.Mesh(g, qWingMat);
            if (side < 0) m.scale.x = -1;
            p.add(m);
            qGroup.add(p);
            return p;
        }
        world.queenWingL = makeQueenWing(-1);
        world.queenWingR = makeQueenWing(1);

        const qTag = G.textures.createNameTagSprite('👑 Королева Пчёл', '#FDE047');
        qTag.position.set(0, 5.0, -8.0);
        qTag.scale.set(3.4, 0.85, 1);
        qGroup.add(qTag);

        world.queenMesh = qGroup;
        world.interiorGroup.add(qGroup);

        // Портал выхода с вращающимся вихрем
        const exitArch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.28, 12, 28), new THREE.MeshStandardMaterial({
            color: 0x34D399, emissive: 0x059669, emissiveIntensity: 0.85
        }));
        exitArch.position.set(0, 2.4, 12.2);
        world.interiorGroup.add(exitArch);

        const exitVortex = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), new THREE.MeshBasicMaterial({
            map: G.textures.createPortalVortexTexture(), color: 0x6EE7B7, transparent: true, opacity: 0.85, side: THREE.DoubleSide
        }));
        exitVortex.position.set(0, 2.4, 12.15);
        world.exitPortalMesh = exitVortex;
        world.interiorGroup.add(exitVortex);

        const exitTag = G.textures.createNameTagSprite('🌿 Выход [E]', '#34D399');
        exitTag.position.set(0, 5.1, 12.0);
        world.interiorGroup.add(exitTag);

        world.interiorGroup.add(world.interiorFurnitureGroup);
        world.scene.add(world.interiorGroup);
    }

    function syncInteriorFurniture(ownedMap) {
        while (world.interiorFurnitureGroup.children.length > 0) {
            world.interiorFurnitureGroup.remove(world.interiorFurnitureGroup.children[0]);
        }
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xB45309, emissiveIntensity: 0.35 });
        const honeyMat = new THREE.MeshStandardMaterial({ map: G.textures.createLiquidHoneyTexture(), emissive: 0xEA580C, emissiveIntensity: 0.45, roughness: 0.15 });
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
            world.altarCrystalMesh = crystal;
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
            world.forgeFireMesh = fire;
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
    // HD ОТКРЫТЫЙ МИР НА ЧАНКАХ (СИДЫ, 6 БИОМОВ, РЕАЛИСТИЧНАЯ ГРАФИКА + FRUSTUM CULLING)
    // =========================================================================
    let sharedTerrainMat = null;
    let sharedBarkMat = null;
    let sharedFoliageTex = null;
    let sharedGlowTex = null;
    const foliageMatCache = new Map();
    const petalMatCache = new Map();
    const sharedStemMat = new THREE.MeshStandardMaterial({ color: 0x2E7D32, roughness: 0.72 });
    const sharedLeafAccentMat = new THREE.MeshStandardMaterial({ color: 0x388E3C, roughness: 0.65, side: THREE.DoubleSide });
    const sharedRockMat = new THREE.MeshStandardMaterial({ color: 0x7A827E, roughness: 0.88 });
    const sharedSandRockMat = new THREE.MeshStandardMaterial({ color: 0xB8986A, roughness: 0.9 });

    // Пышный кустик травы из 2 перекрещенных изогнутых травинок (вместо пирамидок)
    function buildGrassTuftGeometry() {
        const g1 = new THREE.PlaneGeometry(0.24, 0.82, 1, 3);
        const pos = g1.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const y = pos.getY(i) + 0.41; // 0..0.82
            const t = y / 0.82;
            pos.setY(i, y);
            pos.setX(i, pos.getX(i) * (1 - t * 0.85)); // сужение к кончику
            pos.setZ(i, t * t * 0.16); // естественный изгиб травинки
        }
        g1.computeVertexNormals();
        return g1;
    }
    const sharedGrassGeo = buildGrassTuftGeometry();
    const sharedGrassMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF, roughness: 0.78, side: THREE.DoubleSide
    });

    // Общие гладкие геометрии для деревьев, камней и лепестков (минимум аллокаций, максимум плавности!)
    const sharedFoliageSphereGeo = new THREE.SphereGeometry(1, 14, 11);
    const sharedRockGeo = new THREE.SphereGeometry(1, 14, 10);
    const sharedPetalGeo = new THREE.SphereGeometry(0.26, 10, 8);
    sharedPetalGeo.scale(1.55, 0.20, 0.72);
    const sharedFlowerCenterGeo = new THREE.SphereGeometry(0.30, 12, 10);
    sharedFlowerCenterGeo.scale(1, 0.55, 1);

    function getSharedTerrainMat() {
        if (!sharedTerrainMat) {
            sharedTerrainMat = new THREE.MeshStandardMaterial({
                vertexColors: true,
                map: G.textures.createGroundDetailTexture(),
                bumpMap: G.textures.createGroundBumpTexture(),
                bumpScale: 0.22,
                roughness: 0.90,
                metalness: 0.02
            });
        }
        return sharedTerrainMat;
    }

    function getSharedBarkMat() {
        if (!sharedBarkMat) {
            const barkTex = G.textures.createBarkTexture();
            sharedBarkMat = new THREE.MeshStandardMaterial({
                map: barkTex,
                bumpMap: barkTex,
                bumpScale: 0.26,
                roughness: 0.92
            });
        }
        return sharedBarkMat;
    }

    function getFoliageMat(colorHex) {
        if (!foliageMatCache.has(colorHex)) {
            if (!sharedFoliageTex) sharedFoliageTex = G.textures.createFoliageTexture();
            foliageMatCache.set(colorHex, new THREE.MeshStandardMaterial({
                color: colorHex,
                map: sharedFoliageTex,
                bumpMap: sharedFoliageTex,
                bumpScale: 0.14,
                roughness: 0.76
            }));
        }
        return foliageMatCache.get(colorHex);
    }

    function getPetalMat(colorHex, isGolden) {
        const key = colorHex + '_' + (isGolden ? '1' : '0');
        if (!petalMatCache.has(key)) {
            petalMatCache.set(key, new THREE.MeshStandardMaterial({
                color: isGolden ? 0xFDE047 : colorHex,
                emissive: isGolden ? 0xF59E0B : colorHex,
                emissiveIntensity: isGolden ? 0.45 : 0.10,
                roughness: 0.42
            }));
        }
        return petalMatCache.get(key);
    }

    function chunkHash(cx, cz, salt) {
        let n = Math.imul(cx, 374761393) + Math.imul(cz, 668265263) + Math.imul(salt, 1442695041) + Math.imul(G.WORLD_SEED_NUM || 1337, 2246822519);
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

        const distFromHive = Math.hypot(originX, originZ);
        const biome = G.getBiomeAt(originX, originZ);
        const isDesert = biome.id === 'desert';
        const isSakura = biome.id === 'sakura';
        const isLavender = biome.id === 'lavender';

        // 1. Гладкий бесшовный ландшафт 18x18 с аналитическими нормалями (никаких швов между чанками!)
        const segs = 18;
        const geo = new THREE.PlaneGeometry(size, size, segs, segs);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const normals = new Float32Array(pos.count * 3);
        const colors = new Float32Array(pos.count * 3);
        const cPath = new THREE.Color(0x9A7B4F);
        const tmpCol = new THREE.Color();
        const tmpHigh = new THREE.Color();
        const eps = 0.6;

        for (let i = 0; i < pos.count; i++) {
            const wx = pos.getX(i) + originX;
            const wz = pos.getZ(i) + originZ;
            const wy = G.getTerrainHeight(wx, wz);
            pos.setXYZ(i, wx, wy, wz);

            // Аналитическая нормаль для идеально гладкого освещения на стыках чанков
            const hL = G.getTerrainHeight(wx - eps, wz);
            const hR = G.getTerrainHeight(wx + eps, wz);
            const hD = G.getTerrainHeight(wx, wz - eps);
            const hU = G.getTerrainHeight(wx, wz + eps);
            const nx = hL - hR;
            const ny = 2 * eps;
            const nz = hD - hU;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            normals[i * 3] = nx / nLen;
            normals[i * 3 + 1] = ny / nLen;
            normals[i * 3 + 2] = nz / nLen;

            // Плавный цвет по биому в каждой вершине (мягкие переходы между биомами!)
            const vBiome = G.getBiomeAt(wx, wz);
            tmpCol.setHex(vBiome.ground);
            tmpHigh.setHex(vBiome.high);
            if (wy > 1.2) tmpCol.lerp(tmpHigh, Math.min(0.75, (wy - 1.2) / 4.8));
            const d = Math.hypot(wx, wz);
            if (d < 10.5) tmpCol.lerp(cPath, (1 - d / 10.5) * 0.55);

            colors[i * 3] = tmpCol.r;
            colors[i * 3 + 1] = tmpCol.g;
            colors[i * 3 + 2] = tmpCol.b;
        }
        geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const terrainMesh = new THREE.Mesh(geo, getSharedTerrainMat());
        terrainMesh.receiveShadow = true;
        group.add(terrainMesh);

        // 2. Пышная реалистичная трава (InstancedMesh, окрашенная под биом)
        const grassCount = isDesert ? 16 : 56;
        const grassInst = new THREE.InstancedMesh(sharedGrassGeo, sharedGrassMat, grassCount);
        const dummy = new THREE.Object3D();
        const gCol = new THREE.Color();
        for (let i = 0; i < grassCount; i++) {
            const gx = originX + (chunkHash(cx, cz, i * 4 + 1) - 0.5) * size;
            const gz = originZ + (chunkHash(cx, cz, i * 4 + 2) - 0.5) * size;
            if (Math.hypot(gx, gz) < 10.5) {
                dummy.scale.set(0, 0, 0);
                dummy.updateMatrix();
                grassInst.setMatrixAt(i, dummy.matrix);
                continue;
            }
            const gBiome = G.getBiomeAt(gx, gz);
            dummy.position.set(gx, G.getTerrainHeight(gx, gz) - 0.04, gz);
            dummy.rotation.set(
                (chunkHash(cx, cz, i * 4 + 3) - 0.5) * 0.25,
                chunkHash(cx, cz, i * 4 + 4) * Math.PI * 2,
                (chunkHash(cx, cz, i * 4 + 5) - 0.5) * 0.25
            );
            const s = 0.75 + chunkHash(cx, cz, i * 4 + 6) * 0.95;
            dummy.scale.set(s, s * (0.85 + chunkHash(cx, cz, i * 4 + 7) * 0.5), s);
            dummy.updateMatrix();
            grassInst.setMatrixAt(i, dummy.matrix);

            gCol.setHex(gBiome.grass);
            gCol.offsetHSL(0, 0, (chunkHash(cx, cz, i * 4 + 8) - 0.5) * 0.08);
            grassInst.setColorAt(i, gCol);
        }
        group.add(grassInst);

        // 3. Реалистичные многослойные деревья (гладкий ствол с корой + 5 пышных облаков листвы!)
        const barkMat = getSharedBarkMat();
        const treeCount = biome.treeCount || 2;
        for (let i = 0; i < treeCount; i++) {
            const tx = originX + (chunkHash(cx, cz, 200 + i * 7) - 0.5) * (size - 8);
            const tz = originZ + (chunkHash(cx, cz, 201 + i * 7) - 0.5) * (size - 8);
            if (Math.hypot(tx, tz) < 25) continue;
            const ty = G.getTerrainHeight(tx, tz);
            const tBiome = G.getBiomeAt(tx, tz);

            const tree = new THREE.Group();
            tree.position.set(tx, ty, tz);
            const h = 4.8 + chunkHash(cx, cz, 202 + i * 7) * 3.6;

            // Гладкий ствол с расширением у корней
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.58, h, 10), barkMat);
            trunk.position.y = h / 2;
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            tree.add(trunk);

            // Пышная органическая крона из 5 перекрывающихся гладких сфер с текстурой листвы
            const leafCols = tBiome.leafColors;
            const mainLeafMat = getFoliageMat(leafCols[Math.floor(chunkHash(cx, cz, 203 + i * 7) * leafCols.length)]);
            const subLeafMat = getFoliageMat(leafCols[(Math.floor(chunkHash(cx, cz, 204 + i * 7) * leafCols.length)) % leafCols.length]);

            const puffOffsets = [
                [0, h + 1.35, 0, 2.35, 1.85],
                [1.35, h + 0.55, 0.75, 1.75, 1.45],
                [-1.30, h + 0.65, 0.85, 1.68, 1.4],
                [0.45, h + 0.60, -1.35, 1.78, 1.48],
                [-0.85, h + 1.55, -0.55, 1.55, 1.35]
            ];
            puffOffsets.forEach(([ox, oy, oz, rx, ry], pIdx) => {
                const puff = new THREE.Mesh(sharedFoliageSphereGeo, pIdx % 2 === 0 ? mainLeafMat : subLeafMat);
                const scaleJit = 0.88 + chunkHash(cx, cz, 220 + i * 11 + pIdx) * 0.28;
                puff.position.set(ox, oy, oz);
                puff.scale.set(rx * scaleJit, ry * scaleJit, rx * scaleJit);
                puff.castShadow = true;
                puff.receiveShadow = true;
                tree.add(puff);
            });

            group.add(tree);
            const tObj = { group: tree, x: tx, y: ty, z: tz, alive: true, falling: false, fallProgress: 0, fallAxisX: 0, fallAxisZ: 1 };
            chunkTrees.push(tObj);
            world.trees.push(tObj);
        }

        // 4. Гладкие природные валуны/камни
        const rockCount = isDesert ? 3 : 2;
        for (let i = 0; i < rockCount; i++) {
            const rx = originX + (chunkHash(cx, cz, 350 + i * 5) - 0.5) * (size - 6);
            const rz = originZ + (chunkHash(cx, cz, 351 + i * 5) - 0.5) * (size - 6);
            if (Math.hypot(rx, rz) < 16) continue;
            const ry = G.getTerrainHeight(rx, rz);
            const rock = new THREE.Mesh(sharedRockGeo, isDesert ? sharedSandRockMat : sharedRockMat);
            const rs = 0.6 + chunkHash(cx, cz, 352 + i * 5) * 1.1;
            rock.position.set(rx, ry + rs * 0.28, rz);
            rock.scale.set(rs * 1.3, rs * 0.72, rs * 1.1);
            rock.rotation.y = chunkHash(cx, cz, 353 + i * 5) * Math.PI * 2;
            rock.receiveShadow = true;
            group.add(rock);
        }

        // 5. РЕАЛИСТИЧНЫЕ 3D-ЦВЕТЫ с отдельными скульптурными лепестками и листьями!
        if (!sharedGlowTex) sharedGlowTex = G.textures.createGlowSpriteTexture('rgba(255,242,150,0.95)', 'rgba(255,190,30,0.42)');
        const flowerPalettes = isLavender
            ? [0xA78BFA, 0xC084FC, 0xE879F9]
            : (isSakura ? [0xF9A8D4, 0xF472B6, 0xFDE047] : [0xFACC15, 0xF472B6, 0xA78BFA, 0xFB7185, 0x60A5FA]);
        const flowerCount = (cx === 0 && cz === 0) ? 10 : (biome.flowerCount || 5);

        for (let i = 0; i < flowerCount; i++) {
            const fx = originX + (chunkHash(cx, cz, 500 + i * 7) - 0.5) * (size - 4);
            const fz = originZ + (chunkHash(cx, cz, 501 + i * 7) - 0.5) * (size - 4);
            if (Math.hypot(fx, fz) < 12) continue;
            const fy = G.getTerrainHeight(fx, fz);
            const isGolden = chunkHash(cx, cz, 502 + i * 7) < (distFromHive > 80 ? 0.28 : 0.16);
            const pColor = flowerPalettes[Math.floor(chunkHash(cx, cz, 503 + i * 7) * flowerPalettes.length)];

            const fg = new THREE.Group();
            fg.position.set(fx, fy, fz);
            const stemH = 1.35 + chunkHash(cx, cz, 504 + i * 7) * 0.95;

            // Гладкий стебель
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.08, stemH, 8), sharedStemMat);
            stem.position.y = stemH / 2;
            fg.add(stem);

            // Два зелёных листочка на стебле
            [-1, 1].forEach(side => {
                const leaf = new THREE.Mesh(sharedPetalGeo, sharedLeafAccentMat);
                leaf.position.set(side * 0.24, stemH * 0.42, 0);
                leaf.scale.set(0.75, 0.65, 0.75);
                leaf.rotation.z = side * 0.55;
                fg.add(leaf);
            });

            // Головка цветка: сердцевина + 6–7 изогнутых лепестков
            const head = new THREE.Group();
            head.position.y = stemH;

            const center = new THREE.Mesh(
                sharedFlowerCenterGeo,
                getPetalMat(isGolden ? 0xFFFBEB : 0xF59E0B, isGolden)
            );
            head.add(center);

            const pMat = getPetalMat(pColor, isGolden);
            const numPetals = isGolden ? 7 : 6;
            for (let p = 0; p < numPetals; p++) {
                const pa = (p / numPetals) * Math.PI * 2;
                const petal = new THREE.Mesh(sharedPetalGeo, pMat);
                petal.position.set(Math.cos(pa) * 0.44, 0.04, Math.sin(pa) * 0.44);
                petal.rotation.y = -pa;
                petal.rotation.z = 0.16;
                head.add(petal);
            }

            const aura = new THREE.Sprite(new THREE.SpriteMaterial({
                map: sharedGlowTex, transparent: true, opacity: isGolden ? 0.9 : 0.52,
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
        const boundingSphere = new THREE.Sphere(center, size * 0.92);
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

    function resetAllChunksForSeed() {
        for (const ch of world.chunks.values()) disposeChunk(ch);
        world.chunks.clear();
        world.lastPlayerChunkKey = '';
        updateOpenWorldChunks(0, 0, true);
    }

    function updateOpenWorldChunks(px, pz, force = false) {
        const size = G.CONFIG.CHUNK_SIZE || 44;
        const viewR = G.CONFIG.VIEW_CHUNKS || 3;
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
        if (Math.hypot(pcx, pcz) <= viewR + 1) {
            needed.add('0,0');
            if (!world.chunks.has('0,0')) world.chunks.set('0,0', createChunk(0, 0));
        }

        for (const [key, ch] of world.chunks.entries()) {
            if (!needed.has(key)) {
                disposeChunk(ch);
                world.chunks.delete(key);
            }
        }
    }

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
            const isUnderPlayer = Math.abs(ch.cx - pcx) <= 0 && Math.abs(ch.cz - pcz) <= 0;
            ch.group.visible = isUnderPlayer || world.frustum.intersectsSphere(ch.boundingSphere);
        }
    }

        // =========================================================================
    // ТВЁРДЫЕ КОЛЛИЗИИ — ПЧЕЛА НЕ МОЖЕТ ПРОХОДИТЬ СКВОЗЬ СТРУКТУРЫ И ДЕРЕВЬЯ
    // =========================================================================
    function pushOutCylinder(pos, cx, cz, minR, maxY) {
        if (pos.y > maxY) return;
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const d = Math.hypot(dx, dz);
        if (d < minR) {
            if (d < 0.001) { pos.z += minR; return; }
            pos.x = cx + (dx / d) * minR;
            pos.z = cz + (dz / d) * minR;
        }
    }

    function resolvePlayerCollisions(pos, playerR = 0.65, isInsideHive = false) {
        if (isInsideHive) {
            const o = G.CONFIG.INTERIOR_ORIGIN;
            // Трон Королевы
            pushOutCylinder(pos, o.x, o.z - 8.5, 3.2 + playerR, o.y + 5.5);
            // Мебель внутри улья
            const owned = (G.player && G.player.interiorOwned) || {};
            if (owned.nectar_vat) pushOutCylinder(pos, o.x - 8.5, o.z - 2.5, 2.2 + playerR, o.y + 3.4);
            if (owned.royal_altar) pushOutCylinder(pos, o.x + 8.5, o.z - 2.5, 2.1 + playerR, o.y + 4.2);
            if (owned.wax_forge) pushOutCylinder(pos, o.x - 8.0, o.z + 5.5, 2.0 + playerR, o.y + 3.0);
            if (owned.nursery) pushOutCylinder(pos, o.x + 8.0, o.z + 5.5, 2.4 + playerR, o.y + 2.8);
            return;
        }

        // 1. Главный улей (учитываем текущий масштаб апгрейда!)
        if (!G.state.hiveDestroyed) {
            const hScale = (world.hiveGroup && world.hiveGroup.scale) ? world.hiveGroup.scale.x : 1.0;
            pushOutCylinder(pos, 0, 0, 3.25 * hScale + playerR, 7.6 * hScale);
        }

        // 2. Медовые турели
        for (const tur of world.turrets) {
            pushOutCylinder(pos, tur.pos.x, tur.pos.z, 1.25 + playerR, tur.pos.y + 1.2);
        }

        // 3. Цветочная теплица (15.5, 6.5)
        if (G.player && G.player.structures && G.player.structures.greenhouse > 0) {
            const gy = G.getTerrainHeight(15.5, 6.5);
            pushOutCylinder(pos, 15.5, 6.5, 4.4 + playerR, gy + 4.5);
        }

        // 4. Стволы деревьев в загруженных чанках
        for (const t of world.trees) {
            if (!t.alive) continue;
            if (Math.abs(pos.x - t.x) > 3.5 || Math.abs(pos.z - t.z) > 3.5) continue;
            pushOutCylinder(pos, t.x, t.z, 0.72 + playerR, t.y + 8.5);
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
        if (G.player && !G.state.isInsideHive) G.state.currentBiome = G.getBiomeAt(G.player.pos.x, G.player.pos.z).name;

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

        // Анимация текстур (текучий мёд, магма) и порталов
        if (G.textures && G.textures.updateAnimatedTextures) G.textures.updateAnimatedTextures(dt);
        if (world.portalGlowMesh) world.portalGlowMesh.rotation.z = -elapsed * 1.8;
        if (world.exitPortalMesh) world.exitPortalMesh.rotation.z = elapsed * 1.8;
        if (world.altarCrystalMesh) {
            world.altarCrystalMesh.rotation.y = elapsed * 1.6;
            world.altarCrystalMesh.position.y = 2.9 + Math.sin(elapsed * 3.0) * 0.25;
        }
        if (world.forgeFireMesh) {
            const fs = 0.92 + Math.sin(elapsed * 8.0) * 0.12;
            world.forgeFireMesh.scale.setScalar(fs);
        }

        // Анимация Королевы Пчёл внутри улья
        if (world.queenMesh) {
            world.queenMesh.position.y = Math.sin(elapsed * 2.5) * 0.22;
            if (world.queenWingL && world.queenWingR) {
                const qw = Math.sin(elapsed * 28) * 0.45;
                world.queenWingL.rotation.z = -qw + 0.15;
                world.queenWingR.rotation.z = qw - 0.15;
            }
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
    world.resetAllChunksForSeed = resetAllChunksForSeed;
    world.resolvePlayerCollisions = resolvePlayerCollisions;
    world.syncHelperBees = syncHelperBees;
    world.updateWorld = updateWorld;

    G.world = world;
})(window.BeeGame);
