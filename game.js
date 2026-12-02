(function () {
  'use strict';

  const STORAGE_KEYS = {
    USERS: 'zhgmk_do_users_v1',
    SESSION: 'zhgmk_do_session_v1',
    THEME: 'zhgmk_do_theme_v1'
  };

  // 24x24 Арена в стиле DOOM (UAC / Адский технокомплекс ЖГМК)
  // 1 = Сталь UAC с заклёпками, 2 = Адский красный кирпич, 3 = Токсичные трубы, 4 = Рунический обелиск, 5 = Лавовый реактор
  /* ============================================================================
     3 ЛОКАЦИИ. Каждая — своя карта 24×24, свой набор демонов, свой порог перехода.
     ============================================================================ */

  const UAC_MAP = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,0,0,4,0,0,0,0,0,0,3,3,3,3,0,0,0,0,0,4,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0,1],
    [1,1,0,0,0,2,0,0,0,0,0,5,5,0,0,0,0,0,2,0,0,0,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,4,0,0,0,0,0,0,4,0,0,0,0,0,0,0,1],
    [1,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,1],
    [1,0,0,3,0,0,0,0,0,0,2,0,0,2,0,0,0,0,0,0,3,0,0,1],
    [1,0,0,0,0,0,5,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,1],
    [1,0,0,0,0,0,5,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,1],
    [1,0,0,3,0,0,0,0,0,0,2,0,0,2,0,0,0,0,0,0,3,0,0,1],
    [1,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,1],
    [1,0,0,0,0,0,0,0,4,0,0,0,0,0,0,4,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,0,0,0,2,0,0,0,0,0,5,5,0,0,0,0,0,2,0,0,0,1,1],
    [1,0,0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,4,0,0,0,0,0,0,3,3,3,3,0,0,0,0,0,4,0,0,0,1],
    [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ];

  // Исправлена размерность карты Ада: ровно 24x24 (было 23 строки)
  const HELL_MAP = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,1],
    [1,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,3,3,3,0,0,0,0,3,3,3,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,5,5,3,0,0,0,0,3,5,5,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,5,5,3,0,0,0,0,3,5,5,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,3,3,3,0,0,0,0,3,3,3,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,3,3,3,0,0,0,0,3,3,3,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,5,5,3,0,0,0,0,3,5,5,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,5,5,3,0,0,0,0,3,5,5,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,3,3,3,3,0,0,0,0,3,3,3,3,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,1],
    [1,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ];

  const THRONE_MAP = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,1],
    [1,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,1],
    [1,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ];

  const MAP_H = 24;
  const MAP_W = 24;

  // Единый проверенный список точек спавна (свободны на ВСЕХ 3 картах с запасом радиуса >= 0.45;
  // старые (2.5, 2.5) и (21.5, 2.5) попадали внутрь лавовых колонн [2][2] и [2][21] на THRONE_MAP!)
  const BASE_SPAWN_POINTS = [
    { x: 1.5,  y: 1.5,  angle: 0.785 },
    { x: 22.5, y: 1.5,  angle: 2.356 },
    { x: 1.5,  y: 22.5, angle: -0.785 },
    { x: 22.5, y: 22.5, angle: -2.356 },
    { x: 12.0, y: 1.8,  angle: Math.PI / 2 },
    { x: 12.0, y: 22.2, angle: -Math.PI / 2 },
    { x: 1.8,  y: 12.0, angle: 0 },
    { x: 22.2, y: 12.0, angle: Math.PI },
    { x: 5.5,  y: 1.8,  angle: Math.PI / 2 },
    { x: 18.5, y: 1.8,  angle: Math.PI / 2 },
    { x: 5.5,  y: 22.2, angle: -Math.PI / 2 },
    { x: 18.5, y: 22.2, angle: -Math.PI / 2 }
  ];

  const SPAWN_POINTS = BASE_SPAWN_POINTS;

  /* Пикапы и бочки — проверены на отсутствие пересечений со стенами на всех 3 картах. */
  const BASE_PICKUPS = [
    { id: 'pk_hp1',  type: 'medkit',  x: 12.0, y: 12.0, label: '+35 HP',    color: '#22c55e' },
    { id: 'pk_hp2',  type: 'medkit',  x: 4.5,  y: 12.0, label: '+35 HP',    color: '#22c55e' },
    { id: 'pk_hp3',  type: 'medkit',  x: 19.5, y: 12.0, label: '+35 HP',    color: '#22c55e' },
    { id: 'pk_arm1', type: 'armor',   x: 12.0, y: 4.5,  label: '+50 БРОНЯ', color: '#3b82f6' },
    { id: 'pk_arm2', type: 'armor',   x: 12.0, y: 19.5, label: '+50 БРОНЯ', color: '#3b82f6' },
    { id: 'pk_cr1',  type: 'credits', x: 8.5,  y: 4.5,  label: '+65 КР',    color: '#facc15' },
    { id: 'pk_cr2',  type: 'credits', x: 15.5, y: 19.5, label: '+65 КР',    color: '#facc15' },
    { id: 'pk_cr3',  type: 'credits', x: 8.5,  y: 19.5, label: '+65 КР',    color: '#facc15' },
    { id: 'pk_cr4',  type: 'credits', x: 15.5, y: 4.5,  label: '+65 КР',    color: '#facc15' }
  ];

  // Обновлённые координаты взрывающихся бочек (ранее попадали в реакторы [8][6], [15][17] на HELL_MAP)
  const BASE_BARRELS = [
    { id: 'br_1', x: 4.5,  y: 7.5  },
    { id: 'br_2', x: 19.5, y: 7.5  },
    { id: 'br_3', x: 4.5,  y: 16.5 },
    { id: 'br_4', x: 19.5, y: 16.5 },
    { id: 'br_5', x: 11.5, y: 12.5 },
    { id: 'br_6', x: 12.5, y: 12.5 }
  ];

  /* Локации. У каждой локации — своя проверенная точка спавна игрока. */
  const LEVELS = [
    {
      id: 'uac',
      name: 'Технокомплекс UAC',
      shortName: 'UAC',
      subtitle: 'Периметр Б',
      killTarget: 5,
      isFinal: false,
      map: UAC_MAP,
      spawnPoint: { x: 1.5, y: 1.5, angle: 0.785 },
      botCount: 4,
      botArchetypes: ['imp', 'imp', 'cacodemon', 'imp']
    },
    {
      id: 'hell',
      name: 'Адский котлован',
      shortName: 'АД',
      subtitle: 'Круги Ада',
      killTarget: 8,
      isFinal: false,
      map: HELL_MAP,
      spawnPoint: { x: 12.0, y: 1.8, angle: Math.PI / 2 },
      botCount: 8,
      botArchetypes: ['imp', 'cacodemon', 'imp', 'cacodemon', 'baron', 'imp', 'cacodemon', 'imp']
    },
    {
      id: 'throne',
      name: 'Тронный зал Барона',
      shortName: 'ФИНАЛ',
      subtitle: 'Финальная арена',
      killTarget: 0,
      isFinal: true,
      map: THRONE_MAP,
      spawnPoint: { x: 12.0, y: 22.2, angle: -Math.PI / 2 },
      botCount: 4,
      botArchetypes: ['baron', 'cacodemon', 'cacodemon', 'baron']
    }
  ];

  const VICTORY_PRICE = 10000;
  const LEVEL_TRANSITION_DELAY_MS = 2800;

  // 4 вида оружия: только Пистолет UAC-9 доступен сразу, остальные покупаются в магазине!
  const WEAPONS = [
    {
      id: 'pistol',
      name: 'Пистолет UAC-9',
      shortName: 'UAC-9',
      price: 0,
      shopDesc: 'Табельный полуавтоматический пистолет с бесконечным запасом 9-мм патронов.',
      damage: 26,
      fireRate: 240,
      auto: false,
      spread: 0.015,
      adsSpread: 0.004,
      zoomFov: 0.72,
      zoomLabel: '1.4x',
      pellets: 1,
      range: 24,
      magSize: 15,
      reloadTime: 950,
      infiniteAmmo: true,
      tracerColor: '#fde047',
      tracerGlow: 'rgba(250, 204, 21, 0.55)',
      tracerWidth: 2.4,
      isPlasma: false,
      recoilKick: 15
    },
    {
      id: 'shotgun',
      name: 'Супер-Дробовик',
      shortName: 'SSG-12',
      price: 150,
      shopDesc: 'Двуствольный обрез 12 калибра. Выпускает 9 картечин с сокрушительным уроном вблизи.',
      damage: 18,
      fireRate: 780,
      auto: false,
      spread: 0.092,
      adsSpread: 0.044,
      zoomFov: 0.78,
      zoomLabel: '1.3x',
      pellets: 9,
      range: 15,
      magSize: 2,
      reloadTime: 1150,
      infiniteAmmo: false,
      defaultReserve: 36,
      tracerColor: '#fb923c',
      tracerGlow: 'rgba(249, 115, 22, 0.5)',
      tracerWidth: 2.1,
      isPlasma: false,
      recoilKick: 30
    },
    {
      id: 'chaingun',
      name: 'Пулемёт «Вулкан»',
      shortName: 'ВУЛКАН',
      price: 320,
      shopDesc: '4-ствольный роторный миниган с ленточным питанием для плотного подавляющего огня.',
      damage: 16,
      fireRate: 95,
      auto: true,
      spread: 0.035,
      adsSpread: 0.013,
      zoomFov: 0.67,
      zoomLabel: '1.5x',
      pellets: 1,
      range: 25,
      magSize: 60,
      reloadTime: 1500,
      infiniteAmmo: false,
      defaultReserve: 180,
      tracerColor: '#facc15',
      tracerGlow: 'rgba(234, 179, 8, 0.6)',
      tracerWidth: 2.8,
      isPlasma: false,
      recoilKick: 10
    },
    {
      id: 'plasma',
      name: 'Плазмаган UAC',
      shortName: 'ПЛАЗМА',
      price: 500,
      shopDesc: 'Тяжёлый импульсный излучатель с размеренным темпом стрельбы и высоким уроном плазмы.',
      damage: 44,
      fireRate: 340,
      auto: true,
      spread: 0.018,
      adsSpread: 0.005,
      zoomFov: 0.58,
      zoomLabel: '1.7x',
      pellets: 1,
      range: 28,
      magSize: 30,
      reloadTime: 1350,
      infiniteAmmo: false,
      defaultReserve: 90,
      tracerColor: '#38bdf8',
      tracerGlow: 'rgba(56, 189, 248, 0.78)',
      tracerWidth: 4.5,
      isPlasma: true,
      recoilKick: 14
    }
  ];

  // Расходники в магазине UAC
  const SHOP_SUPPLIES = [
    {
      id: 'ammo_pack',
      name: 'Боекомплект UAC',
      price: 80,
      desc: 'Пополняет дробь (+20), патроны «Вулкана» (+90) и плазму (+45).'
    },
    {
      id: 'med_pack',
      name: 'Боевой медпакет',
      price: 60,
      desc: 'Мгновенно восстанавливает +50 единиц здоровья (до 100%).'
    },
    {
      id: 'armor_vest',
      name: 'Преторианская броня',
      price: 90,
      desc: 'Усиливает бронежилет морпеха на +60 единиц (до 150%).'
    }
  ];

  // Типы демонов DOOM с наградой в кредитах за уничтожение
  const DEMON_ARCHETYPES = [
    {
      type: 'imp',
      name: 'Бес (Imp)',
      group: 'АД • I',
      maxHp: 95,
      speed: 2.55,
      damage: 15,
      fireCooldown: 1.45,
      reward: 75,
      colorBody: '#8a3314',
      colorAccent: '#fb923c',
      scale: 0.96
    },
    {
      type: 'cacodemon',
      name: 'Какодемон',
      group: 'АД • II',
      maxHp: 135,
      speed: 2.25,
      damage: 20,
      fireCooldown: 1.75,
      reward: 115,
      colorBody: '#dc2626',
      colorAccent: '#38bdf8',
      scale: 1.08
    },
    {
      type: 'baron',
      name: 'Барон Ада',
      group: 'БОСС',
      maxHp: 190,
      speed: 2.05,
      damage: 26,
      fireCooldown: 1.9,
      reward: 165,
      colorBody: '#991b1b',
      colorAccent: '#4ade80',
      scale: 1.18
    }
  ];

  /* ========================================================================
     0. ГЕНЕРАТОР ВЫСОКОПОЛИГОНАЛЬНЫХ / ДЕТАЛИЗИРОВАННЫХ ТЕКСТУР (128x128)
     ======================================================================== */
  class DoomTextureAtlas {
    constructor() {
      this.size = 128;
      this.textures = {};
      this.buildAll();
    }

    createCanvas() {
      const c = document.createElement('canvas');
      c.width = this.size;
      c.height = this.size;
      return c;
    }

    buildAll() {
      this.textures[1] = this.buildUacSteelTexture();
      this.textures[2] = this.buildHellBrickTexture();
      this.textures[3] = this.buildToxicPipeTexture();
      this.textures[4] = this.buildObsidianRuneTexture();
      this.textures[5] = this.buildLavaCoreTexture();
    }

    // 1: Бронеплиты UAC со скошенными фасками, заклёпками, вентиляцией и жёлто-чёрной полосой
    buildUacSteelTexture() {
      const c = this.createCanvas();
      const ctx = c.getContext('2d');
      const S = this.size;

      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, S, S);

      const panels = [
        [2, 2, 60, 52],
        [66, 2, 60, 52],
        [2, 58, 124, 48]
      ];
      panels.forEach(([px, py, pw, ph]) => {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px, py, pw, 3);
        ctx.fillRect(px, py, 3, ph);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px, py + ph - 3, pw, 3);
        ctx.fillRect(px + pw - 3, py, 3, ph);

        ctx.fillStyle = '#cbd5e1';
        [
          [px + 6, py + 6],
          [px + pw - 8, py + 6],
          [px + 6, py + ph - 8],
          [px + pw - 8, py + ph - 8]
        ].forEach(([rx, ry]) => {
          ctx.fillRect(rx, ry, 3, 3);
        });
      });

      ctx.fillStyle = '#0f172a';
      for (let y = 68; y <= 96; y += 7) {
        ctx.fillRect(16, y, 42, 4);
        ctx.fillRect(70, y, 42, 4);
      }

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 110, S, 18);
      ctx.fillStyle = '#111827';
      for (let x = -16; x < S + 16; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 128);
        ctx.lineTo(x + 8, 128);
        ctx.lineTo(x + 18, 110);
        ctx.lineTo(x + 10, 110);
        ctx.closePath();
        ctx.fill();
      }
      return c;
    }

    // 2: Адский красный кирпич со сколами, раствором и тёмным цоколем
    buildHellBrickTexture() {
      const c = this.createCanvas();
      const ctx = c.getContext('2d');
      const S = this.size;

      ctx.fillStyle = '#290a0a';
      ctx.fillRect(0, 0, S, S);

      const rows = 8;
      const rowH = S / rows;
      const cols = 4;
      const colW = S / cols;

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW / 2);
        for (let col = -1; col <= cols; col++) {
          const bx = col * colW + offset + 2;
          const by = r * rowH + 2;
          const bw = colW - 4;
          const bh = rowH - 4;

          const shade = ((r * 7 + col * 13) % 5) * 6;
          ctx.fillStyle = `rgb(${138 + shade}, ${26 + Math.floor(shade * 0.4)}, ${26 + Math.floor(shade * 0.4)})`;
          ctx.fillRect(bx, by, bw, bh);

          ctx.fillStyle = 'rgba(254, 202, 202, 0.22)';
          ctx.fillRect(bx, by, bw, 2);
          ctx.fillRect(bx, by, 2, bh);

          ctx.fillStyle = 'rgba(15, 4, 4, 0.45)';
          ctx.fillRect(bx, by + bh - 2, bw, 2);
          ctx.fillRect(bx + bw - 2, by, 2, bh);
        }
      }
      return c;
    }

    // 3: Токсичные трубы и резервуары с радиоактивной слизью
    buildToxicPipeTexture() {
      const c = this.createCanvas();
      const ctx = c.getContext('2d');
      const S = this.size;

      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 0, S, S);

      [8, 92].forEach((px) => {
        const grad = ctx.createLinearGradient(px, 0, px + 28, 0);
        grad.addColorStop(0, '#111827');
        grad.addColorStop(0.45, '#4b5563');
        grad.addColorStop(1, '#111827');
        ctx.fillStyle = grad;
        ctx.fillRect(px, 0, 28, S);

        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(px - 2, 24, 32, 6);
        ctx.fillRect(px - 2, 96, 32, 6);
      });

      ctx.fillStyle = '#052e16';
      ctx.fillRect(44, 12, 40, 104);
      const slimeGrad = ctx.createLinearGradient(46, 0, 82, 0);
      slimeGrad.addColorStop(0, '#15803d');
      slimeGrad.addColorStop(0.5, '#4ade80');
      slimeGrad.addColorStop(1, '#15803d');
      ctx.fillStyle = slimeGrad;
      ctx.fillRect(48, 16, 32, 96);

      ctx.fillStyle = '#1f2937';
      for (let y = 28; y < 110; y += 18) {
        ctx.fillRect(44, y, 40, 4);
      }
      return c;
    }

    // 4: Обсидиановый обелиск с багровой руной
    buildObsidianRuneTexture() {
      const c = this.createCanvas();
      const ctx = c.getContext('2d');
      const S = this.size;

      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, S, S);

      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, S - 12, S - 12);
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, S - 28, S - 28);

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, 28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(S / 2, S / 2 - 28);
      ctx.lineTo(S / 2 + 24, S / 2 + 16);
      ctx.lineTo(S / 2 - 24, S / 2 + 16);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      return c;
    }

    // 5: Лавовый реактор с тёмной базальтовой сеткой и раскалённой магмой
    buildLavaCoreTexture() {
      const c = this.createCanvas();
      const ctx = c.getContext('2d');
      const S = this.size;

      const grad = ctx.createLinearGradient(0, 0, 0, S);
      grad.addColorStop(0, '#9a3412');
      grad.addColorStop(0.5, '#f97316');
      grad.addColorStop(1, '#dc2626');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, S, S);

      ctx.fillStyle = '#fde047';
      ctx.fillRect(20, 0, 12, S);
      ctx.fillRect(58, 0, 16, S);
      ctx.fillRect(96, 0, 10, S);

      ctx.fillStyle = '#1c1917';
      for (let y = 0; y < S; y += 22) {
        ctx.fillRect(0, y, S, 7);
      }
      ctx.fillRect(0, 0, 10, S);
      ctx.fillRect(S - 10, 0, 10, S);
      return c;
    }
  }
  /* ========================================================================
     1. DOOM AUDIO ENGINE (Синтезатор звуков оружия, демонов и E1M1-риффа)
     ======================================================================== */
  class DoomAudio {
    constructor() {
      this.ctx = null;
      this.soundEnabled = true;
      this.musicEnabled = true;
      this.musicTimer = null;
      this.riffStep = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    startMusic() {
      if (!this.musicEnabled) return;
      this.ensureContext();
      if (this.musicTimer) return;

      const riffNotes = [
        82.41, 82.41, 164.81, 82.41, 82.41, 146.83, 82.41, 82.41,
        130.81, 82.41, 82.41, 123.47, 82.41, 82.41, 130.81, 138.59,
        82.41, 82.41, 164.81, 82.41, 82.41, 146.83, 82.41, 82.41,
        130.81, 82.41, 82.41, 123.47, 110.00, 110.00, 98.00, 98.00
      ];

      this.musicTimer = window.setInterval(() => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
        const freq = riffNotes[this.riffStep % riffNotes.length];
        this.playBassRiffNote(freq, this.riffStep % 4 === 0);
        this.riffStep++;
      }, 145);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playBassRiffNote(freq, accent) {
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(accent ? 680 : 420, now);
        filter.frequency.exponentialRampToValueAtTime(160, now + 0.13);

        gain.gain.setValueAtTime(accent ? 0.065 : 0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.14);
      } catch (_) {}
    }

    playShoot(weaponId) {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      if (weaponId === 'plasma') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(840, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
        return;
      }

      const isShotgun = weaponId === 'shotgun';
      const isChaingun = weaponId === 'chaingun';
      const duration = isShotgun ? 0.34 : isChaingun ? 0.09 : 0.14;

      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isShotgun ? 950 : isChaingun ? 1650 : 2100, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(isShotgun ? 0.34 : isChaingun ? 0.17 : 0.21, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);

      const punch = this.ctx.createOscillator();
      const punchGain = this.ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(isShotgun ? 130 : 170, now);
      punch.frequency.exponentialRampToValueAtTime(36, now + duration * 0.8);
      punchGain.gain.setValueAtTime(isShotgun ? 0.26 : 0.14, now);
      punchGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.85);
      punch.connect(punchGain);
      punchGain.connect(this.ctx.destination);
      punch.start(now);
      punch.stop(now + duration * 0.9);
    }

    playBuy() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [587.33, 880].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.14, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.16);
      });
    }

    playLocked() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.setValueAtTime(125, now + 0.06);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playExplosion() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const duration = 0.55;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      filter.frequency.exponentialRampToValueAtTime(55, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    }

    playAdsToggle(zoomingIn) {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(zoomingIn ? 420 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(zoomingIn ? 680 : 360, now + 0.055);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    playHit() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.06);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    playKill() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [330, 440, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.11, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.19);
      });
    }

    playReload() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [260, 460].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.08, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.09);
      });
    }

    playPickup() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [523.25, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.12, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.15);
      });
    }

    playDamage() {
      if (!this.soundEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  }

  /* ========================================================================
     2. СЕТЕВОЙ МЕНЕДЖЕР (WebSocket MQTT + BroadcastChannel)
     ======================================================================== */
  class NetworkManager {
    constructor(game) {
      this.game = game;
      this.room = 'doom-zhgmk-main';
      this.clientId = 'doom_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
      this.ws = null;
      this.bc = null;
      this.connected = false;
      this.reconnectTimer = null;
      this.heartbeatTimer = null;
      this.brokerIdx = 0;
      this.brokers = [
        'wss://broker.emqx.io:8084/mqtt',
        'wss://broker.hivemq.com:8884/mqtt'
      ];
    }

    get topic() {
      const safeRoom = (this.room || 'doom-zhgmk-main').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doom-zhgmk-main';
      return `zhgmk/doom/arena/v1/${safeRoom}`;
    }

    connect(roomName) {
      this.room = (roomName || 'doom-zhgmk-main').trim() || 'doom-zhgmk-main';
      this.disconnect();
      this.setupBroadcastChannel();
      this.connectMqtt();
    }

    disconnect() {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.ws) {
        try { this.ws.close(); } catch (_) {}
        this.ws = null;
      }
      if (this.bc) {
        try { this.bc.close(); } catch (_) {}
        this.bc = null;
      }
      this.connected = false;
    }

    setupBroadcastChannel() {
      if (typeof BroadcastChannel === 'undefined') return;
      try {
        this.bc = new BroadcastChannel(this.topic);
        this.bc.onmessage = (event) => {
          if (event && event.data) {
            this.handleIncoming(event.data);
          }
        };
      } catch (_) {}
    }

    encodeString(str) {
      const bytes = new TextEncoder().encode(str);
      const out = new Uint8Array(2 + bytes.length);
      out[0] = (bytes.length >> 8) & 0xff;
      out[1] = bytes.length & 0xff;
      out.set(bytes, 2);
      return out;
    }

    encodeRemainingLength(len) {
      const bytes = [];
      do {
        let digit = len % 128;
        len = Math.floor(len / 128);
        if (len > 0) digit |= 0x80;
        bytes.push(digit);
      } while (len > 0);
      return new Uint8Array(bytes);
    }

    concatBytes(arrays) {
      let total = 0;
      arrays.forEach((a) => { total += a.length; });
      const res = new Uint8Array(total);
      let offset = 0;
      arrays.forEach((a) => {
        res.set(a, offset);
        offset += a.length;
      });
      return res;
    }

    buildConnectPacket(clientId) {
      const proto = this.encodeString('MQTT');
      const flags = new Uint8Array([0x04, 0x02, 0x00, 0x3c]);
      const payload = this.encodeString(clientId);
      const varHeader = this.concatBytes([proto, flags, payload]);
      const remLen = this.encodeRemainingLength(varHeader.length);
      return this.concatBytes([new Uint8Array([0x10]), remLen, varHeader]);
    }

    buildSubscribePacket(packetId, topicName) {
      const idBytes = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
      const topicBytes = this.encodeString(topicName);
      const qos = new Uint8Array([0x00]);
      const body = this.concatBytes([idBytes, topicBytes, qos]);
      const remLen = this.encodeRemainingLength(body.length);
      return this.concatBytes([new Uint8Array([0x82]), remLen, body]);
    }

    buildPublishPacket(topicName, jsonStr) {
      const topicBytes = this.encodeString(topicName);
      const payloadBytes = new TextEncoder().encode(jsonStr);
      const body = this.concatBytes([topicBytes, payloadBytes]);
      const remLen = this.encodeRemainingLength(body.length);
      return this.concatBytes([new Uint8Array([0x30]), remLen, body]);
    }

    connectMqtt() {
      const url = this.brokers[this.brokerIdx % this.brokers.length];
      this.game.updateNetworkBadge('connecting', 'Подключение к сети...');

      try {
        const ws = new WebSocket(url, 'mqtt');
        ws.binaryType = 'arraybuffer';
        this.ws = ws;

        ws.onopen = () => {
          ws.send(this.buildConnectPacket(this.clientId));
        };

        ws.onmessage = (event) => {
          const buf = new Uint8Array(event.data);
          this.parseMqttFrames(buf);
        };

        ws.onerror = () => {};

        ws.onclose = () => {
          this.connected = false;
          if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
          }
          this.game.updateNetworkBadge('local', 'Локальная сеть + реконнект...');
          this.brokerIdx++;
          this.reconnectTimer = window.setTimeout(() => this.connectMqtt(), 3200);
        };
      } catch (_) {
        this.game.updateNetworkBadge('local', 'Локальная арена (вкладки)');
      }
    }

    parseMqttFrames(buf) {
      let offset = 0;
      while (offset < buf.length) {
        const header = buf[offset++];
        const packetType = header >> 4;
        let multiplier = 1;
        let remLen = 0;
        let digit = 0;
        do {
          if (offset >= buf.length) return;
          digit = buf[offset++];
          remLen += (digit & 127) * multiplier;
          multiplier *= 128;
        } while ((digit & 128) !== 0);

        const body = buf.slice(offset, offset + remLen);
        offset += remLen;

        if (packetType === 2) {
          this.connected = true;
          this.ws.send(this.buildSubscribePacket(1, this.topic));
          this.game.updateNetworkBadge('online', 'Онлайн • Сектор активен');
          this.game.broadcastJoin();
          this.heartbeatTimer = window.setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch (_) {}
            }
          }, 22000);
        } else if (packetType === 3) {
          if (body.length > 2) {
            const topicLen = (body[0] << 8) | body[1];
            const payloadBytes = body.slice(2 + topicLen);
            try {
              const text = new TextDecoder().decode(payloadBytes);
              const msg = JSON.parse(text);
              this.handleIncoming(msg);
            } catch (_) {}
          }
        }
      }
    }

    send(payload) {
      const packet = Object.assign({}, payload, {
        senderId: this.clientId,
        ts: Date.now()
      });
      const jsonStr = JSON.stringify(packet);

      if (this.bc) {
        try { this.bc.postMessage(packet); } catch (_) {}
      }

      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.connected) {
        try {
          this.ws.send(this.buildPublishPacket(this.topic, jsonStr));
        } catch (_) {}
      }
    }

    handleIncoming(msg) {
      if (!msg || msg.senderId === this.clientId) return;
      this.game.onNetworkMessage(msg);
    }
  }

  /* ========================================================================
     3. ГЛАВНЫЙ КЛАСС 3D-ШУТЕРА DOOM: АРЕНА ЖГМК
     ======================================================================== */
  class DoomArenaGame {
    constructor() {
      /* === ПРОГРЕСС ПО ЛОКАЦИЯМ === */
      this.currentLevel = 0;            // индекс в LEVELS
      this.killsInLevel = 0;            // убийств на текущей локации
      this.levelAdvancePending = false; // защита от двойного перехода
      this.levelTransitionTimer = null; // setTimeout id
      this.victoryPurchased = false;
      this.hasStartedMatch = false;
      this.customBotCount = null;
      this.tracers = [];
      this.projectiles = [];
      this.wallDecals = [];
      this.particles = [];
      this.killFeed = [];
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.width = this.canvas.width;
      this.height = this.canvas.height;
      this.hudHeight = 76;
      this.viewHeight = this.height - this.hudHeight;

      this.texAtlas = new DoomTextureAtlas();
      this.audio = new DoomAudio();
      this.net = new NetworkManager(this);

      this.isPlaying = false;
      this.shopOpen = false;
      this.pointerLocked = false;
      this.lastTime = performance.now();
      this.lastNetSync = 0;

      // Прицеливание на ПКМ (ADS)
      this.isAiming = false;
      this.adsProgress = 0;

      // Игрок (Морпех DOOM) + Экономика магазина
      this.player = {
        id: this.net.clientId,
        name: 'Вася.',
        group: 'Общак',
        x: 1.5,
        y: 1.5,
        angle: 0.785,
        hp: 100,
        maxHp: 100,
        armor: 50,
        maxArmor: 150,
        credits: 150,
        kills: 0,
        deaths: 0,
        weaponIdx: 0,
        reloading: false,
        reloadEnd: 0,
        lastShotTime: 0,
        bobPhase: 0,
        recoilOffset: 0,
        muzzleFlash: 0,
        barrelSpinAngle: 0,
        damageFlash: 0,
        healFlash: 0,
        hitMarkerTimer: 0,
        hudBannerText: '',
        hudBannerUntil: 0,
        faceLookDir: 0,
        faceLookTimer: 1.5,
        evilGrinTimer: 0,
        ouchTimer: 0,
        deadUntil: 0
      };

      // Только Пистолет UAC-9 доступен с начала игры!
      this.unlockedWeapons = [true, false, false, false];

      this.ammoState = WEAPONS.map((w) => ({
        clip: w.magSize,
        reserve: w.infiniteAmmo ? Infinity : w.defaultReserve
      }));

      this.remotePlayers = new Map();
      this.bots = [];
      this.pickups = BASE_PICKUPS.map((p) => Object.assign({}, p, { respawnAt: 0 }));
      this.barrels = BASE_BARRELS.map((b) => Object.assign({}, b, { hp: 35, respawnAt: 0 }));

      this.keys = {};
      this.mouseDown = false;
      this.showScoreboard = false;

      this.initProfileFromPortal();
      this.bindEvents();
      this.applyLevel(0, true);
      this.syncWeaponSlotsUI();
      this.renderShopUI();
      this.net.connect(document.getElementById('roomInput').value);

      this.addChatSystem('Добро пожаловать в DOOM: Арена ЖГМК! Нажмите [B] чтобы открыть магазин оружия UAC.');
      this.updateScoreboardUI();
      this.loop(performance.now());
    }

    /* =====================================================================
       ЛОКАЦИИ И БЕЗОПАСНЫЙ ПОИСК ТОЧЕК СПАВНА
       ===================================================================== */
    getCurrentLevel() {
      return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, this.currentLevel))];
    }

    getCurrentMap() {
      return this.getCurrentLevel().map;
    }

    isFinalLevel() {
      return Boolean(this.getCurrentLevel().isFinal);
    }

    getArchetypeById(typeId) {
      return DEMON_ARCHETYPES.find((a) => a.type === typeId) || DEMON_ARCHETYPES[0];
    }

    // Гарантирует, что точка спавна не пересекается со стенами и не находится вплотную к другим бойцам
    getSafeSpawnPoint(preferredPoint, avoidEntities = [], radius = 0.36) {
      const candidates = [];
      if (preferredPoint) candidates.push(preferredPoint);
      for (const sp of BASE_SPAWN_POINTS) {
        candidates.push(sp);
      }

      const valid = candidates.filter((sp) => this.canOccupy(sp.x, sp.y, radius));

      if (valid.length > 0) {
        if (avoidEntities.length === 0) {
          return { x: valid[0].x, y: valid[0].y, angle: valid[0].angle || 0 };
        }
        let best = valid[0];
        let bestMinDist = -1;
        for (const sp of valid) {
          let minDist = Infinity;
          for (const ent of avoidEntities) {
            if (!ent) continue;
            const d = Math.hypot(sp.x - ent.x, sp.y - ent.y);
            if (d < minDist) minDist = d;
          }
          if (minDist > bestMinDist) {
            bestMinDist = minDist;
            best = sp;
          }
        }
        return { x: best.x, y: best.y, angle: best.angle || 0 };
      }

      // Аварийный поиск любой свободной клетки на карте
      const map = this.getCurrentMap();
      for (let y = 1; y < map.length - 1; y++) {
        for (let x = 1; x < map[0].length - 1; x++) {
          if (this.canOccupy(x + 0.5, y + 0.5, radius)) {
            return { x: x + 0.5, y: y + 0.5, angle: 0 };
          }
        }
      }
      return { x: 1.5, y: 1.5, angle: 0 };
    }

    /* Ставит игру на локацию по индексу. initial=true — без баннера (старт из лобби). */
    applyLevel(index, initial) {
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.currentLevel = safeIdx;
      this.killsInLevel = 0;
      this.levelAdvancePending = false;
      if (this.levelTransitionTimer) {
        clearTimeout(this.levelTransitionTimer);
        this.levelTransitionTimer = null;
      }

      const level = this.getCurrentLevel();

      // Безопасный респавн игрока по точке входа локации
      const safePlayerSpawn = this.getSafeSpawnPoint(level.spawnPoint, [], 0.35);
      this.player.x = safePlayerSpawn.x;
      this.player.y = safePlayerSpawn.y;
      this.player.angle = safePlayerSpawn.angle;
      this.player.hp = this.player.maxHp;
      this.player.armor = Math.max(this.player.armor, 50);
      this.player.deadUntil = 0;
      this.player.reloading = false;

      // Сброс пикапов и бочек с фильтрацией по свободной проходимости текущей карты
      this.pickups = BASE_PICKUPS
        .filter((p) => this.canOccupy(p.x, p.y, 0.3))
        .map((p) => Object.assign({}, p, { respawnAt: 0 }));

      this.barrels = BASE_BARRELS
        .filter((b) => this.canOccupy(b.x, b.y, 0.34))
        .map((b) => Object.assign({}, b, { hp: 35, respawnAt: 0 }));

      // Спавн демонов по конфигу локации
      this.spawnLevelBots();

      // Сброс мелких эффектов
      this.tracers.length = 0;
      this.projectiles.length = 0;
      this.particles.length = 0;
      this.wallDecals.length = 0;
      this.killFeed.length = 0;

      this.updateLevelHUD();
      this.updateScoreboardUI();

      if (!initial) {
        this.showHudBanner(`ЛОКАЦИЯ ${safeIdx + 1}/${LEVELS.length}: ${level.name.toUpperCase()}`, 2400);
        this.addChatSystem(` Переход на локацию «${level.name}» (${level.subtitle}).`);
      }
    }

    spawnLevelBots() {
      const level = this.getCurrentLevel();
      const count = this.customBotCount !== null ? this.customBotCount : level.botCount;
      this.bots = [];
      const occupied = [{ x: this.player.x, y: this.player.y }];

      for (let i = 0; i < count; i++) {
        const archId = level.botArchetypes[i % level.botArchetypes.length];
        const arch = this.getArchetypeById(archId);
        const preferred = BASE_SPAWN_POINTS[(i + 1) % BASE_SPAWN_POINTS.length];
        const sp = this.getSafeSpawnPoint(preferred, occupied, 0.36);
        occupied.push({ x: sp.x, y: sp.y });

        this.bots.push({
          id: 'demon_' + i + '_L' + this.currentLevel,
          isBot: true,
          archetype: arch,
          name: `${arch.name} #${i + 1}`,
          group: arch.group,
          x: sp.x,
          y: sp.y,
          angle: sp.angle,
          hp: arch.maxHp,
          maxHp: arch.maxHp,
          kills: 0,
          deaths: 0,
          aiTimer: 0.4 + Math.random(),
          fireTimer: 0.9 + Math.random(),
          strafeDir: i % 2 === 0 ? 1 : -1,
          walkPhase: Math.random() * Math.PI * 2,
          deadUntil: 0,
          hurtFlash: 0
        });
      }
    }

    registerLevelKill() {
      this.killsInLevel++;
      this.updateLevelHUD();
      this.checkLevelProgress();
    }

    checkLevelProgress() {
      const level = this.getCurrentLevel();
      if (level.isFinal) return;
      if (this.levelAdvancePending) return;
      if (this.killsInLevel < level.killTarget) return;

      this.levelAdvancePending = true;
      const nextLevel = LEVELS[this.currentLevel + 1];
      const bannerText = nextLevel
        ? ` ПОРТАЛ ОТКРЫТ! Переход: ${nextLevel.name.toUpperCase()}`
        : ' ПОРТАЛ ОТКРЫТ!';
      this.showHudBanner(bannerText, LEVEL_TRANSITION_DELAY_MS);
      this.addChatSystem(` Портал активирован! Зачищено ${this.killsInLevel}/${level.killTarget}.`);
      this.audio.playBuy();

      this.levelTransitionTimer = setTimeout(() => {
        this.levelTransitionTimer = null;
        this.advanceToNextLevel();
      }, LEVEL_TRANSITION_DELAY_MS);
    }

    advanceToNextLevel() {
      if (this.currentLevel >= LEVELS.length - 1) return;
      this.applyLevel(this.currentLevel + 1, false);
    }

    updateLevelHUD() {
      const pill = document.getElementById('levelPill');
      const text = document.getElementById('levelPillText');
      if (!pill || !text) return;

      const level = this.getCurrentLevel();
      const total = LEVELS.length;
      const idx = this.currentLevel + 1;
      pill.classList.toggle('is-final', level.isFinal);

      if (level.isFinal) {
        text.textContent = `👑 ФИНАЛ ${idx}/${total} • ${level.shortName} • Победа: ${VICTORY_PRICE.toLocaleString('ru-RU')} КР`;
      } else {
        text.textContent = ` Локация ${idx}/${total} • ${level.shortName} • ${this.killsInLevel}/${level.killTarget}`;
      }
    }

    purchaseVictory() {
      if (!this.isFinalLevel()) return;
      if (this.player.credits < VICTORY_PRICE) {
        this.audio.playLocked();
        this.showHudBanner('❌ Недостаточно кредитов UAC для покупки победы', 2000);
        return;
      }
      this.player.credits -= VICTORY_PRICE;
      this.audio.playBuy();
      this.closeShop();
      this.victoryPurchased = true;
      this.showVictoryScreen();
    }

    showVictoryScreen() {
      this.isPlaying = false;
      this.mouseDown = false;
      this.setAiming(false);
      if (document.pointerLockElement) document.exitPointerLock();
      this.audio.stopMusic();

      const nameEl = document.getElementById('victoryPlayerName');
      if (nameEl) nameEl.textContent = `${this.player.name} (${this.player.group})`;

      const overlay = document.getElementById('victoryOverlay');
      if (overlay) overlay.classList.remove('hidden');

      this.net.send({ type: 'victory', name: this.player.name, group: this.player.group });
    }

    resetToLobby() {
      const overlay = document.getElementById('victoryOverlay');
      if (overlay) overlay.classList.add('hidden');
      this.hasStartedMatch = false;
      this.applyLevel(0, true);
      this.pauseArena();
    }

    initProfileFromPortal() {
      let fullName = 'Емельянов Д.Д.';
      let group = 'ИСП-24';
      let hintText = 'Используется профиль морпеха по умолчанию (можно изменить)';

      try {
        const sessionRaw = sessionStorage.getItem(STORAGE_KEYS.SESSION);
        const sessionObj = sessionRaw ? JSON.parse(sessionRaw) : null;
        const userId = sessionObj && sessionObj.userId ? sessionObj.userId : sessionRaw;
        const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
        if (userId && usersRaw) {
          const users = JSON.parse(usersRaw);
          const found = users.find((u) => u.id === userId);
          if (found) {
            const parts = (found.fullName || '').trim().split(/\s+/);
            fullName = parts.length >= 2
              ? `${parts[0]} ${parts[1][0]}.${parts[2] ? parts[2][0] + '.' : ''}`
              : found.fullName;
            group = found.group || 'ИСП-24';
            hintText = `Авторизован морпех портала: ${found.fullName} (${group})`;
          }
        }
      } catch (_) {}

      try {
        const params = new URLSearchParams(window.location.search);
        const roomParam = params.get('room');
        if (roomParam) {
          document.getElementById('roomInput').value = roomParam.slice(0, 24);
        }
      } catch (_) {}

      this.player.name = fullName;
      this.player.group = group;
      document.getElementById('playerNameInput').value = fullName;
      document.getElementById('playerGroupInput').value = group;
      document.getElementById('portalProfileHint').textContent = hintText;
    }

    showHudBanner(text, durationMs) {
      this.player.hudBannerText = text;
      this.player.hudBannerUntil = performance.now() + (durationMs || 2200);
    }

    bindEvents() {
      const preventCtx = (e) => {
        e.preventDefault();
        return false;
      };
      this.canvas.addEventListener('contextmenu', preventCtx);
      document.getElementById('canvasContainer').addEventListener('contextmenu', preventCtx);

      document.getElementById('playBtn').addEventListener('click', () => this.enterArena());

      document.getElementById('openShopTopBtn').addEventListener('click', () => this.toggleShop());
      document.getElementById('closeShopBtn').addEventListener('click', () => this.closeShop());

      document.getElementById('reconnectRoomBtn').addEventListener('click', () => {
        const room = document.getElementById('roomInput').value.trim() || 'doom-zhgmk-main';
        document.getElementById('roomBadge').textContent = room;
        this.remotePlayers.clear();
        this.net.connect(room);
        this.addChatSystem(`Подключение к сетевому сектору «${room}»...`);
        this.updateScoreboardUI();
      });

      document.getElementById('copyRoomLinkBtn').addEventListener('click', () => {
        const room = document.getElementById('roomInput').value.trim() || 'doom-zhgmk-main';
        const url = new URL(window.location.href);
        url.searchParams.set('room', room);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url.toString()).then(() => {
            this.addChatSystem(`Ссылка-приглашение в сектор «${room}» скопирована в буфер!`);
          }).catch(() => {});
        }
      });

      document.getElementById('botCountSelect').addEventListener('change', (e) => {
        const count = parseInt(e.target.value, 10);
        this.customBotCount = Number.isFinite(count) ? count : null;
        this.spawnBots(this.customBotCount || 0);
        this.updateScoreboardUI();
      });

      document.getElementById('fullscreenBtn').addEventListener('click', () => {
        const container = document.getElementById('canvasContainer');
        if (!document.fullscreenElement) {
          container.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      });

      const musicBtn = document.getElementById('musicToggle');
      musicBtn.addEventListener('click', () => {
        this.audio.musicEnabled = !this.audio.musicEnabled;
        musicBtn.setAttribute('aria-pressed', String(this.audio.musicEnabled));
        document.getElementById('musicIcon').textContent = this.audio.musicEnabled ? '🎸' : '🔇';
        document.getElementById('musicLabel').textContent = this.audio.musicEnabled ? 'Музыка: Вкл' : 'Музыка: Выкл';
        if (this.audio.musicEnabled && this.isPlaying) {
          this.audio.startMusic();
        } else {
          this.audio.stopMusic();
        }
      });

      const soundBtn = document.getElementById('soundToggle');
      soundBtn.addEventListener('click', () => {
        this.audio.soundEnabled = !this.audio.soundEnabled;
        soundBtn.setAttribute('aria-pressed', String(this.audio.soundEnabled));
        document.getElementById('soundIcon').textContent = this.audio.soundEnabled ? '🔊' : '🔇';
        document.getElementById('soundLabel').textContent = this.audio.soundEnabled ? 'Звук: Вкл' : 'Звук: Выкл';
      });

      const themeBtn = document.getElementById('themeToggle');
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        themeBtn.setAttribute('aria-pressed', 'true');
        document.getElementById('themeIcon').textContent = '☀️';
        themeBtn.querySelector('.theme-label').textContent = 'Светлая тема';
      }
      themeBtn.addEventListener('click', () => {
        const isDark = !document.body.classList.contains('dark-theme');
        document.body.classList.toggle('dark-theme', isDark);
        localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
        themeBtn.setAttribute('aria-pressed', String(isDark));
        document.getElementById('themeIcon').textContent = isDark ? '☀️' : '🌙';
        themeBtn.querySelector('.theme-label').textContent = isDark ? 'Светлая тема' : 'Тёмная тема';
      });

      document.querySelectorAll('.weapon-slot').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-weapon'), 10);
          if (!this.unlockedWeapons[idx]) {
            this.openShop();
            return;
          }
          this.switchWeapon(idx);
        });
      });

      document.getElementById('chatForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('chatInput');
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        this.addChatMessage(this.player.name, text);
        this.net.send({ type: 'chat', name: this.player.name, text });
      });

      window.addEventListener('keydown', (e) => {
        if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
          if (e.code === 'Escape') document.activeElement.blur();
          return;
        }

        if (e.code === 'KeyB') {
          e.preventDefault();
          this.toggleShop();
          return;
        }

        if (e.code === 'Escape') {
          if (this.shopOpen) {
            this.closeShop();
            return;
          }
          if (this.isPlaying) {
            this.pauseArena();
          }
          return;
        }

        if (this.shopOpen) return;

        if (e.code === 'Tab') {
          e.preventDefault();
          this.showScoreboard = true;
          return;
        }

        if (e.code === 'KeyT' && this.isPlaying) {
          e.preventDefault();
          if (document.pointerLockElement) document.exitPointerLock();
          document.getElementById('chatInput').focus();
          return;
        }

        if (e.code === 'KeyF') {
          document.getElementById('fullscreenBtn').click();
          return;
        }

        this.keys[e.code] = true;

        if (e.code === 'Digit1') this.switchWeapon(0);
        if (e.code === 'Digit2') this.switchWeapon(1);
        if (e.code === 'Digit3') this.switchWeapon(2);
        if (e.code === 'Digit4') this.switchWeapon(3);
        if (e.code === 'KeyR') this.startReload();
        if (e.code === 'KeyV') this.setAiming(!this.isAiming);
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'Tab') {
          this.showScoreboard = false;
        }
        this.keys[e.code] = false;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (!this.isPlaying || this.shopOpen) return;
        if (!document.pointerLockElement && this.canvas.requestPointerLock) {
          this.canvas.requestPointerLock();
        }
        if (e.button === 0) {
          this.mouseDown = true;
          this.tryShoot();
        } else if (e.button === 2) {
          e.preventDefault();
          this.setAiming(true);
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
          this.mouseDown = false;
        } else if (e.button === 2) {
          this.setAiming(false);
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isPlaying || this.shopOpen) return;
        if (document.pointerLockElement === this.canvas) {
          const sens = this.isAiming ? 0.0014 : 0.0024;
          this.player.angle += e.movementX * sens;
        }
      });

      this.canvas.addEventListener('wheel', (e) => {
        if (!this.isPlaying || this.shopOpen) return;
        e.preventDefault();
        const dir = e.deltaY > 0 ? 1 : -1;
        for (let step = 1; step <= WEAPONS.length; step++) {
          const candidate = (this.player.weaponIdx + dir * step + WEAPONS.length) % WEAPONS.length;
          if (this.unlockedWeapons[candidate]) {
            this.switchWeapon(candidate);
            break;
          }
        }
      }, { passive: false });

      document.addEventListener('pointerlockchange', () => {
        this.pointerLocked = document.pointerLockElement === this.canvas;
      });

      const victoryRestartBtn = document.getElementById('victoryRestartBtn');
      if (victoryRestartBtn) {
        victoryRestartBtn.addEventListener('click', () => {
          this.victoryPurchased = false;
          this.resetToLobby();
        });
      }
    }

    /* ======================================================================
       ОРУЖЕЙНЫЙ МАГАЗИН UAC (ОТКРЫВАЕТСЯ НА B ИЛИ ПО КНОПКЕ)
       ====================================================================== */
    toggleShop() {
      if (this.shopOpen) {
        this.closeShop();
      } else {
        this.openShop();
      }
    }

    openShop() {
      this.shopOpen = true;
      this.mouseDown = false;
      this.setAiming(false);
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      this.renderShopUI();
      document.getElementById('shopOverlay').classList.remove('hidden');
    }

    closeShop() {
      this.shopOpen = false;
      document.getElementById('shopOverlay').classList.add('hidden');
      if (this.isPlaying && this.canvas.requestPointerLock) {
        this.canvas.requestPointerLock();
      }
    }

    buyWeapon(idx) {
      const w = WEAPONS[idx];
      if (!w || this.unlockedWeapons[idx]) return;
      if (this.player.credits < w.price) {
        this.audio.playLocked();
        return;
      }

      this.player.credits -= w.price;
      this.unlockedWeapons[idx] = true;
      this.ammoState[idx].clip = w.magSize;
      this.ammoState[idx].reserve = w.infiniteAmmo ? Infinity : w.defaultReserve;
      this.audio.playBuy();
      this.player.evilGrinTimer = 1.4;
      this.switchWeapon(idx);
      this.syncWeaponSlotsUI();
      this.renderShopUI();
      this.showHudBanner(`ПРИОБРЕТЕНО: ${w.name.toUpperCase()}`, 2400);
    }

    buySupply(supplyId) {
      const item = SHOP_SUPPLIES.find((s) => s.id === supplyId);
      if (!item) return;
      if (this.player.credits < item.price) {
        this.audio.playLocked();
        return;
      }

      if (supplyId === 'ammo_pack') {
        this.player.credits -= item.price;
        this.ammoState[1].reserve = Math.min(64, this.ammoState[1].reserve + 20);
        this.ammoState[2].reserve = Math.min(300, this.ammoState[2].reserve + 90);
        this.ammoState[3].reserve = Math.min(240, this.ammoState[3].reserve + 45);
      } else if (supplyId === 'med_pack') {
        if (this.player.hp >= this.player.maxHp) return;
        this.player.credits -= item.price;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
        this.player.healFlash = 0.5;
      } else if (supplyId === 'armor_vest') {
        if (this.player.armor >= this.player.maxArmor) return;
        this.player.credits -= item.price;
        this.player.armor = Math.min(this.player.maxArmor, this.player.armor + 60);
        this.player.healFlash = 0.45;
      }

      this.audio.playBuy();
      this.renderShopUI();
    }

    renderShopUI() {
      const balEl = document.getElementById('shopBalanceValue');
      if (balEl) balEl.textContent = `${this.player.credits} КР`;

      const weaponsGrid = document.getElementById('shopWeaponsGrid');
      if (weaponsGrid) {
        weaponsGrid.innerHTML = WEAPONS.map((w, idx) => {
          const owned = this.unlockedWeapons[idx];
          const canAfford = this.player.credits >= w.price;
          const btnText = owned
            ? '✓ В арсенале (Слот ' + (idx + 1) + ')'
            : `Купить за ${w.price} КР`;
          return `
            <div class="shop-item-card ${owned ? 'owned' : ''}">
              <div>
                <div class="shop-item-top">
                  <span class="shop-item-name">${this.escapeHtml(w.name)}</span>
                  <span class="shop-item-key">Клавиша ${idx + 1}</span>
                </div>
                <div class="shop-item-desc">${this.escapeHtml(w.shopDesc)}</div>
              </div>
              <button type="button"
                class="shop-buy-btn ${owned ? 'is-owned' : ''}"
                data-buy-weapon="${idx}"
                ${owned || !canAfford ? 'disabled' : ''}>
                ${btnText}
              </button>
            </div>
          `;
        }).join('');

        weaponsGrid.querySelectorAll('[data-buy-weapon]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-buy-weapon'), 10);
            this.buyWeapon(idx);
          });
        });
      }

      const suppliesGrid = document.getElementById('shopSuppliesGrid');
      if (suppliesGrid) {
        suppliesGrid.innerHTML = SHOP_SUPPLIES.map((s) => {
          let disabled = this.player.credits < s.price;
          if (s.id === 'med_pack' && this.player.hp >= this.player.maxHp) disabled = true;
          if (s.id === 'armor_vest' && this.player.armor >= this.player.maxArmor) disabled = true;
          return `
            <div class="shop-item-card">
              <div>
                <div class="shop-item-top">
                  <span class="shop-item-name">${this.escapeHtml(s.name)}</span>
                </div>
                <div class="shop-item-desc">${this.escapeHtml(s.desc)}</div>
              </div>
              <button type="button" class="shop-buy-btn" data-buy-supply="${s.id}"
                ${disabled ? 'disabled' : ''}>Купить (${s.price} КР)</button>
            </div>
          `;
        }).join('');
        suppliesGrid.querySelectorAll('[data-buy-supply]').forEach((btn) => {
          btn.addEventListener('click', () => this.buySupply(btn.getAttribute('data-buy-supply')));
        });
      }

      /* === ФИНАЛЬНАЯ СЕКЦИЯ: ПОБЕДА ЗА 100 000 КР === */
      const victorySection = document.getElementById('shopVictorySection');
      const victoryGrid = document.getElementById('shopVictoryGrid');

      if (victorySection && victoryGrid) {
        if (this.isFinalLevel()) {
          victorySection.classList.remove('hidden');
          const canAfford = this.player.credits >= VICTORY_PRICE;
          const owned = this.victoryPurchased === true;

          victoryGrid.innerHTML = `
            <div class="shop-item-card victory-card ${owned ? 'owned' : ''}">
              <div>
                <div class="shop-item-top">
                  <span class="shop-item-name victory-name">🏆 ПОБЕДА НА АРЕНЕ ЖГМК</span>
                </div>
                <div class="shop-item-desc">
                  Финальный трофей. Немедленно завершает матч победой морпеха и высекает позывной на стене портала.
                  Доступен только в финальной локации «${this.getCurrentLevel().name}».
                </div>
              </div>
              <button type="button"
                class="shop-buy-btn victory-btn"
                id="buyVictoryBtn"
                ${owned || !canAfford ? 'disabled' : ''}>
                ${owned ? '✓ Победа уже куплена' : `Купить победу за ${VICTORY_PRICE.toLocaleString('ru-RU')} КР`}
              </button>
            </div>
          `;

          const btn = document.getElementById('buyVictoryBtn');
          if (btn && !owned) {
            btn.addEventListener('click', () => this.purchaseVictory());
          }
        } else {
          victorySection.classList.add('hidden');
          victoryGrid.innerHTML = '';
        }
      }
    }

    syncWeaponSlotsUI() {
      document.querySelectorAll('.weapon-slot').forEach((btn, idx) => {
        const w = WEAPONS[idx];
        const unlocked = this.unlockedWeapons[idx];
        btn.classList.toggle('locked', !unlocked);
        btn.classList.toggle('active', unlocked && idx === this.player.weaponIdx);
        const tagEl = document.getElementById(`slotTag${idx}`);
        if (tagEl) {
          tagEl.textContent = unlocked
            ? `В наличии • Зум ${w.zoomLabel}`
            : `🔒 ${w.price} КР • Магазин [B]`;
        }
      });
    }

    setAiming(state) {
      if (this.isAiming === state) return;
      this.isAiming = state;
      this.audio.playAdsToggle(state);
    }

    enterArena() {
      const nameVal = document.getElementById('playerNameInput').value.trim();
      const groupVal = document.getElementById('playerGroupInput').value.trim();
      const roomVal = document.getElementById('roomInput').value.trim() || 'doom-zhgmk-main';

      if (nameVal) this.player.name = nameVal;
      if (groupVal) this.player.group = groupVal;

      if (roomVal !== this.net.room) {
        document.getElementById('roomBadge').textContent = roomVal;
        this.remotePlayers.clear();
        this.net.connect(roomVal);
      }

      document.getElementById('lobbyOverlay').classList.add('hidden');
      this.isPlaying = true;
      this.audio.ensureContext();
      if (this.audio.musicEnabled) {
        this.audio.startMusic();
      }
      if (!this.hasStartedMatch) {
        this.hasStartedMatch = true;
        this.applyLevel(0, true);
      }

      if (this.canvas.requestPointerLock) {
        this.canvas.requestPointerLock();
      }
      this.broadcastJoin();
      this.updateScoreboardUI();
    }

    pauseArena() {
      this.isPlaying = false;
      this.mouseDown = false;
      this.setAiming(false);
      this.audio.stopMusic();
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      document.getElementById('lobbyOverlay').classList.remove('hidden');
    }

    respawnPlayer(initial) {
      const randomCandidate = BASE_SPAWN_POINTS[Math.floor(Math.random() * BASE_SPAWN_POINTS.length)];
      const avoid = [
        ...this.bots.filter((b) => b.deadUntil <= performance.now()),
        ...Array.from(this.remotePlayers.values()).filter((rp) => rp.hp > 0)
      ];
      const sp = this.getSafeSpawnPoint(randomCandidate, avoid, 0.35);
      this.player.x = sp.x;
      this.player.y = sp.y;
      this.player.angle = sp.angle;
      this.player.hp = this.player.maxHp;
      this.updateLevelHUD();
      this.player.armor = 50;
      this.player.reloading = false;
      this.player.deadUntil = 0;
      this.player.evilGrinTimer = 1.4;
      if (initial) {
        this.ammoState = WEAPONS.map((w) => ({
          clip: w.magSize,
          reserve: w.infiniteAmmo ? Infinity : w.defaultReserve
        }));
      }
    }

    spawnBots(count) {
      this.bots = [];
      const occupied = [{ x: this.player.x, y: this.player.y }];
      for (let i = 0; i < count; i++) {
        const arch = DEMON_ARCHETYPES[i % DEMON_ARCHETYPES.length];
        const preferred = BASE_SPAWN_POINTS[(i + 1) % BASE_SPAWN_POINTS.length];
        const sp = this.getSafeSpawnPoint(preferred, occupied, 0.36);
        occupied.push({ x: sp.x, y: sp.y });

        this.bots.push({
          id: 'demon_' + i + '_L' + this.currentLevel,
          isBot: true,
          archetype: arch,
          name: `${arch.name} #${i + 1}`,
          group: arch.group,
          x: sp.x,
          y: sp.y,
          angle: sp.angle,
          hp: arch.maxHp,
          maxHp: arch.maxHp,
          kills: 0,
          deaths: 0,
          aiTimer: 0.4 + Math.random(),
          fireTimer: 0.9 + Math.random(),
          strafeDir: i % 2 === 0 ? 1 : -1,
          walkPhase: Math.random() * Math.PI * 2,
          deadUntil: 0,
          hurtFlash: 0
        });
      }
      this.updateScoreboardUI();
    }

    switchWeapon(idx) {
      if (idx < 0 || idx >= WEAPONS.length) return;
      if (!this.unlockedWeapons[idx]) {
        this.audio.playLocked();
        this.showHudBanner(`🔒 ${WEAPONS[idx].name} не куплен! Нажмите [B] (Магазин)`, 2200);
        return;
      }
      if (idx === this.player.weaponIdx) return;
      this.player.weaponIdx = idx;
      this.player.reloading = false;
      this.player.recoilOffset = 10;
      this.player.evilGrinTimer = 0.8;
      this.syncWeaponSlotsUI();
    }

    startReload() {
      const w = WEAPONS[this.player.weaponIdx];
      const st = this.ammoState[this.player.weaponIdx];
      if (this.player.reloading || st.clip >= w.magSize) return;
      if (!w.infiniteAmmo && st.reserve <= 0) return;

      this.player.reloading = true;
      this.player.reloadEnd = performance.now() + w.reloadTime;
      this.audio.playReload();
    }

    finishReload() {
      const w = WEAPONS[this.player.weaponIdx];
      const st = this.ammoState[this.player.weaponIdx];
      const needed = w.magSize - st.clip;
      if (w.infiniteAmmo) {
        st.clip = w.magSize;
      } else {
        const take = Math.min(needed, st.reserve);
        st.clip += take;
        st.reserve -= take;
      }
      this.player.reloading = false;
    }

    /* ======================================================================
       СТРЕЛЬБА, 3D-ТРАССЕРЫ ПУЛЬ, ПЛАЗМА И ВЗРЫВАЮЩИЕСЯ БОЧКИ
       ====================================================================== */
    tryShoot() {
      if (!this.isPlaying || this.shopOpen || this.player.deadUntil > performance.now()) return;
      const now = performance.now();
      const w = WEAPONS[this.player.weaponIdx];
      const st = this.ammoState[this.player.weaponIdx];

      if (this.player.reloading) return;
      if (now - this.player.lastShotTime < w.fireRate) return;

      if (st.clip <= 0) {
        this.startReload();
        return;
      }

      st.clip--;
      this.player.lastShotTime = now;
      this.player.recoilOffset = w.recoilKick;
      this.player.muzzleFlash = 1.0;
      this.player.barrelSpinAngle += 0.95;
      this.audio.playShoot(w.id);

      let anyHit = false;
      const currentSpread = this.isAiming ? w.adsSpread : w.spread;

      // Проверяем, чтобы точка вылета снаряда не оказывалась за стеной при упоре вплотную
      const sideOffset = this.isAiming ? 0.02 : 0.14;
      const muzzleDist = 0.35;
      const muzzleCheck = this.castSingleRay(this.player.x, this.player.y, this.player.angle, muzzleDist + 0.1);
      const safeForward = Math.min(muzzleDist, Math.max(0.05, muzzleCheck.dist - 0.12));
      const candidateStartX = this.player.x + Math.cos(this.player.angle) * safeForward - Math.sin(this.player.angle) * sideOffset;
      const candidateStartY = this.player.y + Math.sin(this.player.angle) * safeForward + Math.cos(this.player.angle) * sideOffset;
      const startX = this.isWall(candidateStartX, candidateStartY) ? this.player.x : candidateStartX;
      const startY = this.isWall(candidateStartX, candidateStartY) ? this.player.y : candidateStartY;

      for (let p = 0; p < w.pellets; p++) {
        const rayAngle = this.player.angle + (Math.random() - 0.5) * currentSpread;
        const wallHit = this.castSingleRay(this.player.x, this.player.y, rayAngle, w.range);
        let endX = wallHit.hitX;
        let endY = wallHit.hitY;

        const hitTarget = this.findRayEntityHit(this.player.x, this.player.y, rayAngle, wallHit.dist);

        if (hitTarget) {
          endX = hitTarget.hitX;
          endY = hitTarget.hitY;
          anyHit = true;

          if (hitTarget.kind === 'barrel') {
            this.damageBarrel(hitTarget.entity, w.damage, this.player.id, this.player.name);
          } else if (hitTarget.kind === 'bot') {
            this.damageBot(hitTarget.entity, w.damage, this.player.id, this.player.name);
          } else if (hitTarget.kind === 'remote') {
            this.net.send({
              type: 'hit',
              targetId: hitTarget.entity.id,
              damage: w.damage,
              attackerName: this.player.name,
              weaponName: w.shortName
            });
          }
          this.spawnImpactParticles(endX, endY, w.isPlasma ? '#38bdf8' : '#ef4444', 7);
        } else if (wallHit.hitWall) {
          this.spawnImpactParticles(endX, endY, w.tracerColor, 5);
          if (this.wallDecals.length > 75) this.wallDecals.shift();
          this.wallDecals.push({
            x: endX,
            y: endY,
            color: w.isPlasma ? '#38bdf8' : '#fbbf24',
            life: 8.0
          });
        }

        this.spawnTracer(startX, startY, endX, endY, w.tracerColor, w.tracerGlow, w.tracerWidth, w.isPlasma);

        if (w.isPlasma) {
          this.projectiles.push({
            x: startX,
            y: startY,
            vx: Math.cos(rayAngle) * 18.0,
            vy: Math.sin(rayAngle) * 18.0,
            life: Math.min(1.5, wallHit.dist / 18.0),
            color: '#38bdf8',
            coreColor: '#ffffff',
            radius: 0.16,
            fromEnemy: false
          });
        }

        if (p === 0 || p % 3 === 0) {
          this.net.send({
            type: 'shot',
            fromX: startX,
            fromY: startY,
            toX: endX,
            toY: endY,
            weaponIdx: this.player.weaponIdx
          });
        }
      }

      if (anyHit) {
        this.player.hitMarkerTimer = 0.2;
        this.audio.playHit();
      }

      if (st.clip <= 0 && (w.infiniteAmmo || st.reserve > 0)) {
        this.startReload();
      }
    }

    spawnTracer(x1, y1, x2, y2, color, glow, width, isPlasma) {
      this.tracers.push({
        x1,
        y1,
        x2,
        y2,
        color: color || '#fde047',
        glow: glow || 'rgba(250, 204, 21, 0.55)',
        width: width || 2.5,
        isPlasma: Boolean(isPlasma),
        life: isPlasma ? 0.25 : 0.17,
        maxLife: isPlasma ? 0.25 : 0.17
      });
    }

    spawnImpactParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 3.5;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          z: (Math.random() - 0.5) * 0.35,
          vz: (Math.random() - 0.2) * 1.4,
          color,
          life: 0.28 + Math.random() * 0.2,
          maxLife: 0.45
        });
      }
    }

    findRayEntityHit(ox, oy, angle, maxDist) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let closest = null;

      for (const br of this.barrels) {
        if (br.respawnAt > performance.now()) continue;
        const t = this.intersectRayCircle(ox, oy, dx, dy, br.x, br.y, 0.34, maxDist);
        if (t !== null && (!closest || t < closest.dist)) {
          closest = { kind: 'barrel', entity: br, dist: t, hitX: ox + dx * t, hitY: oy + dy * t };
        }
      }

      for (const bot of this.bots) {
        if (bot.deadUntil > performance.now()) continue;
        const t = this.intersectRayCircle(ox, oy, dx, dy, bot.x, bot.y, 0.42, maxDist);
        if (t !== null && (!closest || t < closest.dist)) {
          closest = { kind: 'bot', entity: bot, dist: t, hitX: ox + dx * t, hitY: oy + dy * t };
        }
      }

      for (const rp of this.remotePlayers.values()) {
        if (rp.hp <= 0) continue;
        const t = this.intersectRayCircle(ox, oy, dx, dy, rp.x, rp.y, 0.42, maxDist);
        if (t !== null && (!closest || t < closest.dist)) {
          closest = { kind: 'remote', entity: rp, dist: t, hitX: ox + dx * t, hitY: oy + dy * t };
        }
      }

      return closest;
    }

    intersectRayCircle(ox, oy, dx, dy, cx, cy, radius, maxDist) {
      const vx = cx - ox;
      const vy = cy - oy;
      const proj = vx * dx + vy * dy;
      if (proj < 0 || proj > maxDist) return null;
      const perpSq = (vx * vx + vy * vy) - proj * proj;
      if (perpSq <= radius * radius) {
        return Math.max(0.1, proj - Math.sqrt(Math.max(0, radius * radius - perpSq)));
      }
      return null;
    }

    damageBarrel(barrel, dmg, attackerId, attackerName, fromNetwork) {
      if (barrel.respawnAt > performance.now()) return;
      barrel.hp -= dmg;
      if (barrel.hp <= 0) {
        barrel.respawnAt = performance.now() + 14000;
        barrel.hp = 35;
        this.audio.playExplosion();
        this.spawnImpactParticles(barrel.x, barrel.y, '#4ade80', 22);
        this.spawnImpactParticles(barrel.x, barrel.y, '#f97316', 18);

        if (!fromNetwork) {
          this.net.send({ type: 'barrel', barrelId: barrel.id, attackerName });
        }

        const blastRadius = 3.2;
        for (const bot of this.bots) {
          if (bot.deadUntil > performance.now()) continue;
          const d = Math.hypot(bot.x - barrel.x, bot.y - barrel.y);
          if (d <= blastRadius) {
            const splashDmg = Math.round(130 * (1 - d / (blastRadius + 0.5)));
            this.damageBot(bot, splashDmg, attackerId, `${attackerName} [БОЧКА]`);
          }
        }

        const playerDist = Math.hypot(this.player.x - barrel.x, this.player.y - barrel.y);
        if (playerDist <= blastRadius && this.player.deadUntil <= performance.now()) {
          const selfDmg = Math.round(70 * (1 - playerDist / (blastRadius + 0.5)));
          this.applyDamageToPlayer(selfDmg, 'Взрыв бочки');
        }
      }
    }

    damageBot(bot, dmg, attackerId, attackerName) {
      if (bot.deadUntil > performance.now()) return;
      bot.hp -= dmg;
      bot.hurtFlash = 0.25;
      if (bot.hp <= 0) {
        bot.hp = 0;
        bot.deaths++;
        bot.deadUntil = performance.now() + 4500;
        if (attackerId === this.player.id) {
          const reward = bot.archetype.reward || 80;
          this.player.kills++;
          this.player.credits += reward;
          this.player.evilGrinTimer = 1.6;
          this.audio.playKill();
          this.pushKillFeed(`${attackerName} разорвал ${bot.name} (+${reward} КР)`);
          this.registerLevelKill();
          if (this.shopOpen) this.renderShopUI();
        }
        this.updateScoreboardUI();
      }
    }

    applyDamageToPlayer(dmg, attackerName, attackerId) {
      if (this.player.deadUntil > performance.now()) return;

      if (this.player.armor > 0) {
        const absorbed = Math.min(this.player.armor, Math.ceil(dmg * 0.5));
        this.player.armor -= absorbed;
        dmg -= absorbed;
      }

      this.player.hp = Math.max(0, this.player.hp - dmg);
      this.player.damageFlash = 0.7;
      this.player.ouchTimer = 0.65;
      this.audio.playDamage();

      if (this.player.hp <= 0) {
        this.player.deaths++;
        this.player.deadUntil = performance.now() + 2600;
        this.setAiming(false);
        this.pushKillFeed(`${attackerName} поверг ${this.player.name}`);
        this.net.send({
          type: 'kill',
          killerId: attackerId || '',
          killerName: attackerName,
          victimName: this.player.name
        });
        this.updateScoreboardUI();
      }
    }

    pushKillFeed(text) {
      this.killFeed.unshift({ text, expires: performance.now() + 4500 });
      if (this.killFeed.length > 5) this.killFeed.pop();
    }
    /* ======================================================================
       СЕТЕВЫЕ СООБЩЕНИЯ
       ====================================================================== */
    broadcastJoin() {
      this.net.send({
        type: 'join',
        name: this.player.name,
        group: this.player.group,
        x: this.player.x,
        y: this.player.y,
        angle: this.player.angle,
        hp: this.player.hp,
        kills: this.player.kills,
        deaths: this.player.deaths,
        weaponIdx: this.player.weaponIdx
      });
    }

    onNetworkMessage(msg) {
      const now = performance.now();
      if (msg.type === 'join' || msg.type === 'state') {
        const isNew = !this.remotePlayers.has(msg.senderId);
        const defaultSp = BASE_SPAWN_POINTS[0];
        this.remotePlayers.set(msg.senderId, {
          id: msg.senderId,
          isBot: false,
          name: msg.name || 'Морпех',
          group: msg.group || 'ИСП-24',
          x: typeof msg.x === 'number' && Number.isFinite(msg.x) ? msg.x : defaultSp.x,
          y: typeof msg.y === 'number' && Number.isFinite(msg.y) ? msg.y : defaultSp.y,
          angle: typeof msg.angle === 'number' ? msg.angle : 0,
          hp: typeof msg.hp === 'number' ? msg.hp : 100,
          kills: msg.kills || 0,
          deaths: msg.deaths || 0,
          weaponIdx: typeof msg.weaponIdx === 'number' ? msg.weaponIdx : 0,
          isAiming: Boolean(msg.isAiming),
          lastSeen: now
        });
        if (isNew) {
          this.addChatSystem(`Морпех ${msg.name} (${msg.group || 'ИСП-24'}) вошёл в сектор.`);
          this.broadcastJoin();
          this.updateScoreboardUI();
        }
      } else if (msg.type === 'shot') {
        const rp = this.remotePlayers.get(msg.senderId);
        if (rp) rp.lastSeen = now;
        const w = WEAPONS[msg.weaponIdx || 0] || WEAPONS[0];
        this.spawnTracer(msg.fromX, msg.fromY, msg.toX, msg.toY, w.tracerColor, w.tracerGlow, w.tracerWidth, w.isPlasma);
        this.spawnImpactParticles(msg.toX, msg.toY, w.tracerColor, 4);
      } else if (msg.type === 'barrel') {
        const br = this.barrels.find((b) => b.id === msg.barrelId);
        if (br && br.respawnAt <= now) {
          this.damageBarrel(br, 999, msg.senderId, msg.attackerName || 'Морпех', true);
        }
      } else if (msg.type === 'hit') {
        if (msg.targetId === this.player.id) {
          this.applyDamageToPlayer(msg.damage || 15, `${msg.attackerName || 'Соперник'} [${msg.weaponName || 'UAC'}]`, msg.senderId);
        }
      } else if (msg.type === 'kill') {
        if (msg.killerId === this.player.id) {
          this.player.kills++;
          this.player.credits += 150;
          this.audio.playKill();
          this.pushKillFeed(`${this.player.name} уничтожил ${msg.victimName} (+150 КР)`);
          this.registerLevelKill();
          if (this.shopOpen) this.renderShopUI();
        } else {
          this.pushKillFeed(`${msg.killerName} уничтожил ${msg.victimName}`);
        }
        this.updateScoreboardUI();
      } else if (msg.type === 'chat') {
        this.addChatMessage(msg.name || 'Морпех', msg.text || '');
      }
    }

    /* ======================================================================
       ИГРОВОЙ ЦИКЛ (ФИЗИКА, КОЛЛИЗИИ СО СТЕНАМИ, ДЕМОНЫ, ТРАССЕРЫ, СНАРЯДЫ)
       ====================================================================== */
    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.update(dt, now);
      this.render(now);

      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt, now) {
      let listChanged = false;
      for (const [id, rp] of this.remotePlayers.entries()) {
        if (now - rp.lastSeen > 9000) {
          this.remotePlayers.delete(id);
          listChanged = true;
        }
      }
      if (listChanged) this.updateScoreboardUI();

      const targetAds = this.isAiming ? 1 : 0;
      this.adsProgress += (targetAds - this.adsProgress) * Math.min(1, dt * 15);

      this.player.faceLookTimer -= dt;
      if (this.player.faceLookTimer <= 0) {
        this.player.faceLookDir = [-1, 0, 1, 0][Math.floor(Math.random() * 4)];
        this.player.faceLookTimer = 1.0 + Math.random() * 1.4;
      }
      if (this.player.evilGrinTimer > 0) this.player.evilGrinTimer = Math.max(0, this.player.evilGrinTimer - dt);
      if (this.player.ouchTimer > 0) this.player.ouchTimer = Math.max(0, this.player.ouchTimer - dt);

      if (this.player.reloading && now >= this.player.reloadEnd) {
        this.finishReload();
      }

      if (this.player.deadUntil > 0 && now >= this.player.deadUntil) {
        this.respawnPlayer(false);
      }

      if (this.player.recoilOffset > 0) this.player.recoilOffset = Math.max(0, this.player.recoilOffset - dt * 80);
      if (this.player.muzzleFlash > 0) this.player.muzzleFlash = Math.max(0, this.player.muzzleFlash - dt * 13);
      if (this.player.damageFlash > 0) this.player.damageFlash = Math.max(0, this.player.damageFlash - dt * 2.1);
      if (this.player.healFlash > 0) this.player.healFlash = Math.max(0, this.player.healFlash - dt * 2.4);
      if (this.player.hitMarkerTimer > 0) this.player.hitMarkerTimer = Math.max(0, this.player.hitMarkerTimer - dt);

      for (let i = this.tracers.length - 1; i >= 0; i--) {
        this.tracers[i].life -= dt;
        if (this.tracers[i].life <= 0) this.tracers.splice(i, 1);
      }

      // Непрерывная (swept) проверка столкновений снарядов со стенами без пролетания сквозь углы
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        const moveX = pr.vx * dt;
        const moveY = pr.vy * dt;
        const stepDist = Math.hypot(moveX, moveY);
        const subSteps = Math.max(1, Math.ceil(stepDist / 0.15));
        const sx = moveX / subSteps;
        const sy = moveY / subSteps;
        let hitSomething = false;

        for (let s = 0; s < subSteps; s++) {
          pr.x += sx;
          pr.y += sy;

          if (pr.fromEnemy && this.isPlaying && this.player.deadUntil <= now) {
            if (Math.hypot(pr.x - this.player.x, pr.y - this.player.y) < 0.42) {
              this.applyDamageToPlayer(pr.damage || 15, pr.attackerName || 'Демон');
              this.spawnImpactParticles(pr.x, pr.y, pr.color, 8);
              hitSomething = true;
              break;
            }
          }

          if (this.isWall(pr.x, pr.y)) {
            this.spawnImpactParticles(pr.x, pr.y, pr.color, 5);
            hitSomething = true;
            break;
          }
        }

        pr.life -= dt;
        if (hitSomething || pr.life <= 0) {
          this.projectiles.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vz -= 3.8 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.wallDecals.length - 1; i >= 0; i--) {
        this.wallDecals[i].life -= dt;
        if (this.wallDecals[i].life <= 0) this.wallDecals.splice(i, 1);
      }

      if (this.isPlaying && !this.shopOpen && this.player.deadUntil <= now) {
        const turnSpeed = (this.isAiming ? 1.6 : 2.35) * dt;
        if (this.keys['ArrowLeft']) this.player.angle -= turnSpeed;
        if (this.keys['ArrowRight']) this.player.angle += turnSpeed;

        let forward = 0;
        let strafe = 0;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) forward += 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) forward -= 1;
        if (this.keys['KeyD']) strafe += 1;
        if (this.keys['KeyA']) strafe -= 1;

        if (forward !== 0 || strafe !== 0) {
          const len = Math.hypot(forward, strafe);
          forward /= len;
          strafe /= len;
          const sprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !this.isAiming ? 1.55 : 1.0;
          const speed = (this.isAiming ? 2.5 : 4.2) * sprint * dt;
          const dx = (Math.cos(this.player.angle) * forward - Math.sin(this.player.angle) * strafe) * speed;
          const dy = (Math.sin(this.player.angle) * forward + Math.cos(this.player.angle) * strafe) * speed;
          this.moveEntityWithCollision(this.player, dx, dy, 0.28);
          this.player.bobPhase += dt * (sprint > 1 ? 14 : 10);
        } else {
          // Гарантированное выталкивание при внешнем смещении
          this.resolveWallOverlap(this.player, 0.28);
        }

        if (this.mouseDown && WEAPONS[this.player.weaponIdx].auto) {
          this.tryShoot();
        }

        this.checkPickups(now);
      }

      this.updateBots(dt, now);

      if (now - this.lastNetSync > 85) {
        this.lastNetSync = now;
        this.net.send({
          type: 'state',
          name: this.player.name,
          group: this.player.group,
          x: Number(this.player.x.toFixed(3)),
          y: Number(this.player.y.toFixed(3)),
          angle: Number(this.player.angle.toFixed(3)),
          hp: this.player.hp,
          kills: this.player.kills,
          deaths: this.player.deaths,
          weaponIdx: this.player.weaponIdx,
          isAiming: this.isAiming
        });
      }
    }

    // Проверка точки на попадание в непроходимую клетку или за пределы карты
    isWall(x, y) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return true;
      const map = this.getCurrentMap();
      if (!map || !map.length || !map[0]) return true;
      const mx = Math.floor(x);
      const my = Math.floor(y);
      const H = map.length;
      const W = map[0].length;
      if (mx < 0 || my < 0 || mx >= W || my >= H) return true;
      return map[my][mx] > 0;
    }

    // Точная проверка окружности (x, y, radius) против сеточных стен AABB [gx..gx+1, gy..gy+1]:
    // исключает застревание на углах, слепые зоны при любом радиусе и выход за границы.
    canOccupy(x, y, radius) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
      const map = this.getCurrentMap();
      if (!map || !map.length || !map[0]) return false;
      const H = map.length;
      const W = map[0].length;
      const rSq = radius * radius;

      const minGx = Math.floor(x - radius);
      const maxGx = Math.floor(x + radius);
      const minGy = Math.floor(y - radius);
      const maxGy = Math.floor(y + radius);

      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const isSolid = gx < 0 || gy < 0 || gx >= W || gy >= H || map[gy][gx] > 0;
          if (!isSolid) continue;

          const closestX = Math.max(gx, Math.min(x, gx + 1));
          const closestY = Math.max(gy, Math.min(y, gy + 1));
          const distX = x - closestX;
          const distY = y - closestY;

          if (distX * distX + distY * distY < rSq) {
            return false;
          }
        }
      }
      return true;
    }

    // Выталкивает сущность из стены по вектору минимального проникновения, если возникло перекрытие
    resolveWallOverlap(ent, radius) {
      if (this.canOccupy(ent.x, ent.y, radius)) return;
      const map = this.getCurrentMap();
      if (!map || !map.length || !map[0]) return;
      const H = map.length;
      const W = map[0].length;

      for (let iter = 0; iter < 4; iter++) {
        let pushed = false;
        const minGx = Math.floor(ent.x - radius);
        const maxGx = Math.floor(ent.x + radius);
        const minGy = Math.floor(ent.y - radius);
        const maxGy = Math.floor(ent.y + radius);

        for (let gy = minGy; gy <= maxGy; gy++) {
          for (let gx = minGx; gx <= maxGx; gx++) {
            const isSolid = gx < 0 || gy < 0 || gx >= W || gy >= H || map[gy][gx] > 0;
            if (!isSolid) continue;

            const closestX = Math.max(gx, Math.min(ent.x, gx + 1));
            const closestY = Math.max(gy, Math.min(ent.y, gy + 1));
            const dx = ent.x - closestX;
            const dy = ent.y - closestY;
            const distSq = dx * dx + dy * dy;

            if (distSq < radius * radius) {
              const dist = Math.sqrt(distSq);
              if (dist > 1e-6) {
                const overlap = radius - dist + 0.001;
                ent.x += (dx / dist) * overlap;
                ent.y += (dy / dist) * overlap;
              } else {
                // Центр оказался строго внутри клетки — выталкиваем к ближайшей грани
                const leftPen = ent.x - gx;
                const rightPen = (gx + 1) - ent.x;
                const topPen = ent.y - gy;
                const botPen = (gy + 1) - ent.y;
                const minPen = Math.min(leftPen, rightPen, topPen, botPen);
                if (minPen === leftPen) ent.x = gx - radius - 0.001;
                else if (minPen === rightPen) ent.x = gx + 1 + radius + 0.001;
                else if (minPen === topPen) ent.y = gy - radius - 0.001;
                else ent.y = gy + 1 + radius + 0.001;
              }
              pushed = true;
            }
          }
        }
        if (!pushed) break;
      }
    }

    // Движение с дроблением шага (anti-tunneling) и скольжением вдоль стен
    moveEntityWithCollision(ent, dx, dy, radius) {
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
      this.resolveWallOverlap(ent, radius);

      const totalDist = Math.hypot(dx, dy);
      if (totalDist === 0) return;

      const maxStep = Math.max(0.05, radius * 0.45);
      const steps = Math.max(1, Math.ceil(totalDist / maxStep));
      const stepX = dx / steps;
      const stepY = dy / steps;

      for (let i = 0; i < steps; i++) {
        if (stepX !== 0 && this.canOccupy(ent.x + stepX, ent.y, radius)) {
          ent.x += stepX;
        }
        if (stepY !== 0 && this.canOccupy(ent.x, ent.y + stepY, radius)) {
          ent.y += stepY;
        }
      }
    }

    checkPickups(now) {
      for (const pk of this.pickups) {
        if (pk.respawnAt > now) continue;
        if (Math.hypot(this.player.x - pk.x, this.player.y - pk.y) < 0.68) {
          let taken = false;
          if (pk.type === 'medkit' && this.player.hp < this.player.maxHp) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
            this.player.healFlash = 0.5;
            this.player.evilGrinTimer = 0.9;
            taken = true;
          } else if (pk.type === 'armor' && this.player.armor < this.player.maxArmor) {
            this.player.armor = Math.min(this.player.maxArmor, this.player.armor + 50);
            this.player.healFlash = 0.45;
            this.player.evilGrinTimer = 0.9;
            taken = true;
          } else if (pk.type === 'credits') {
            this.player.credits += 65;
            this.showHudBanner('ПОДОБРАН КОНТЕЙНЕР UAC: +65 КР', 1800);
            if (this.shopOpen) this.renderShopUI();
            taken = true;
          }
          if (taken) {
            pk.respawnAt = now + 11000;
            this.audio.playPickup();
          }
        }
      }
    }

    updateBots(dt, now) {
      for (const bot of this.bots) {
        if (bot.hurtFlash > 0) bot.hurtFlash = Math.max(0, bot.hurtFlash - dt);

        if (bot.deadUntil > 0) {
          if (now >= bot.deadUntil) {
            const randomSp = BASE_SPAWN_POINTS[Math.floor(Math.random() * BASE_SPAWN_POINTS.length)];
            const avoid = [
              { x: this.player.x, y: this.player.y },
              ...this.bots.filter((b) => b !== bot && b.deadUntil <= now)
            ];
            const sp = this.getSafeSpawnPoint(randomSp, avoid, 0.36);
            bot.x = sp.x;
            bot.y = sp.y;
            bot.hp = bot.maxHp;
            bot.deadUntil = 0;
          }
          continue;
        }

        const distToPlayer = Math.hypot(this.player.x - bot.x, this.player.y - bot.y);
        const canSeePlayer = this.isPlaying && this.player.deadUntil <= now && distToPlayer < 14 && this.hasLineOfSight(bot.x, bot.y, this.player.x, this.player.y);

        if (canSeePlayer) {
          const targetAngle = Math.atan2(this.player.y - bot.y, this.player.x - bot.x);
          bot.angle = targetAngle;
          bot.walkPhase += dt * 7.5;

          if (distToPlayer > 3.6) {
            this.moveEntityWithCollision(bot, Math.cos(bot.angle) * bot.archetype.speed * dt, Math.sin(bot.angle) * bot.archetype.speed * dt, 0.3);
          } else {
            const strafeAngle = bot.angle + (Math.PI / 2) * bot.strafeDir;
            this.moveEntityWithCollision(bot, Math.cos(strafeAngle) * (bot.archetype.speed * 0.7) * dt, Math.sin(strafeAngle) * (bot.archetype.speed * 0.7) * dt, 0.3);
          }

          bot.fireTimer -= dt;
          if (bot.fireTimer <= 0) {
            bot.fireTimer = bot.archetype.fireCooldown + Math.random() * 0.6;
            const aimSpread = (Math.random() - 0.5) * 0.14;
            const fireAng = bot.angle + aimSpread;

            this.projectiles.push({
              x: bot.x + Math.cos(fireAng) * 0.45,
              y: bot.y + Math.sin(fireAng) * 0.45,
              vx: Math.cos(fireAng) * 9.5,
              vy: Math.sin(fireAng) * 9.5,
              life: 2.2,
              color: bot.archetype.colorAccent,
              coreColor: '#fef08a',
              radius: 0.18,
              fromEnemy: true,
              damage: bot.archetype.damage,
              attackerName: bot.name
            });
          }
        } else {
          bot.walkPhase += dt * 4.5;
          bot.aiTimer -= dt;
          if (bot.aiTimer <= 0) {
            bot.angle += (Math.random() - 0.5) * 2.4;
            bot.strafeDir *= -1;
            bot.aiTimer = 1.2 + Math.random() * 1.6;
          }
          const prevX = bot.x;
          const prevY = bot.y;
          this.moveEntityWithCollision(bot, Math.cos(bot.angle) * (bot.archetype.speed * 0.6) * dt, Math.sin(bot.angle) * (bot.archetype.speed * 0.6) * dt, 0.3);
          if (Math.hypot(bot.x - prevX, bot.y - prevY) < 0.004) {
            bot.angle += Math.PI * 0.65;
          }
        }
      }
    }

    hasLineOfSight(x1, y1, x2, y2) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const hit = this.castSingleRay(x1, y1, ang, dist);
      return hit.dist >= dist - 0.25;
    }

    /* ======================================================================
       3D RAYCASTING (720 ЛУЧЕЙ + 128x128 ТЕКСТУРЫ + ПОЛИГОНАЛЬНЫЙ ПОЛ/ПОТОЛОК)
       ====================================================================== */
    getCurrentFovHalfTan() {
      const baseTan = 0.68;
      const weaponZoom = WEAPONS[this.player.weaponIdx].zoomFov;
      const scale = 1 - this.adsProgress * (1 - weaponZoom);
      return baseTan * scale;
    }

    castSingleRay(ox, oy, angle, maxDist) {
      const rayDirX = Math.cos(angle);
      const rayDirY = Math.sin(angle);

      let mapX = Math.floor(ox);
      let mapY = Math.floor(oy);

      const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

      let stepX, sideDistX;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (ox - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - ox) * deltaDistX;
      }

      let stepY, sideDistY;
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (oy - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - oy) * deltaDistY;
      }

      let hitWall = 0;
      let side = 0;
      let perpDist = maxDist;
      const levelMap = this.getCurrentMap();
      const levelH = levelMap.length;
      const levelW = levelMap[0].length;

      while (hitWall === 0) {
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
          perpDist = sideDistX - deltaDistX;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
          perpDist = sideDistY - deltaDistY;
        }

        if (perpDist > maxDist) {
          perpDist = maxDist;
          break;
        }

        if (mapX < 0 || mapY < 0 || mapX >= levelW || mapY >= levelH) {
          hitWall = 1;
        } else if (levelMap[mapY][mapX] > 0) {
          hitWall = levelMap[mapY][mapX];
        }
      }

      let wallX = side === 0 ? oy + perpDist * rayDirY : ox + perpDist * rayDirX;
      wallX -= Math.floor(wallX);

      return {
        dist: perpDist,
        hitWall,
        side,
        wallX,
        hitX: ox + rayDirX * perpDist,
        hitY: oy + rayDirY * perpDist
      };
    }

    projectWorldPoint(wx, wy, wz, dirX, dirY, planeX, planeY) {
      const relX = wx - this.player.x;
      const relY = wy - this.player.y;
      const invDet = 1.0 / (planeX * dirY - dirX * planeY);
      const transformX = invDet * (dirY * relX - dirX * relY);
      const transformY = invDet * (-planeY * relX + planeX * relY);
      if (transformY <= 0.05) return null;

      const screenX = (this.width / 2) * (1 + transformX / transformY);
      const screenY = (this.viewHeight / 2) + (wz * this.viewHeight) / transformY;
      return { x: screenX, y: screenY, depth: transformY };
    }

    render(now) {
      const ctx = this.ctx;
      const W = this.width;
      const VH = this.viewHeight;

      const dirX = Math.cos(this.player.angle);
      const dirY = Math.sin(this.player.angle);
      const fovTan = this.getCurrentFovHalfTan();
      const planeX = -dirY * fovTan;
      const planeY = dirX * fovTan;

      // 1. Багрово-адское небо DOOM + перспективные многополигональные плиты пола
      const skyGrad = ctx.createLinearGradient(0, 0, 0, VH / 2);
      skyGrad.addColorStop(0, '#140406');
      skyGrad.addColorStop(0.55, '#450a0a');
      skyGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, VH / 2);

      this.renderDoomSkyline(ctx, W, VH / 2);
      this.renderFacetedFloor(ctx, W, VH, dirX, dirY, planeX, planeY);

      // 2. Высокополигональный 720-лучевой Raycasting с текстурами 128x128
      const numRays = 720;
      const stripWidth = W / numRays;
      const zBuffer = new Array(numRays);
      const texSize = this.texAtlas.size;

      for (let i = 0; i < numRays; i++) {
        const cameraX = (2 * i) / numRays - 1;
        const rayDirX = dirX + planeX * cameraX;
        const rayDirY = dirY + planeY * cameraX;
        const rayAngle = Math.atan2(rayDirY, rayDirX);

        const hit = this.castSingleRay(this.player.x, this.player.y, rayAngle, 32);
        const correctedDist = Math.max(0.08, hit.dist * Math.cos(rayAngle - this.player.angle));
        zBuffer[i] = correctedDist;

        const lineHeight = Math.floor(VH / correctedDist);
        const drawStart = Math.floor(-lineHeight / 2 + VH / 2);
        const xPos = i * stripWidth;

        const texCanvas = this.texAtlas.textures[hit.hitWall] || this.texAtlas.textures[1];
        const texX = Math.min(texSize - 1, Math.max(0, Math.floor(hit.wallX * texSize)));

        ctx.drawImage(
          texCanvas,
          texX, 0, 1, texSize,
          xPos, drawStart, stripWidth + 0.55, lineHeight
        );

        const distFade = Math.min(0.84, correctedDist / 22);
        const sideShadow = hit.side === 1 ? 0.22 : 0;
        const cornerAO = (hit.wallX < 0.035 || hit.wallX > 0.965) ? 0.24 : 0;
        const totalShade = Math.min(0.88, distFade + sideShadow + cornerAO);

        if (totalShade > 0.02) {
          ctx.fillStyle = `rgba(6, 3, 5, ${totalShade.toFixed(3)})`;
          ctx.fillRect(xPos, drawStart, stripWidth + 0.55, lineHeight);
        }

        if (hit.hitWall === 5 && lineHeight > 16) {
          const pulse = 0.22 + 0.22 * Math.sin(now * 0.007 + hit.wallX * 12);
          ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(3)})`;
          ctx.fillRect(xPos, drawStart, stripWidth + 0.55, lineHeight);
        }
      }

      // 3. Отметины попаданий на стенах
      this.renderWallDecals(ctx, dirX, dirY, planeX, planeY, zBuffer, numRays);

      // 4. Спрайты: Бочки, Контейнеры/Аптечки, Объёмные Демоны, Онлайн-игроки и снаряды
      this.renderSprites(ctx, now, dirX, dirY, planeX, planeY, zBuffer, numRays);

      // 5. 3D-ТРАССЕРЫ ПУЛЬ И ПЛАЗМЫ
      this.render3DTracers(ctx, dirX, dirY, planeX, planeY, zBuffer, numRays);

      // 6. 3D-ИСКРЫ РИКОШЕТОВ И ВЗРЫВОВ
      this.render3DParticles(ctx, dirX, dirY, planeX, planeY, zBuffer, numRays);

      // 7. ОРУЖИЕ ОТ ПЕРВОГО ЛИЦА (4 ФОРМЫ)
      this.renderWeaponViewmodel(ctx, now);

      // 8. ОПТИЧЕСКИЙ / КОЛЛИМАТОРНЫЙ ПРИЦЕЛ НА ПКМ
      this.renderAimSightOverlay(ctx);

      // 9. НИЖНИЙ СТАТУС-БАР DOOM (С КРЕДИТАМИ МАГАЗИНА И ЛИЦОМ МОРПЕХА)
      this.renderDoomStatusBar(ctx, now);

      // 10. ВЕРХНИЙ HUD: РАДАР, KILL FEED, БАННЕРЫ И TAB-СЧЁТ
      this.renderTopHud(ctx, now);
    }

    renderFacetedFloor(ctx, W, VH, dirX, dirY, planeX, planeY) {
      const halfH = VH / 2;
      const floorGrad = ctx.createLinearGradient(0, halfH, 0, VH);
      floorGrad.addColorStop(0, '#120d10');
      floorGrad.addColorStop(0.5, '#221a1e');
      floorGrad.addColorStop(1, '#0b0809');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, halfH, W, halfH);

      const rowSteps = 22;
      for (let s = 1; s < rowSteps; s++) {
        const t = s / rowSteps;
        const y = halfH + (t * t) * halfH;
        const rowDist = halfH / Math.max(1, y - halfH);
        const worldStep = (this.player.x * dirX + this.player.y * dirY + rowDist) % 1.0;
        const alpha = 0.08 + t * 0.16;

        ctx.fillStyle = worldStep < 0.5
          ? `rgba(255, 255, 255, ${alpha * 0.32})`
          : `rgba(0, 0, 0, ${alpha * 0.7})`;
        ctx.fillRect(0, y, W, Math.max(1.5, t * 5));
      }

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 1.2;
      const gridCols = 14;
      const yawOffset = ((this.player.angle % (Math.PI / 2)) / (Math.PI / 2)) * (W / gridCols);
      for (let c = -2; c <= gridCols + 2; c++) {
        const topX = W / 2 + (c - gridCols / 2) * 18 - yawOffset * 0.25;
        const botX = W / 2 + (c - gridCols / 2) * 135 - yawOffset * 1.6;
        ctx.beginPath();
        ctx.moveTo(topX, halfH);
        ctx.lineTo(botX, VH);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderDoomSkyline(ctx, W, horizonY) {
      ctx.save();
      const angleOffset = ((this.player.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const shiftX = (angleOffset / (Math.PI * 2)) * W;

      ctx.fillStyle = '#240709';
      for (let rep = -1; rep <= 1; rep++) {
        const baseX = rep * W - shiftX;
        ctx.beginPath();
        ctx.moveTo(baseX, horizonY);
        ctx.lineTo(baseX + W * 0.12, horizonY - 48);
        ctx.lineTo(baseX + W * 0.25, horizonY - 22);
        ctx.lineTo(baseX + W * 0.42, horizonY - 68);
        ctx.lineTo(baseX + W * 0.58, horizonY - 30);
        ctx.lineTo(baseX + W * 0.76, horizonY - 56);
        ctx.lineTo(baseX + W * 0.90, horizonY - 18);
        ctx.lineTo(baseX + W, horizonY - 48);
        ctx.lineTo(baseX + W, horizonY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    renderWallDecals(ctx, dirX, dirY, planeX, planeY, zBuffer, numRays) {
      for (const dc of this.wallDecals) {
        const proj = this.projectWorldPoint(dc.x, dc.y, 0.02, dirX, dirY, planeX, planeY);
        if (!proj) continue;
        const rayIdx = Math.floor((proj.x / this.width) * numRays);
        if (rayIdx >= 0 && rayIdx < numRays && proj.depth <= zBuffer[rayIdx] + 0.15) {
          const alpha = Math.min(0.85, dc.life / 3);
          const rad = Math.max(2, Math.min(9, 14 / proj.depth));
          ctx.fillStyle = `rgba(15, 15, 15, ${alpha})`;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, rad, 0, Math.PI * 2);
          ctx.fill();

          if (dc.life > 6.2) {
            ctx.fillStyle = dc.color;
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, rad * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    render3DTracers(ctx, dirX, dirY, planeX, planeY, zBuffer, numRays) {
      ctx.save();
      for (const tr of this.tracers) {
        const alpha = Math.max(0, tr.life / tr.maxLife);
        const steps = 12;
        let prevPt = null;

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const wx = tr.x1 + (tr.x2 - tr.x1) * t;
          const wy = tr.y1 + (tr.y2 - tr.y1) * t;
          const wz = 0.06 * (1 - t) + 0.02 * t;

          const pt = this.projectWorldPoint(wx, wy, wz, dirX, dirY, planeX, planeY);
          if (!pt) {
            prevPt = null;
            continue;
          }

          const rayIdx = Math.floor((pt.x / this.width) * numRays);
          const occluded = rayIdx >= 0 && rayIdx < numRays && pt.depth > zBuffer[rayIdx] + 0.12;

          if (!occluded && prevPt) {
            const distScale = Math.max(0.55, Math.min(2.4, 4.5 / pt.depth));

            ctx.strokeStyle = tr.glow;
            ctx.globalAlpha = alpha * 0.65;
            ctx.lineWidth = tr.width * 2.5 * distScale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(prevPt.x, prevPt.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();

            ctx.strokeStyle = tr.isPlasma ? tr.color : '#ffffff';
            ctx.globalAlpha = alpha;
            ctx.lineWidth = tr.width * distScale;
            ctx.beginPath();
            ctx.moveTo(prevPt.x, prevPt.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
          }

          prevPt = occluded ? null : pt;
        }
      }
      ctx.restore();
    }

    render3DParticles(ctx, dirX, dirY, planeX, planeY, zBuffer, numRays) {
      ctx.save();
      for (const pt of this.particles) {
        const proj = this.projectWorldPoint(pt.x, pt.y, pt.z, dirX, dirY, planeX, planeY);
        if (!proj) continue;
        const rayIdx = Math.floor((proj.x / this.width) * numRays);
        if (rayIdx >= 0 && rayIdx < numRays && proj.depth <= zBuffer[rayIdx] + 0.1) {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          const r = Math.max(1.5, Math.min(7, 10 / proj.depth));
          ctx.fillRect(proj.x - r / 2, proj.y - r / 2, r, r);
        }
      }
      ctx.restore();
    }
    renderSprites(ctx, now, dirX, dirY, planeX, planeY, zBuffer, numRays) {
      const sprites = [];

      for (const pk of this.pickups) {
        if (pk.respawnAt > now) continue;
        sprites.push({ kind: 'pickup', data: pk, x: pk.x, y: pk.y, dist: Math.hypot(pk.x - this.player.x, pk.y - this.player.y) });
      }

      for (const br of this.barrels) {
        if (br.respawnAt > now) continue;
        sprites.push({ kind: 'barrel', data: br, x: br.x, y: br.y, dist: Math.hypot(br.x - this.player.x, br.y - this.player.y) });
      }

      for (const pr of this.projectiles) {
        sprites.push({ kind: 'projectile', data: pr, x: pr.x, y: pr.y, dist: Math.hypot(pr.x - this.player.x, pr.y - this.player.y) });
      }

      for (const bot of this.bots) {
        if (bot.deadUntil > now) continue;
        sprites.push({ kind: 'demon', data: bot, x: bot.x, y: bot.y, dist: Math.hypot(bot.x - this.player.x, bot.y - this.player.y) });
      }

      for (const rp of this.remotePlayers.values()) {
        if (rp.hp <= 0) continue;
        sprites.push({ kind: 'marine', data: rp, x: rp.x, y: rp.y, dist: Math.hypot(rp.x - this.player.x, rp.y - this.player.y) });
      }

      sprites.sort((a, b) => b.dist - a.dist);

      const invDet = 1.0 / (planeX * dirY - dirX * planeY);
      const VH = this.viewHeight;

      for (const sp of sprites) {
        const relX = sp.x - this.player.x;
        const relY = sp.y - this.player.y;
        const transformX = invDet * (dirY * relX - dirX * relY);
        const transformY = invDet * (-planeY * relX + planeX * relY);
        if (transformY <= 0.12) continue;

        const screenX = Math.floor((this.width / 2) * (1 + transformX / transformY));
        const spriteHeight = Math.abs(Math.floor(VH / transformY));
        const spriteTop = Math.floor(VH / 2 - spriteHeight / 2);

        const centerRay = Math.floor((screenX / this.width) * numRays);
        if (centerRay >= 0 && centerRay < numRays && transformY > zBuffer[centerRay] + 0.25) {
          continue;
        }

        if (sp.kind === 'pickup') {
          this.drawPickupSprite(ctx, sp.data, screenX, spriteTop, spriteHeight, now);
        } else if (sp.kind === 'barrel') {
          this.drawBarrelSprite(ctx, screenX, spriteTop, spriteHeight, now);
        } else if (sp.kind === 'projectile') {
          this.drawProjectileSprite(ctx, sp.data, screenX, spriteTop + spriteHeight / 2, spriteHeight);
        } else if (sp.kind === 'demon') {
          this.drawVolumetricDemonSprite(ctx, sp.data, screenX, spriteTop, spriteHeight, now);
        } else if (sp.kind === 'marine') {
          this.drawVolumetricMarineSprite(ctx, sp.data, screenX, spriteTop, spriteHeight);
        }
      }
    }

    drawBarrelSprite(ctx, cx, top, h, now) {
      const bw = h * 0.34;
      const bh = h * 0.44;
      const by = top + h - bh;

      const bodyGrad = ctx.createLinearGradient(cx - bw / 2, by, cx + bw / 2, by);
      bodyGrad.addColorStop(0, '#1f241f');
      bodyGrad.addColorStop(0.35, '#576355');
      bodyGrad.addColorStop(0.75, '#374136');
      bodyGrad.addColorStop(1, '#141814');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, by, bw, bh, 4);
      ctx.fill();

      ctx.fillStyle = '#181c18';
      ctx.fillRect(cx - bw / 2, by + bh * 0.28, bw, bh * 0.08);
      ctx.fillRect(cx - bw / 2, by + bh * 0.66, bw, bh * 0.08);

      const glow = 0.72 + 0.28 * Math.sin(now * 0.008);
      ctx.fillStyle = `rgba(74, 222, 128, ${glow})`;
      ctx.beginPath();
      ctx.ellipse(cx, by + 2, bw * 0.44, bh * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawPickupSprite(ctx, pk, cx, top, h, now) {
      const bob = Math.sin(now * 0.005) * (h * 0.03);
      const size = Math.max(12, h * 0.28);
      const cy = top + h * 0.72 + bob;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, top + h * 0.94, size * 0.6, size * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      const boxGrad = ctx.createLinearGradient(cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2);
      boxGrad.addColorStop(0, '#ffffff');
      boxGrad.addColorStop(0.3, pk.color);
      boxGrad.addColorStop(1, '#111827');

      ctx.fillStyle = boxGrad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(cx - size / 2, cy - size / 2, size, size, 4);
      ctx.fill();
      ctx.stroke();

      if (pk.type === 'medkit') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - size * 0.12, cy - size * 0.32, size * 0.24, size * 0.64);
        ctx.fillRect(cx - size * 0.32, cy - size * 0.12, size * 0.64, size * 0.24);
      } else if (pk.type === 'credits') {
        ctx.fillStyle = '#111827';
        ctx.font = `bold ${Math.max(10, Math.floor(size * 0.55))}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('КР', cx, cy + size * 0.2);
      }
    }

    drawProjectileSprite(ctx, pr, cx, cy, h) {
      const r = Math.max(5, h * pr.radius);
      const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.65);
      grad.addColorStop(0, pr.coreColor);
      grad.addColorStop(0.45, pr.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ======================================================================
       ДЕТАЛИЗИРОВАННЫЕ ОБЪЁМНЫЕ 3D-ВРАГИ (ДЕМОНЫ И ОНЛАЙН-МОРПЕХИ)
       ====================================================================== */
    drawVolumetricDemonSprite(ctx, bot, cx, top, rawH, now) {
      const scale = bot.archetype.scale || 1.0;
      const h = rawH * scale;
      const bodyTop = top + rawH - h;
      const w = h * 0.52;

      ctx.save();
      if (bot.hurtFlash > 0) {
        ctx.filter = 'brightness(2.3) saturate(2)';
      }

      const shadowGrad = ctx.createRadialGradient(cx, bodyTop + h * 0.96, 2, cx, bodyTop + h * 0.96, w * 0.62);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, bodyTop + h * 0.96, w * 0.62, h * 0.075, 0, 0, Math.PI * 2);
      ctx.fill();

      if (bot.archetype.type === 'cacodemon') {
        this.drawDetailedCacodemon(ctx, cx, bodyTop, w, h, now);
      } else {
        this.drawDetailedBipedalDemon(ctx, bot, cx, bodyTop, w, h, now);
      }

      ctx.restore();

      if (h > 24) {
        const barW = Math.max(48, w * 1.15);
        const barY = bodyTop - 16;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.fillRect(cx - barW / 2, barY, barW, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - barW / 2 + 1, barY + 1, (barW - 2) * Math.max(0, bot.hp / bot.maxHp), 4);

        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fecaca';
        ctx.fillText(bot.name, cx, barY - 4);
      }
    }

    drawDetailedCacodemon(ctx, cx, bodyTop, w, h, now) {
      const hover = Math.sin(now * 0.005) * (h * 0.038);
      const cy = bodyTop + h * 0.48 + hover;
      const rad = w * 0.56;

      for (let t = -2; t <= 2; t++) {
        const tx = cx + t * (rad * 0.26);
        const sway = Math.sin(now * 0.007 + t) * (rad * 0.08);
        const tGrad = ctx.createLinearGradient(tx, cy + rad * 0.7, tx + sway, cy + rad * 1.28);
        tGrad.addColorStop(0, '#991b1b');
        tGrad.addColorStop(1, '#450a0a');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(tx - rad * 0.09, cy + rad * 0.72);
        ctx.quadraticCurveTo(tx + sway * 1.4, cy + rad * 1.05, tx + sway, cy + rad * 1.32);
        ctx.quadraticCurveTo(tx + rad * 0.08, cy + rad * 1.02, tx + rad * 0.09, cy + rad * 0.72);
        ctx.fill();
      }

      const hornAngles = [-2.35, -1.9, -1.57, -1.24, -0.78];
      hornAngles.forEach((ang, idx) => {
        const len = idx === 2 ? rad * 0.48 : rad * 0.42;
        const bx = cx + Math.cos(ang) * (rad * 0.86);
        const by = cy + Math.sin(ang) * (rad * 0.86);
        const tipX = cx + Math.cos(ang) * (rad + len);
        const tipY = cy + Math.sin(ang) * (rad + len);

        const hGrad = ctx.createLinearGradient(bx, by, tipX, tipY);
        hGrad.addColorStop(0, '#92400e');
        hGrad.addColorStop(0.5, '#fde68a');
        hGrad.addColorStop(1, '#ffffff');
        ctx.fillStyle = hGrad;

        ctx.beginPath();
        ctx.moveTo(bx - Math.sin(ang) * (rad * 0.11), by + Math.cos(ang) * (rad * 0.11));
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(bx + Math.sin(ang) * (rad * 0.11), by - Math.cos(ang) * (rad * 0.11));
        ctx.closePath();
        ctx.fill();
      });

      const sphereGrad = ctx.createRadialGradient(
        cx - rad * 0.32, cy - rad * 0.35, rad * 0.08,
        cx, cy, rad
      );
      sphereGrad.addColorStop(0, '#f87171');
      sphereGrad.addColorStop(0.42, '#dc2626');
      sphereGrad.addColorStop(0.82, '#7f1d1d');
      sphereGrad.addColorStop(1, '#3b0707');

      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(254, 202, 202, 0.35)';
      ctx.lineWidth = Math.max(1.5, rad * 0.04);
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.97, -0.4, 1.3);
      ctx.stroke();

      ctx.fillStyle = 'rgba(69, 10, 10, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx - rad * 0.34, cy - rad * 0.14, rad * 0.16, rad * 0.09, -0.3, 0, Math.PI * 2);
      ctx.ellipse(cx + rad * 0.34, cy - rad * 0.14, rad * 0.16, rad * 0.09, 0.3, 0, Math.PI * 2);
      ctx.fill();

      const eyeY = cy - rad * 0.32;
      const eyeR = rad * 0.23;
      const eyeGrad = ctx.createRadialGradient(cx, eyeY, 1, cx, eyeY, eyeR);
      eyeGrad.addColorStop(0, '#bbf7d0');
      eyeGrad.addColorStop(0.55, '#22c55e');
      eyeGrad.addColorStop(1, '#14532d');
      ctx.fillStyle = eyeGrad;
      ctx.beginPath();
      ctx.arc(cx, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#022c22';
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, eyeR * 0.22, eyeR * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - eyeR * 0.32, eyeY - eyeR * 0.32, eyeR * 0.18, 0, Math.PI * 2);
      ctx.fill();

      const mouthY = cy + rad * 0.32;
      const mouthW = rad * 0.68;
      const mouthH = rad * 0.31;
      const mawGrad = ctx.createRadialGradient(cx, mouthY, 2, cx, mouthY, mouthW);
      mawGrad.addColorStop(0, '#38bdf8');
      mawGrad.addColorStop(0.55, '#1d4ed8');
      mawGrad.addColorStop(1, '#172554');
      ctx.fillStyle = mawGrad;
      ctx.beginPath();
      ctx.ellipse(cx, mouthY, mouthW, mouthH, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      const teethCount = 6;
      for (let i = 0; i < teethCount; i++) {
        const tx = cx - mouthW * 0.78 + (i / (teethCount - 1)) * (mouthW * 1.56);
        ctx.beginPath();
        ctx.moveTo(tx - mouthW * 0.08, mouthY - mouthH * 0.72);
        ctx.lineTo(tx, mouthY - mouthH * 0.12);
        ctx.lineTo(tx + mouthW * 0.08, mouthY - mouthH * 0.72);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tx - mouthW * 0.07, mouthY + mouthH * 0.72);
        ctx.lineTo(tx, mouthY + mouthH * 0.16);
        ctx.lineTo(tx + mouthW * 0.07, mouthY + mouthH * 0.72);
        ctx.fill();
      }
    }

    drawDetailedBipedalDemon(ctx, bot, cx, bodyTop, w, h, now) {
      const isBaron = bot.archetype.type === 'baron';
      const stride = Math.sin(bot.walkPhase || 0) * (h * 0.025);

      [-1, 1].forEach((side) => {
        const legX = cx + side * (w * 0.19);
        const legY = bodyTop + h * 0.56 + (side === -1 ? stride : -stride);
        const legW = w * 0.21;
        const legH = h * 0.38;

        const legGrad = ctx.createLinearGradient(legX - legW / 2, legY, legX + legW / 2, legY);
        legGrad.addColorStop(0, '#1c1917');
        legGrad.addColorStop(0.4, isBaron ? '#57534e' : '#7c2d12');
        legGrad.addColorStop(1, '#0c0a09');

        ctx.fillStyle = legGrad;
        ctx.beginPath();
        ctx.roundRect(legX - legW / 2, legY, legW, legH, 5);
        ctx.fill();

        ctx.fillStyle = isBaron ? '#a8a29e' : '#b45309';
        ctx.beginPath();
        ctx.arc(legX, legY + legH * 0.36, legW * 0.34, 0, Math.PI * 2);
        ctx.fill();
      });

      const torsoW = isBaron ? w * 0.88 : w * 0.76;
      const torsoH = h * 0.38;
      const torsoY = bodyTop + h * 0.23;

      const torsoGrad = ctx.createLinearGradient(cx - torsoW / 2, torsoY, cx + torsoW / 2, torsoY + torsoH);
      torsoGrad.addColorStop(0, isBaron ? '#dc2626' : '#c2410c');
      torsoGrad.addColorStop(0.45, bot.archetype.colorBody);
      torsoGrad.addColorStop(1, '#290909');

      ctx.fillStyle = torsoGrad;
      ctx.beginPath();
      ctx.moveTo(cx - torsoW * 0.52, torsoY + torsoH * 0.12);
      ctx.lineTo(cx + torsoW * 0.52, torsoY + torsoH * 0.12);
      ctx.lineTo(cx + torsoW * 0.36, torsoY + torsoH);
      ctx.lineTo(cx - torsoW * 0.36, torsoY + torsoH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(254, 215, 170, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx - torsoW * 0.18, torsoY + torsoH * 0.28, torsoW * 0.16, torsoH * 0.13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + torsoW * 0.18, torsoY + torsoH * 0.28, torsoW * 0.16, torsoH * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();

      [-1, 1].forEach((side) => {
        const sx = cx + side * (torsoW * 0.46);
        const sy = torsoY + torsoH * 0.14;
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + side * (w * 0.18), sy - h * 0.08);
        ctx.lineTo(sx - side * (w * 0.04), sy + h * 0.06);
        ctx.closePath();
        ctx.fill();
      });

      [-1, 1].forEach((side) => {
        const armX = cx + side * (torsoW * 0.52);
        const armY = torsoY + torsoH * 0.18;
        const handX = cx + side * (torsoW * 0.62);
        const handY = torsoY + torsoH * 0.72 + (side === 1 ? stride : -stride);

        ctx.strokeStyle = bot.archetype.colorBody;
        ctx.lineWidth = Math.max(4, w * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(armX, armY);
        ctx.lineTo(handX, handY);
        ctx.stroke();

        const auraR = w * (isBaron ? 0.18 : 0.14) * (0.85 + 0.15 * Math.sin(now * 0.01));
        const fireGrad = ctx.createRadialGradient(handX, handY, 1, handX, handY, auraR * 1.5);
        fireGrad.addColorStop(0, '#ffffff');
        fireGrad.addColorStop(0.45, bot.archetype.colorAccent);
        fireGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.arc(handX, handY, auraR * 1.5, 0, Math.PI * 2);
        ctx.fill();
      });

      const headR = w * (isBaron ? 0.24 : 0.21);
      const headY = bodyTop + h * 0.15;

      [-1, 1].forEach((side) => {
        const hx = cx + side * headR * 0.7;
        const hy = headY - headR * 0.35;
        const tipX = cx + side * headR * (isBaron ? 1.85 : 1.45);
        const tipY = headY - headR * (isBaron ? 1.45 : 1.15);

        const hornGrad = ctx.createLinearGradient(hx, hy, tipX, tipY);
        hornGrad.addColorStop(0, '#78350f');
        hornGrad.addColorStop(0.6, '#fde68a');
        hornGrad.addColorStop(1, '#ffffff');
        ctx.fillStyle = hornGrad;

        ctx.beginPath();
        ctx.moveTo(hx - side * headR * 0.25, hy);
        ctx.quadraticCurveTo(hx + side * headR * 0.8, hy - headR * 0.3, tipX, tipY);
        ctx.quadraticCurveTo(hx + side * headR * 0.35, hy - headR * 0.75, hx + side * headR * 0.15, hy - headR * 0.35);
        ctx.closePath();
        ctx.fill();
      });

      const headGrad = ctx.createRadialGradient(cx - headR * 0.25, headY - headR * 0.25, 2, cx, headY, headR);
      headGrad.addColorStop(0, isBaron ? '#ef4444' : '#ea580c');
      headGrad.addColorStop(0.65, bot.archetype.colorBody);
      headGrad.addColorStop(1, '#1c0505');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(cx, headY, headR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isBaron ? '#4ade80' : '#fef08a';
      ctx.beginPath();
      ctx.ellipse(cx - headR * 0.36, headY - headR * 0.08, headR * 0.18, headR * 0.11, 0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + headR * 0.36, headY - headR * 0.08, headR * 0.18, headR * 0.11, -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1f0505';
      ctx.fillRect(cx - headR * 0.42, headY + headR * 0.28, headR * 0.84, headR * 0.26);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - headR * 0.34, headY + headR * 0.28, headR * 0.12, headR * 0.16);
      ctx.fillRect(cx + headR * 0.22, headY + headR * 0.28, headR * 0.12, headR * 0.16);
    }

    drawVolumetricMarineSprite(ctx, rp, cx, top, h) {
      const w = h * 0.48;
      const weapon = WEAPONS[rp.weaponIdx || 0] || WEAPONS[0];

      const shadowGrad = ctx.createRadialGradient(cx, top + h * 0.96, 2, cx, top + h * 0.96, w * 0.56);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, top + h * 0.96, w * 0.56, h * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();

      [-1, 1].forEach((side) => {
        const lx = cx + side * (w * 0.17);
        const ly = top + h * 0.57;
        const lw = w * 0.21;
        const lh = h * 0.37;
        const lGrad = ctx.createLinearGradient(lx - lw / 2, ly, lx + lw / 2, ly);
        lGrad.addColorStop(0, '#052e16');
        lGrad.addColorStop(0.45, '#166534');
        lGrad.addColorStop(1, '#052e16');
        ctx.fillStyle = lGrad;
        ctx.beginPath();
        ctx.roundRect(lx - lw / 2, ly, lw, lh, 4);
        ctx.fill();

        ctx.fillStyle = '#334155';
        ctx.fillRect(lx - lw * 0.38, ly + lh * 0.32, lw * 0.76, lh * 0.16);
      });

      const chestW = w * 0.76;
      const chestH = h * 0.35;
      const chestY = top + h * 0.25;
      const chestGrad = ctx.createLinearGradient(cx - chestW / 2, chestY, cx + chestW / 2, chestY + chestH);
      chestGrad.addColorStop(0, '#22c55e');
      chestGrad.addColorStop(0.5, '#15803d');
      chestGrad.addColorStop(1, '#052e16');

      ctx.fillStyle = chestGrad;
      ctx.beginPath();
      ctx.roundRect(cx - chestW / 2, chestY, chestW, chestH, 6);
      ctx.fill();

      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(cx + side * (chestW * 0.48), chestY + chestH * 0.2, w * 0.16, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#14532d';
      ctx.fillRect(cx - chestW * 0.32, chestY + chestH * 0.16, chestW * 0.64, chestH * 0.44);

      const headR = w * 0.23;
      const headY = top + h * 0.16;
      const helmGrad = ctx.createRadialGradient(cx - headR * 0.3, headY - headR * 0.3, 2, cx, headY, headR);
      helmGrad.addColorStop(0, '#4ade80');
      helmGrad.addColorStop(0.55, '#15803d');
      helmGrad.addColorStop(1, '#052e16');

      ctx.fillStyle = helmGrad;
      ctx.beginPath();
      ctx.arc(cx, headY, headR, 0, Math.PI * 2);
      ctx.fill();

      const visorGrad = ctx.createLinearGradient(cx - headR * 0.65, headY, cx + headR * 0.65, headY);
      visorGrad.addColorStop(0, '#ca8a04');
      visorGrad.addColorStop(0.4, '#fef08a');
      visorGrad.addColorStop(1, '#a16207');
      ctx.fillStyle = visorGrad;
      ctx.beginPath();
      ctx.roundRect(cx - headR * 0.68, headY - headR * 0.18, headR * 1.36, headR * 0.42, 4);
      ctx.fill();

      ctx.fillStyle = weapon.isPlasma ? '#0284c7' : '#1e293b';
      ctx.fillRect(cx - w * 0.05, top + h * 0.40, w * 0.52, h * 0.09);
      if (weapon.isPlasma) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cx + w * 0.1, top + h * 0.41, w * 0.24, h * 0.04);
      }

      if (h > 24) {
        const barW = Math.max(50, w * 1.25);
        const barY = top - 16;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.fillRect(cx - barW / 2, barY, barW, 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(cx - barW / 2 + 1, barY + 1, (barW - 2) * Math.max(0, rp.hp / 100), 4);

        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`${rp.name} [${weapon.shortName}]`, cx, barY - 4);
      }
    }

    /* ======================================================================
       4 РАЗНЫЕ ФОРМЫ ОРУЖИЯ ОТ ПЕРВОГО ЛИЦА + ЦЕНТРИРОВАНИЕ ПРИ ПРИЦЕЛИВАНИИ
       ====================================================================== */
    renderWeaponViewmodel(ctx, now) {
      const w = WEAPONS[this.player.weaponIdx];
      const W = this.width;
      const VH = this.viewHeight;

      const bobAmp = 1 - this.adsProgress * 0.82;
      const bobX = Math.cos(this.player.bobPhase) * 9 * bobAmp;
      const bobY = Math.abs(Math.sin(this.player.bobPhase)) * 8 * bobAmp;
      const reloadDrop = this.player.reloading
        ? Math.sin(((this.player.reloadEnd - now) / w.reloadTime) * Math.PI) * 75
        : 0;

      const hipX = W * 0.64;
      const adsX = W * 0.50;
      const baseX = hipX + (adsX - hipX) * this.adsProgress + bobX;

      const hipY = VH + 14;
      const adsY = VH - 8;
      const baseY = hipY + (adsY - hipY) * this.adsProgress + bobY + this.player.recoilOffset + reloadDrop;

      ctx.save();
      ctx.translate(baseX, baseY);

      if (this.player.muzzleFlash > 0.1) {
        const flashRadius = (w.id === 'shotgun' ? 68 : 44) * this.player.muzzleFlash;
        const flashY = w.id === 'chaingun' ? -155 : -145;
        const grad = ctx.createRadialGradient(0, flashY, 4, 0, flashY, flashRadius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, w.tracerColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, flashY, flashRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (w.id === 'pistol') {
        this.drawPistolShape(ctx);
      } else if (w.id === 'shotgun') {
        this.drawSuperShotgunShape(ctx, reloadDrop > 10);
      } else if (w.id === 'chaingun') {
        this.drawChaingunShape(ctx);
      } else if (w.id === 'plasma') {
        this.drawPlasmaRifleShape(ctx, now);
      }

      ctx.restore();
    }

    drawPistolShape(ctx) {
      const slideBack = this.player.recoilOffset * 0.7;

      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.roundRect(-34, -56, 68, 76, 12);
      ctx.fill();

      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(-24, -48);
      ctx.lineTo(-18, -118);
      ctx.lineTo(18, -118);
      ctx.lineTo(24, -48);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(0, slideBack);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-19, -56);
      ctx.lineTo(-14, -142);
      ctx.lineTo(14, -142);
      ctx.lineTo(19, -56);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-7, -142, 14, 84);

      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-2, -144, 4, 8);
      ctx.fillRect(-11, -62, 4, 5);
      ctx.fillRect(7, -62, 4, 5);
      ctx.restore();
    }

    drawSuperShotgunShape(ctx, isBrokenOpen) {
      ctx.save();
      if (isBrokenOpen) {
        ctx.rotate(-0.14);
      }

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(-48, -76, 96, 86, 10);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      for (let y = -66; y <= -24; y += 12) {
        ctx.fillRect(-44, y, 88, 4);
      }

      ctx.fillStyle = '#334155';
      ctx.fillRect(-42, -152, 39, 98);
      ctx.fillRect(3, -152, 39, 98);

      ctx.fillStyle = '#64748b';
      ctx.fillRect(-34, -152, 10, 96);
      ctx.fillRect(11, -152, 10, 96);

      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(-22.5, -152, 15, 0, Math.PI * 2);
      ctx.arc(22.5, -152, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-4, -152, 8, 96);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -152, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-45, -62, 90, 26);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-26, -72, 10, 14);
      ctx.fillRect(16, -72, 10, 14);

      ctx.restore();
    }

    drawChaingunShape(ctx) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-56, -78, 112, 92, 10);
      ctx.fill();

      ctx.fillStyle = '#b45309';
      ctx.fillRect(48, -68, 34, 52);
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(40, -62 + i * 11, 16, 5);
      }

      const spin = this.player.barrelSpinAngle;
      const barrelOffsets = [
        Math.cos(spin) * 18,
        Math.cos(spin + Math.PI / 2) * 18,
        Math.cos(spin + Math.PI) * 18,
        Math.cos(spin + (3 * Math.PI) / 2) * 18
      ];

      barrelOffsets.sort((a, b) => a - b);
      for (const ox of barrelOffsets) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(ox - 7, -166, 14, 96);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(ox - 3, -166, 4, 96);
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-30, -154, 60, 11);
      ctx.fillRect(-32, -116, 64, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-28, -113, 56, 4);
    }

    drawPlasmaRifleShape(ctx, now) {
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.01);

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-46, 10);
      ctx.lineTo(-38, -88);
      ctx.lineTo(38, -88);
      ctx.lineTo(46, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-34, -84);
      ctx.lineTo(-24, -158);
      ctx.lineTo(-10, -158);
      ctx.lineTo(-14, -84);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(34, -84);
      ctx.lineTo(24, -158);
      ctx.lineTo(10, -158);
      ctx.lineTo(14, -84);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
      for (let y = -144; y <= -96; y += 14) {
        ctx.fillRect(-29, y, 13, 5);
        ctx.fillRect(16, y, 13, 5);
      }

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(-12, -138, 24, 56, 8);
      ctx.fill();

      ctx.fillStyle = `rgba(224, 242, 254, ${pulse})`;
      ctx.beginPath();
      ctx.roundRect(-6, -132, 12, 44, 5);
      ctx.fill();
    }

    /* ======================================================================
       ПРИЦЕЛ НА ПРАВУЮ КНОПКУ МЫШИ (ADS — КОЛЛИМАТОР / ОПТИЧЕСКИЙ ВИЗИР)
       ====================================================================== */
    renderAimSightOverlay(ctx) {
      const W = this.width;
      const VH = this.viewHeight;
      const cx = W / 2;
      const cy = VH / 2;
      const w = WEAPONS[this.player.weaponIdx];

      const aimTarget = this.findRayEntityHit(this.player.x, this.player.y, this.player.angle, w.range);
      const onEnemy = Boolean(aimTarget);

      if (this.adsProgress < 0.85) {
        const hipAlpha = 1 - this.adsProgress;
        const spreadGap = (this.player.reloading ? 24 : 9 + this.player.recoilOffset * 0.55) * hipAlpha;
        ctx.save();
        ctx.globalAlpha = hipAlpha;
        ctx.strokeStyle = onEnemy ? '#ef4444' : '#4ade80';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(cx - spreadGap - 9, cy);
        ctx.lineTo(cx - spreadGap, cy);
        ctx.moveTo(cx + spreadGap, cy);
        ctx.lineTo(cx + spreadGap + 9, cy);
        ctx.moveTo(cx, cy - spreadGap - 9);
        ctx.lineTo(cx, cy - spreadGap);
        ctx.moveTo(cx, cy + spreadGap);
        ctx.lineTo(cx, cy + spreadGap + 9);
        ctx.stroke();
        ctx.restore();
      }

      if (this.adsProgress > 0.05) {
        const a = this.adsProgress;
        const ringRadius = 128 - a * 26;
        const reticleColor = onEnemy ? '#ef4444' : (w.isPlasma ? '#38bdf8' : '#4ade80');

        ctx.save();
        ctx.globalAlpha = a;

        const vig = ctx.createRadialGradient(cx, cy, ringRadius * 0.9, cx, cy, W * 0.58);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(5, 5, 8, 0.58)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, VH);

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = reticleColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius - 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx - ringRadius + 8, cy);
        ctx.lineTo(cx - 14, cy);
        ctx.moveTo(cx + 14, cy);
        ctx.lineTo(cx + ringRadius - 8, cy);
        ctx.moveTo(cx, cy + 14);
        ctx.lineTo(cx, cy + ringRadius - 8);
        ctx.stroke();

        for (let step = 1; step <= 3; step++) {
          const ty = cy + 18 + step * 14;
          const tw = 12 - step * 2.5;
          ctx.beginPath();
          ctx.moveTo(cx - tw, ty);
          ctx.lineTo(cx + tw, ty);
          ctx.stroke();
        }

        ctx.fillStyle = reticleColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = reticleColor;
        ctx.fillText(`ADS ZOOM ${w.zoomLabel}`, cx + ringRadius + 12, cy - 6);
        if (onEnemy) {
          ctx.fillStyle = '#fca5a5';
          ctx.fillText(`ЦЕЛЬ: ${aimTarget.entity.name || 'ОБЪЕКТ'}`, cx + ringRadius + 12, cy + 12);
        }

        ctx.restore();
      }

      if (this.player.hitMarkerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.player.hitMarkerTimer * 5);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.6;
        const m1 = 7;
        const m2 = 16;
        ctx.beginPath();
        ctx.moveTo(cx - m2, cy - m2); ctx.lineTo(cx - m1, cy - m1);
        ctx.moveTo(cx + m2, cy - m2); ctx.lineTo(cx + m1, cy - m1);
        ctx.moveTo(cx - m2, cy + m2); ctx.lineTo(cx - m1, cy + m1);
        ctx.moveTo(cx + m2, cy + m2); ctx.lineTo(cx + m1, cy + m1);
        ctx.stroke();
        ctx.restore();
      }
    }

    /* ======================================================================
       НИЖНИЙ СТАТУС-БАР DOOM (С БАЛАНСОМ КРЕДИТОВ, ARMS 1-4 И ПОРТРЕТОМ)
       ====================================================================== */
    renderDoomStatusBar(ctx, now) {
      const W = this.width;
      const Y = this.viewHeight;
      const H = this.hudHeight;
      const w = WEAPONS[this.player.weaponIdx];
      const st = this.ammoState[this.player.weaponIdx];

      const barGrad = ctx.createLinearGradient(0, Y, 0, Y + H);
      barGrad.addColorStop(0, '#374151');
      barGrad.addColorStop(0.5, '#1f2937');
      barGrad.addColorStop(1, '#111827');
      ctx.fillStyle = barGrad;
      ctx.fillRect(0, Y, W, H);

      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, Y + 1, W - 2, H - 2);

      const drawPanelBox = (bx, bw, title, valueText, valueColor) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx, Y + 6, bw, H - 12);
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, Y + 6, bw, H - 12);

        ctx.textAlign = 'center';
        ctx.font = 'bold 24px monospace';
        ctx.fillStyle = valueColor;
        ctx.fillText(valueText, bx + bw / 2, Y + 39);

        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#9ca3af';
        ctx.fillText(title, bx + bw / 2, Y + 61);
      };

      const ammoStr = this.player.reloading
        ? 'ПЕРЕЗ.'
        : (w.infiniteAmmo ? `${st.clip}/∞` : `${st.clip}/${st.reserve}`);
      drawPanelBox(12, 160, `AMMO • ${w.shortName}`, ammoStr, st.clip <= 2 ? '#f87171' : '#ef4444');

      drawPanelBox(182, 145, 'HEALTH', `${this.player.hp}%`, this.player.hp <= 30 ? '#f87171' : '#ef4444');

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(337, Y + 6, 134, H - 12);
      ctx.strokeStyle = '#4b5563';
      ctx.strokeRect(337, Y + 6, 134, H - 12);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#9ca3af';
      ctx.textAlign = 'center';
      ctx.fillText('ARMS • [B] МАГАЗИН', 404, Y + 61);

      for (let i = 0; i < 4; i++) {
        const sx = 349 + i * 29;
        const unlocked = this.unlockedWeapons[i];
        const active = unlocked && i === this.player.weaponIdx;
        ctx.fillStyle = active ? '#b91c1c' : (unlocked ? '#1e293b' : '#090d16');
        ctx.fillRect(sx, Y + 14, 23, 26);
        ctx.font = 'bold 14px monospace';
        ctx.fillStyle = active ? '#fef08a' : (unlocked ? '#94a3b8' : '#475569');
        ctx.fillText(unlocked ? String(i + 1) : '🔒', sx + 11.5, Y + 32);
      }

      this.drawDoomMarinePortrait(ctx, W / 2 - 36, Y + 5, 72, H - 10);

      drawPanelBox(W / 2 + 46, 145, 'ARMOR', `${this.player.armor}%`, '#38bdf8');
      drawPanelBox(W / 2 + 201, 165, 'КРЕДИТЫ [B]', `${this.player.credits} КР`, '#facc15');
      drawPanelBox(W - 162, 150, 'ФРАГИ / KILLS', `${this.player.kills}`, '#4ade80');
    }

    drawDoomMarinePortrait(ctx, x, y, w, h) {
      ctx.save();
      ctx.fillStyle = '#090d16';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      const cx = x + w / 2;
      const cy = y + h / 2 + 2;

      ctx.fillStyle = '#e5b887';
      ctx.beginPath();
      ctx.roundRect(cx - 17, cy - 22, 34, 42, 8);
      ctx.fill();

      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.roundRect(cx - 18, cy - 25, 36, 11, 5);
      ctx.fill();

      ctx.fillStyle = '#290f02';
      if (this.player.evilGrinTimer > 0) {
        ctx.fillRect(cx - 13, cy - 9, 10, 3);
        ctx.fillRect(cx + 3, cy - 9, 10, 3);
      } else {
        ctx.fillRect(cx - 13, cy - 11, 10, 3);
        ctx.fillRect(cx + 3, cy - 11, 10, 3);
      }

      const eyeShift = this.player.faceLookDir * 2.5;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 12, cy - 6, 8, 5);
      ctx.fillRect(cx + 4, cy - 6, 8, 5);

      ctx.fillStyle = this.player.evilGrinTimer > 0 ? '#facc15' : '#1e293b';
      ctx.fillRect(cx - 9 + eyeShift, cy - 6, 4, 5);
      ctx.fillRect(cx + 7 + eyeShift, cy - 6, 4, 5);

      if (this.player.hp < 70) {
        ctx.strokeStyle = '#b91c1c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy + 2);
        ctx.lineTo(cx - 7, cy + 9);
        ctx.stroke();
      }
      if (this.player.hp < 40) {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(cx + 6, cy + 3, 5, 11);
      }

      if (this.player.ouchTimer > 0) {
        ctx.fillStyle = '#450a0a';
        ctx.beginPath();
        ctx.arc(cx, cy + 11, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.player.evilGrinTimer > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 11, cy + 8, 22, 6);
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 11, cy + 8, 22, 6);
      } else {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(cx - 8, cy + 10, 16, 3);
      }

      ctx.restore();
    }

    renderTopHud(ctx, now) {
      const W = this.width;
      const VH = this.viewHeight;

      if (this.player.damageFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${this.player.damageFlash * 0.45})`;
        ctx.fillRect(0, 0, W, VH);
      }
      if (this.player.healFlash > 0) {
        ctx.fillStyle = `rgba(34, 197, 94, ${this.player.healFlash * 0.3})`;
        ctx.fillRect(0, 0, W, VH);
      }

      const radarMap = this.getCurrentMap();
      const mapH = radarMap.length;
      const mapW = radarMap[0].length;
      const radarSize = 136;
      const pad = 12;
      const cell = radarSize / mapW;

      ctx.fillStyle = 'rgba(12, 6, 8, 0.8)';
      ctx.fillRect(pad, pad, radarSize, radarSize);
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad, pad, radarSize, radarSize);

      for (let y = 0; y < mapH; y++) {
        for (let x = 0; x < mapW; x++) {
          const val = (radarMap[y] && radarMap[y][x]) || 0;
          if (val > 0) {
            ctx.fillStyle = val === 2 ? '#991b1b' : (val === 5 ? '#ea580c' : '#4b5563');
            ctx.fillRect(pad + x * cell, pad + y * cell, cell, cell);
          }
        }
      }

      for (const tr of this.tracers) {
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pad + tr.x1 * cell, pad + tr.y1 * cell);
        ctx.lineTo(pad + tr.x2 * cell, pad + tr.y2 * cell);
        ctx.stroke();
      }

      for (const br of this.barrels) {
        if (br.respawnAt > now) continue;
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(pad + br.x * cell - 2, pad + br.y * cell - 2, 4, 4);
      }

      for (const bot of this.bots) {
        if (bot.deadUntil > now) continue;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(pad + bot.x * cell, pad + bot.y * cell, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const rp of this.remotePlayers.values()) {
        if (rp.hp <= 0) continue;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pad + rp.x * cell, pad + rp.y * cell, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const px = pad + this.player.x * cell;
      const py = pad + this.player.y * cell;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(this.player.angle) * 10, py + Math.sin(this.player.angle) * 10);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fill();

      this.killFeed = this.killFeed.filter((k) => k.expires > now);
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      this.killFeed.forEach((item, idx) => {
        const ky = 16 + idx * 24;
        const tw = ctx.measureText(item.text).width + 18;
        ctx.fillStyle = 'rgba(18, 8, 10, 0.78)';
        ctx.fillRect(W - 14 - tw, ky, tw, 20);
        ctx.fillStyle = '#fecaca';
        ctx.fillText(item.text, W - 22, ky + 14);
      });

      if (this.player.hudBannerUntil > now && this.player.hudBannerText) {
        ctx.save();
        ctx.font = 'bold 13px sans-serif';
        const bw = ctx.measureText(this.player.hudBannerText).width + 28;
        const bx = (W - bw) / 2;
        const by = 18;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(bx, by, bw, 28);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, bw, 28);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(this.player.hudBannerText, W / 2, by + 18);
        ctx.restore();
      }

      if (this.player.deadUntil > now) {
        const sec = ((this.player.deadUntil - now) / 1000).toFixed(1);
        ctx.fillStyle = 'rgba(69, 10, 10, 0.75)';
        ctx.fillRect(0, 0, W, VH);
        ctx.textAlign = 'center';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillStyle = '#fecaca';
        ctx.fillText('МОРПЕХ ПОВЕРЖЕН', W / 2, VH / 2 - 12);
        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`Возрождение в секторе через ${sec} сек...`, W / 2, VH / 2 + 22);
      }

      if (this.showScoreboard) {
        this.renderScoreboardOverlay(ctx, W, VH);
      }
    }

    renderScoreboardOverlay(ctx, W, VH) {
      const rows = this.getAllCombatants();
      const boxW = 540;
      const boxH = 74 + rows.length * 28;
      const bx = (W - boxW) / 2;
      const by = (VH - boxH) / 2;

      ctx.fillStyle = 'rgba(15, 7, 9, 0.92)';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.textAlign = 'left';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`DOOM: СЕКТОР «${this.net.room}»`, bx + 18, by + 28);

      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('БОЕЦ / ДЕМОН', bx + 18, by + 54);
      ctx.fillText('ОТРЯД', bx + 280, by + 54);
      ctx.fillText('ФРАГИ', bx + 400, by + 54);
      ctx.fillText('СМЕРТИ', bx + 470, by + 54);

      rows.forEach((r, idx) => {
        const ry = by + 78 + idx * 28;
        if (r.isMe) {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
          ctx.fillRect(bx + 10, ry - 17, boxW - 20, 24);
        }
        ctx.fillStyle = r.isBot ? '#fca5a5' : '#ffffff';
        ctx.fillText(r.name, bx + 18, ry);
        ctx.fillStyle = '#d1d5db';
        ctx.fillText(r.group, bx + 280, ry);
        ctx.fillStyle = '#4ade80';
        ctx.fillText(String(r.kills), bx + 408, ry);
        ctx.fillStyle = '#f87171';
        ctx.fillText(String(r.deaths), bx + 478, ry);
      });
    }

    getAllCombatants() {
      const list = [
        {
          id: this.player.id,
          name: `${this.player.name} (Вы)`,
          group: this.player.group,
          kills: this.player.kills,
          deaths: this.player.deaths,
          isMe: true,
          isBot: false
        }
      ];
      for (const rp of this.remotePlayers.values()) {
        list.push({
          id: rp.id,
          name: rp.name,
          group: rp.group,
          kills: rp.kills,
          deaths: rp.deaths,
          isMe: false,
          isBot: false
        });
      }
      for (const bot of this.bots) {
        list.push({
          id: bot.id,
          name: bot.name,
          group: bot.group,
          kills: bot.kills,
          deaths: bot.deaths,
          isMe: false,
          isBot: true
        });
      }
      list.sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
      return list;
    }

    updateScoreboardUI() {
      const tbody = document.getElementById('scoreboardBody');
      if (!tbody) return;
      const list = this.getAllCombatants();
      document.getElementById('onlineCount').textContent = String(1 + this.remotePlayers.size);

      tbody.innerHTML = list.map((item) => {
        const badge = item.isBot ? '<span class="player-tag-bot">ДЕМОН</span>' : '';
        return `<tr class="${item.isMe ? 'is-me' : ''}">
          <td>${this.escapeHtml(item.name)}${badge}</td>
          <td>${this.escapeHtml(item.group)}</td>
          <td><strong>${item.kills}</strong> / ${item.deaths}</td>
        </tr>`;
      }).join('');
    }

    updateNetworkBadge(state, text) {
      const dot = document.getElementById('netDot');
      const label = document.getElementById('netStatusText');
      if (!dot || !label) return;
      dot.className = 'net-dot ' + (state === 'online' ? 'online' : state === 'local' ? 'local' : '');
      label.textContent = text;
    }

    addChatMessage(author, text) {
      const log = document.getElementById('chatLog');
      if (!log) return;
      const div = document.createElement('div');
      div.className = 'chat-msg';
      div.innerHTML = `<span class="chat-msg-author">${this.escapeHtml(author)}:</span> ${this.escapeHtml(text)}`;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    addChatSystem(text) {
      const log = document.getElementById('chatLog');
      if (!log) return;
      const div = document.createElement('div');
      div.className = 'chat-msg chat-msg-system';
      div.textContent = text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.zhgmkDoomArena = new DoomArenaGame();
  });
})();
