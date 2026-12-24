(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});

  MR.WORLD_W = 1400;
  MR.WORLD_H = 800;
  MR.KILL_Y = 960;

  MR.TEAMS = [
    {
      id: 0,
      label: 'И1',
      name: 'Игрок 1',
      accent: '#2563eb',
      accentLight: '#60a5fa',
      accentDark: '#1e3a8a',
      accentSoft: 'rgba(37, 99, 235, 0.18)',
      scarf: '#3b82f6',
      scarfTip: '#dbeafe',
      bulletTint: '#38bdf8',
      hpGrad: ['#3b82f6', '#2563eb'],
    },
    {
      id: 1,
      label: 'И2',
      name: 'Игрок 2',
      accent: '#e11d48',
      accentLight: '#fb7185',
      accentDark: '#881337',
      accentSoft: 'rgba(225, 29, 72, 0.18)',
      scarf: '#f43f5e',
      scarfTip: '#ffe4e6',
      bulletTint: '#fb7185',
      hpGrad: ['#fb7185', '#e11d48'],
    },
  ];

  // 6 insect characters, with bees prominently first and classic honeybee as default
  MR.CHARACTERS = [
    {
      id: 'bee',
      name: 'Пчела',
      title: 'Медонос',
      desc: 'Баланс, мягкий полёт и меткое жало',
      radius: 21,
      voicePitch: 1.0,
      bodyColor: '#fbbf24',
      stripeColor: '#2d1e12',
      accentColor: '#fef08a',
      wingColor: 'rgba(240, 252, 255, 0.82)',
      modifiers: {
        maxHp: 100,
        moveSpeed: 315,
        jumpVel: 545,
        flutterVel: 485,
        maxJumps: 2,
        hoverGravity: 0.42,
        damage: 25,
        fireRate: 2.35,
        bulletSpeed: 820,
        ammo: 4,
        reloadTime: 1.35,
        blockCooldown: 3.1,
        blastScale: 1.0,
      },
      traits: ['Сбалансирована', 'Плавный взмах крыльев'],
    },
    {
      id: 'bumblebee',
      name: 'Шмель',
      title: 'Пушистик',
      desc: 'Крепкий, тяжёлый и с мощной отдачей',
      radius: 24,
      voicePitch: 0.72,
      bodyColor: '#f59e0b',
      stripeColor: '#24170e',
      accentColor: '#fde68a',
      wingColor: 'rgba(245, 250, 255, 0.78)',
      modifiers: {
        maxHp: 128,
        moveSpeed: 282,
        jumpVel: 525,
        flutterVel: 470,
        maxJumps: 2,
        hoverGravity: 0.46,
        damage: 30,
        fireRate: 1.95,
        bulletSpeed: 760,
        ammo: 3,
        reloadTime: 1.45,
        blockCooldown: 3.2,
        knockback: 1.32,
        bulletSize: 1.18,
      },
      traits: ['+28% здоровья', 'Тяжёлые снаряды'],
    },
    {
      id: 'wasp',
      name: 'Оса',
      title: 'Жалица',
      desc: 'Стремительная и очень колючая',
      radius: 19,
      voicePitch: 1.24,
      bodyColor: '#facc15',
      stripeColor: '#1f160c',
      accentColor: '#fef9c3',
      wingColor: 'rgba(255, 250, 225, 0.75)',
      modifiers: {
        maxHp: 88,
        moveSpeed: 360,
        jumpVel: 565,
        flutterVel: 500,
        maxJumps: 2,
        hoverGravity: 0.52,
        damage: 21,
        fireRate: 3.0,
        bulletSpeed: 930,
        ammo: 5,
        reloadTime: 1.2,
        blockCooldown: 3.0,
        bulletSize: 0.9,
      },
      traits: ['+14% скорости', 'Скорострельные жала'],
    },
    {
      id: 'ladybug',
      name: 'Коровка',
      title: 'Панцирь',
      desc: 'Надёжный щит и быстрые отражения',
      radius: 21,
      voicePitch: 0.92,
      bodyColor: '#ef4444',
      stripeColor: '#231715',
      accentColor: '#fee2e2',
      wingColor: 'rgba(255, 240, 235, 0.72)',
      modifiers: {
        maxHp: 114,
        moveSpeed: 298,
        jumpVel: 530,
        flutterVel: 465,
        maxJumps: 2,
        hoverGravity: 0.5,
        damage: 24,
        fireRate: 2.3,
        bulletSpeed: 800,
        ammo: 4,
        reloadTime: 1.32,
        blockCooldown: 2.35,
        parryBonus: 1.65,
      },
      traits: ['-24% кд щита', 'Крепкий панцирь'],
    },
    {
      id: 'dragonfly',
      name: 'Стрекоза',
      title: 'Вихрь',
      desc: 'Три взмаха в воздухе и быстрые стрелы',
      radius: 19,
      voicePitch: 1.35,
      bodyColor: '#14b8a6',
      stripeColor: '#0f2f33',
      accentColor: '#99f6e4',
      wingColor: 'rgba(210, 255, 250, 0.8)',
      modifiers: {
        maxHp: 85,
        moveSpeed: 342,
        jumpVel: 540,
        flutterVel: 475,
        maxJumps: 3,
        hoverGravity: 0.36,
        damage: 22,
        fireRate: 2.5,
        bulletSpeed: 980,
        ammo: 4,
        reloadTime: 1.28,
        blockCooldown: 3.15,
      },
      traits: ['+1 взмах крыльев', 'Быстрые стрелы'],
    },
    {
      id: 'moth',
      name: 'Мотылёк',
      title: 'Пыльца',
      desc: 'Мягко парит и бьёт облаками пыльцы',
      radius: 21,
      voicePitch: 0.86,
      bodyColor: '#e9d5ff',
      stripeColor: '#4c3563',
      accentColor: '#fef3c7',
      wingColor: 'rgba(255, 245, 252, 0.88)',
      modifiers: {
        maxHp: 98,
        moveSpeed: 300,
        jumpVel: 525,
        flutterVel: 460,
        maxJumps: 2,
        hoverGravity: 0.24,
        damage: 24,
        fireRate: 2.2,
        bulletSpeed: 760,
        ammo: 4,
        reloadTime: 1.35,
        blockCooldown: 3.0,
        blastScale: 1.22,
      },
      traits: ['Парение на крыльях', '+22% радиус пыльцы'],
    },
  ];

  MR.CHAR_BY_ID = Object.fromEntries(MR.CHARACTERS.map((c) => [c.id, c]));

  MR.RARITIES = {
    common: {
      label: 'Обычная',
      border: '#d6a449',
      badgeBg: '#fef3c7',
      badgeText: '#92400e',
      glow: 'rgba(245, 158, 11, 0.26)',
      headerBg: 'linear-gradient(135deg, #fffbeb 0%, #fde68a 100%)',
    },
    rare: {
      label: 'Редкая',
      border: '#0ea5e9',
      badgeBg: '#e0f2fe',
      badgeText: '#075985',
      glow: 'rgba(14, 165, 233, 0.32)',
      headerBg: 'linear-gradient(135deg, #f0f9ff 0%, #bae6fd 100%)',
    },
    epic: {
      label: 'Эпическая',
      border: '#9333ea',
      badgeBg: '#f3e8ff',
      badgeText: '#6b21a8',
      glow: 'rgba(147, 51, 234, 0.38)',
      headerBg: 'linear-gradient(135deg, #faf5ff 0%, #e9d5ff 100%)',
    },
  };

  // 34 stackable ROUNDS-style cards in meadow/bee theme
  MR.CARDS = [
    // === OFFENSE / PROJECTILES ===
    {
      id: 'double_sting',
      name: 'Двойное жало',
      rarity: 'common',
      category: 'offense',
      icon: 'double_sting',
      stats: [
        { text: '+1 снаряд в залпе', kind: 'pos' },
        { text: '+15% перезарядка', kind: 'neg' },
      ],
      apply(s) {
        s.projectiles += 1;
        s.spread = Math.max(s.spread, 0.08) + 0.04;
        s.reloadTime *= 1.15;
      },
    },
    {
      id: 'needle_swarm',
      name: 'Рой игл',
      rarity: 'rare',
      category: 'offense',
      icon: 'needle_swarm',
      stats: [
        { text: '+3 снаряда веером', kind: 'pos' },
        { text: '+2 патрона', kind: 'pos' },
        { text: '-24% урон снаряда', kind: 'neg' },
      ],
      apply(s) {
        s.projectiles += 3;
        s.ammo += 2;
        s.spread = Math.max(s.spread, 0.14) + 0.14;
        s.damage *= 0.76;
      },
    },
    {
      id: 'royal_stinger',
      name: 'Королевское жало',
      rarity: 'rare',
      category: 'offense',
      icon: 'royal_stinger',
      stats: [
        { text: '+85% урон', kind: 'pos' },
        { text: '+45% размер жала', kind: 'pos' },
        { text: '-22% скорострельность', kind: 'neg' },
        { text: '+25% перезарядка', kind: 'neg' },
      ],
      apply(s) {
        s.damage *= 1.85;
        s.bulletSize *= 1.45;
        s.knockback *= 1.45;
        s.fireRate *= 0.78;
        s.reloadTime *= 1.25;
      },
    },
    {
      id: 'swift_wasp',
      name: 'Стрела осы',
      rarity: 'common',
      category: 'offense',
      icon: 'swift_wasp',
      stats: [
        { text: '+55% скорость полёта', kind: 'pos' },
        { text: '+18% урон', kind: 'pos' },
        { text: '-50% падение жала', kind: 'pos' },
      ],
      apply(s) {
        s.bulletSpeed *= 1.55;
        s.damage *= 1.18;
        s.bulletGravity *= 0.5;
      },
    },
    {
      id: 'golden_honey',
      name: 'Крепкий мёд',
      rarity: 'common',
      category: 'offense',
      icon: 'golden_honey',
      stats: [
        { text: '+38% урон', kind: 'pos' },
        { text: '+25% отдача врага', kind: 'pos' },
      ],
      apply(s) {
        s.damage *= 1.38;
        s.knockback *= 1.25;
      },
    },
    {
      id: 'pollen_shotgun',
      name: 'Залп пыльцы',
      rarity: 'rare',
      category: 'offense',
      icon: 'pollen_shotgun',
      stats: [
        { text: '+4 снаряда в залпе', kind: 'pos' },
        { text: '+2 патрона', kind: 'pos' },
        { text: '-38% дальность', kind: 'neg' },
        { text: '-28% урон снаряда', kind: 'neg' },
      ],
      apply(s) {
        s.projectiles += 4;
        s.ammo += 2;
        s.spread = Math.max(s.spread, 0.24) + 0.16;
        s.damage *= 0.72;
        s.bulletLifetime = Math.min(s.bulletLifetime, 1.35);
      },
    },
    {
      id: 'homing_spiral',
      name: 'Чутьё пчелы',
      rarity: 'rare',
      category: 'offense',
      icon: 'homing_spiral',
      stats: [
        { text: 'Самонаведение на врага', kind: 'pos' },
        { text: '+10% урон', kind: 'pos' },
        { text: '-12% скорость снаряда', kind: 'neg' },
      ],
      apply(s) {
        s.homing += 1.0;
        s.damage *= 1.1;
        s.bulletSpeed *= 0.88;
      },
    },
    {
      id: 'dew_ricochet',
      name: 'Рикошет росы',
      rarity: 'common',
      category: 'offense',
      icon: 'dew_ricochet',
      stats: [
        { text: '+3 отскока от стен', kind: 'pos' },
        { text: '+18% урон за отскок', kind: 'pos' },
      ],
      apply(s) {
        s.bounces += 3;
        s.bounceDmgBonus += 0.18;
      },
    },
    {
      id: 'fury_burst',
      name: 'Яростный рой',
      rarity: 'rare',
      category: 'offense',
      icon: 'fury_burst',
      stats: [
        { text: '+65% скорострельность', kind: 'pos' },
        { text: '+4 патрона в обойме', kind: 'pos' },
        { text: '-14% урон', kind: 'neg' },
      ],
      apply(s) {
        s.fireRate *= 1.65;
        s.ammo += 4;
        s.damage *= 0.86;
      },
    },
    {
      id: 'thorn_pierce',
      name: 'Шипастое жало',
      rarity: 'common',
      category: 'offense',
      icon: 'thorn_pierce',
      stats: [
        { text: '+2 пробития насквозь', kind: 'pos' },
        { text: '+28% скорость снаряда', kind: 'pos' },
      ],
      apply(s) {
        s.pierce += 2;
        s.bulletSpeed *= 1.28;
      },
    },

    // === ELEMENTS / EXPLOSIONS / STATUS ===
    {
      id: 'pollen_bomb',
      name: 'Пыльцевая бомба',
      rarity: 'rare',
      category: 'element',
      icon: 'pollen_bomb',
      stats: [
        { text: 'Взрыв облаком пыльцы', kind: 'pos' },
        { text: '+20% урон по площади', kind: 'pos' },
        { text: '-10% скорострельность', kind: 'neg' },
      ],
      apply(s) {
        s.explosionRadius += 72 * s.blastScale;
        s.explosionDmgMult += 0.68;
        s.damage *= 1.1;
        s.fireRate *= 0.9;
      },
    },
    {
      id: 'burdock_split',
      name: 'Осколки репейника',
      rarity: 'epic',
      category: 'element',
      icon: 'burdock_split',
      stats: [
        { text: 'Распад на 3 колючки', kind: 'pos' },
        { text: '+1 отскок', kind: 'pos' },
      ],
      apply(s) {
        s.splitCount += 3;
        s.bounces += 1;
      },
    },
    {
      id: 'nettle_poison',
      name: 'Яд крапивы',
      rarity: 'common',
      category: 'element',
      icon: 'nettle_poison',
      stats: [
        { text: 'Отравление на 4 сек', kind: 'pos' },
        { text: '+8 урон ядом в сек', kind: 'pos' },
      ],
      apply(s) {
        s.poisonDps += 8;
        s.poisonDuration = Math.max(s.poisonDuration, 4.0);
      },
    },
    {
      id: 'sticky_honey',
      name: 'Липкий нектар',
      rarity: 'common',
      category: 'element',
      icon: 'sticky_honey',
      stats: [
        { text: 'Замедляет врага на 42%', kind: 'pos' },
        { text: '+15% размер снаряда', kind: 'pos' },
      ],
      apply(s) {
        s.slowPower = Math.min(0.75, s.slowPower + 0.42);
        s.slowDuration = Math.max(s.slowDuration, 2.6);
        s.bulletSize *= 1.15;
      },
    },
    {
      id: 'storm_pollen',
      name: 'Грозовая пыльца',
      rarity: 'epic',
      category: 'element',
      icon: 'storm_pollen',
      stats: [
        { text: 'Молния бьёт рядом с жалом', kind: 'pos' },
        { text: '+16 урон разрядом', kind: 'pos' },
      ],
      apply(s) {
        s.lightningRadius += 145;
        s.lightningDmg += 16;
      },
    },
    {
      id: 'sun_beam',
      name: 'Солнечный луч',
      rarity: 'epic',
      category: 'element',
      icon: 'sun_beam',
      stats: [
        { text: 'Мгновенный пробивающий луч', kind: 'pos' },
        { text: '+30% урон', kind: 'pos' },
        { text: '-20% скорострельность', kind: 'neg' },
      ],
      apply(s) {
        s.laser += 1;
        s.damage *= 1.3;
        s.fireRate *= 0.8;
      },
    },
    {
      id: 'dandelion_float',
      name: 'Пух одуванчика',
      rarity: 'common',
      category: 'element',
      icon: 'dandelion_float',
      stats: [
        { text: 'Снаряды не падают', kind: 'pos' },
        { text: '+1 отскок', kind: 'pos' },
        { text: '+22% размер жала', kind: 'pos' },
      ],
      apply(s) {
        s.bulletGravity = 0;
        s.bounces += 1;
        s.bulletSize *= 1.22;
      },
    },
    {
      id: 'giant_bud',
      name: 'Большой бутон',
      rarity: 'common',
      category: 'element',
      icon: 'giant_bud',
      stats: [
        { text: '+85% размер снаряда', kind: 'pos' },
        { text: '+32% урон', kind: 'pos' },
        { text: '-18% скорость снаряда', kind: 'neg' },
      ],
      apply(s) {
        s.bulletSize *= 1.85;
        s.damage *= 1.32;
        s.bulletSpeed *= 0.82;
      },
    },
    {
      id: 'meadow_quake',
      name: 'Удар клевера',
      rarity: 'rare',
      category: 'element',
      icon: 'meadow_quake',
      stats: [
        { text: 'Огромная отдача (×2.2)', kind: 'pos' },
        { text: '+25% урон', kind: 'pos' },
        { text: '+20% размер', kind: 'pos' },
      ],
      apply(s) {
        s.knockback *= 2.2;
        s.damage *= 1.25;
        s.bulletSize *= 1.2;
      },
    },
    {
      id: 'acid_dew',
      name: 'Росяная лужица',
      rarity: 'rare',
      category: 'element',
      icon: 'acid_dew',
      stats: [
        { text: 'Оставляет лужу яда на земле', kind: 'pos' },
        { text: '+14 урон/сек в луже', kind: 'pos' },
      ],
      apply(s) {
        s.puddleDps += 14;
        s.puddleRadius += 58 * s.blastScale;
      },
    },

    // === BLOCK / PARRY / SUSTAIN ===
    {
      id: 'rose_thorns',
      name: 'Шипы шиповника',
      rarity: 'common',
      category: 'block',
      icon: 'rose_thorns',
      stats: [
        { text: 'Блок стреляет 5 шипами', kind: 'pos' },
        { text: '-10% кд блока', kind: 'pos' },
      ],
      apply(s) {
        s.blockThorns += 5;
        s.blockCooldown *= 0.9;
      },
    },
    {
      id: 'nectar_heal',
      name: 'Нектарный глоток',
      rarity: 'common',
      category: 'block',
      icon: 'nectar_heal',
      stats: [
        { text: 'Блок лечит +22 HP', kind: 'pos' },
        { text: '-15% кд блока', kind: 'pos' },
      ],
      apply(s) {
        s.blockHeal += 22;
        s.blockCooldown *= 0.85;
      },
    },
    {
      id: 'bee_shockwave',
      name: 'Пчелиная волна',
      rarity: 'rare',
      category: 'block',
      icon: 'bee_shockwave',
      stats: [
        { text: 'Ударная волна при блоке', kind: 'pos' },
        { text: 'Отражает все жала рядом', kind: 'pos' },
      ],
      apply(s) {
        s.blockWave += 1;
        s.blockCooldown *= 0.92;
      },
    },
    {
      id: 'propolis_shell',
      name: 'Прополисный щит',
      rarity: 'common',
      category: 'block',
      icon: 'propolis_shell',
      stats: [
        { text: '-38% перезарядка блока', kind: 'pos' },
        { text: '+22% макс. HP', kind: 'pos' },
      ],
      apply(s) {
        s.blockCooldown *= 0.62;
        s.maxHp *= 1.22;
      },
    },
    {
      id: 'blink_flash',
      name: 'Телепорт-вспышка',
      rarity: 'epic',
      category: 'block',
      icon: 'blink_flash',
      stats: [
        { text: 'Рывок-телепорт при блоке', kind: 'pos' },
        { text: 'Оставляет облако пыльцы', kind: 'pos' },
      ],
      apply(s) {
        s.blockBlink += 195;
        s.blockCooldown *= 0.92;
      },
    },
    {
      id: 'spore_shield',
      name: 'Споровый щит',
      rarity: 'rare',
      category: 'block',
      icon: 'spore_shield',
      stats: [
        { text: 'Ядовитое облако при блоке', kind: 'pos' },
        { text: '+18% макс. HP', kind: 'pos' },
      ],
      apply(s) {
        s.blockCloud += 1;
        s.maxHp *= 1.18;
      },
    },
    {
      id: 'nectar_vamp',
      name: 'Вампиризм нектара',
      rarity: 'rare',
      category: 'block',
      icon: 'nectar_vamp',
      stats: [
        { text: 'Лечит 32% от урона', kind: 'pos' },
        { text: '+10% макс. HP', kind: 'pos' },
      ],
      apply(s) {
        s.lifesteal += 0.32;
        s.maxHp *= 1.1;
      },
    },
    {
      id: 'thick_chitin',
      name: 'Толстый хитин',
      rarity: 'common',
      category: 'block',
      icon: 'thick_chitin',
      stats: [
        { text: '+45% макс. HP', kind: 'pos' },
        { text: '-7% скорость полёта', kind: 'neg' },
      ],
      apply(s) {
        s.maxHp *= 1.45;
        s.moveSpeed *= 0.93;
      },
    },
    {
      id: 'dew_regen',
      name: 'Росяное исцеление',
      rarity: 'common',
      category: 'block',
      icon: 'dew_regen',
      stats: [
        { text: '+7 HP/сек вне боя', kind: 'pos' },
        { text: '+12% макс. HP', kind: 'pos' },
      ],
      apply(s) {
        s.regen += 7;
        s.maxHp *= 1.12;
      },
    },

    // === MOBILITY / AMMO / SUMMON ===
    {
      id: 'twin_wings',
      name: 'Двойные крылья',
      rarity: 'common',
      category: 'mobility',
      icon: 'twin_wings',
      stats: [
        { text: '+2 взмаха в воздухе', kind: 'pos' },
        { text: '+14% скорость', kind: 'pos' },
        { text: '+10% высота прыжка', kind: 'pos' },
      ],
      apply(s) {
        s.maxJumps += 2;
        s.moveSpeed *= 1.14;
        s.jumpVel *= 1.1;
        s.flutterVel *= 1.08;
      },
    },
    {
      id: 'turbo_buzz',
      name: 'Турбо-жужжание',
      rarity: 'common',
      category: 'mobility',
      icon: 'turbo_buzz',
      stats: [
        { text: '+28% скорость', kind: 'pos' },
        { text: '+16% прыжок', kind: 'pos' },
        { text: '-18% перезарядка', kind: 'pos' },
      ],
      apply(s) {
        s.moveSpeed *= 1.28;
        s.jumpVel *= 1.16;
        s.reloadTime *= 0.82;
      },
    },
    {
      id: 'big_honeycomb',
      name: 'Большие соты',
      rarity: 'common',
      category: 'mobility',
      icon: 'big_honeycomb',
      stats: [
        { text: '+5 патронов в обойме', kind: 'pos' },
        { text: '-28% перезарядка', kind: 'pos' },
      ],
      apply(s) {
        s.ammo += 5;
        s.reloadTime *= 0.72;
      },
    },
    {
      id: 'battle_buzz',
      name: 'Боевой азарт',
      rarity: 'rare',
      category: 'mobility',
      icon: 'battle_buzz',
      stats: [
        { text: '+22% скорострельность', kind: 'pos' },
        { text: '+18% скорость', kind: 'pos' },
        { text: '+30% урон при HP < 50%', kind: 'pos' },
      ],
      apply(s) {
        s.fireRate *= 1.22;
        s.moveSpeed *= 1.18;
        s.lowHpRage += 0.3;
      },
    },
    {
      id: 'mini_bees',
      name: 'Верные пчёлки',
      rarity: 'epic',
      category: 'mobility',
      icon: 'mini_bees',
      stats: [
        { text: 'Блок призывает 2 мини-пчёл', kind: 'pos' },
        { text: 'Сами летят и жалят врага', kind: 'pos' },
      ],
      apply(s) {
        s.miniBeesOnBlock += 2;
      },
    },
  ];

  MR.CARD_BY_ID = Object.fromEntries(MR.CARDS.map((c) => [c.id, c]));

  MR.compileStats = function (charDef, cardIds) {
    const m = charDef.modifiers || {};
    const stats = {
      maxHp: m.maxHp ?? 100,
      moveSpeed: m.moveSpeed ?? 315,
      jumpVel: m.jumpVel ?? 540,
      flutterVel: m.flutterVel ?? 480,
      maxJumps: m.maxJumps ?? 2,
      hoverGravity: m.hoverGravity ?? 0.45,
      damage: m.damage ?? 25,
      fireRate: m.fireRate ?? 2.3,
      bulletSpeed: m.bulletSpeed ?? 820,
      bulletGravity: 320,
      bulletSize: m.bulletSize ?? 1.0,
      bulletLifetime: 2.8,
      projectiles: 1,
      spread: 0.02,
      ammo: m.ammo ?? 4,
      reloadTime: m.reloadTime ?? 1.35,
      bounces: 1,
      bounceDmgBonus: 0,
      pierce: 0,
      homing: 0,
      splitCount: 0,
      knockback: m.knockback ?? 1.0,
      blastScale: m.blastScale ?? 1.0,
      explosionRadius: 0,
      explosionDmgMult: 0,
      poisonDps: 0,
      poisonDuration: 0,
      slowPower: 0,
      slowDuration: 0,
      lightningRadius: 0,
      lightningDmg: 0,
      laser: 0,
      puddleDps: 0,
      puddleRadius: 0,
      blockCooldown: m.blockCooldown ?? 3.1,
      parryBonus: m.parryBonus ?? 1.45,
      blockThorns: 0,
      blockHeal: 0,
      blockWave: 0,
      blockBlink: 0,
      blockCloud: 0,
      lifesteal: 0,
      regen: 0,
      lowHpRage: 0,
      miniBeesOnBlock: 0,
    };

    for (const id of cardIds) {
      const card = MR.CARD_BY_ID[id];
      if (card) card.apply(stats);
    }

    // Clamp extreme edges so gameplay stays juicy & responsive
    stats.maxHp = Math.round(Math.max(40, Math.min(800, stats.maxHp)));
    stats.ammo = Math.max(1, Math.min(24, Math.round(stats.ammo)));
    stats.fireRate = Math.max(0.55, Math.min(11, stats.fireRate));
    stats.reloadTime = Math.max(0.32, Math.min(4.0, stats.reloadTime));
    stats.blockCooldown = Math.max(0.75, Math.min(6.0, stats.blockCooldown));
    stats.moveSpeed = Math.max(180, Math.min(580, stats.moveSpeed));
    stats.bulletSpeed = Math.max(360, Math.min(1750, stats.bulletSpeed));
    stats.bulletSize = Math.max(0.65, Math.min(3.4, stats.bulletSize));
    stats.projectiles = Math.max(1, Math.min(12, Math.round(stats.projectiles)));
    stats.bounces = Math.min(12, Math.round(stats.bounces));
    stats.pierce = Math.min(8, Math.round(stats.pierce));
    stats.maxJumps = Math.min(8, Math.round(stats.maxJumps));
    stats.damage = Math.max(4, stats.damage);
    return stats;
  };

  // Lighting mood presets — mature atmospheric Ghibli / Hollow-Knight wild meadow palettes
  MR.MOODS = {
    morning: {
      skyTop: '#314f63',
      skyMid: '#688f96',
      skyBottom: '#cbc7a5',
      sunColor: '#f2e8bf',
      sunGlow: 'rgba(240, 224, 168, 0.32)',
      sunX: 0.78,
      sunY: 0.22,
      cloudColor: '#d9ddd1',
      cloudShadow: '#8ea3a6',
      hillFar: '#516d66',
      hillMid: '#375046',
      hillNear: '#23352c',
      crestColor: '#486b4d',
      mtnColor: '#466873',
      mistColor: 'rgba(205, 214, 192, 0.22)',
      beamColor: 'rgba(245, 232, 182, 0.1)',
      petalColors: ['#e8e3cf', '#c9a653', '#b56e6a', '#9eb5a8'],
      moteColor: 'rgba(242, 222, 150, 0.78)',
      isDusk: false,
    },
    noon: {
      skyTop: '#2e516b',
      skyMid: '#5d8a9c',
      skyBottom: '#bcc9b2',
      sunColor: '#f5ecc9',
      sunGlow: 'rgba(235, 228, 185, 0.28)',
      sunX: 0.56,
      sunY: 0.16,
      cloudColor: '#dde3db',
      cloudShadow: '#8ea5ad',
      hillFar: '#496658',
      hillMid: '#31493c',
      hillNear: '#1f3026',
      crestColor: '#3f6343',
      mtnColor: '#3e6270',
      mistColor: 'rgba(195, 212, 198, 0.2)',
      beamColor: 'rgba(245, 240, 200, 0.08)',
      petalColors: ['#e3dfd0', '#c7a24e', '#a85a52', '#a8b096'],
      moteColor: 'rgba(240, 228, 168, 0.75)',
      isDusk: false,
    },
    golden: {
      skyTop: '#2d2840',
      skyMid: '#784c47',
      skyBottom: '#c99157',
      sunColor: '#f0b86c',
      sunGlow: 'rgba(235, 160, 82, 0.4)',
      sunX: 0.24,
      sunY: 0.26,
      cloudColor: '#d9b796',
      cloudShadow: '#6d4b4a',
      hillFar: '#4f4640',
      hillMid: '#36322c',
      hillNear: '#211f1b',
      crestColor: '#524938',
      mtnColor: '#483a47',
      mistColor: 'rgba(217, 162, 106, 0.18)',
      beamColor: 'rgba(242, 185, 108, 0.12)',
      petalColors: ['#ebd8b2', '#cf9342', '#9e473c', '#b88d68'],
      moteColor: 'rgba(255, 205, 105, 0.88)',
      isDusk: true,
    },
    pond: {
      skyTop: '#24414a',
      skyMid: '#4f787a',
      skyBottom: '#9cb5a6',
      sunColor: '#e4ebd3',
      sunGlow: 'rgba(195, 224, 204, 0.28)',
      sunX: 0.8,
      sunY: 0.2,
      cloudColor: '#c4d4cc',
      cloudShadow: '#668788',
      hillFar: '#375852',
      hillMid: '#243d39',
      hillNear: '#162825',
      crestColor: '#315447',
      mtnColor: '#315359',
      mistColor: 'rgba(176, 204, 192, 0.24)',
      beamColor: 'rgba(210, 235, 215, 0.09)',
      petalColors: ['#c99ba6', '#d8d4ba', '#98b5ad', '#e3e8df'],
      moteColor: 'rgba(215, 240, 195, 0.78)',
      isDusk: false,
    },
  };

  // 10 handcrafted sunlit meadow arenas
  MR.ARENAS = [
    {
      id: 'daisy_meadow',
      name: 'Туманная поляна',
      mood: 'morning',
      spawns: [
        { x: 255, y: 470 },
        { x: 1145, y: 470 },
      ],
      platforms: [
        { x: 110, y: 575, w: 320, h: 72, type: 'grass', deco: ['daisy', 'clover', 'grass'] },
        { x: 970, y: 575, w: 320, h: 72, type: 'grass', deco: ['daisy', 'buttercup', 'grass'] },
        { x: 515, y: 615, w: 370, h: 66, type: 'grass', deco: ['clover', 'grass'] },
        { x: 430, y: 410, w: 175, h: 38, type: 'flower', flowerStyle: 'daisy', stemTo: 790 },
        { x: 795, y: 410, w: 175, h: 38, type: 'flower', flowerStyle: 'daisy', stemTo: 790 },
        { x: 615, y: 265, w: 170, h: 36, type: 'flower', flowerStyle: 'sunflower', stemTo: 620 },
      ],
      bgProps: [
        { type: 'sunflower', x: 170, y: 580, scale: 1.05 },
        { type: 'sunflower', x: 1240, y: 580, scale: 0.95 },
        { type: 'fence', x: 580, y: 620, w: 240 },
      ],
    },
    {
      id: 'honey_sunset',
      name: 'Янтарная пасека',
      mood: 'golden',
      spawns: [
        { x: 230, y: 390 },
        { x: 1170, y: 390 },
      ],
      platforms: [
        { x: 95, y: 495, w: 270, h: 52, type: 'honeycomb' },
        { x: 1035, y: 495, w: 270, h: 52, type: 'honeycomb' },
        { x: 520, y: 530, w: 360, h: 50, type: 'log', deco: ['grass', 'daisy'] },
        { x: 350, y: 340, w: 160, h: 36, type: 'honeycomb' },
        { x: 890, y: 340, w: 160, h: 36, type: 'honeycomb' },
        { x: 620, y: 675, w: 160, h: 40, type: 'mushroom', bouncePower: 790 },
        { x: 675, y: 215, w: 50, h: 190, type: 'fence' },
      ],
      bgProps: [
        { type: 'hive', x: 700, y: 175, scale: 1.1 },
        { type: 'poppy', x: 575, y: 535, scale: 0.9 },
        { type: 'poppy', x: 825, y: 535, scale: 0.85 },
      ],
    },
    {
      id: 'mushroom_glade',
      name: 'Замшелые грибы',
      mood: 'morning',
      spawns: [
        { x: 260, y: 460 },
        { x: 1140, y: 460 },
      ],
      platforms: [
        { x: 100, y: 560, w: 320, h: 68, type: 'grass', deco: ['clover', 'grass'] },
        { x: 980, y: 560, w: 320, h: 68, type: 'grass', deco: ['clover', 'grass'] },
        { x: 485, y: 645, w: 145, h: 40, type: 'mushroom', bouncePower: 790 },
        { x: 770, y: 645, w: 145, h: 40, type: 'mushroom', bouncePower: 790 },
        { x: 605, y: 455, w: 190, h: 46, type: 'log', deco: ['grass'] },
        { x: 245, y: 315, w: 155, h: 36, type: 'mushroom', bouncePower: 720 },
        { x: 1000, y: 315, w: 155, h: 36, type: 'mushroom', bouncePower: 720 },
      ],
      bgProps: [
        { type: 'daisy', x: 195, y: 562, scale: 1.15 },
        { type: 'daisy', x: 1205, y: 562, scale: 1.15 },
        { type: 'buttercup', x: 695, y: 457, scale: 0.9 },
      ],
    },
    {
      id: 'lily_pond',
      name: 'Тихая заводь',
      mood: 'pond',
      isPond: true,
      spawns: [
        { x: 250, y: 495 },
        { x: 1150, y: 495 },
      ],
      platforms: [
        { x: 120, y: 590, w: 260, h: 36, type: 'lily' },
        { x: 1020, y: 590, w: 260, h: 36, type: 'lily' },
        { x: 565, y: 560, w: 270, h: 36, type: 'lily', moving: { ax: 490, ay: 560, bx: 640, by: 560, speed: 0.85, phase: 0 } },
        { x: 380, y: 410, w: 170, h: 36, type: 'flower', flowerStyle: 'lotus', stemTo: 790 },
        { x: 850, y: 410, w: 170, h: 36, type: 'flower', flowerStyle: 'lotus', stemTo: 790 },
        { x: 610, y: 265, w: 180, h: 34, type: 'lily', moving: { ax: 550, ay: 265, bx: 670, by: 300, speed: 0.7, phase: 1.6 } },
      ],
      bgProps: [
        { type: 'cattail', x: 95, y: 690, scale: 1.15 },
        { type: 'cattail', x: 1305, y: 690, scale: 1.2 },
        { type: 'cattail', x: 465, y: 695, scale: 0.85 },
        { type: 'cattail', x: 935, y: 695, scale: 0.9 },
      ],
    },
    {
      id: 'garden_fence',
      name: 'Старый плетень',
      mood: 'noon',
      spawns: [
        { x: 245, y: 510 },
        { x: 1155, y: 510 },
      ],
      platforms: [
        { x: 95, y: 610, w: 1210, h: 68, type: 'grass', deco: ['daisy', 'poppy', 'clover', 'grass'] },
        { x: 672, y: 390, w: 56, h: 226, type: 'fence' },
        { x: 270, y: 430, w: 210, h: 42, type: 'log', deco: ['grass'] },
        { x: 920, y: 430, w: 210, h: 42, type: 'log', deco: ['grass'] },
        { x: 565, y: 255, w: 270, h: 38, type: 'flower', flowerStyle: 'sunflower', stemTo: 400 },
        { x: 460, y: 565, w: 120, h: 34, type: 'mushroom', bouncePower: 710 },
        { x: 820, y: 565, w: 120, h: 34, type: 'mushroom', bouncePower: 710 },
      ],
      bgProps: [
        { type: 'sunflower', x: 155, y: 612, scale: 1.1 },
        { type: 'sunflower', x: 1250, y: 612, scale: 1.1 },
        { type: 'hive', x: 700, y: 365, scale: 0.9 },
      ],
    },
    {
      id: 'dandelion_drift',
      name: 'Ветреный склон',
      mood: 'noon',
      spawns: [
        { x: 220, y: 445 },
        { x: 1180, y: 345 },
      ],
      platforms: [
        { x: 90, y: 545, w: 270, h: 65, type: 'grass', deco: ['buttercup', 'grass'] },
        { x: 1040, y: 445, w: 270, h: 65, type: 'grass', deco: ['daisy', 'grass'] },
        { x: 425, y: 600, w: 210, h: 40, type: 'flower', flowerStyle: 'dandelion', stemTo: 810 },
        { x: 745, y: 520, w: 210, h: 40, type: 'flower', flowerStyle: 'dandelion', stemTo: 810 },
        { x: 405, y: 350, w: 190, h: 36, type: 'flower', flowerStyle: 'dandelion', stemTo: 610 },
        { x: 705, y: 270, w: 175, h: 36, type: 'flower', flowerStyle: 'dandelion', stemTo: 530 },
        { x: 1040, y: 650, w: 200, h: 40, type: 'mushroom', bouncePower: 800 },
      ],
      bgProps: [
        { type: 'fence', x: 140, y: 545, w: 180 },
        { type: 'daisy', x: 1165, y: 448, scale: 1.1 },
      ],
    },
    {
      id: 'hive_arch',
      name: 'Древний улей',
      mood: 'golden',
      spawns: [
        { x: 235, y: 485 },
        { x: 1165, y: 485 },
      ],
      platforms: [
        { x: 120, y: 585, w: 240, h: 52, type: 'honeycomb' },
        { x: 1040, y: 585, w: 240, h: 52, type: 'honeycomb' },
        { x: 495, y: 605, w: 410, h: 52, type: 'honeycomb' },
        { x: 310, y: 385, w: 170, h: 40, type: 'honeycomb' },
        { x: 920, y: 385, w: 170, h: 40, type: 'honeycomb' },
        { x: 560, y: 245, w: 280, h: 48, type: 'honeycomb' },
        { x: 676, y: 455, w: 48, h: 152, type: 'fence' },
      ],
      bgProps: [
        { type: 'hive', x: 700, y: 185, scale: 1.3 },
        { type: 'sunflower', x: 240, y: 588, scale: 0.9 },
        { type: 'sunflower', x: 1160, y: 588, scale: 0.9 },
      ],
    },
    {
      id: 'poppy_canyon',
      name: 'Маковый разлом',
      mood: 'golden',
      spawns: [
        { x: 230, y: 330 },
        { x: 1170, y: 330 },
      ],
      platforms: [
        { x: 95, y: 430, w: 280, h: 64, type: 'grass', deco: ['poppy', 'grass'] },
        { x: 1025, y: 430, w: 280, h: 64, type: 'grass', deco: ['poppy', 'grass'] },
        { x: 255, y: 645, w: 250, h: 58, type: 'grass', deco: ['clover', 'grass'] },
        { x: 895, y: 645, w: 250, h: 58, type: 'grass', deco: ['clover', 'grass'] },
        { x: 560, y: 545, w: 280, h: 40, type: 'flower', flowerStyle: 'poppy', stemTo: 830 },
        { x: 605, y: 300, w: 190, h: 38, type: 'flower', flowerStyle: 'poppy', stemTo: 550 },
        { x: 635, y: 685, w: 130, h: 36, type: 'mushroom', bouncePower: 830 },
      ],
      bgProps: [
        { type: 'poppy', x: 190, y: 432, scale: 1.15 },
        { type: 'poppy', x: 1210, y: 432, scale: 1.15 },
      ],
    },
    {
      id: 'clover_bridge',
      name: 'Дубовый мост',
      mood: 'morning',
      spawns: [
        { x: 245, y: 490 },
        { x: 1155, y: 490 },
      ],
      platforms: [
        { x: 115, y: 590, w: 260, h: 66, type: 'grass', deco: ['clover', 'daisy', 'grass'] },
        { x: 1025, y: 590, w: 260, h: 66, type: 'grass', deco: ['clover', 'daisy', 'grass'] },
        { x: 435, y: 510, w: 530, h: 44, type: 'log', deco: ['clover', 'grass'] },
        { x: 270, y: 320, w: 165, h: 36, type: 'flower', flowerStyle: 'daisy', stemTo: 600 },
        { x: 965, y: 320, w: 165, h: 36, type: 'flower', flowerStyle: 'daisy', stemTo: 600 },
        { x: 590, y: 240, w: 220, h: 36, type: 'log', moving: { ax: 470, ay: 240, bx: 710, by: 240, speed: 0.78, phase: 0.5 } },
        { x: 676, y: 550, w: 48, h: 145, type: 'fence' },
      ],
      bgProps: [
        { type: 'sunflower', x: 485, y: 512, scale: 0.8 },
        { type: 'sunflower', x: 915, y: 512, scale: 0.8 },
      ],
    },
    {
      id: 'royal_sunflowers',
      name: 'Забытые подсолнухи',
      mood: 'noon',
      spawns: [
        { x: 230, y: 475 },
        { x: 1170, y: 475 },
      ],
      platforms: [
        { x: 100, y: 575, w: 260, h: 42, type: 'flower', flowerStyle: 'sunflower', stemTo: 820 },
        { x: 1040, y: 575, w: 260, h: 42, type: 'flower', flowerStyle: 'sunflower', stemTo: 820 },
        { x: 410, y: 430, w: 185, h: 40, type: 'flower', flowerStyle: 'sunflower', stemTo: 820 },
        { x: 805, y: 430, w: 185, h: 40, type: 'flower', flowerStyle: 'sunflower', stemTo: 820 },
        { x: 590, y: 635, w: 220, h: 42, type: 'mushroom', bouncePower: 820 },
        { x: 585, y: 260, w: 230, h: 40, type: 'flower', flowerStyle: 'sunflower', stemTo: 640 },
        { x: 120, y: 315, w: 140, h: 34, type: 'honeycomb' },
        { x: 1140, y: 315, w: 140, h: 34, type: 'honeycomb' },
      ],
      bgProps: [
        { type: 'hive', x: 190, y: 270, scale: 0.8 },
        { type: 'hive', x: 1210, y: 270, scale: 0.8 },
      ],
    },
  ];
})(window);
