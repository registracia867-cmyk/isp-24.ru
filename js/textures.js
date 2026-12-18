window.BeeGame = window.BeeGame || {};

(function (G) {
    const texCache = new Map();

    function createBeeStripeTexture(baseColor = '#FBBF24') {
        const key = 'bee_' + baseColor;
        if (texCache.has(key)) return texCache.get(key);
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, 512, 512);

        const stripes = [76, 216, 356];
        stripes.forEach(y => {
            const grad = ctx.createLinearGradient(0, y - 16, 0, y + 72);
            grad.addColorStop(0.0, 'rgba(90, 42, 10, 0)');
            grad.addColorStop(0.18, '#3B1B07');
            grad.addColorStop(0.32, '#140F0A');
            grad.addColorStop(0.68, '#100C08');
            grad.addColorStop(0.84, '#3B1B07');
            grad.addColorStop(1.0, 'rgba(90, 42, 10, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, y - 14, 512, 86);
        });

        // Мягкий пушистый ворс пчелы
        for (let i = 0; i < 4500; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,248,215,0.11)' : 'rgba(20,10,0,0.09)';
            ctx.fillRect(x, y, 2, 5);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set(key, tex);
        return tex;
    }

    function createBeeFuzzBumpTexture() {
        if (texCache.has('bee_fuzz_bump')) return texCache.get('bee_fuzz_bump');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 6000; i++) {
            const v = 90 + Math.floor(Math.random() * 110);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 4);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        texCache.set('bee_fuzz_bump', tex);
        return tex;
    }

    function createWingVeinTexture() {
        if (texCache.has('wing_vein')) return texCache.get('wing_vein');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 128;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, 256, 128);

        const grad = ctx.createRadialGradient(80, 64, 10, 128, 64, 125);
        grad.addColorStop(0.0, 'rgba(245, 252, 255, 0.72)');
        grad.addColorStop(0.65, 'rgba(210, 240, 255, 0.45)');
        grad.addColorStop(1.0, 'rgba(180, 225, 255, 0.15)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(128, 64, 122, 54, 0, 0, Math.PI * 2);
        ctx.fill();

        // Тонкие биологические жилки крыла
        ctx.strokeStyle = 'rgba(120, 165, 190, 0.55)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(12, 64);
        ctx.quadraticCurveTo(110, 24, 240, 56);
        ctx.moveTo(18, 66);
        ctx.quadraticCurveTo(115, 62, 232, 74);
        ctx.moveTo(30, 72);
        ctx.quadraticCurveTo(100, 96, 195, 98);
        ctx.stroke();

        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(140, 185, 210, 0.42)';
        for (let i = 0; i < 6; i++) {
            const x = 60 + i * 28;
            ctx.beginPath();
            ctx.moveTo(x, 38 + (i % 2) * 8);
            ctx.lineTo(x + 18, 86 - (i % 2) * 10);
            ctx.stroke();
        }

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('wing_vein', tex);
        return tex;
    }

    function createGroundDetailTexture() {
        if (texCache.has('ground_detail')) return texCache.get('ground_detail');
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#EAEAEA';
        ctx.fillRect(0, 0, 512, 512);

        // Органические пятна и мягкая фактура травы/почвы
        for (let i = 0; i < 260; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const r = 10 + Math.random() * 34;
            const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,55,30,0.08)';
            const g = ctx.createRadialGradient(x, y, 2, x, y, r);
            g.addColorStop(0, shade);
            g.addColorStop(1, 'rgba(128,128,128,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        // Мелкие травинки и зернистость
        for (let i = 0; i < 7500; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,240,0.11)' : 'rgba(25,40,15,0.12)';
            ctx.fillRect(x, y, 2, 4);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(5, 5);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('ground_detail', tex);
        return tex;
    }

    function createGroundBumpTexture() {
        if (texCache.has('ground_bump')) return texCache.get('ground_bump');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 4500; i++) {
            const v = 85 + Math.floor(Math.random() * 100);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(6, 6);
        texCache.set('ground_bump', tex);
        return tex;
    }

    function createBarkTexture() {
        if (texCache.has('bark')) return texCache.get('bark');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(0, 0, 256, 256);
        for (let x = 0; x < 256; x += 4) {
            ctx.fillStyle = `rgba(28, 15, 6, ${0.12 + Math.random() * 0.25})`;
            ctx.fillRect(x, 0, 2 + Math.random() * 3, 256);
        }
        for (let i = 0; i < 600; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,90,55,0.18)' : 'rgba(20,10,4,0.22)';
            ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 12 + Math.random() * 24);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 3);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('bark', tex);
        return tex;
    }

    function createFoliageTexture() {
        if (texCache.has('foliage')) return texCache.get('foliage');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#D8E2D0';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 1400; i++) {
            const x = Math.random() * 256;
            const y = Math.random() * 256;
            const r = 3 + Math.random() * 6;
            ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,235,0.28)' : 'rgba(30,55,25,0.24)';
            ctx.beginPath();
            ctx.ellipse(x, y, r, r * 0.6, Math.random() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('foliage', tex);
        return tex;
    }

    function createHornetStripeTexture(isBoss = false) {
        const key = isBoss ? 'hornet_boss' : 'hornet_reg';
        if (texCache.has(key)) return texCache.get(key);
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = isBoss ? '#1A050A' : '#140B09';
        ctx.fillRect(0, 0, 512, 512);

        const bands = [90, 230, 370];
        bands.forEach(y => {
            const grad = ctx.createLinearGradient(0, y, 0, y + 56);
            if (isBoss) {
                grad.addColorStop(0, '#9333EA');
                grad.addColorStop(0.5, '#EF4444');
                grad.addColorStop(1, '#7E22CE');
            } else {
                grad.addColorStop(0, '#EF4444');
                grad.addColorStop(0.5, '#F97316');
                grad.addColorStop(1, '#DC2626');
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, y, 512, 48);
        });

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set(key, tex);
        return tex;
    }

    function createWoodTexture() {
        if (texCache.has('wood')) return texCache.get('wood');
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#9A6533';
        ctx.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 3) {
            ctx.fillStyle = `rgba(55, 28, 10, ${0.05 + Math.random() * 0.13})`;
            ctx.fillRect(0, y, 512, 2);
        }
        ctx.strokeStyle = 'rgba(35, 16, 4, 0.45)';
        ctx.lineWidth = 4;
        for (let y = 85; y < 512; y += 85) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(512, y);
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('wood', tex);
        return tex;
    }

    function createGlowSpriteTexture(innerColor, outerColor) {
        const key = innerColor + '_' + outerColor;
        if (texCache.has(key)) return texCache.get(key);
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        grad.addColorStop(0, innerColor);
        grad.addColorStop(0.4, outerColor);
        grad.addColorStop(1, 'rgba(255, 200, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        texCache.set(key, tex);
        return tex;
    }

    function createNameTagSprite(name, accentColor = '#FBBF24') {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 64;
        const ctx = c.getContext('2d');

        ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(12, 10, 232, 44, 16);
        else ctx.rect(12, 10, 232, 44);
        ctx.fill();

        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#FEF3C7';
        ctx.font = 'bold 24px Rubik, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(name || 'Пчёлка').slice(0, 14), 128, 33);

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(2.4, 0.6, 1);
        return sprite;
    }

    function createAlertSprite() {
        let tex = texCache.get('alert');
        if (!tex) {
            const c = document.createElement('canvas');
            c.width = 128;
            c.height = 128;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(64, 64, 48, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '900 72px Rubik, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', 64, 68);
            tex = new THREE.CanvasTexture(c);
            tex.encoding = THREE.sRGBEncoding;
            texCache.set('alert', tex);
        }
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
        sprite.scale.set(1.1, 1.1, 1);
        return sprite;
    }


    const animatedTextures = [];

    function createLiquidHoneyTexture() {
        if (texCache.has('liquid_honey')) return texCache.get('liquid_honey');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 256, 256);
        grad.addColorStop(0.0, '#F59E0B');
        grad.addColorStop(0.5, '#FBBF24');
        grad.addColorStop(1.0, '#D97706');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        // Текучие золотые волны и блики мёда
        for (let i = 0; i < 28; i++) {
            const y = (i / 28) * 256;
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 250, 205, 0.35)' : 'rgba(180, 83, 9, 0.25)';
            ctx.lineWidth = 4 + (i % 3) * 2;
            ctx.beginPath();
            for (let x = 0; x <= 256; x += 16) {
                const wy = y + Math.sin((x / 256) * Math.PI * 4 + i) * 7;
                if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
            }
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('liquid_honey', tex);
        animatedTextures.push({ tex, speedX: 0.08, speedY: -0.22 });
        return tex;
    }

    function createHoneycombWallTexture() {
        if (texCache.has('honeycomb_wall')) return texCache.get('honeycomb_wall');
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#92400E';
        ctx.fillRect(0, 0, 512, 512);

        const r = 28;
        const dx = r * 1.5;
        const dy = r * Math.sqrt(3);
        for (let row = -1; row < 12; row++) {
            for (let col = -1; col < 14; col++) {
                const cx = col * dx;
                const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
                const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
                grad.addColorStop(0, '#F59E0B');
                grad.addColorStop(0.7, '#B45309');
                grad.addColorStop(1, '#451A03');
                ctx.fillStyle = grad;
                ctx.beginPath();
                for (let k = 0; k < 6; k++) {
                    const a = (k / 6) * Math.PI * 2;
                    const px = cx + Math.cos(a) * (r - 2);
                    const py = cy + Math.sin(a) * (r - 2);
                    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(4, 2);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('honeycomb_wall', tex);
        return tex;
    }

    function createPortalVortexTexture() {
        if (texCache.has('portal_vortex')) return texCache.get('portal_vortex');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 125);
        grad.addColorStop(0.0, 'rgba(255, 255, 230, 1)');
        grad.addColorStop(0.4, 'rgba(251, 191, 36, 0.85)');
        grad.addColorStop(0.8, 'rgba(217, 119, 6, 0.45)');
        grad.addColorStop(1.0, 'rgba(120, 53, 15, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 4;
        for (let s = 0; s < 5; s++) {
            ctx.beginPath();
            for (let t = 0; t < 35; t++) {
                const a = s * (Math.PI * 2 / 5) + t * 0.25;
                const rad = t * 3.2;
                const x = 128 + Math.cos(a) * rad;
                const y = 128 + Math.sin(a) * rad;
                if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('portal_vortex', tex);
        return tex;
    }

    function createMagmaTexture() {
        if (texCache.has('magma')) return texCache.get('magma');
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#1E1B24';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 22; i++) {
            ctx.strokeStyle = i % 2 === 0 ? '#F97316' : '#FDE047';
            ctx.lineWidth = 3 + (i % 3) * 2;
            ctx.beginPath();
            ctx.moveTo(Math.random() * 256, 0);
            ctx.bezierCurveTo(Math.random() * 256, 85, Math.random() * 256, 170, Math.random() * 256, 256);
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.encoding = THREE.sRGBEncoding;
        texCache.set('magma', tex);
        animatedTextures.push({ tex, speedX: 0.12, speedY: 0.16 });
        return tex;
    }

    function updateAnimatedTextures(dt) {
        for (const item of animatedTextures) {
            item.tex.offset.x = (item.tex.offset.x + item.speedX * dt) % 1;
            item.tex.offset.y = (item.tex.offset.y + item.speedY * dt) % 1;
        }
    }

    G.textures = {
        createBeeStripeTexture,
        createBeeFuzzBumpTexture,
        createWingVeinTexture,
        createGroundDetailTexture,
        createGroundBumpTexture,
        createBarkTexture,
        createFoliageTexture,
        createHornetStripeTexture,
        createWoodTexture,
        createGlowSpriteTexture,
        createNameTagSprite,
        createAlertSprite,
        createLiquidHoneyTexture,
        createHoneycombWallTexture,
        createPortalVortexTexture,
        createMagmaTexture,
        updateAnimatedTextures
    };
})(window.BeeGame);
