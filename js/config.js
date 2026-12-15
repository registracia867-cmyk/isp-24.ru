window.BeeGame = window.BeeGame || {};

(function (G) {
    G.CONFIG = {
        MAX_RADIUS: 56,
        HIVE_SAFE_RADIUS: 9.5,
        HIVE_DEPOSIT_POS: new THREE.Vector3(0, 3.5, 2.8),
        HIVE_DEPOSIT_RADIUS: 5.6,
        CELL_NECTAR_COST: 35,
        TOTAL_CELLS: 19,
        HORNET_DETECT_RADIUS: 16.5,
        HORNET_LOSE_RADIUS: 27.5,
        HORNET_STING_RADIUS: 1.55
    };

    G.state = {
        started: false,
        multiplayer: false,
        roomCode: 'MEADOW',
        nickname: 'Пчёлка',
        isChased: false
    };

    // Общая функция рельефа луга (используется и миром, и физикой)
    G.getTerrainHeight = function (x, z) {
        const distFromCenter = Math.hypot(x, z);
        const centerFlat = Math.min(1, Math.max(0, (distFromCenter - 7) / 14));
        return (
            Math.sin(x * 0.055) * Math.cos(z * 0.055) * 2.4 +
            Math.sin(x * 0.12 + z * 0.08) * 0.75 +
            Math.cos(distFromCenter * 0.07) * 0.8
        ) * centerFlat;
    };

    // Нормализация разницы углов в диапазон [-PI, PI]
    G.angleDiff = function (target, current) {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return diff;
    };
})(window.BeeGame);
