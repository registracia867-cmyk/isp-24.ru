window.BeeGame = window.BeeGame || {};

(function (G) {
    G.CONFIG = {
        MAX_RADIUS: 62,
        HIVE_SAFE_RADIUS: 9.5,
        HIVE_DEPOSIT_POS: new THREE.Vector3(0, 3.5, 2.8),
        HIVE_DEPOSIT_RADIUS: 5.8,
        CELL_NECTAR_COST: 35,
        TOTAL_CELLS: 19,
        HORNET_DETECT_RADIUS: 16.5,
        HORNET_LOSE_RADIUS: 27.5,
        HORNET_STING_RADIUS: 1.55
    };

    // 5 уникальных уровней с Супер-Боссами (после 5-го идут Ранги II, III... бесконечно)
    G.BOSS_LEVELS = [
        {
            type: 'spider',
            icon: '🕷️',
            name: 'Гигантский Паук-Крестовик',
            shortName: 'Паук',
            baseHp: 650,
            speed: 8.8,
            reward: 160,
            tip: 'Уворачивайся от липкой паутины! Стреляй (Клик / G / 🎯) всем роем!'
        },
        {
            type: 'hornet_king',
            icon: '👑',
            name: 'Король Шершней',
            shortName: 'Шершень',
            baseHp: 900,
            speed: 11.5,
            reward: 230,
            tip: 'Он делает быстрые воздушные рывки и стреляет жалами — используй Турбо (F)!'
        },
        {
            type: 'rhino_beetle',
            icon: '🪲',
            name: 'Бронированный Жук-Носорог',
            shortName: 'Жук',
            baseHp: 1200,
            speed: 9.5,
            reward: 310,
            tip: 'Поднимайся выше (Пробел/▲), чтобы перелетать ударные волны по земле!'
        },
        {
            type: 'swamp_toad',
            icon: '🐸',
            name: 'Гигантская Болотная Жаба',
            shortName: 'Жаба',
            baseHp: 1500,
            speed: 10.2,
            reward: 400,
            tip: 'Держись выше и в стороне от её длинного липкого языка!'
        },
        {
            type: 'storm_raven',
            icon: '🦅',
            name: 'Грозовой Ворон',
            shortName: 'Ворон',
            baseHp: 1850,
            speed: 12.8,
            reward: 520,
            tip: 'Он пикирует с неба и мечет шаровые молнии! Атакуйте сообща!'
        }
    ];

    G.getBossSpecForLevel = function (level) {
        const idx = (Math.max(1, level) - 1) % G.BOSS_LEVELS.length;
        const tier = Math.floor((Math.max(1, level) - 1) / G.BOSS_LEVELS.length) + 1;
        const base = G.BOSS_LEVELS[idx];
        const tierSuffix = tier > 1 ? ` (Ранг ${tier})` : '';
        return {
            ...base,
            level,
            tier,
            displayName: base.name + tierSuffix,
            maxHp: Math.round(base.baseHp * Math.pow(1.45, tier - 1)),
            speed: base.speed + (tier - 1) * 1.1,
            reward: Math.round(base.reward * Math.pow(1.35, tier - 1))
        };
    };

    G.isMobileDevice = function () {
        return Boolean(
            ('ontouchstart' in window) ||
            (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
            (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
            window.innerWidth <= 820
        );
    };

    G.state = {
        started: false,
        multiplayer: false,
        roomCode: 'ISP24',
        nickname: 'Пчёлка',
        isChased: false,
        isMobileMode: false,
        activeEvent: null,
        nectarMultiplier: 1,
        dayTime: 0.12
    };

    G.RANKS = [
        { minCells: 0, name: 'Новичок пасеки' },
        { minCells: 10, name: 'Собиратель' },
        { minCells: 25, name: 'Мастер сот' },
        { minCells: 50, name: 'Хранитель луга' },
        { minCells: 90, name: 'Королева пасеки' },
        { minCells: 150, name: 'Повелитель мёда' },
        { minCells: 250, name: 'Легенда улья' }
    ];

    G.getRankName = function (totalCellsLifetime) {
        let rank = G.RANKS[0].name;
        for (const r of G.RANKS) {
            if (totalCellsLifetime >= r.minCells) rank = r.name;
        }
        return rank;
    };

    G.getTerrainHeight = function (x, z) {
        const dist = Math.hypot(x, z);
        const centerFlat = Math.min(1, Math.max(0, (dist - 7) / 14));
        const meadow = (
            Math.sin(x * 0.055) * Math.cos(z * 0.055) * 2.4 +
            Math.sin(x * 0.12 + z * 0.08) * 0.75 +
            Math.cos(dist * 0.07) * 0.8
        ) * centerFlat;

        if (dist <= 70) return meadow;

        const outerFactor = Math.min(1, (dist - 70) / 130);
        const ridge = (
            Math.sin(x * 0.018 + 0.7) * Math.cos(z * 0.018 - 0.4) * 18 +
            Math.sin(x * 0.036 - z * 0.029) * 9 +
            Math.cos(dist * 0.025) * 6 +
            14
        ) * (outerFactor * outerFactor);

        return meadow + ridge;
    };

    G.angleDiff = function (target, current) {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return diff;
    };
})(window.BeeGame);
