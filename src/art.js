(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});
  const INK = '#281a11';
  const LEAF_INK = '#1f3e19';
  const WOOD_INK = '#331f12';
  const HONEY_INK = '#5c2d08';

  function ri(v) {
    return Math.round(v);
  }

  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function pxDisc(ctx, cx, cy, r, color) {
    cx = ri(cx);
    cy = ri(cy);
    r = ri(r);
    if (r <= 0) return;
    ctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy + 0.35));
      ctx.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  }

  function pxEllipse(ctx, cx, cy, rx, ry, color) {
    cx = ri(cx);
    cy = ri(cy);
    rx = Math.max(1, ri(rx));
    ry = Math.max(1, ri(ry));
    ctx.fillStyle = color;
    for (let dy = -ry; dy <= ry; dy++) {
      const frac = 1 - (dy * dy) / (ry * ry + 0.2);
      if (frac < 0) continue;
      const dx = Math.floor(rx * Math.sqrt(frac));
      ctx.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  }

  function pxRing(ctx, cx, cy, r, color) {
    cx = ri(cx);
    cy = ri(cy);
    r = ri(r);
    if (r <= 0) return;
    ctx.fillStyle = color;
    let x = r;
    let y = 0;
    let err = 1 - x;
    while (x >= y) {
      ctx.fillRect(cx + x, cy + y, 1, 1);
      ctx.fillRect(cx + y, cy + x, 1, 1);
      ctx.fillRect(cx - y, cy + x, 1, 1);
      ctx.fillRect(cx - x, cy + y, 1, 1);
      ctx.fillRect(cx - x, cy - y, 1, 1);
      ctx.fillRect(cx - y, cy - x, 1, 1);
      ctx.fillRect(cx + y, cy - x, 1, 1);
      ctx.fillRect(cx + x, cy - y, 1, 1);
      y++;
      if (err < 0) err += 2 * y + 1;
      else {
        x--;
        err += 2 * (y - x + 1);
      }
    }
  }

  function pxLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
    x0 = ri(x0);
    y0 = ri(y0);
    x1 = ri(x1);
    y1 = ri(y1);
    ctx.fillStyle = color;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    const half = Math.floor(thickness / 2);
    let safety = 0;
    while (safety++ < 1400) {
      ctx.fillRect(x0 - half, y0 - half, thickness, thickness);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  function pxBox(ctx, x, y, w, h, fill, border, hiColor, shColor) {
    x = ri(x);
    y = ri(y);
    w = ri(w);
    h = ri(h);
    if (border) {
      ctx.fillStyle = border;
      ctx.fillRect(x + 1, y, w - 2, h);
      ctx.fillRect(x, y + 1, w, h - 2);
      ctx.fillStyle = fill;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      if (hiColor && w > 4) {
        ctx.fillStyle = hiColor;
        ctx.fillRect(x + 1, y + 1, w - 2, 1);
      }
      if (shColor && w > 4 && h > 4) {
        ctx.fillStyle = shColor;
        ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
      }
    } else {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    }
  }

  function bakeSprite(rows, palette, flashColor) {
    const h = rows.length;
    const w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = flashColor || col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  // Handcrafted high-detail 16-bit insect sprites with 4-tone shading, rim light & selective outlines!
  const INSECT_SPRITES = {
    bee: {
      palette: {
        K: '#2a1a10', // outline
        s: '#d97706', // deep honey shade
        y: '#f59e0b', // amber mid-shadow
        Y: '#fbbf24', // golden honey
        L: '#fef08a', // sunlit rim highlight
        W: '#fffdf2', // specular glint
        b: '#3b2414', // chocolate stripe
        B: '#59361d', // warm stripe sheen
        f: '#fde68a', // fluffy thorax ruff
        F: '#fff7d6', // thorax highlight
        p: '#fb7185', // rosy cheek
      },
      body: [
        '......KKKKKKKKKK......',
        '....KKWWLLLLLLYYKK....',
        '...KLBbbYLbbYFFYYYK...',
        '..KLYbbbYbbbYFFFYYYK..',
        '.KLYYbbbYbbbYFFFYYYYK.',
        '.KYYYbBbYbbbYFfFYYYYK.',
        'KKYYYbbbYbbbYfffYYYYKK',
        'KKyyybbbYbbbYfffYYYpKK',
        'KKyyybbbYbbbYyyyYYYpKK',
        '.KyyybbbYbbbyyyyyyyK..',
        '.KssybbbYbbbyssssssK..',
        '..KKsbbbYbbbyssssKK...',
        '...KKsssyyssssssKK....',
        '.....KKKKKKKKKKK......',
      ],
    },
    bumblebee: {
      palette: {
        K: '#24150c',
        s: '#b45309',
        y: '#d97706',
        Y: '#f59e0b',
        L: '#fde68a',
        W: '#fffbeb',
        F: '#fffbeb',
        f: '#fef3c7',
        g: '#e5d5a3',
        b: '#2e1b0f',
        B: '#4a2c18',
        p: '#fb7185',
      },
      body: [
        '.......KKKKKKKKKKK......',
        '....KKKWWLLFFLLYYYKK....',
        '...KLLBBbbbFFFFFYYYYK...',
        '..KLLbbbbbFFFFFFYYYYYK..',
        '.KLbYbbbbbFFFFFFFYYYYYK.',
        '.KYYYbbbbbFFfFFFFYYYYYK.',
        'KKYYYbBbbbFFfFFFFYYYYYKK',
        'KKYYYbbbbbFFfFFFFYYYYpKK',
        'KKyyybbbbbFFgFFFFyyyyyKK',
        'KKyyybbbbbYggyyyyyyyyyKK',
        '.KssybbbbbYssyssssssssK.',
        '.KssybbbbbYssssssssssK..',
        '..KKKbbbbbYssssssssKK...',
        '...KKssssssssssssKKK....',
        '.....KKKKKKKKKKKKK......',
      ],
    },
    wasp: {
      palette: {
        K: '#1f150b',
        s: '#ca8a04',
        y: '#eab308',
        Y: '#facc15',
        L: '#fef08a',
        W: '#ffffff',
        b: '#261a0e',
        B: '#422e19',
        p: '#fb7185',
      },
      body: [
        '........KKKKKKKKKK....',
        '....KKKKWWLLbLLYYYKK..',
        '..KKLbbLLbbYbbYYYYYYK.',
        '.KLYYbbYYbbYbbYYYYYYYK',
        'KKYYYbBYYbbYbbYYYYYYYp',
        'KKyyybbYYbbYbbYYYYYYpK',
        '.KssybbYYbbYbbyyyyyyK.',
        '..KKsbbyybbybssssssK..',
        '...KKssssssssssssKK...',
        '.....KKKKKKKKKKKK.....',
      ],
    },
    ladybug: {
      palette: {
        K: '#231412',
        R: '#ef4444',
        r: '#dc2626',
        d: '#991b1b',
        L: '#fca5a5',
        W: '#ffffff',
        b: '#1f1412',
        h: '#3b2421',
        H: '#573632',
        p: '#fecdd3',
      },
      body: [
        '......KKKKKKKKKK......',
        '....KKWWLLRRRRbbKK....',
        '...KLLRRRRRRbbhhbbK...',
        '..KLRRbbRRRRbbhHhhbK..',
        '.KRRbbRbbRRRbbhhhhhRK.',
        '.KRRRRRbbRRRbbhhhhhRK.',
        'KKRRRRRRRRRRbbhhhhhpK.',
        'KKrRRRbbRRRRbbhhhhhpK.',
        'KKrrRRbbRRrrbbhhhhhK..',
        '.KddRRRRRrrdbbbhhhK...',
        '.KdddrrrdddrrbbbbK....',
        '..KKddddddddbbbbK.....',
        '....KKKKKKKKKKKK......',
      ],
    },
    dragonfly: {
      palette: {
        K: '#0d2c30',
        T: '#14b8a6',
        t: '#0d9488',
        d: '#0f766e',
        L: '#99f6e4',
        W: '#ffffff',
        b: '#134e4a',
        a: '#38bdf8',
        p: '#f472b6',
      },
      body: [
        '............KKKKKKK...',
        'KKKKKKKKKKKKWWLLTTTK..',
        'KbbTTbbTTbbTTaaTTTTTK.',
        'KbbttbbttbbtTTTTTTTpK.',
        'KbbddbbddbbddddddddK..',
        'KKKKKKKKKKKKddddKKK...',
        '............KKKK......',
      ],
    },
    moth: {
      palette: {
        K: '#3c224d',
        W: '#faf5ff',
        L: '#ffffff',
        S: '#e9d5ff',
        d: '#c4b5fd',
        f: '#fef3c7',
        F: '#fffbeb',
        p: '#f9a8d4',
        g: '#d8b4fe',
      },
      body: [
        '......KKKKKKKKKK......',
        '....KKLLWWFFWWSSKK....',
        '...KLLSSSSFFWWWWSSK...',
        '..KLSWSSWWFFWWWWWWWK..',
        '.KWWWWWSSSffWWWWWWWWK.',
        '.KWWWWWSSSffWWWWWWWpK.',
        'KKWWWWSSSgffWWWWWWWpK.',
        'KKdWWWSSggffWWWWdddK..',
        '.KddWWSSggddddddddK...',
        '..KKdddddgddddddKK....',
        '....KKKKKKKKKKKK......',
      ],
    },
  };

  const BAKED_BODIES = {};
  for (const [id, def] of Object.entries(INSECT_SPRITES)) {
    BAKED_BODIES[id] = {
      normal: bakeSprite(def.body, def.palette),
      flash: bakeSprite(def.body, def.palette, '#ffffff'),
      poison: bakeSprite(def.body, def.palette, '#bef264'),
      w: def.body[0].length,
      h: def.body.length,
    };
  }

  const CROWN_SPRITE = bakeSprite(
    [
      '.K...K...K.',
      'KWK.KWK.KWK',
      'KYYKYLYKYYK',
      'KYYLLLLLYYK',
      'KYRYYYYYBYK',
      'KYYYYYYYYYK',
      'KKKKKKKKKKK',
    ],
    { K: INK, Y: '#fbbf24', L: '#fef08a', W: '#ffffff', R: '#f43f5e', B: '#38bdf8' }
  );

  // Rich 16x16 pixel card icons with highlights, shading & rim outlines
  const ICON_GRIDS = {
    stinger_pair: [
      '................',
      '........KKK.....',
      '.KKKKKKKLLWK....',
      '..KYYYYYYOYK....',
      '...KKKKKKOK.....',
      '................',
      '..........KKK...',
      '...KKKKKKKLLWK..',
      '....KYYYYYYOYK..',
      '.....KKKKKKOK...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    swarm: [
      '..........KKK...',
      '....KKKKKKLLWK..',
      '.....KYYYYYYOK..',
      '......KKKKKKK...',
      '............KKK.',
      '......KKKKKKLLWK',
      '.......KYYYYYYOK',
      '........KKKKKKK.',
      '..........KKK...',
      '....KKKKKKLLWK..',
      '.....KYYYYYYOK..',
      '......KKKKKKK...',
      '................',
      '................',
      '................',
      '................',
    ],
    royal_stinger: [
      '...K..KK..K.....',
      '...KYKLLKYK.....',
      '...KYRYYBYK.....',
      '...KKKKKKKK.....',
      '................',
      '..........KKKK..',
      '..KKKKKKKKWLWYK.',
      '.KYYLLLLLLLYYYOK',
      '..KYYYYYYYYYOOK.',
      '...KKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    honey: [
      '.....KKKKKK.....',
      '....KOOOOOOK....',
      '...KKKKKKKKKK...',
      '..KLLWWWWLLYYK..',
      '.KLYYYYYYYYYYOK.',
      '.KLYYLLLLYYYYOK.',
      '.KYYYYYYYYYYOOK.',
      '.KYYYYYYYYYYOOK.',
      '.KYYYYYYYYYYOOK.',
      '..KOOYYYYYYOOK..',
      '...KKOOOOOOKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    bomb: [
      '.......WL.......',
      '.....LLOOLL.....',
      '...LLOOYYOOLL...',
      '..KOOYYYYYYOOK..',
      '..KOYLLWWLYYOK..',
      '.KOOYLLWWLYYOOK.',
      '.KOOYYYYYYYYOOK.',
      '.KOOYYYYYYYYOOK.',
      '..KOOYYYYYYOOK..',
      '..KOOOYYYYOOOK..',
      '...KKOOOOOOKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    lightning: [
      '........KKKKK...',
      '.......KLLWWK...',
      '......KLLYYK....',
      '.....KLLYYK.....',
      '....KLLYYYYKKK..',
      '...KWWYYYYYYYK..',
      '...KKKKKKKKYYK..',
      '........KYYK....',
      '.......KLYK.....',
      '......KLYK......',
      '.....KYYK.......',
      '....KYYK........',
      '....KKK.........',
      '................',
      '................',
      '................',
    ],
    wings: [
      '................',
      '..KKKK....KKKK..',
      '.KLLLLK..KLLLLK.',
      'KLLWWWWKKWWWWLLK',
      'KLWWBWWWWWWBWWLK',
      'KWWWWKKWWKKWWWWK',
      '.KWWK..KK..KWWK.',
      '..KK........KK..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    shield: [
      '......KKKK......',
      '...KKKLLLLKKK...',
      '..KLWWYYYYLLOK..',
      '..KLWYYYYYYOOK..',
      '..KYYYYYYYYOOK..',
      '..KYYYYYYYYOOK..',
      '...KYYYYYYOOK...',
      '...KYYYYYYOOK...',
      '....KYYYYOOK....',
      '.....KYYOOK.....',
      '......KOOK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
    ],
    drop: [
      '.......KK.......',
      '......KGGK......',
      '.....KGWLGK.....',
      '....KGWGGGGK....',
      '...KGLGGGGGGK...',
      '..KGGGGGGGGGGK..',
      '..KGGGGGGGGGGK..',
      '..KGGGGGGGGGGK..',
      '...KGGGGGGGGK...',
      '....KGGGGGGK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    plus: [
      '................',
      '......KKKK......',
      '......KGGK......',
      '......KWGK......',
      '..KKKKKGGKKKKK..',
      '..KWGGGGGGGGGK..',
      '..KGGGGGGGGGGK..',
      '..KKKKKGGKKKKK..',
      '......KGGK......',
      '......KGGK......',
      '......KKKK......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    heart: [
      '................',
      '..KKKK..KKKK....',
      '.KRRRWKKRRRRK...',
      'KRRWWRRRRRRRRK..',
      'KRRRRRRRRRRRRK..',
      'KRRRRRRRRRRRRK..',
      '.KRRRRRRRRRRK...',
      '..KRRRRRRRRK....',
      '...KRRRRRRK.....',
      '....KRRRRK......',
      '.....KRRK.......',
      '......KK........',
      '................',
      '................',
      '................',
      '................',
    ],
    mini_bees: [
      '..KK..KK........',
      '.KWWKKWWK.......',
      '..KKKKKK........',
      '.KLYbYYYK.......',
      '.KYYbYYpK.......',
      '..KKKKKK........',
      '........KK..KK..',
      '.......KWWKKWWK.',
      '........KKKKKK..',
      '.......KLYbYYYK.',
      '.......KYYbYYpK.',
      '........KKKKKK..',
      '................',
      '................',
      '................',
      '................',
    ],
    sun: [
      '.......WL.......',
      '...K...YY...K...',
      '....K.KKKK.K....',
      '.....KLLWWK.....',
      '....KLLYYLLK....',
      '.K.KLYYYYYYLK.K.',
      '...KLYYYYYYLK...',
      '....KYYYYYYK....',
      '.....KYYYYK.....',
      '....K.KKKK.K....',
      '...K...YY...K...',
      '.......LL.......',
      '................',
      '................',
      '................',
      '................',
    ],
    spiral: [
      '................',
      '....KKKKKKKK....',
      '..KKBBBBBBBBKK..',
      '.KBBLWWWWWWBBK..',
      '.KBBK......KBBK.',
      '.KBBK.KKKK.KBBK.',
      '.KBBK.KLYK.KBBK.',
      '.KBBK.K..K.KBBK.',
      '.KBBK.KKKK.KBBK.',
      '..KBB......BBK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    ricochet: [
      '................',
      '.KK..........KK.',
      '.KBB........BBK.',
      '..KBB......BBK..',
      '...KBB....BBK...',
      '....KBB..BBK....',
      '.....KBBBBK.....',
      '......KKKK......',
      '.....KLWWLK.....',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    star: [
      '.......KK.......',
      '......KPPK......',
      '......KWPK......',
      '..KKKKKPPKKKKK..',
      '.KPPPLWWWWLPPPK.',
      '..KKKKKPPKKKKK..',
      '......KPPK......',
      '......KPPK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    flower: [
      '.....KKKKKK.....',
      '...KKPPPPPPKK...',
      '..KPPWPPPPPPPK..',
      '.KPPPPKKKKPPPPK.',
      '.KPPPKYYYYKPPPK.',
      '.KPPPKYLWYKPPPK.',
      '.KPPPKYYYYKPPPK.',
      '.KPPPPKKKKPPPPK.',
      '..KPPPPPPPPPPK..',
      '...KKPPPPPPKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    dandelion: [
      '...W...WW...W...',
      '....W.WWWW.W....',
      '..WWWWWWWWWWWW..',
      '....WWWWWWWW....',
      '...WW.KYYK.WW...',
      '......KKKK......',
      '.......KK.......',
      '.......KK.......',
      '.......KK.......',
      '.......KK.......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    honeycomb: [
      '...KKK..KKK.....',
      '..KLWYK.KYYOK...',
      '..KYYYK.KYYOK...',
      '...KKK...KKK....',
      '.....KKK........',
      '....KLYYK.......',
      '....KYYOK.......',
      '.....KKK........',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    wave: [
      '................',
      '.....KKKKKK.....',
      '...KKBBBBBBKK...',
      '..KBB.KKKK.BBK..',
      '.KBB.KYYYYK.BBK.',
      '.KB.KYK..KYK.BK.',
      '.KB.KYKWLKYK.BK.',
      '.KB.KYK..KYK.BK.',
      '.KBB.KYYYYK.BBK.',
      '..KBB.KKKK.BBK..',
      '...KKBBBBBBKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
  };

  const ICON_PAL = {
    K: INK,
    Y: '#fbbf24',
    L: '#fef08a',
    O: '#ea580c',
    R: '#e11d48',
    G: '#4ade80',
    B: '#38bdf8',
    W: '#ffffff',
    P: '#f472b6',
    b: '#3b2414',
    p: '#fb7185',
  };

  const ICON_MAP = {
    double_sting: ['stinger_pair', { Y: '#fbbf24' }],
    needle_swarm: ['swarm', { Y: '#facc15' }],
    royal_stinger: ['royal_stinger', {}],
    swift_wasp: ['stinger_pair', { Y: '#fde047', O: '#ca8a04' }],
    golden_honey: ['honey', {}],
    pollen_shotgun: ['swarm', { Y: '#fb923c', L: '#fef08a' }],
    homing_spiral: ['spiral', {}],
    dew_ricochet: ['ricochet', {}],
    fury_burst: ['swarm', { Y: '#fb7185', L: '#ffe4e6', O: '#be123c' }],
    thorn_pierce: ['stinger_pair', { Y: '#84cc16', L: '#ecfccb', O: '#4d7c0f' }],
    pollen_bomb: ['bomb', {}],
    burdock_split: ['star', { P: '#a855f7' }],
    nettle_poison: ['drop', { G: '#84cc16', L: '#ecfccb' }],
    sticky_honey: ['drop', { G: '#f59e0b', L: '#fef08a' }],
    storm_pollen: ['lightning', {}],
    sun_beam: ['sun', {}],
    dandelion_float: ['dandelion', {}],
    giant_bud: ['flower', {}],
    meadow_quake: ['flower', { P: '#4ade80', Y: '#fef08a' }],
    acid_dew: ['drop', { G: '#65a30d', L: '#d9f99d' }],
    rose_thorns: ['wave', { B: '#f43f5e' }],
    nectar_heal: ['plus', {}],
    bee_shockwave: ['wave', {}],
    propolis_shell: ['shield', {}],
    blink_flash: ['star', { P: '#c084fc' }],
    spore_shield: ['shield', { Y: '#a3e635', L: '#ecfccb', O: '#4d7c0f' }],
    nectar_vamp: ['heart', {}],
    thick_chitin: ['shield', { Y: '#b45309', L: '#f59e0b', O: '#78350f' }],
    dew_regen: ['plus', { G: '#22c55e' }],
    twin_wings: ['wings', {}],
    turbo_buzz: ['wings', { L: '#bae6fd', B: '#0ea5e9' }],
    big_honeycomb: ['honeycomb', {}],
    battle_buzz: ['bomb', { Y: '#f97316', O: '#be123c' }],
    mini_bees: ['mini_bees', {}],
  };

  const BAKED_ICONS = {};
  for (const [id, [gridName, override]] of Object.entries(ICON_MAP)) {
    BAKED_ICONS[id] = bakeSprite(ICON_GRIDS[gridName] || ICON_GRIDS.stinger_pair, { ...ICON_PAL, ...override });
  }

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  // Ancient gnarled cypress / oak silhouette for overgrown meadow depth
  function drawPixelTree(ctx, x, y, scale, foliageMain, foliageLight, foliageDark) {
    const tx = ri(x);
    const ty = ri(y);
    const h = ri(24 * scale);
    const r = ri(12 * scale);
    // Leaning weathered dark trunk
    ctx.fillStyle = '#25261e';
    ctx.fillRect(tx - 2, ty - h, 5, h + 6);
    ctx.fillStyle = '#38382c';
    ctx.fillRect(tx - 1, ty - h, 2, h + 4);
    // Branch fork
    pxLine(ctx, tx, ty - ri(h * 0.65), tx - 6, ty - ri(h * 0.9), '#25261e', 2);
    // Broad organic Ghibli oak crown clusters
    pxEllipse(ctx, tx, ty - h - ri(r * 0.3), ri(r * 1.35), ri(r * 0.8), foliageDark);
    pxEllipse(ctx, tx - ri(r * 0.72), ty - h + 1, ri(r * 0.82), ri(r * 0.6), foliageDark);
    pxEllipse(ctx, tx + ri(r * 0.75), ty - h, ri(r * 0.78), ri(r * 0.56), foliageMain);
    pxEllipse(ctx, tx, ty - h - ri(r * 0.52), ri(r * 1.05), ri(r * 0.64), foliageMain);
    pxEllipse(ctx, tx - ri(r * 0.3), ty - h - ri(r * 0.74), ri(r * 0.62), ri(r * 0.34), foliageLight);
  }

  // Ruined mossy stone apiary archway sitting quietly in the far valley mist
  function drawRuinedArch(ctx, x, y, stoneMain, stoneDark, mossCol, amberGlow) {
    x = ri(x);
    y = ri(y);
    // Two weathered columns
    ctx.fillStyle = stoneDark;
    ctx.fillRect(x - 16, y - 34, 8, 36);
    ctx.fillRect(x + 8, y - 28, 8, 30);
    ctx.fillStyle = stoneMain;
    ctx.fillRect(x - 15, y - 34, 5, 36);
    ctx.fillRect(x + 9, y - 28, 5, 30);
    // Partial broken stone arch span
    ctx.fillStyle = stoneDark;
    ctx.fillRect(x - 17, y - 38, 22, 5);
    ctx.fillRect(x - 14, y - 42, 16, 4);
    ctx.fillStyle = stoneMain;
    ctx.fillRect(x - 16, y - 37, 19, 3);
    // Draping moss & creeping ivy across broken masonry
    ctx.fillStyle = mossCol;
    ctx.fillRect(x - 16, y - 38, 12, 2);
    ctx.fillRect(x - 12, y - 36, 2, 7);
    ctx.fillRect(x - 6, y - 35, 2, 5);
    ctx.fillRect(x + 8, y - 29, 7, 3);
    // Faint warm hanging apiary lantern pixel inside the arch!
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(x - 4, y - 34, 1, 6);
    ctx.fillStyle = amberGlow;
    ctx.fillRect(x - 5, y - 28, 3, 4);
    ctx.fillStyle = '#fff5c2';
    ctx.fillRect(x - 4, y - 27, 1, 2);
  }

  // Atmospheric misty overgrown meadow sky (Hollow Knight: Greenpath × Studio Ghibli)
  function drawSkyAndHills(ctx, pw, ph, mood, time, isPond, cam) {
    // 1. Wide painterly Bayer 4x4 sky gradient
    const yMid = ri(ph * 0.44);
    const yBot = ri(ph * 0.72);
    const ditherBand = 22;
    for (let y = 0; y < ph; y++) {
      let colA = mood.skyTop;
      let colB = mood.skyTop;
      let prob = 0;
      if (y >= yMid - ditherBand && y < yMid + ditherBand) {
        colA = mood.skyTop;
        colB = mood.skyMid;
        prob = (y - (yMid - ditherBand)) / (ditherBand * 2);
      } else if (y >= yMid + ditherBand && y < yBot - ditherBand) {
        colA = mood.skyMid;
      } else if (y >= yBot - ditherBand && y < yBot + ditherBand) {
        colA = mood.skyMid;
        colB = mood.skyBottom;
        prob = (y - (yBot - ditherBand)) / (ditherBand * 2);
      } else if (y >= yBot + ditherBand) {
        colA = mood.skyBottom;
      }
      ctx.fillStyle = colA;
      ctx.fillRect(0, y, pw, 1);
      if (prob > 0) {
        ctx.fillStyle = colB;
        const row = BAYER4[y & 3];
        for (let x = 0; x < pw; x++) {
          if (row[x & 3] / 16 < prob) ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Subtle twilight stars on amber dusk mood
    if (mood.isDusk) {
      for (let i = 0; i < 24; i++) {
        const sx = ri(hash(i * 53) * pw);
        const sy = ri(hash(i * 29) * ph * 0.36);
        const tw = Math.sin(time * 2.2 + i * 1.7);
        if (tw > -0.3) {
          ctx.fillStyle = tw > 0.55 ? '#fff3d4' : 'rgba(255, 240, 205, 0.5)';
          ctx.fillRect(sx, sy, 1, 1);
        }
      }
    }

    // 2. Soft diffused sun/moon disc & diagonal atmospheric volumetric shafts
    const sunX = ri(pw * mood.sunX - (cam.x - MR.WORLD_W * 0.5) * 0.02);
    const sunY = ri(ph * mood.sunY - (cam.y - MR.WORLD_H * 0.5) * 0.015);
    const sunR = ri(Math.min(pw, ph) * 0.068);

    ctx.save();
    ctx.globalAlpha = 0.12;
    pxDisc(ctx, sunX, sunY, sunR * 3.1, mood.sunColor);
    ctx.globalAlpha = 0.22;
    pxDisc(ctx, sunX, sunY, sunR * 1.9, mood.sunColor);
    ctx.restore();

    // Diagonal canopy light rays (cinematic slanted shafts, not spinning pinwheel!)
    ctx.save();
    ctx.fillStyle = mood.beamColor;
    for (let i = 0; i < 5; i++) {
      const bx0 = sunX - 180 + i * 95 + Math.sin(time * 0.35 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(ri(bx0), 0);
      ctx.lineTo(ri(bx0 + 36), 0);
      ctx.lineTo(ri(bx0 - 65), ph);
      ctx.lineTo(ri(bx0 - 110), ph);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    pxDisc(ctx, sunX, sunY, sunR, mood.sunColor);
    pxDisc(ctx, sunX - ri(sunR * 0.22), sunY - ri(sunR * 0.22), Math.max(2, ri(sunR * 0.42)), '#fffdf2');

    // 3. Painterly horizontal layered clouds (muted atmospheric tones, zero cartoon boxes)
    for (let i = 0; i < 6; i++) {
      const far = i < 3;
      const speed = far ? 1.8 + i * 0.7 : 3.6 + (i % 3) * 1.6;
      const cw = far ? 48 + ri(hash(i * 13) * 26) : 72 + ri(hash(i * 13) * 44);
      const cx = ri(((hash(i * 7) * (pw + 220) + time * speed) % (pw + 220)) - 110);
      const cy = ri(ph * (far ? 0.22 + hash(i * 19) * 0.14 : 0.11 + hash(i * 19) * 0.22) - (cam.y - MR.WORLD_H * 0.5) * 0.015);
      const ch = Math.max(5, ri(cw * 0.16));
      pxEllipse(ctx, cx, cy + 2, ri(cw * 0.48), ch, mood.cloudShadow);
      pxEllipse(ctx, cx - ri(cw * 0.18), cy - 1, ri(cw * 0.34), ri(ch * 0.9), mood.cloudColor);
      pxEllipse(ctx, cx + ri(cw * 0.18), cy, ri(cw * 0.3), ri(ch * 0.8), mood.cloudColor);
      pxEllipse(ctx, cx, cy - 3, ri(cw * 0.24), ri(ch * 0.75), mood.cloudColor);
      // Thin soft backlit rim
      ctx.fillStyle = 'rgba(255,250,235,0.45)';
      ctx.fillRect(ri(cx - cw * 0.22), ri(cy - ch - 1), ri(cw * 0.36), 1);
    }

    // 4. Tiny distant silhouettes of gliding birds
    ctx.fillStyle = mood.isDusk ? '#261e24' : '#2d454d';
    for (let i = 0; i < 4; i++) {
      const bx = ri(((hash(i * 61) * (pw + 140) + time * (9 + i * 2.2)) % (pw + 140)) - 70);
      const by = ri(ph * (0.18 + hash(i * 17) * 0.2) + Math.sin(time * 1.7 + i * 2) * 3);
      const wingUp = Math.sin(time * 6.2 + i * 1.8) > 0;
      ctx.fillRect(bx, by, 2, 1);
      ctx.fillRect(bx - 2, by + (wingUp ? -1 : 1), 2, 1);
      ctx.fillRect(bx + 2, by + (wingUp ? -1 : 1), 2, 1);
    }

    // 5. Distant craggy mountain ridge fading into horizon haze
    const px = (cam.x - MR.WORLD_W * 0.5) * 0.04;
    const py = (cam.y - MR.WORLD_H * 0.5) * 0.025;
    ctx.fillStyle = mood.mtnColor;
    for (let x = 0; x < pw; x += 4) {
      const mh = Math.abs(Math.sin((x + px * 0.14) * 0.0075)) * 28 + Math.sin((x + px * 0.14) * 0.021) * 9;
      const my = ri(ph * 0.68 - py * 0.22 - mh);
      ctx.fillRect(x, my, 4, ph - my);
    }

    // 6. Far valley hill + ancient ruined stone apiary archway + mist bank!
    drawPixelHill(ctx, pw, ph, ph * 0.72 - py * 0.36, 16, 0.011, px * 0.35 + 1, mood.hillFar);
    const archX = ri(pw * 0.21 - px * 0.32);
    const archY = ri(ph * 0.72 - py * 0.36 + Math.sin((archX + (px * 0.35 + 1) * 8) * 0.011) * 16);
    drawRuinedArch(ctx, archX, archY + 5, mood.hillFar, mood.hillMid, mood.crestColor, mood.isDusk ? '#f59e0b' : '#fde68a');

    // Drifting soft tapered valley mist bank #1 (organic ellipses, zero box seams)
    ctx.save();
    ctx.fillStyle = mood.mistColor;
    for (let i = 0; i < 4; i++) {
      const mx = ri(((i * 190 + time * (4 + i)) % (pw + 280)) - 140);
      const my = ri(ph * 0.72 + (i % 2) * 8 - py * 0.4);
      pxEllipse(ctx, mx + 85, my + 4, 88, 6, mood.mistColor);
      pxEllipse(ctx, mx + 70, my, 58, 4, mood.mistColor);
    }
    ctx.restore();

    // Ancient gnarled oak silhouettes on mid-far ridge
    for (let i = 0; i < 6; i++) {
      const tx = ri(((i * 112 + 44 - px * 0.48) % (pw + 100) + (pw + 100)) % (pw + 100) - 50);
      const ty = ri(ph * 0.77 - py * 0.52 + Math.sin((tx + (px * 0.52 + 3) * 8) * 0.013) * 13);
      drawPixelTree(ctx, tx, ty + 7, 0.78 + hash(i * 11) * 0.38, mood.hillMid, mood.hillFar, mood.hillNear);
    }

    // 7. Mid & foreground deep mossy hillside ridges
    drawPixelHill(ctx, pw, ph, ph * 0.81 - py * 0.68, 13, 0.014, px * 0.65 + 4, mood.hillMid);

    // Drifting mist band #2 separating arena from mid-hills
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const mx = ri(((i * 210 - time * (3 + i * 0.8)) % (pw + 300) + (pw + 300)) % (pw + 300) - 150);
      const my = ri(ph * 0.81 + (i % 2) * 6 - py * 0.68);
      pxEllipse(ctx, mx + 95, my + 3, 94, 5, mood.mistColor);
      pxEllipse(ctx, mx + 110, my, 62, 3, mood.mistColor);
    }
    ctx.restore();

    drawPixelHill(ctx, pw, ph, ph * 0.9 - py, 9, 0.02, px + 7, mood.hillNear);

    // Subtle deep moss rim & tall wild meadow reeds waving in slow breeze
    ctx.fillStyle = mood.crestColor;
    for (let x = 0; x < pw; x += 3) {
      const hy = ri(ph * 0.9 - py + Math.sin((x + (px + 7) * 8) * 0.02) * 9 + Math.cos((x + (px + 7) * 5) * 0.01) * 4.05);
      ctx.fillRect(x, hy, 3, 2);
    }

    for (let x = 1; x < pw; x += 5) {
      const hy = ri(ph * 0.9 - py + Math.sin((x + (px + 7) * 8) * 0.02) * 9 + Math.cos((x + (px + 7) * 5) * 0.01) * 4.05);
      const wave = Math.sin(time * 2.8 - x * 0.06);
      const sway = wave > 0.35 ? 1 : wave < -0.35 ? -1 : 0;
      ctx.fillStyle = x % 15 === 0 ? '#6e8c58' : '#324d36';
      ctx.fillRect(x, hy - 3, 1, 4);
      ctx.fillRect(x + sway, hy - 6 - (x % 3 === 0 ? 2 : 0), 1, 3);
    }

    // Muted natural wildflower flecks in deep grass
    for (let i = 0; i < 30; i++) {
      const fx = ri((((hash(i * 31) * pw - px * 0.85) % pw) + pw) % pw);
      const fy = ri(ph * (0.88 + hash(i * 17) * 0.11) - py * 0.85);
      const sway = Math.sin(time * 2.1 + i) > 0.5 ? 1 : 0;
      ctx.fillStyle = mood.petalColors[i % mood.petalColors.length];
      ctx.fillRect(fx + sway, fy, 2, 1);
      ctx.fillStyle = '#324d36';
      ctx.fillRect(fx, fy + 1, 1, 2);
    }

    // 8. Soft floating fireflies / sunlit golden spores in dusk & dawn haze
    for (let i = 0; i < 9; i++) {
      const fx = ri(((hash(i * 41) * (pw + 80) + time * (5 + i * 1.4)) % (pw + 80)) - 40);
      const fy = ri(ph * (0.28 + hash(i * 23) * 0.52) + Math.sin(time * 2.2 + i * 1.9) * 10);
      const pulse = Math.sin(time * 3.8 + i * 2.1);
      if (mood.isDusk) {
        if (pulse > -0.2) {
          ctx.fillStyle = 'rgba(255, 200, 95, 0.32)';
          ctx.fillRect(fx - 1, fy - 1, 3, 3);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(fx, fy, 1, 1);
        }
      } else {
        const open = Math.sin(time * 10 + i * 2.7) > -0.1;
        ctx.fillStyle = mood.petalColors[i % mood.petalColors.length];
        if (open) {
          ctx.fillRect(fx - 1, fy - 1, 1, 1);
          ctx.fillRect(fx + 1, fy - 1, 1, 1);
        } else {
          ctx.fillRect(fx, fy - 2, 1, 2);
        }
        ctx.fillStyle = INK;
        ctx.fillRect(fx, fy, 1, 1);
      }
    }

    // 9. Moody reflective slate-teal pond water!
    if (isPond) {
      const wy = ri(ph * 0.85);
      ctx.fillStyle = '#1b4147';
      ctx.fillRect(0, wy, pw, ph - wy);
      ctx.fillStyle = '#133036';
      ctx.fillRect(0, wy + 10, pw, ph - wy - 10);
      ctx.fillStyle = '#0c2024';
      ctx.fillRect(0, wy + 24, pw, ph - wy - 24);
      ctx.fillStyle = '#5f8f8e';
      ctx.fillRect(0, wy, pw, 1);
      ctx.fillStyle = 'rgba(210, 232, 218, 0.36)';
      for (let i = 0; i < 20; i++) {
        const rx = ri(((i * 52 + time * (8 + (i % 3) * 3)) % (pw + 40)) - 20);
        const ry = wy + 3 + (i % 6) * 6;
        ctx.fillRect(rx, ry, 5 + (i % 4) * 4, 1);
      }
      // Subtle vertical sun/moon shimmer column on water
      for (let i = 0; i < 9; i++) {
        if (Math.sin(time * 3.8 + i * 2.1) > 0.1) {
          const sx = ri(sunX + Math.sin(i * 4.2) * 26);
          const sy = wy + 4 + (i % 5) * 6;
          ctx.fillStyle = 'rgba(235, 240, 212, 0.45)';
          ctx.fillRect(sx, sy, 3, 1);
        }
      }
    }
  }

  function drawPixelHill(ctx, w, h, baseY, amp, freq, shift, color) {
    ctx.fillStyle = color;
    const step = 3;
    for (let x = 0; x < w; x += step) {
      const y = ri(baseY + Math.sin((x + shift * 8) * freq) * amp + Math.cos((x + shift * 5) * freq * 0.5) * amp * 0.45);
      ctx.fillRect(x, y, step, h - y + 4);
    }
  }

  // Muted botanical wildflower & meadow grass tufts
  function drawSmallFlowerPx(ctx, x, y, type, time, seed) {
    x = ri(x);
    y = ri(y);
    const wave = Math.sin(time * 2.6 + seed);
    const sway = wave > 0.42 ? 1 : wave < -0.42 ? -1 : 0;
    if (type === 'daisy') {
      ctx.fillStyle = '#2c4727';
      ctx.fillRect(x, y - 8, 1, 8);
      ctx.fillStyle = '#4f7340';
      ctx.fillRect(x - 1, y - 4, 1, 1);
      ctx.fillStyle = '#e8e2cf';
      ctx.fillRect(x + sway - 2, y - 10, 5, 2);
      ctx.fillRect(x + sway - 1, y - 11, 3, 4);
      ctx.fillStyle = '#b8862d';
      ctx.fillRect(x + sway, y - 9, 1, 1);
    } else if (type === 'buttercup') {
      ctx.fillStyle = '#2c4727';
      ctx.fillRect(x, y - 7, 1, 7);
      ctx.fillStyle = '#cca245';
      ctx.fillRect(x + sway - 1, y - 9, 3, 3);
      ctx.fillStyle = '#7d5a1f';
      ctx.fillRect(x + sway, y - 8, 1, 1);
    } else if (type === 'poppy') {
      ctx.fillStyle = '#283f24';
      ctx.fillRect(x, y - 9, 1, 9);
      ctx.fillStyle = '#a63434';
      ctx.fillRect(x + sway - 2, y - 11, 5, 3);
      ctx.fillRect(x + sway - 1, y - 12, 3, 4);
      ctx.fillStyle = '#cf655a';
      ctx.fillRect(x + sway - 1, y - 11, 2, 1);
      ctx.fillStyle = '#231715';
      ctx.fillRect(x + sway, y - 10, 1, 1);
    } else if (type === 'clover') {
      ctx.fillStyle = '#335230';
      ctx.fillRect(x - 2, y - 2, 2, 2);
      ctx.fillRect(x + 1, y - 2, 2, 2);
      ctx.fillRect(x - 1, y - 4, 2, 2);
      ctx.fillStyle = '#5f874c';
      ctx.fillRect(x - 1, y - 4, 1, 1);
    } else {
      ctx.fillStyle = '#2f4d2d';
      ctx.fillRect(x - 1, y - 4, 1, 4);
      ctx.fillRect(x + 1 + sway, y - 8, 1, 8);
      ctx.fillRect(x + 3, y - 5, 1, 5);
      ctx.fillStyle = '#6f9154';
      ctx.fillRect(x + 1 + sway, y - 8, 1, 2);
    }
  }

  function drawBgProp(ctx, p, scale, time) {
    const x = ri(p.x * scale);
    const y = ri(p.y * scale);
    const ps = (p.scale || 1) * (scale / 0.45);

    if (p.type === 'sunflower') {
      const h = ri(68 * ps);
      const sway = Math.sin(time * 1.5 + p.x * 0.01) > 0.35 ? 1 : Math.sin(time * 1.5 + p.x * 0.01) < -0.35 ? -1 : 0;
      pxLine(ctx, x, y, x + sway, y - h, '#1b2b18', 5);
      pxLine(ctx, x, y, x + sway, y - h, '#3b5931', 3);
      ctx.fillStyle = '#638748';
      ctx.fillRect(x, y - h + 6, 1, Math.max(0, h - 8));
      // Broad natural drooping leaves
      pxEllipse(ctx, x - 9, y - ri(h * 0.56), 8, 3, '#2c4727');
      pxEllipse(ctx, x - 9, y - ri(h * 0.58), 7, 2, '#486e37');
      pxEllipse(ctx, x + 9, y - ri(h * 0.38), 8, 3, '#2c4727');
      pxEllipse(ctx, x + 9, y - ri(h * 0.4), 7, 2, '#486e37');
      // Botanical sunflower in rich antique ochre & deep espresso seeds
      const hx = x + sway;
      const hy = y - h - 2;
      pxDisc(ctx, hx, hy, ri(16 * ps), '#4a2b0d');
      pxDisc(ctx, hx, hy, ri(15 * ps), '#ba8225');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.15;
        pxDisc(ctx, hx + Math.cos(a) * 12 * ps, hy + Math.sin(a) * 12 * ps, 3, i % 2 === 0 ? '#dfb657' : '#c99332');
      }
      pxDisc(ctx, hx, hy, ri(8.5 * ps), '#1f1510');
      pxDisc(ctx, hx, hy, ri(7.2 * ps), '#3d2515');
      ctx.fillStyle = '#6e4626';
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        ctx.fillRect(ri(hx + Math.cos(a) * 4 * ps), ri(hy + Math.sin(a) * 4 * ps), 1, 1);
      }
    } else if (p.type === 'hive') {
      const sway = Math.sin(time * 1.3 + p.x * 0.02) > 0.4 ? 1 : Math.sin(time * 1.3 + p.x * 0.02) < -0.4 ? -1 : 0;
      const hx = x + sway;
      // Weathered carved cedar & dark amber beeswax hanging apiary lantern hive
      const tiers = [
        [-13, 14, 6, '#a36e2c', '#4a2f12'],
        [-8, 22, 6, '#8f5a20', '#3d250d'],
        [-3, 28, 6, '#7d4d1b', '#331e0a'],
        [2, 24, 6, '#6e4116', '#2b1908'],
        [7, 18, 6, '#5c3612', '#211306'],
      ];
      for (const [oy, w, h, col, sh] of tiers) {
        pxBox(ctx, hx - w * 0.5, y + oy, w, h, col, '#1c120a', '#c99447', sh);
      }
      // Braided dark rope
      ctx.fillStyle = '#291c12';
      ctx.fillRect(hx - 1, y - 18, 2, 6);
      // Warm amber hearth glow spilling out of the hive entrance!
      ctx.save();
      ctx.globalAlpha = 0.25 + Math.sin(time * 3.5) * 0.08;
      pxDisc(ctx, hx, y + 5, 9, '#f59e0b');
      ctx.restore();
      pxBox(ctx, hx - 3, y + 1, 6, 8, '#1a1109');
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(hx - 1, y + 4, 2, 3);
      // Tiny dark orbiting bee silhouettes with pale glint wings
      for (let b = 0; b < 4; b++) {
        const ba = time * (2.2 + b * 0.45) + b * 1.6;
        const bx = ri(hx + Math.cos(ba) * (18 + b * 3));
        const by = ri(y + Math.sin(ba * 1.5) * 10 - 2);
        ctx.fillStyle = 'rgba(255,248,220,0.75)';
        ctx.fillRect(bx, by - 1, 2, 1);
        ctx.fillStyle = '#d99a2e';
        ctx.fillRect(bx, by, 3, 2);
        ctx.fillStyle = INK;
        ctx.fillRect(bx + 1, by, 1, 2);
      }
    } else if (p.type === 'fence') {
      const fw = ri((p.w || 220) * scale);
      // Weathered dark cedar palisade with uneven aged pickets & ivy
      pxBox(ctx, x, y - 16, fw, 3, '#57402c', '#1f160f', '#785a3f', '#38271a');
      pxBox(ctx, x, y - 7, fw, 3, '#4a3524', '#1f160f', '#6b4e36', '#2e1f14');
      for (let px = x + 3; px < x + fw - 4; px += 12) {
        const phOff = ri(hash(px) * 5);
        pxBox(ctx, px, y - 22 + phOff, 6, 23 - phOff, '#614833', '#1f160f', '#826346', '#3d2c1e');
        if (hash(px * 3) > 0.5) {
          ctx.fillStyle = '#3f6338';
          ctx.fillRect(px + 1, y - 12 + phOff, 2, 6);
        }
      }
    } else if (p.type === 'cattail') {
      const sway = Math.sin(time * 1.8 + p.x * 0.015) > 0.4 ? 1 : 0;
      pxLine(ctx, x, y, x + sway, y - 70, '#1e3824', 3);
      pxLine(ctx, x, y, x + sway, y - 70, '#365e3a', 1);
      pxBox(ctx, x + sway - 3, y - 58, 6, 18, '#4a2c18', '#1c120a', '#6e4527', '#2e1a0d');
      pxLine(ctx, x, y - 6, x - 16 + sway, y - 52, '#3a613d', 2);
      pxLine(ctx, x + 2, y - 4, x + 14 + sway, y - 42, '#28472b', 2);
    } else if (p.type === 'daisy' || p.type === 'poppy' || p.type === 'buttercup') {
      drawSmallFlowerPx(ctx, x, y, p.type, time, p.x);
      drawSmallFlowerPx(ctx, x + 5, y, 'grass', time, p.x + 2);
    }
  }

  // Organic atmospheric terrain platforms (craggy cliff islands, weathered stone, ancient fungi, dark wax ruins!)
  function drawPlatform(ctx, pl, scale, time) {
    const x = ri(pl.x * scale);
    const y = ri(pl.y * scale);
    const w = Math.max(8, ri(pl.w * scale));
    const h = Math.max(8, ri(pl.h * scale));
    const wobble = pl.wobble || 0;
    const bounceY = ri(Math.sin(wobble * 24) * wobble * 4);

    if (pl.type === 'flower') {
      const cx = ri(x + w * 0.5);
      const stemBotWorld = pl.stemTo && pl.stemTo < 700 ? pl.stemTo : MR.WORLD_H + 220;
      const stemBot = ri(stemBotWorld * scale);
      const sway = Math.sin(time * 1.3 + pl.x * 0.01) > 0.4 ? 1 : 0;

      // Thick organic dark botanical stem with thorns & sweeping veined leaves
      pxLine(ctx, cx, y + h - 2, cx + sway, stemBot, '#172915', 7);
      pxLine(ctx, cx, y + h - 2, cx + sway, stemBot, '#2e4f28', 5);
      pxLine(ctx, cx - 1, y + h - 2, cx - 1 + sway, stemBot, '#537d41', 1);

      const ly = y + h + 22;
      pxEllipse(ctx, cx - 13, ly + 2, 11, 4, '#1b2e17');
      pxEllipse(ctx, cx - 13, ly + 1, 9, 3, '#385e2e');
      ctx.fillStyle = '#608c47';
      ctx.fillRect(cx - 20, ly, 12, 1);
      pxEllipse(ctx, cx + 13, ly + 20, 11, 4, '#1b2e17');
      pxEllipse(ctx, cx + 13, ly + 19, 9, 3, '#385e2e');
      ctx.fillStyle = '#608c47';
      ctx.fillRect(cx + 7, ly + 18, 12, 1);

      const style = pl.flowerStyle || 'daisy';
      const capCol =
        style === 'sunflower' ? '#c99332' : style === 'poppy' ? '#9e3333' : style === 'lotus' ? '#b37b8e' : style === 'dandelion' ? '#cbc9be' : '#d6d0be';
      const rimCol =
        style === 'sunflower' ? '#7a5214' : style === 'poppy' ? '#631d1d' : style === 'lotus' ? '#734456' : '#857e6b';
      const capHi =
        style === 'sunflower' ? '#e5be63' : style === 'poppy' ? '#c95c52' : style === 'lotus' ? '#d9aab8' : '#f2efe4';
      const ctrCol =
        style === 'sunflower' ? '#3d2515' : style === 'poppy' ? '#241914' : style === 'lotus' ? '#c99d3b' : '#b88b32';

      const py = y + bounceY;
      // Curved botanical calyx base cupping the petals organically
      pxEllipse(ctx, cx, py + h + 2, ri(w * 0.24), 6, '#172915');
      pxEllipse(ctx, cx, py + h + 1, ri(w * 0.21), 4, '#36572b');
      // Tapered scalloped drooping petals instead of flat box
      for (let px = x + 3; px < x + w - 4; px += 9) {
        const drop = (px / 9) % 2 === 0 ? 5 : 3;
        pxEllipse(ctx, px + 3, py + h - 2 + ri(drop * 0.35), 5, 4, '#241812');
        pxEllipse(ctx, px + 3, py + h - 3 + ri(drop * 0.35), 4, 3, rimCol);
        ctx.fillStyle = capCol;
        ctx.fillRect(px + 1, py + h - 5, 5, 2);
      }
      pxBox(ctx, x, py, w, h - 1, capCol, '#241812', capHi, rimCol);
      // Sunken shadowed stamen/pollen bed on top
      pxBox(ctx, x + 6, py + 2, w - 12, Math.max(4, ri(h * 0.45)), ctrCol, rimCol);
      for (let dx = x + 10; dx < x + w - 10; dx += 12) {
        ctx.fillStyle = '#e8cf8e';
        ctx.fillRect(dx, py + 3, 2, 1);
      }
      return;
    }

    if (pl.type === 'grass') {
      // Organic tapered limestone/slate cliff island underside (NOT a floating box!)
      const rockDark = '#22211d';
      const rockMid = '#38342d';
      const rockLight = '#524b3e';
      const soilCol = '#402c1d';

      // Draw tapered jagged rocky body downward from turf lip
      for (let lx = 0; lx < w; lx += 4) {
        const t = lx / w; // 0..1
        const edgeFade = Math.sin(t * Math.PI); // thick in center, tapered crags at sides!
        const crag = hash(lx * 13 + pl.x) * 8;
        const depth = Math.max(6, ri((h + 10) * (0.35 + edgeFade * 0.72) + crag));
        const rx = x + lx;
        // Dark rock outline silhouette
        ctx.fillStyle = '#171410';
        ctx.fillRect(rx, y + 6, 4, depth + 2);
        // Deep soil top layer
        ctx.fillStyle = soilCol;
        ctx.fillRect(rx, y + 6, 4, Math.min(7, depth - 2));
        // Weathered slate rock crags
        ctx.fillStyle = hash(lx * 7 + pl.y) > 0.45 ? rockMid : rockDark;
        ctx.fillRect(rx, y + 12, 4, Math.max(0, depth - 12));
        if (lx % 12 === 0 && depth > 14) {
          ctx.fillStyle = rockLight;
          ctx.fillRect(rx + 1, y + 13, 2, 3);
        }
      }

      // Buried tiny stones & pale fossil detail
      for (let i = 0; i < Math.floor(w / 22); i++) {
        const rx = x + 12 + ri(hash(i * 19 + pl.x) * (w - 24));
        const ry = y + 13 + ri(hash(i * 7 + pl.y) * Math.max(4, h * 0.35));
        ctx.fillStyle = i % 3 === 0 ? '#7d735e' : '#635b4c';
        ctx.fillRect(rx, ry, 3, 2);
      }

      // Tangled dark hanging roots & ivy vines underneath the island!
      for (let i = 0; i < Math.floor(w / 26); i++) {
        const vx = x + 10 + ri(hash(i * 29 + pl.x) * (w - 20));
        const t = (vx - x) / w;
        const baseD = ri((h + 10) * (0.35 + Math.sin(t * Math.PI) * 0.72));
        const vlen = 8 + ri(hash(i * 13) * 14);
        const sway = Math.sin(time * 2.0 + i * 1.9 + pl.x * 0.01) > 0.3 ? 1 : 0;
        const col = i % 2 === 0 ? '#2b4a26' : '#332419';
        ctx.fillStyle = col;
        ctx.fillRect(vx, y + baseD + 2, 1, Math.floor(vlen * 0.6));
        ctx.fillRect(vx + sway, y + baseD + 2 + Math.floor(vlen * 0.6), 1, Math.ceil(vlen * 0.4));
        if (i % 2 === 0) {
          ctx.fillStyle = '#4e753b';
          ctx.fillRect(vx, y + baseD + 5, 2, 1);
        }
      }

      // Deep velvety forest-moss & muted sage turf draped asymmetrically across the top
      for (let lx = -2; lx < w + 2; lx += 5) {
        const lip = 7 + ri(hash(lx * 3 + pl.x) * 4);
        ctx.fillStyle = '#172615';
        ctx.fillRect(x + lx, y - 1, 5, lip + 2);
        ctx.fillStyle = '#2d4f28';
        ctx.fillRect(x + lx, y, 5, lip);
        ctx.fillStyle = '#467038';
        ctx.fillRect(x + lx, y, 5, 4);
        if (hash(lx * 5 + pl.x) > 0.35) {
          ctx.fillStyle = '#6e9453';
          ctx.fillRect(x + lx, y, 4, 2);
        }
      }

      // Swaying wild grass, wheat stalks, pale chamomile & muted crimson poppies
      if (pl.deco) {
        const n = Math.max(4, Math.floor(w / 17));
        for (let i = 0; i < n; i++) {
          const fx = x + 6 + ri((i + hash(i * 3 + pl.x) * 0.45) * ((w - 12) / n));
          drawSmallFlowerPx(ctx, fx, y - 1, pl.deco[i % pl.deco.length], time, fx);
        }
      }
      return;
    }

    if (pl.type === 'honeycomb') {
      // Ancient weathered dark beeswax ruin framed by aged oak timber!
      pxBox(ctx, x, y, w, h, '#6e4214', '#1c120a', '#b57b28', '#381e06');
      for (let row = 0; 2 + row * 5 < h - 3; row++) {
        const off = (row % 2) * 3;
        for (let col = -1; col * 7 < w; col++) {
          const hx = x + 3 + col * 7 + off;
          const hy = y + 3 + row * 5;
          if (hx < x + 1 || hx + 5 > x + w - 2 || hy + 4 > y + h - 2) continue;
          ctx.fillStyle = '#381d06';
          ctx.fillRect(hx + 1, hy, 3, 4);
          ctx.fillRect(hx, hy + 1, 5, 2);
          // Warm translucent amber cells mixed with dry dark wax hollows
          const rVal = hash(row * 17 + col * 31 + pl.x);
          ctx.fillStyle = rVal > 0.72 ? '#d98e26' : rVal > 0.32 ? '#9c5e16' : '#523010';
          ctx.fillRect(hx + 1, hy + 1, 3, 2);
          if (rVal > 0.85) {
            ctx.fillStyle = '#f5d27a';
            ctx.fillRect(hx + 1, hy + 1, 1, 1);
          }
        }
      }
      // Subtle weathered wax stalactite drips & falling amber bead
      ctx.fillStyle = '#a86b1e';
      ctx.fillRect(x + 2, y + 1, w - 4, 1);
      const drips = Math.max(2, Math.floor(w / 28));
      for (let i = 0; i < drips; i++) {
        const dx = x + 11 + ri(hash(i * 17 + pl.x) * (w - 22));
        const dlen = 3 + ri(hash(i * 7 + pl.x) * 6);
        ctx.fillStyle = '#241406';
        ctx.fillRect(dx - 1, y + h - 1, 3, dlen + 1);
        ctx.fillStyle = '#b5741d';
        ctx.fillRect(dx, y + h - 1, 1, dlen);
        const cycle = (time * 0.6 + hash(i * 9 + pl.x) * 3) % 2.8;
        if (cycle > 1.7) {
          const fall = (cycle - 1.7) * 26;
          ctx.fillStyle = '#e09d38';
          ctx.fillRect(dx, ri(y + h + dlen + fall), 1, 2);
        }
      }
      return;
    }

    if (pl.type === 'mushroom') {
      const cx = ri(x + w * 0.5);
      const sqX = wobble > 0 ? ri(Math.sin(wobble * 24) * wobble * 6) : 0;
      const sqY = wobble > 0 ? ri(Math.sin(wobble * 24) * wobble * 3) : 0;
      // Fibrous organic forest stalk with moss base & twin baby fungi
      const sw = ri(Math.min(24, w * 0.36));
      pxBox(ctx, cx - ri(sw * 0.5), y + h - 4, sw, 28, '#9e927c', '#1f1a14', '#cfc4b0', '#635949');
      ctx.fillStyle = '#486b42';
      ctx.fillRect(cx - ri(sw * 0.5) + 1, y + h + 16, sw - 2, 6);
      // Tiny natural companion wild mushrooms
      ctx.fillStyle = '#1f1a14';
      ctx.fillRect(cx + ri(sw * 0.5) + 1, y + h + 12, 3, 6);
      ctx.fillStyle = '#c4b89f';
      ctx.fillRect(cx + ri(sw * 0.5) + 2, y + h + 12, 1, 5);
      pxEllipse(ctx, cx + ri(sw * 0.5) + 2, y + h + 11, 4, 2, '#633528');
      ctx.fillStyle = '#99533b';
      ctx.fillRect(cx + ri(sw * 0.5), y + h + 10, 4, 1);

      // Shadowed ribbed lamellae gills under organic domed wild cap
      const cw = w + sqX;
      const cy0 = y + sqY;
      ctx.fillStyle = '#756854';
      ctx.fillRect(cx - ri(cw * 0.45), cy0 + h - 2, ri(cw * 0.9), 3);
      ctx.fillStyle = '#453c30';
      for (let gx = cx - ri(cw * 0.42); gx < cx + ri(cw * 0.42); gx += 3) ctx.fillRect(gx, cy0 + h - 2, 1, 3);

      // Natural muted russet-cinnamon wild forest fungus cap (zero toy polka dots!)
      pxEllipse(ctx, cx, cy0 + ri(h * 0.62), ri(cw * 0.52), ri(h * 0.68), '#1c120d');
      pxEllipse(ctx, cx, cy0 + ri(h * 0.6), ri(cw * 0.49), ri(h * 0.62), '#693426');
      pxEllipse(ctx, cx, cy0 + ri(h * 0.48), ri(cw * 0.44), ri(h * 0.48), '#8f4a32');
      pxEllipse(ctx, cx - 3, cy0 + ri(h * 0.34), ri(cw * 0.28), ri(h * 0.24), '#b86c48');
      // Subtle weathered cream lichen flecks
      ctx.fillStyle = '#d1c2a5';
      for (let i = 0; i < 4; i++) {
        const fx = cx - ri(cw * 0.28) + i * ri(cw * 0.18);
        const fy = cy0 + ri(h * 0.38) + (i % 2) * 2;
        ctx.fillRect(fx, fy, 2, 1);
      }
      // Faint drifting spore motes rising off cap
      if (Math.sin(time * 2.2 + pl.x) > 0) {
        ctx.fillStyle = 'rgba(225, 220, 195, 0.55)';
        ctx.fillRect(cx + ri(Math.sin(time * 1.6 + pl.x) * 12), cy0 - 5 - ri((time * 6 + pl.x) % 8), 1, 1);
      }
      return;
    }

    if (pl.type === 'lily') {
      // Deep moody moss-jade aquatic lilypad
      pxEllipse(ctx, x + ri(w * 0.5), y + ri(h * 0.5), ri(w * 0.52), ri(h * 0.58), '#10241b');
      pxEllipse(ctx, x + ri(w * 0.5), y + ri(h * 0.48), ri(w * 0.49), ri(h * 0.5), '#254f3a');
      pxEllipse(ctx, x + ri(w * 0.5), y + ri(h * 0.36), ri(w * 0.44), ri(h * 0.26), '#3c704e');
      ctx.fillStyle = '#5c9166';
      ctx.fillRect(x + 8, y + 2, w - 16, 1);
      // Subtle concentric dark water ripples
      const rOff = ri(Math.sin(time * 2.6 + pl.x) * 2);
      ctx.fillStyle = 'rgba(175, 212, 200, 0.42)';
      ctx.fillRect(x + 4 + rOff, y + h + 1, w - 8, 1);
      // Subtle pale dusty-rose lotus bud resting on pad
      ctx.fillStyle = '#9e6879';
      ctx.fillRect(x + 11, y - 3, 5, 3);
      ctx.fillStyle = '#e0b8c5';
      ctx.fillRect(x + 12, y - 4, 3, 2);
      ctx.fillStyle = '#d4a64a';
      ctx.fillRect(x + 13, y - 3, 1, 1);
      return;
    }

    if (pl.type === 'log') {
      // Weathered fallen ancient oak with deep bark fissures, moss blankets & pale shelf fungi
      pxBox(ctx, x, y, w, h, '#422c1b', '#17100a', '#69492f', '#24170d');
      ctx.fillStyle = '#291a10';
      for (let py = y + 5; py < y + h - 3; py += 4) {
        ctx.fillRect(x + 3, py, ri(w * 0.48), 1);
        ctx.fillRect(x + ri(w * 0.56), py + 1, ri(w * 0.36), 1);
      }
      // Pale natural shelf-fungi brackets
      pxBox(ctx, x + 9, y + h - 8, 7, 3, '#b8a98a', '#1c140e', '#ded2b8');
      pxBox(ctx, x + w - 17, y + 7, 6, 3, '#c48d49', '#1c140e', '#e3b878');
      // Asymmetric deep velvet moss carpet
      for (let lx = 2; lx < w - 4; lx += 6) {
        const drop = hash(lx + pl.x) > 0.5 ? 6 : 4;
        ctx.fillStyle = '#182b15';
        ctx.fillRect(x + lx, y - 1, 6, drop + 1);
        ctx.fillStyle = '#33572a';
        ctx.fillRect(x + lx, y, 6, drop - 1);
        ctx.fillStyle = '#537d41';
        ctx.fillRect(x + lx, y, 5, 2);
      }
      if (pl.deco) {
        for (let i = 0; i < Math.max(2, Math.floor(w / 26)); i++) {
          drawSmallFlowerPx(ctx, x + 10 + i * 24, y - 1, pl.deco[i % pl.deco.length], time, pl.x + i);
        }
      }
      return;
    }

    // Ruined mossy carved limestone apiary pillar (replaces generic wooden fence post!)
    pxBox(ctx, x, y, w, h, '#59584d', '#1c1c17', '#828070', '#383730');
    // Chiseled horizontal masonry seams & weathered cracks
    ctx.fillStyle = '#33322b';
    for (let py = y + 14; py < y + h - 6; py += 16) {
      ctx.fillRect(x + 2, py, w - 4, 1);
    }
    // Carved subtle golden honeycomb emblem etched into stone pillar!
    const mx = ri(x + w * 0.5);
    const my = ri(y + h * 0.36);
    ctx.fillStyle = '#383730';
    ctx.fillRect(mx - 3, my - 3, 6, 6);
    ctx.fillStyle = '#9e7f3a';
    ctx.fillRect(mx - 2, my - 2, 4, 4);
    ctx.fillStyle = '#383730';
    ctx.fillRect(mx - 1, my - 1, 2, 2);
    // Creeping moss cap & iron band
    ctx.fillStyle = '#36572b';
    ctx.fillRect(x + 1, y - 1, w - 2, 4);
    ctx.fillStyle = '#5d8546';
    ctx.fillRect(x + 2, y - 1, w - 6, 2);
    ctx.fillStyle = '#292722';
    ctx.fillRect(x + 1, y + h - 10, w - 2, 3);
  }

  // Expressive hyper-detailed animated pixel insect fighter!
  function drawInsect(ctx, opts) {
    const {
      charDef,
      team,
      x = 0,
      y = 0,
      aimAngle = 0,
      facing = 1,
      time = 0,
      wingPhase = time * 42,
      squashX = 1,
      squashY = 1,
      flash = 0,
      poisoned = false,
      slowed = false,
      blocking = false,
      parryWindow = false,
      alive = true,
      recoil = 0,
      scarfNodes = null,
      isPortrait = false,
      drawWeapon = true,
      pixelZoom = 1,
      hpRatio = 1,
      grounded = false,
    } = opts;

    const dir = isPortrait ? 1 : Math.cos(aimAngle) >= 0 ? 1 : -1;
    const face = dir || facing;
    const baked = BAKED_BODIES[charDef.id] || BAKED_BODIES.bee;
    const ix = ri(x);
    const iy = ri(y);

    // 1. Soft grounding contact shadow right under standing fighter
    if (!isPortrait && alive && grounded) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      pxEllipse(ctx, ix, iy + ri(baked.h * 0.52), 9, 2, INK);
      ctx.restore();
    }

    // 2. Silky flowing 6-node pixel scarf ribbon with golden clasp!
    if (scarfNodes && scarfNodes.length >= 2 && !isPortrait && team) {
      for (let i = scarfNodes.length - 1; i >= 1; i--) {
        const a = scarfNodes[i - 1];
        const b = scarfNodes[i];
        const t = i / scarfNodes.length;
        pxLine(ctx, a.x, a.y, b.x, b.y, INK, t < 0.55 ? 4 : 3);
        pxLine(ctx, a.x, a.y, b.x, b.y, i === scarfNodes.length - 1 ? team.scarfTip : team.scarf, 2);
      }
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ri(scarfNodes[0].x) - 1, ri(scarfNodes[0].y) - 1, 2, 2);
    }

    // 3. Subtle crisp pixel team halo ring for instant Bee-vs-Bee clarity
    if (!isPortrait && team) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      pxDisc(ctx, ix, iy, ri(12 * pixelZoom), team.accent);
      ctx.globalAlpha = 0.72;
      pxRing(ctx, ix, iy, ri(12 * pixelZoom), team.accentLight);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(ix, iy);
    ctx.scale(squashX, squashY);

    // 4. 4-frame shimmering translucent buzzing pixel wings with delicate veins!
    const wf = Math.floor(Math.abs(Math.sin(wingPhase)) * 4);
    const wyOff = [-11, -8, -5, -7][wf];
    const drawPxWing = (ox, oy, w, h, col, veinCol) => {
      pxBox(ctx, face * ox - (face < 0 ? w : 0), oy, w, h, col, 'rgba(40,26,17,0.68)', '#ffffff');
      ctx.fillStyle = veinCol;
      ctx.fillRect(face * ox - (face < 0 ? w - 2 : -2), oy + Math.floor(h * 0.5), Math.max(1, w - 4), 1);
    };
    const id = charDef.id;
    if (id === 'dragonfly') {
      drawPxWing(-7, wyOff + 2, 10, 4, '#ccfbf1', '#5eead4');
      drawPxWing(-1, wyOff + 5, 9, 3, '#e0f2fe', '#7dd3fc');
    } else if (id === 'moth') {
      drawPxWing(-10, wyOff, 11, 9, '#f3e8ff', '#d8b4fe');
      drawPxWing(-3, wyOff + 3, 8, 6, '#ffffff', '#e9d5ff');
    } else if (id === 'ladybug') {
      drawPxWing(-7, wyOff + 1, 8, 5, '#fff1f2', '#fda4af');
    } else {
      drawPxWing(-8, wyOff, 9, 6, '#e6f8ff', '#bae6fd');
      drawPxWing(-1, wyOff - 1, 7, 5, '#ffffff', '#e0f2fe');
    }

    // 5. Articulated tiny dangling pixel legs (tuck dynamically in flight!)
    const tuck = grounded ? 0 : -1;
    const legShift = Math.sin(time * 13) > 0 ? 1 : 0;
    ctx.fillStyle = INK;
    ctx.fillRect(-4, 6 + tuck, 1, 3 + (isPortrait ? 0 : legShift));
    ctx.fillRect(0, 6 + tuck, 1, 2);
    ctx.fillRect(4, 6 + tuck, 1, 3 - (isPortrait ? 0 : legShift));

    // 6. Sharp stinger tail on bees/bumblebees/wasps
    if (id === 'bee' || id === 'bumblebee' || id === 'wasp') {
      const tx = -face * ri(baked.w * 0.5);
      ctx.fillStyle = INK;
      ctx.fillRect(tx - (face > 0 ? 2 : 0), -1, 3, 3);
      ctx.fillRect(tx - (face > 0 ? 4 : -2), 0, 2, 1);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(tx - (face > 0 ? 1 : 0), 0, 1, 1);
    }

    // 7. Rich 4-tone baked pixel body sprite!
    const spr = flash > 0.35 ? baked.flash : poisoned && Math.sin(time * 15) > 0.2 ? baked.poison : baked.normal;
    ctx.save();
    ctx.scale(face * pixelZoom, pixelZoom);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, ri(-baked.w * 0.5), ri(-baked.h * 0.5));
    ctx.restore();

    if (slowed && !isPortrait) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-5, ri(baked.h * 0.5) - 1, 10, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-4, ri(baked.h * 0.5), 2, 2);
    }

    // 8. Bouncy pixel antennae
    const antBob = Math.sin(time * 9 + (team ? team.id : 0)) > 0.45 ? -1 : 0;
    const topY = -ri(baked.h * 0.5 * pixelZoom);
    ctx.fillStyle = INK;
    ctx.fillRect(face * 3, topY - 2 + antBob, 1, 3);
    ctx.fillRect(face * 4, topY - 3 + antBob, 1, 2);
    ctx.fillRect(face * 6, topY - 2 + antBob, 1, 3);
    ctx.fillRect(face * 7, topY - 3 + antBob, 1, 2);
    ctx.fillStyle = team ? team.accentLight : '#fbbf24';
    ctx.fillRect(face * 4, topY - 4 + antBob, 2, 2);
    ctx.fillRect(face * 7, topY - 4 + antBob, 2, 2);

    // 9. Expressive tracking pixel eyes with blink & battle brow!
    const ex = face * ri(baked.w * 0.24 * pixelZoom);
    const ey = -1;
    if (!alive) {
      ctx.fillStyle = INK;
      ctx.fillRect(ex - 2, ey - 2, 1, 1);
      ctx.fillRect(ex + 1, ey - 2, 1, 1);
      ctx.fillRect(ex - 1, ey - 1, 2, 2);
      ctx.fillRect(ex - 2, ey + 1, 1, 1);
      ctx.fillRect(ex + 1, ey + 1, 1, 1);
    } else {
      const blink = !isPortrait && Math.sin(time * 1.1 + (team ? team.id * 2 : 0)) > 0.985;
      if (blink) {
        ctx.fillStyle = INK;
        ctx.fillRect(ex - 2, ey, 4, 1);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex - 2, ey - 2, 4, 4);
        ctx.fillStyle = INK;
        const lx = isPortrait ? face : Math.cos(aimAngle) > 0.25 ? 1 : Math.cos(aimAngle) < -0.25 ? -1 : 0;
        const ly = isPortrait ? 0 : Math.sin(aimAngle) > 0.35 ? 1 : Math.sin(aimAngle) < -0.35 ? -1 : 0;
        ctx.fillRect(ex + lx - 1, ey + ly - 1, 2, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex + lx - 1, ey + ly - 1, 1, 1);
      }
      // Focused determined brow when firing or low HP!
      if (!isPortrait && (recoil > 0.15 || hpRatio < 0.45)) {
        ctx.fillStyle = INK;
        ctx.fillRect(ex - face * 2, ey - 3, 2, 1);
        ctx.fillRect(ex, ey - 2, 2, 1);
      }
    }

    // 10. Crafted acorn-brass pollen blaster nozzle!
    if (drawWeapon && alive && !isPortrait) {
      const rOff = 7 - ri(recoil * 3);
      const nx = ri(Math.cos(aimAngle) * rOff);
      const ny = ri(Math.sin(aimAngle) * rOff);
      const tx = ri(Math.cos(aimAngle) * (rOff + 7));
      const ty = ri(Math.sin(aimAngle) * (rOff + 7));
      pxLine(ctx, nx, ny, tx, ty, INK, 4);
      pxLine(ctx, nx, ny, tx, ty, '#9c6638', 2);
      // Glowing honey-chamber dot + golden stinger tip
      ctx.fillStyle = team ? team.accentLight : '#38bdf8';
      ctx.fillRect(ri((nx + tx) * 0.5) - 1, ri((ny + ty) * 0.5) - 1, 2, 2);
      ctx.fillStyle = recoil > 0.3 ? '#ffffff' : '#fde047';
      ctx.fillRect(tx - 1, ty - 1, 2, 2);
    }

    // 11. Shimmering pixel honeycomb shield dome!
    if (blocking && alive && !isPortrait) {
      const sr = parryWindow ? 17 : 15;
      ctx.save();
      ctx.globalAlpha = parryWindow ? 0.34 : 0.17;
      pxDisc(ctx, 0, 0, sr, parryWindow ? '#fef08a' : team ? team.accentLight : '#fff');
      ctx.globalAlpha = 1;
      pxRing(ctx, 0, 0, sr, parryWindow ? '#fef08a' : team ? team.accentLight : '#fff');
      pxRing(ctx, 0, 0, sr - 1, parryWindow ? '#f59e0b' : team ? team.accent : '#38bdf8');
      for (let k = 0; k < 6; k++) {
        const sa = time * 10 + (k / 6) * Math.PI * 2;
        ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#fde047';
        ctx.fillRect(ri(Math.cos(sa) * sr), ri(Math.sin(sa) * sr), 2, 2);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  const GLYPHS = {
    P: ['111', '101', '111', '100', '100'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    A: ['010', '101', '111', '101', '101'],
    I: ['111', '010', '010', '010', '111'],
  };

  function drawBitmapTag(ctx, text, cx, cy, color) {
    const totalW = text.length * 4 - 1;
    let ox = ri(cx - totalW * 0.5);
    const oy = ri(cy - 2);
    ctx.fillStyle = color;
    for (let i = 0; i < text.length; i++) {
      const g = GLYPHS[text[i]];
      if (!g) {
        ox += 4;
        continue;
      }
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (g[r][c] === '1') ctx.fillRect(ox + c, oy + r, 1, 1);
        }
      }
      ox += 4;
    }
  }

  function drawFighterDiegetic(ctx, f, scale) {
    if (!f.alive) return;
    const team = MR.TEAMS[f.team];
    const fx = ri(f.x * scale);
    const fy = ri(f.y * scale);
    const barW = 24;
    const barY = fy + 12;

    const tagY = fy - 20;
    pxBox(ctx, fx - 6, tagY - 4, 12, 9, team.accent, INK);
    drawBitmapTag(ctx, f.isBot ? 'AI' : f.team === 0 ? 'P1' : 'P2', fx, tagY, '#ffffff');

    pxBox(ctx, fx - barW * 0.5 - 1, barY - 1, barW + 2, 5, '#3b2414', INK);
    const hpLagRatio = MR.Math.clamp((f.hpLag !== undefined ? f.hpLag : f.hp) / f.stats.maxHp, 0, 1);
    const hpRatio = MR.Math.clamp(f.hp / f.stats.maxHp, 0, 1);
    if (hpLagRatio > 0) {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(fx - barW * 0.5, barY, ri(barW * hpLagRatio), 3);
    }
    if (hpRatio > 0) {
      ctx.fillStyle = team.accentLight;
      ctx.fillRect(fx - barW * 0.5, barY, ri(barW * hpRatio), 3);
    }

    if (f.reloading) {
      const prog = 1 - f.reloadTimer / f.stats.reloadTime;
      ctx.fillStyle = INK;
      ctx.fillRect(fx - 9, barY + 5, 18, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fx - 8, barY + 6, ri(16 * MR.Math.clamp(prog, 0, 1)), 1);
    } else {
      const cnt = Math.min(8, f.stats.ammo);
      const sx = fx - ri(((cnt - 1) * 4) * 0.5);
      for (let i = 0; i < cnt; i++) {
        const filled = i < Math.ceil((f.ammo / f.stats.ammo) * cnt);
        ctx.fillStyle = INK;
        ctx.fillRect(sx + i * 4 - 1, barY + 5, 3, 3);
        ctx.fillStyle = filled ? '#fbbf24' : '#574333';
        ctx.fillRect(sx + i * 4, barY + 6, 1, 1);
      }
    }

    ctx.fillStyle = INK;
    ctx.fillRect(fx - barW * 0.5 - 5, barY, 3, 3);
    ctx.fillStyle = f.blockCdTimer <= 0 ? '#fef08a' : '#574333';
    ctx.fillRect(fx - barW * 0.5 - 4, barY + 1, 1, 1);
  }

  function drawCardIcon(ctx, iconId, size) {
    const spr = BAKED_ICONS[iconId] || BAKED_ICONS.golden_honey;
    ctx.save();
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    const pad = Math.floor(size * 0.08);
    ctx.drawImage(spr, pad, pad, size - pad * 2, size - pad * 2);
    ctx.restore();
  }

  function drawCrown(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(CROWN_SPRITE, ri(x - CROWN_SPRITE.width * 0.5 * scale), ri(y - CROWN_SPRITE.height * 0.5 * scale), ri(CROWN_SPRITE.width * scale), ri(CROWN_SPRITE.height * scale));
    ctx.restore();
  }

  MR.Art = {
    INK,
    ri,
    pxDisc,
    pxEllipse,
    pxRing,
    pxLine,
    pxBox,
    drawSkyAndHills,
    drawBgProp,
    drawPlatform,
    drawInsect,
    drawFighterDiegetic,
    drawCardIcon,
    drawCrown,
  };
})(window);
