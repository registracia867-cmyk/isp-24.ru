window.BeeGame = window.BeeGame || {};

(function (G) {
    G.CONFIG = {
        MAX_RADIUS: 64,
        HIVE_SAFE_RADIUS: 10.0,
        HIVE_POS: new THREE.Vector3(0, 3.4, 0),
        HIVE_DEPOSIT_POS: new THREE.Vector3(0, 3.5, 3.2),
        HIVE_ENTRANCE_POS: new THREE.Vector3(0, 2.2, 3.6),
        HIVE_DEPOSIT_RADIUS: 6.2,
        HIVE_MAX_HP: 600,
        CELL_NECTAR_COST: 45,
        TOTAL_CELLS: 19,
        HORNET_DETECT_RADIUS: 17.0,
        HORNET_LOSE_RADIUS: 29.0,
        HORNET_STING_RADIUS: 1.7,
        INTERIOR_ORIGIN: new THREE.Vector3(350, 20, 350),
        SOLO_SAVE_KEY: 'bee3d_solo_save_v6'
    };

    // Динамическая стоимость заполнения 1 соты: растёт с уровнем улья и количеством игроков
    G.getCellNectarCost = function (level, hiveUpgradeLevel, onlineCount) {
        const lvl = Math.max(1, level || 1);
        const hLvl = Math.max(1, hiveUpgradeLevel || 1);
        const online = Math.max(1, onlineCount || 1);
        return Math.round(
            G.CONFIG.CELL_NECTAR_COST *
            Math.pow(1.28, lvl - 1) *
            (1 + (hLvl - 1) * 0.45) *
            (1 + (online - 1) * 0.35)
        );
    };

    // Линейка боссов от самого слабого к финальному (Гигантский Пчеловод)
    G.BOSS_LEVELS = [
        {
            unlockLevel: 2,
            type: 'spider',
            icon: '🕷️',
            name: 'Гигантский Паук-Крестовик',
            shortName: 'Паук',
            baseHp: 1100,
            speed: 7.4,
            hiveDmg: 26,
            reward: 220,
            spawnDist: 42,
            tip: 'Стреляет веером липкой паутины! Бей жалом вблизи и заряжай ульту [R]!'
        },
        {
            unlockLevel: 3,
            type: 'hornet_king',
            icon: '👑',
            name: 'Король Шершней',
            shortName: 'Король Шершней',
            baseHp: 1650,
            speed: 9.8,
            hiveDmg: 32,
            reward: 340,
            spawnDist: 46,
            tip: 'Все шершни на карте бросаются ломать улей! Убивай шершней жалом и бей Короля!'
        },
        {
            unlockLevel: 4,
            type: 'rhino_beetle',
            icon: '🪲',
            name: 'Бронированный Жук-Носорог',
            shortName: 'Жук-Носорог',
            baseHp: 2300,
            speed: 7.2,
            hiveDmg: 42,
            reward: 480,
            spawnDist: 48,
            tip: 'Таранит улей и пускает огненные ударные волны по земле — взлетай выше!'
        },
        {
            unlockLevel: 5,
            type: 'swamp_toad',
            icon: '🐸',
            name: 'Гигантская Болотная Жаба',
            shortName: 'Жаба',
            baseHp: 3100,
            speed: 8.5,
            hiveDmg: 50,
            reward: 650,
            spawnDist: 50,
            tip: 'Прыгает, бьёт кислотой и длинным языком! Используй ульту [R]!'
        },
        {
            unlockLevel: 6,
            type: 'beekeeper',
            icon: '👨‍🌾',
            name: 'ГИГАНТСКИЙ ПЧЕЛОВОД',
            shortName: 'Пчеловод',
            baseHp: 4600,
            speed: 6.2,
            hiveDmg: 68,
            reward: 1100,
            spawnDist: 108,
            tip: 'ФИНАЛЬНЫЙ БОСС! Идёт из-за горизонта, ломает деревья и травит дымарём!'
        }
    ];

    G.getBossSpecForLevel = function (level, onlineCount) {
        const eff = Math.max(2, level || 2);
        const online = Math.max(1, onlineCount || 1);
        const idx = (eff - 2) % G.BOSS_LEVELS.length;
        const tier = Math.floor((eff - 2) / G.BOSS_LEVELS.length) + 1;
        const base = G.BOSS_LEVELS[idx];
        const tierSuffix = tier > 1 ? ` (Ранг ${tier})` : '';
        const onlineMult = 1 + (online - 1) * 0.55;
        return {
            ...base,
            level: eff,
            tier,
            displayName: base.name + tierSuffix,
            maxHp: Math.round(base.baseHp * Math.pow(1.55, tier - 1) * onlineMult),
            speed: base.speed + (tier - 1) * 0.7,
            hiveDmg: Math.round(base.hiveDmg * Math.pow(1.25, tier - 1)),
            reward: Math.round(base.reward * Math.pow(1.4, tier - 1))
        };
    };

    // Скины пчелы (включая легендарные с пассивными свойствами)
    G.SKINS = [
        {
            id: 'classic',
            name: 'Классическая',
            icon: '🐝',
            rarity: 'Обычный',
            legendary: false,
            cost: 0,
            color: '#FBBF24',
            wingColor: 0xE0F7FA,
            desc: 'Классическая полосатая труженица луга.'
        },
        {
            id: 'ice',
            name: 'Ледяная пчела',
            icon: '❄️',
            rarity: 'Редкий',
            legendary: false,
            cost: 160,
            color: '#38BDF8',
            wingColor: 0xBAE6FD,
            desc: 'Морозный кристальный окрас.'
        },
        {
            id: 'neon',
            name: 'Неоновая пчела',
            icon: '💜',
            rarity: 'Редкий',
            legendary: false,
            cost: 300,
            color: '#C084FC',
            wingColor: 0xF0ABFC,
            desc: 'Яркое неоновое свечение в полёте.'
        },
        {
            id: 'fire',
            name: 'Огненная пчела',
            icon: '🔥',
            rarity: 'ЛЕГЕНДАРНЫЙ',
            legendary: true,
            cost: 700,
            color: '#F97316',
            wingColor: 0xFDE047,
            emissive: 0xEA580C,
            desc: '🔥 Свойство: жало поджигает врагов (+35% огненного урона) и оставляет огненный след.'
        },
        {
            id: 'cyber',
            name: 'Кибер-пчела',
            icon: '🤖',
            rarity: 'ЛЕГЕНДАРНЫЙ',
            legendary: true,
            cost: 950,
            color: '#2DD4BF',
            wingColor: 0x5EEAD4,
            emissive: 0x0D9488,
            desc: '🤖 Свойство: ульта заряжается в 1.6x быстрее, +20% скорости полёта.'
        },
        {
            id: 'royal',
            name: 'Королевская Золотая',
            icon: '👑',
            rarity: 'ЛЕГЕНДАРНЫЙ',
            legendary: true,
            cost: 1400,
            color: '#FDE047',
            wingColor: 0xFEF08A,
            emissive: 0xCA8A04,
            hasCrown: true,
            desc: '👑 Свойство: +35% к сбору нектара, +25% урона рядом с ульем и регенерация улья.'
        }
    ];

    G.getSkinById = function (id) {
        return G.SKINS.find(s => s.id === id) || G.SKINS[0];
    };

    // Уровни апгрейда самого Улья (растёт размер, прочность и функциональность)
    G.HIVE_UPGRADES = [
        { level: 1, name: 'Деревянный улей', cost: 0, hp: 600, scale: 1.0, desc: 'Базовый улей пасеки.' },
        { level: 2, name: 'Укреплённый улей', cost: 220, hp: 1050, scale: 1.15, desc: '+450 прочности, золотые опоры, соты дают +20% мёда.' },
        { level: 3, name: 'Пасека-крепость', cost: 520, hp: 1700, scale: 1.32, desc: '+650 прочности, королевская арка, соты дают +45% мёда.' },
        { level: 4, name: 'Золотая Цитадель', cost: 1100, hp: 2600, scale: 1.48, desc: '+900 прочности, сияющий купол, соты дают +75% мёда.' },
        { level: 5, name: 'Дворец Королевы', cost: 2200, hp: 3800, scale: 1.65, desc: 'Макс. размер и прочность, соты дают +120% мёда!' }
    ];

    // Обустройство ВНУТРИ улья (рядом с Королевой пчёл)
    G.INTERIOR_ITEMS = [
        {
            id: 'nectar_vat',
            icon: '🍯',
            name: 'Медовый чан',
            cost: 180,
            desc: '+25% к награде мёда за заполнение сот.'
        },
        {
            id: 'royal_altar',
            icon: '⚡',
            name: 'Алтарь Королевы',
            cost: 280,
            desc: '+25% урона жалом и быстрее заряд ульты.'
        },
        {
            id: 'wax_forge',
            icon: '🛡️',
            name: 'Восковая кузня',
            cost: 360,
            desc: '+400 прочности улья и авто-починка между волнами.'
        },
        {
            id: 'nursery',
            icon: '🐝',
            name: 'Королевские ясли',
            cost: 480,
            desc: 'Добавляет +3 бесплатных боевых пчёл-защитниц.'
        }
    ];

    // Внешние постройки СНАРУЖИ вокруг улья
    G.OUTDOOR_STRUCTURES = [
        {
            id: 'turret',
            icon: '🗼',
            name: 'Медовая турель',
            baseCost: 200,
            costMult: 1.65,
            maxLevel: 4,
            desc: 'Автоматически стреляет по шершням и боссам вокруг улья.'
        },
        {
            id: 'sticky_trap',
            icon: '🟡',
            name: 'Липкая ловушка',
            baseCost: 150,
            costMult: 1.55,
            maxLevel: 4,
            desc: 'Медовые лужи вокруг улья замедляют боссов и шершней на 40%.'
        },
        {
            id: 'palisade',
            icon: '🪵',
            name: 'Укреплённый частокол',
            baseCost: 320,
            costMult: 2.0,
            maxLevel: 2,
            desc: 'Защитное кольцо вокруг улья: снижает урон по улью на 20% за ур.'
        },
        {
            id: 'greenhouse',
            icon: '🏡',
            name: 'Цветочная теплица',
            baseCost: 260,
            costMult: 1.8,
            maxLevel: 2,
            desc: 'Выращивает золотые цветы рядом с ульем с ускоренным ростом.'
        }
    ];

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
        isInsideHive: false,
        gameOver: false,
        hiveDestroyed: false,
        queenDead: false,
        hiveHp: 600,
        hiveMaxHp: 600,
        hiveUpgradeLevel: 1,
        queenBlessingTimer: 0,
        activeEvent: null,
        nectarMultiplier: 1,
        dayTime: 0.12
    };

    G.getTerrainHeight = function (x, z) {
        const dist = Math.hypot(x, z);
        const centerFlat = Math.min(1, Math.max(0, (dist - 8) / 14));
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
