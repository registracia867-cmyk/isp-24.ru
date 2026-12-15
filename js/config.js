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

    G.state = {
        started: false,
        multiplayer: false,
        roomCode: 'ISP24',
        nickname: 'Пчёлка',
        isChased: false,
        activeEvent: null, // { type, title, icon, timeLeft }
        nectarMultiplier: 1,
        dayTime: 0.12 // 0..1 цикл суток (0.12 = золотой час)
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

    // Бесшовная функция рельефа (и для луга, и для дальних холмов до горизонта)
    G.getTerrainHeight = function (x, z) {
        const dist = Math.hypot(x, z);
        const centerFlat = Math.min(1, Math.max(0, (dist - 7) / 14));
        const meadow = (
            Math.sin(x * 0.055) * Math.cos(z * 0.055) * 2.4 +
            Math.sin(x * 0.12 + z * 0.08) * 0.75 +
            Math.cos(dist * 0.07) * 0.8
        ) * centerFlat;

        // За пределами игрового луга (dist > 70) плавно вырастают дальние холмы и горы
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
