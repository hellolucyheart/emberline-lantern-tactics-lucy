// art.js — every tile and every silhouette drawn in code. Wardens read warm
// and upright; the Hollow Tide reads dark, hunched and wrong-eyed.

function speckle(ctx, x, y, size, seed, color, count = 7) {
  ctx.fillStyle = color;
  let s = seed * 2654435761 >>> 0;
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const px = x + 4 + (s % (size - 8));
    s = (s * 1664525 + 1013904223) >>> 0;
    const py = y + 4 + (s % (size - 8));
    ctx.fillRect(px, py, 2, 2);
  }
}

export function drawTerrain(ctx, ch, x, y, size, gx, gy, time) {
  const seed = gx * 31 + gy * 57 + 11;
  const checker = (gx + gy) % 2 === 0;
  if (ch === 'W') {
    const grad = ctx.createLinearGradient(x, y, x, y + size);
    grad.addColorStop(0, '#173d5c');
    grad.addColorStop(1, '#0e2a44');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = 'rgba(140,200,240,.45)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const wy = y + 12 + i * 18 + Math.sin(time / 700 + gx + i * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, wy);
      ctx.quadraticCurveTo(x + size / 2, wy - 5, x + size - 6, wy);
      ctx.stroke();
    }
    return;
  }
  if (ch === 'B') {
    ctx.fillStyle = '#0e2a44';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#8a6844';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 3, y + 5 + i * 15, size - 6, 11);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 3, y + 14 + i * 15, size - 6, 2);
    ctx.fillStyle = '#5f4630';
    ctx.fillRect(x + 5, y + 2, 4, size - 4);
    ctx.fillRect(x + size - 9, y + 2, 4, size - 4);
    return;
  }
  // Land base: dusk meadow over old stone.
  ctx.fillStyle = checker ? '#3d5a3a' : '#375234';
  if (ch === 'H') ctx.fillStyle = checker ? '#6b6242' : '#615839';
  if (ch === 'R') ctx.fillStyle = checker ? '#5a5a52' : '#52524a';
  if (ch === 'L') ctx.fillStyle = '#4a5a38';
  if (ch === 'S') ctx.fillStyle = '#3a3f52';
  ctx.fillRect(x, y, size, size);
  speckle(ctx, x, y, size, seed, 'rgba(255,255,220,.10)');
  speckle(ctx, x, y, size, seed + 5, 'rgba(0,0,0,.16)', 5);
  if (ch === '.' || ch === ',') {
    // Grass tufts and worn stones so open ground still reads as a road.
    ctx.strokeStyle = 'rgba(150,200,110,.5)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      const gx2 = x + 8 + ((seed * (i + 7)) % (size - 16));
      const gy2 = y + 14 + ((seed * (i + 3)) % (size - 20));
      ctx.beginPath();
      ctx.moveTo(gx2, gy2);
      ctx.lineTo(gx2 - 2, gy2 - 6);
      ctx.moveTo(gx2 + 3, gy2);
      ctx.lineTo(gx2 + 5, gy2 - 7);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(200,195,170,.28)';
    ctx.beginPath();
    ctx.ellipse(x + 14 + (seed % 34), y + size - 12 - (seed % 18), 6, 3.4, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (ch === ',') {
    ctx.strokeStyle = '#7fae5a';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const rx = x + 8 + ((seed * (i + 3)) % (size - 16));
      ctx.beginPath();
      ctx.moveTo(rx, y + size - 8);
      ctx.quadraticCurveTo(rx + 3, y + size - 24, rx + 7, y + size - 30);
      ctx.stroke();
    }
  }
  if (ch === 'F') {
    for (const [tx, ty, s] of [[0.3, 0.62, 1], [0.66, 0.5, 0.82], [0.48, 0.78, 0.7]]) {
      const cx = x + size * tx, base = y + size * ty + 14 * s;
      ctx.fillStyle = '#4a3421';
      ctx.fillRect(cx - 2.5, base - 10 * s, 5, 12 * s);
      for (let layer = 0; layer < 3; layer++) {
        const w = (30 - layer * 7) * s;
        const top = base - (16 + layer * 11) * s;
        ctx.fillStyle = ['#1e4630', '#25603e', '#2f7a4c'][layer];
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, top + 14 * s);
        ctx.lineTo(cx, top - 8 * s);
        ctx.lineTo(cx + w / 2, top + 14 * s);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  if (ch === 'H') {
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath();
    ctx.ellipse(x + size / 2, y + size * 0.72, size * 0.4, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a7d55';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + size - 12);
    ctx.lineTo(x + size / 2, y + 14);
    ctx.lineTo(x + size - 8, y + size - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a59368';
    ctx.beginPath();
    ctx.moveTo(x + size / 2, y + 14);
    ctx.lineTo(x + size - 8, y + size - 12);
    ctx.lineTo(x + size / 2, y + size - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(x + size / 2 - 7, y + 24);
    ctx.lineTo(x + size / 2, y + 14);
    ctx.lineTo(x + size / 2 + 7, y + 24);
    ctx.lineTo(x + size / 2, y + 29);
    ctx.closePath();
    ctx.fill();
  }
  if (ch === 'R') {
    ctx.fillStyle = '#7a7a70';
    ctx.fillRect(x + 9, y + 16, 10, size - 24);
    ctx.fillRect(x + size - 22, y + 26, 9, size - 34);
    ctx.fillStyle = '#94948a';
    ctx.fillRect(x + 7, y + 12, 14, 7);
    ctx.fillRect(x + size - 24, y + 22, 13, 6);
    ctx.fillRect(x + 24, y + size - 16, 16, 8);
    ctx.strokeStyle = 'rgba(0,0,0,.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 24); ctx.lineTo(x + 16, y + 40); ctx.lineTo(x + 12, y + 52);
    ctx.stroke();
  }
  if (ch === 'L') {
    const glow = 0.55 + Math.sin(time / 480 + gx) * 0.14;
    const rad = ctx.createRadialGradient(x + size / 2, y + size / 2, 2, x + size / 2, y + size / 2, size * 0.62);
    rad.addColorStop(0, `rgba(255,205,110,${glow})`);
    rad.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(x - 8, y - 8, size + 16, size + 16);
    ctx.fillStyle = '#4a3421';
    ctx.fillRect(x + size / 2 - 2, y + 22, 4, size - 30);
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(x + size / 2 - 8, y + 8, 16, 17);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x + size / 2 - 5, y + 11, 10, 11);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + 16.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ch === 'S') {
    ctx.fillStyle = '#565d78';
    ctx.fillRect(x + 10, y + 8, size - 20, size - 14);
    ctx.fillStyle = '#6d7594';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + size - 12);
    ctx.quadraticCurveTo(x + 18, y + 18, x + size / 2, y + 12);
    ctx.quadraticCurveTo(x + size - 18, y + 18, x + size - 16, y + size - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c3044';
    ctx.beginPath();
    ctx.ellipse(x + size / 2, y + size - 16, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,210,255,.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + 34, 13, 0.4, Math.PI - 0.4);
    ctx.stroke();
  }
}

function cloak(ctx, cx, baseY, w, h, color, dark) {
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w / 2 + 2, baseY - h * 0.72, cx - w * 0.26, baseY - h);
  ctx.lineTo(cx + w * 0.26, baseY - h);
  ctx.quadraticCurveTo(cx + w / 2 - 2, baseY - h * 0.72, cx + w / 2, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.36, baseY);
  ctx.quadraticCurveTo(cx - w * 0.34, baseY - h * 0.7, cx - w * 0.18, baseY - h * 0.94);
  ctx.lineTo(cx + w * 0.18, baseY - h * 0.94);
  ctx.quadraticCurveTo(cx + w * 0.34, baseY - h * 0.7, cx + w * 0.36, baseY);
  ctx.closePath();
  ctx.fill();
}

function head(ctx, cx, cy, r, skin, hollow) {
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hollow ? '#b8f0ff' : '#26221e';
  const eyeY = cy + (hollow ? 0 : 1);
  ctx.beginPath();
  ctx.arc(cx - r * 0.36, eyeY, hollow ? 2.1 : 1.5, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.36, eyeY, hollow ? 2.1 : 1.5, 0, Math.PI * 2);
  ctx.fill();
  if (hollow) {
    ctx.strokeStyle = 'rgba(184,240,255,.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.42, r * 0.3, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
}

// One figure, readable at thumbnail size: weapon and hat carry the class.
export function drawUnit(ctx, unit, cx, cy, size, time, opts = {}) {
  const foe = unit.side === 'enemy';
  const big = unit.cls === 'brute' || unit.cls === 'captain';
  const s = (big ? 1.18 : 1) * size / 64;
  const bob = Math.sin(time / 520 + unit.id * 1.7) * 1.4;
  const baseY = cy + size * 0.34 + bob * 0.3;
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  // Ground shadow and team ring.
  ctx.fillStyle = 'rgba(0,0,0,.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.36, size * 0.3, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = foe ? '#e65a6a' : '#ffd98a';
  ctx.lineWidth = opts.active ? 3.4 : 2.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.36, size * 0.32, size * 0.115, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (opts.active) {
    const pulse = 0.5 + Math.sin(time / 240) * 0.3;
    ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.36, size * 0.4, size * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const bodyH = 34 * s, bodyW = (big ? 36 : 29) * s;
  const skin = foe ? '#3d3a4d' : '#eec39a';
  const headY = baseY - bodyH - 7 * s;

  if (unit.cls === 'captain') { // tattered cape behind everything
    ctx.fillStyle = '#701d1d';
    ctx.beginPath();
    ctx.moveTo(cx - 15 * s, headY + 4 * s);
    ctx.lineTo(cx - 24 * s, baseY);
    ctx.lineTo(cx - 10 * s, baseY - 4 * s);
    ctx.lineTo(cx + 12 * s, baseY);
    ctx.lineTo(cx + 17 * s, headY + 4 * s);
    ctx.closePath();
    ctx.fill();
  }
  cloak(ctx, cx, baseY, bodyW, bodyH, unit.color, unit.dark);
  // Belt / sash stripe.
  ctx.fillStyle = foe ? 'rgba(20,16,34,.75)' : 'rgba(70,44,18,.8)';
  ctx.fillRect(cx - bodyW * 0.3, baseY - bodyH * 0.42, bodyW * 0.6, 3.4 * s);
  head(ctx, cx, headY, 8.6 * s, skin, foe);

  ctx.lineCap = 'round';
  const handX = cx + bodyW * 0.42, handY = baseY - bodyH * 0.55;
  switch (unit.cls) {
    case 'warden': {
      ctx.fillStyle = '#c8ccd4'; // helm crest
      ctx.fillRect(cx - 8 * s, headY - 10 * s, 16 * s, 5 * s);
      ctx.fillStyle = '#e8b34b';
      ctx.fillRect(cx - 1.6 * s, headY - 16 * s, 3.2 * s, 7 * s);
      ctx.fillStyle = '#8a5a1d'; // shield
      ctx.beginPath();
      ctx.moveTo(cx - 20 * s, handY - 12 * s);
      ctx.lineTo(cx - 8 * s, handY - 12 * s);
      ctx.lineTo(cx - 9 * s, handY + 12 * s);
      ctx.lineTo(cx - 14 * s, handY + 17 * s);
      ctx.lineTo(cx - 19 * s, handY + 12 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(cx - 14 * s, handY, 3.4 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 3 * s; // sword up
      ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 9 * s, handY - 20 * s); ctx.stroke();
      break;
    }
    case 'lancer': {
      ctx.fillStyle = '#4fc3a1'; // plume
      ctx.beginPath();
      ctx.ellipse(cx, headY - 11 * s, 3 * s, 8 * s, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d8c9a3'; ctx.lineWidth = 2.6 * s; // long lance
      ctx.beginPath(); ctx.moveTo(cx - 14 * s, baseY - 4 * s); ctx.lineTo(cx + 20 * s, headY - 18 * s); ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.moveTo(cx + 20 * s, headY - 18 * s);
      ctx.lineTo(cx + 13 * s, headY - 15 * s);
      ctx.lineTo(cx + 18 * s, headY - 10 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e2703a'; // pennant
      ctx.beginPath();
      ctx.moveTo(cx + 13 * s, headY - 12 * s);
      ctx.lineTo(cx + 4 * s, headY - 8 * s);
      ctx.lineTo(cx + 12 * s, headY - 5 * s);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'archer': {
      ctx.fillStyle = '#8c3a17'; // hood
      ctx.beginPath(); ctx.arc(cx, headY - 2 * s, 10 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3 * s; // bow
      ctx.beginPath(); ctx.arc(handX + 3 * s, handY - 4 * s, 15 * s, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.1 * s;
      const bowTopX = handX + 3 * s + Math.cos(-1.15) * 15 * s;
      const bowTopY = handY - 4 * s + Math.sin(-1.15) * 15 * s;
      const bowBotY = handY - 4 * s + Math.sin(1.15) * 15 * s;
      ctx.beginPath(); ctx.moveTo(bowTopX, bowTopY); ctx.lineTo(bowTopX, bowBotY); ctx.stroke();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.8 * s; // nocked ember arrow
      ctx.beginPath(); ctx.moveTo(cx - 4 * s, handY - 4 * s); ctx.lineTo(handX + 16 * s, handY - 4 * s); ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(handX + 16 * s, handY - 4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'tidecaller': {
      ctx.fillStyle = '#27567f'; // wave hood
      ctx.beginPath(); ctx.arc(cx, headY - 2 * s, 10.4 * s, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 2.8 * s; // staff
      ctx.beginPath(); ctx.moveTo(handX, baseY); ctx.lineTo(handX + 2 * s, headY - 14 * s); ctx.stroke();
      const orbGlow = 0.6 + Math.sin(time / 300 + unit.id) * 0.25;
      ctx.fillStyle = `rgba(120,205,255,${orbGlow})`;
      ctx.beginPath(); ctx.arc(handX + 2 * s, headY - 18 * s, 6.4 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eaf7ff';
      ctx.beginPath(); ctx.arc(handX, headY - 20 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(140,210,255,.8)'; ctx.lineWidth = 1.8 * s;
      ctx.beginPath(); ctx.arc(cx, baseY - 3 * s, 13 * s, 0.25, Math.PI - 0.25); ctx.stroke();
      break;
    }
    case 'mender': {
      ctx.fillStyle = '#f2d492'; // lantern cap
      ctx.beginPath(); ctx.arc(cx, headY - 3 * s, 9.6 * s, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 2.6 * s; // lantern pole
      ctx.beginPath(); ctx.moveTo(handX, baseY); ctx.lineTo(handX, headY - 16 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(handX, headY - 16 * s); ctx.lineTo(handX + 9 * s, headY - 16 * s); ctx.stroke();
      const lampGlow = ctx.createRadialGradient(handX + 9 * s, headY - 8 * s, 1, handX + 9 * s, headY - 8 * s, 20 * s);
      lampGlow.addColorStop(0, 'rgba(255,215,140,.85)');
      lampGlow.addColorStop(1, 'rgba(255,215,140,0)');
      ctx.fillStyle = lampGlow;
      ctx.fillRect(handX - 12 * s, headY - 30 * s, 44 * s, 44 * s);
      ctx.fillStyle = '#2c2c34';
      ctx.fillRect(handX + 4.5 * s, headY - 15 * s, 9 * s, 12 * s);
      ctx.fillStyle = '#ffd98a';
      ctx.fillRect(handX + 6.5 * s, headY - 13 * s, 5 * s, 8 * s);
      break;
    }
    case 'husk': {
      ctx.strokeStyle = '#4a3670'; ctx.lineWidth = 4 * s; // long claw arms
      ctx.beginPath(); ctx.moveTo(cx - 10 * s, handY - 6 * s); ctx.lineTo(cx - 20 * s, baseY - 2 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 10 * s, handY - 6 * s); ctx.lineTo(cx + 20 * s, baseY - 2 * s); ctx.stroke();
      ctx.strokeStyle = '#cfd8e6'; ctx.lineWidth = 1.8 * s;
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 20 * s, baseY - 2 * s);
        ctx.lineTo(cx + side * 20 * s + i * 4 * s, baseY + 5 * s);
        ctx.stroke();
      }
      break;
    }
    case 'spitter': {
      ctx.fillStyle = '#a8e063'; // swollen brine sac
      ctx.beginPath(); ctx.ellipse(cx, headY + 6 * s, 11 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8ffb0';
      ctx.beginPath(); ctx.ellipse(cx - 3 * s, headY + 2 * s, 4 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
      head(ctx, cx, headY - 6 * s, 7 * s, skin, true);
      break;
    }
    case 'shade': {
      ctx.globalAlpha *= 0.88;
      ctx.fillStyle = '#3a1f44'; // deep hood
      ctx.beginPath(); ctx.arc(cx, headY - 1 * s, 11.4 * s, Math.PI * 0.85, Math.PI * 2.15); ctx.fill();
      ctx.strokeStyle = '#d8b8f0'; ctx.lineWidth = 2.4 * s; // reed knife
      ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 12 * s, handY - 8 * s); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,109,215,.55)'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(cx - 14 * s, baseY - 2 * s);
      ctx.quadraticCurveTo(cx, baseY + 5 * s, cx + 14 * s, baseY - 2 * s); ctx.stroke();
      break;
    }
    case 'brute': {
      ctx.fillStyle = '#5f4630'; // horned helm
      ctx.beginPath(); ctx.arc(cx, headY - 3 * s, 10 * s, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(cx - 9 * s, headY - 6 * s); ctx.quadraticCurveTo(cx - 17 * s, headY - 10 * s, cx - 16 * s, headY - 17 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 9 * s, headY - 6 * s); ctx.quadraticCurveTo(cx + 17 * s, headY - 10 * s, cx + 16 * s, headY - 17 * s); ctx.stroke();
      ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 4 * s; // maul
      ctx.beginPath(); ctx.moveTo(handX - 4 * s, handY + 8 * s); ctx.lineTo(handX + 12 * s, handY - 16 * s); ctx.stroke();
      ctx.fillStyle = '#7a7a70';
      ctx.save();
      ctx.translate(handX + 14 * s, handY - 19 * s);
      ctx.rotate(0.6);
      ctx.fillRect(-7 * s, -6 * s, 14 * s, 12 * s);
      ctx.restore();
      break;
    }
    case 'hexer': {
      ctx.fillStyle = '#7f2748'; // bell hat
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, headY - 6 * s);
      ctx.quadraticCurveTo(cx, headY - 22 * s, cx + 9 * s, headY - 6 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(cx, headY - 20 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e65a8a'; ctx.lineWidth = 2.4 * s; // hex rings
      ctx.beginPath(); ctx.arc(handX + 6 * s, handY - 8 * s, 7 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(handX + 6 * s, handY - 8 * s, 3.6 * s, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'captain': {
      ctx.fillStyle = '#ffd98a'; // drowned crown
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 7 * s - 3 * s, headY - 8 * s);
        ctx.lineTo(cx + i * 7 * s, headY - 18 * s);
        ctx.lineTo(cx + i * 7 * s + 3 * s, headY - 8 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4 * s; // greatsword
      ctx.beginPath(); ctx.moveTo(handX, handY + 6 * s); ctx.lineTo(handX + 13 * s, handY - 24 * s); ctx.stroke();
      ctx.strokeStyle = '#8a5a1d'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(handX - 2 * s, handY - 1 * s); ctx.lineTo(handX + 7 * s, handY + 5 * s); ctx.stroke();
      break;
    }
    default: break;
  }
  if (opts.flash) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - bodyH / 2, bodyW * 0.55, bodyH * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Small portrait chip for the turn-order strip: colour, initial, team edge.
export function drawPortrait(ctx, unit, x, y, w, h, opts = {}) {
  ctx.save();
  ctx.fillStyle = opts.active ? '#f2d492' : unit.side === 'player' ? '#24344d' : '#3d2438';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffffff' : unit.side === 'player' ? '#ffd98a' : '#e65a6a';
  ctx.lineWidth = opts.active ? 2.6 : 1.4;
  roundRect(ctx, x, y, w, h, 7);
  ctx.stroke();
  const mini = { ...unit };
  drawUnit(ctx, mini, x + w / 2, y + h * 0.52, h * 0.74, opts.time || 0, {});
  ctx.fillStyle = opts.active ? '#26221e' : '#f4ead2';
  ctx.font = `700 ${Math.max(9, h * 0.2)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(unit.name, x + w / 2, y + h - 4);
  // HP sliver under the name.
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(x + 4, y + h - 2.5, w - 8, 2);
  ctx.fillStyle = unit.hp / unit.maxHp > 0.35 ? '#7ec850' : '#e64545';
  ctx.fillRect(x + 4, y + h - 2.5, (w - 8) * Math.max(0, unit.hp / unit.maxHp), 2);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
