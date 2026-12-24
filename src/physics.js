(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function distSq(ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    return dx * dx + dy * dy;
  }

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // Returns penetration info for circle (cx, cy, r) against axis-aligned box
  function circleRectHit(cx, cy, r, rx, ry, rw, rh) {
    const nx = clamp(cx, rx, rx + rw);
    const ny = clamp(cy, ry, ry + rh);
    let dx = cx - nx;
    let dy = cy - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return null;

    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      return {
        nx: dx / d,
        ny: dy / d,
        depth: r - d,
        px: nx,
        py: ny,
      };
    }

    // Center inside rectangle: push out along shallowest axis
    const left = cx - rx;
    const right = rx + rw - cx;
    const top = cy - ry;
    const bottom = ry + rh - cy;
    const m = Math.min(left, right, top, bottom);
    if (m === top) return { nx: 0, ny: -1, depth: top + r, px: cx, py: ry };
    if (m === bottom) return { nx: 0, ny: 1, depth: bottom + r, px: cx, py: ry + rh };
    if (m === left) return { nx: -1, ny: 0, depth: left + r, px: rx, py: cy };
    return { nx: 1, ny: 0, depth: right + r, px: rx + rw, py: cy };
  }

  // Distance from point (px, py) to segment (ax, ay)-(bx, by)
  function pointToSegmentDistSq(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy;
    if (len2 < 1e-8) return distSq(px, py, ax, ay);
    const t = clamp(((px - ax) * vx + (py - ay) * vy) / len2, 0, 1);
    return distSq(px, py, ax + vx * t, ay + vy * t);
  }

  // Ray/segment vs AABB intersection using slab method. Returns t in [0,1] + normal or null.
  function segmentRectHit(x0, y0, x1, y1, rx, ry, rw, rh) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    let tmin = 0;
    let tmax = 1;
    let nx = 0;
    let ny = 0;

    if (Math.abs(dx) < 1e-8) {
      if (x0 < rx || x0 > rx + rw) return null;
    } else {
      const inv = 1 / dx;
      let t1 = (rx - x0) * inv;
      let t2 = (rx + rw - x0) * inv;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = sign;
        ny = 0;
      }
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }

    if (Math.abs(dy) < 1e-8) {
      if (y0 < ry || y0 > ry + rh) return null;
    } else {
      const inv = 1 / dy;
      let t1 = (ry - y0) * inv;
      let t2 = (ry + rh - y0) * inv;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = 0;
        ny = sign;
      }
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }

    if (nx === 0 && ny === 0) return null;
    return { t: tmin, x: x0 + dx * tmin, y: y0 + dy * tmin, nx, ny };
  }

  // Raycast from (x0,y0) to (x1,y1) against arena platforms (returns closest hit)
  function raycastPlatforms(x0, y0, x1, y1, platforms, pad) {
    const p = pad || 0;
    let best = null;
    for (let i = 0; i < platforms.length; i++) {
      const pl = platforms[i];
      const hit = segmentRectHit(x0, y0, x1, y1, pl.x - p, pl.y - p, pl.w + p * 2, pl.h + p * 2);
      if (hit && (!best || hit.t < best.t)) {
        best = { ...hit, platform: pl };
      }
    }
    return best;
  }

  // Smooth ROUNDS-style dynamic dual-fighter camera targeting
  function computeCameraTarget(fighters, viewW, viewH) {
    const alive = fighters.filter((f) => f && f.alive);
    let minX, maxX, minY, maxY;
    if (alive.length === 0) {
      minX = 240;
      maxX = 1160;
      minY = 200;
      maxY = 660;
    } else if (alive.length === 1) {
      const f = alive[0];
      minX = f.x - 320;
      maxX = f.x + 320;
      minY = f.y - 220;
      maxY = f.y + 220;
    } else {
      minX = Math.min(alive[0].x, alive[1].x);
      maxX = Math.max(alive[0].x, alive[1].x);
      minY = Math.min(alive[0].y, alive[1].y);
      maxY = Math.max(alive[0].y, alive[1].y);
    }

    // Keep camera framing comfortable and centered around arena action
    const padX = 290;
    const padY = 210;
    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;

    // Blend gently toward full arena center so terrain always reads well
    const cx = lerp((minX + maxX) * 0.5, MR.WORLD_W * 0.5, 0.32);
    const cy = lerp((minY + maxY) * 0.5, MR.WORLD_H * 0.53, 0.38);

    const spanW = Math.max(920, maxX - minX);
    const spanH = Math.max(540, maxY - minY);
    const baseZoom = Math.min(viewW / MR.WORLD_W, viewH / MR.WORLD_H);
    const fitZoom = Math.min(viewW / spanW, viewH / spanH);
    const zoom = clamp(fitZoom, baseZoom * 0.92, baseZoom * 1.24);

    return {
      x: clamp(cx, MR.WORLD_W * 0.32, MR.WORLD_W * 0.68),
      y: clamp(cy, MR.WORLD_H * 0.34, MR.WORLD_H * 0.62),
      zoom,
    };
  }

  MR.Math = {
    clamp,
    lerp,
    distSq,
    angleDiff,
    circleRectHit,
    pointToSegmentDistSq,
    segmentRectHit,
    raycastPlatforms,
    computeCameraTarget,
  };
})(window);
