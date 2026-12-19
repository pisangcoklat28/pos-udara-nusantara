// Renderer canvas POS UDARA NUSANTARA — pandangan kejar (chase view)
// di belakang pesawat pos kayu Si Kunang, senja di atas kepulauan Nusantara.
// Semua seni prosedural: tanpa aset, tanpa jaringan.
import { VIEW_W, VIEW_H, LETTERS_NEEDED, RUNWAY_DIST, LANDING_FROM } from './config.js';
import { clamp, hash01 } from './random.js';
import { nextRing } from './world.js';

export const BUTTON = { x: 440, y: 516, w: 400, h: 58 };

const GOLD = '#f6c453';
const CREAM = '#fff3d6';
const INK = '#1d1440';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,16,58,0.72)';
  ctx.strokeStyle = 'rgba(246,196,83,0.85)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// Proyeksi pseudo-3D: rel = jarak objek di depan pesawat.
function projector(world) {
  const horizon = 318 - world.pitch * 26;
  return {
    horizon,
    at(dist, objX, alt) {
      const rel = dist - world.distance;
      const s = 26 / (Math.max(rel, -4) + 10);
      return {
        rel,
        s,
        x: 640 + (objX - world.x) * 560 * s,
        groundY: horizon + 330 * s,
        y: horizon + (52 - alt) * 3.4 * s + 60 * s,
      };
    },
  };
}

function drawSky(ctx, world, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  g.addColorStop(0, '#171243');
  g.addColorStop(0.42, '#4b256f');
  g.addColorStop(0.72, '#b84a6b');
  g.addColorStop(0.92, '#f08a4b');
  g.addColorStop(1, '#ffc46b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, horizon + 2);

  // Bintang awal malam di langit atas.
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const sx = hash01(i * 3 + 1) * VIEW_W;
    const sy = hash01(i * 7 + 2) * horizon * 0.55;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.elapsed * 1.4 + i));
    ctx.globalAlpha = tw * (1 - sy / (horizon * 0.7));
    ctx.fillStyle = '#fff7e0';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();

  // Matahari rendah di kanan dengan pijar.
  const sunX = 985;
  const sunY = horizon - 58;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 230);
  glow.addColorStop(0, 'rgba(255,214,130,0.95)');
  glow.addColorStop(0.25, 'rgba(255,160,90,0.45)');
  glow.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd98a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#fff0bd';
  ctx.fill();

  // Awan senja berlapis.
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const drift = ((hash01(i * 13) * 1500 - world.distance * (2 + i * 0.35)) % 1500 + 1500) % 1500 - 110;
    const cy = 52 + hash01(i * 17) * (horizon - 150);
    const w = 130 + hash01(i * 19) * 190;
    ctx.fillStyle = i % 2 ? 'rgba(84,42,110,0.42)' : 'rgba(255,150,110,0.22)';
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      ctx.ellipse(drift + b * w * 0.24, cy + Math.sin(b * 1.7 + i) * 7, w * 0.3, 15 + b * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Kawanan burung jauh sebagai siluet senja.
  ctx.save();
  ctx.strokeStyle = 'rgba(30,20,66,0.8)';
  ctx.lineCap = 'round';
  for (let g = 0; g < 2; g++) {
    const gx = ((g * 620 + 240 - world.distance * 3.2) % 1500 + 1500) % 1500 - 110;
    const gy2 = 118 + g * 64;
    for (let b = 0; b < 7; b++) {
      const bx = gx + (b % 4) * 34 - Math.floor(b / 4) * 18;
      const by = gy2 + Math.floor(b / 4) * 22 + Math.abs((b % 4) - 1.5) * 7;
      const flap = Math.sin(world.elapsed * 8 + b * 1.3 + g * 2) * 6;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx, by - 5, bx, by);
      ctx.quadraticCurveTo(bx, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Siluet gunung berapi jauh.
  ctx.save();
  ctx.fillStyle = 'rgba(43,24,84,0.85)';
  const peaks = [[90, 150, 300], [330, 105, 240], [760, 128, 280], [1140, 165, 330]];
  for (const [px, ph, pw] of peaks) {
    ctx.beginPath();
    ctx.moveTo(px - pw / 2, horizon);
    ctx.lineTo(px - 26, horizon - ph);
    ctx.lineTo(px + 30, horizon - ph + 12);
    ctx.lineTo(px + pw / 2, horizon);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,120,0.5)';
    ctx.beginPath();
    ctx.ellipse(px + 2, horizon - ph + 6, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(43,24,84,0.85)';
  }
  ctx.restore();
}

function drawSea(ctx, world, horizon) {
  const g = ctx.createLinearGradient(0, horizon, 0, VIEW_H);
  g.addColorStop(0, '#e8835a');
  g.addColorStop(0.12, '#7a4a7d');
  g.addColorStop(0.45, '#2c3a72');
  g.addColorStop(1, '#131c46');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, VIEW_W, VIEW_H - horizon);

  // Jalur cahaya matahari + garis ombak yang bergulir mengikuti jarak.
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const row = (i / 46 + (world.distance * 0.012) % (1 / 46)) % 1;
    const y = horizon + 8 + row * row * (VIEW_H - horizon - 16);
    const len = 26 + row * 260 * (0.4 + hash01(i * 23));
    const cx = 985 + (hash01(i * 29) - 0.5) * (120 + row * 420);
    ctx.globalAlpha = 0.10 + row * 0.4;
    ctx.fillStyle = i % 3 ? '#ffd98a' : '#9fd8ff';
    rr(ctx, cx - len / 2, y, len, 2 + row * 3, 3);
    ctx.fill();
  }
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#bfe6ff';
  for (let i = 0; i < 30; i++) {
    const row = ((i * 0.618 + world.distance * 0.02) % 1);
    const y = horizon + 14 + row * row * (VIEW_H - horizon - 30);
    const x = hash01(i * 31) * VIEW_W;
    rr(ctx, x, y, 30 + row * 130, 2, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawIsland(ctx, world, proj, ring, showLabel) {
  const p = proj.at(ring.dist, ring.x, 0);
  if (p.rel < -18 || p.rel > 300) return;
  const w = 650 * p.s;
  const gy = p.groundY;
  ctx.save();
  // Pantai pasir lalu kubah hijau.
  ctx.fillStyle = '#e8c98a';
  ctx.beginPath();
  ctx.ellipse(p.x, gy, w * 0.58, 30 * p.s + 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const dome = ctx.createLinearGradient(0, gy - 120 * p.s, 0, gy);
  dome.addColorStop(0, '#3f9e63');
  dome.addColorStop(1, '#1d5c46');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.ellipse(p.x, gy - 6 * p.s, w * 0.5, 132 * p.s + 4, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Bukit kecil kedua.
  ctx.fillStyle = '#2c7a52';
  ctx.beginPath();
  ctx.ellipse(p.x + w * 0.28, gy - 4 * p.s, w * 0.25, 78 * p.s + 3, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Rumah pelabuhan: dinding krem, atap merah, jendela menyala.
  const idx = ring.index;
  for (let h = 0; h < 7; h++) {
    const hx = p.x + (hash01(idx * 40 + h * 3) - 0.5) * w * 0.72;
    const hy = gy - (14 + hash01(idx * 40 + h * 5) * 40) * p.s;
    const hw = (26 + hash01(idx * 40 + h * 7) * 22) * p.s;
    const hh = hw * 0.72;
    if (hw < 3) continue;
    ctx.fillStyle = '#f3e2bb';
    ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
    ctx.fillStyle = '#b83a32';
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.62, hy - hh);
    ctx.lineTo(hx, hy - hh - hw * 0.42);
    ctx.lineTo(hx + hw * 0.62, hy - hh);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76e';
    const win = Math.max(2, hw * 0.16);
    ctx.fillRect(hx - hw * 0.28, hy - hh * 0.62, win, win);
    ctx.fillRect(hx + hw * 0.14, hy - hh * 0.62, win, win);
  }

  // Mercusuar merah-putih dengan berkas cahaya.
  const lx = p.x - w * 0.4;
  const lh = 150 * p.s;
  if (lh > 8) {
    for (let band = 0; band < 4; band++) {
      ctx.fillStyle = band % 2 ? '#f6ead2' : '#c23b31';
      const bw = (16 - band * 2.2) * p.s;
      ctx.fillRect(lx - bw / 2, gy - lh + band * lh / 4, bw, lh / 4 + 1);
    }
    ctx.fillStyle = '#2b2150';
    ctx.beginPath();
    ctx.moveTo(lx - 13 * p.s, gy - lh);
    ctx.lineTo(lx, gy - lh - 16 * p.s);
    ctx.lineTo(lx + 13 * p.s, gy - lh);
    ctx.closePath();
    ctx.fill();
    const lampY = gy - lh - 2 * p.s;
    const beam = ctx.createRadialGradient(lx, lampY, 2, lx, lampY, 90 * p.s + 10);
    beam.addColorStop(0, 'rgba(255,240,170,0.95)');
    beam.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(lx, lampY, 90 * p.s + 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pohon palem melambai.
  ctx.strokeStyle = '#17452f';
  ctx.lineCap = 'round';
  for (let t = 0; t < 5; t++) {
    const tx = p.x + (hash01(idx * 60 + t * 11) - 0.5) * w * 0.85;
    const ty = gy - 8 * p.s;
    const th = (44 + hash01(idx * 60 + t * 13) * 30) * p.s;
    if (th < 6) continue;
    ctx.lineWidth = Math.max(1.5, 4 * p.s);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 8 * p.s, ty - th * 0.6, tx + 16 * p.s, ty - th);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, 3 * p.s);
    for (let f = 0; f < 5; f++) {
      const a = -Math.PI * 0.95 + f * 0.42 + Math.sin(world.elapsed * 2 + t) * 0.05;
      ctx.beginPath();
      ctx.moveTo(tx + 16 * p.s, ty - th);
      ctx.quadraticCurveTo(
        tx + 16 * p.s + Math.cos(a) * 26 * p.s, ty - th + Math.sin(a) * 18 * p.s - 6 * p.s,
        tx + 16 * p.s + Math.cos(a) * 40 * p.s, ty - th + Math.sin(a) * 26 * p.s + 8 * p.s,
      );
      ctx.stroke();
    }
  }

  // Papan nama hanya untuk pulau target berikutnya, di lereng kirinya
  // supaya tidak tertutup pesawat di tengah bingkai.
  if (showLabel && p.rel < 170 && p.rel > -10) {
    const label = ring.name.toUpperCase();
    const fs = clamp(30 * p.s, 11, 26);
    ctx.font = `800 ${fs}px "Trebuchet MS", Verdana, sans-serif`;
    const tw = ctx.measureText(label).width + 26;
    const labelX = p.x - w * 0.38;
    const labelY = gy - 158 * p.s;
    panel(ctx, labelX - tw / 2, labelY, tw, fs + 16);
    text(ctx, label, labelX, labelY + (fs + 16) / 2 + 1, fs, CREAM, 'center', '800');
  }
  ctx.restore();
}

function drawRing(ctx, world, proj, ring, isNext) {
  const p = proj.at(ring.dist, ring.x, ring.alt);
  if (p.rel < -8 || p.rel > 300) return;
  const bob = Math.sin(world.elapsed * 2.2 + ring.index * 1.3) * 5 * p.s;
  const cy = p.y + bob;
  const radius = Math.max(12, 138 * p.s); // jari-jari visual ~ toleransi lateral 0,24
  ctx.save();
  if (isNext) {
    const glow = ctx.createRadialGradient(p.x, cy, radius * 0.4, p.x, cy, radius * 1.7);
    glow.addColorStop(0, 'rgba(255,205,90,0.42)');
    glow.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, cy, radius * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = ring.state === 'pending' ? (isNext ? 1 : 0.62) : 0.35;
  ctx.lineWidth = Math.max(3, 11 * p.s);
  ctx.strokeStyle = ring.state === 'hit' ? '#7ee2a0' : ring.state === 'missed' ? '#8d86b8' : GOLD;
  ctx.beginPath();
  ctx.arc(p.x, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, 4 * p.s);
  ctx.strokeStyle = '#fff0bd';
  ctx.beginPath();
  ctx.arc(p.x, cy, radius * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  // Lampu kecil mengelilingi cincin.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + world.elapsed * 0.7;
    ctx.fillStyle = i % 2 ? '#fff3d6' : '#ff9d5c';
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * radius, cy + Math.sin(a) * radius, Math.max(1.6, 4.5 * p.s), 0, Math.PI * 2);
    ctx.fill();
  }
  // Amplop melayang di jantung cincin, cap lilin merah.
  const ew = radius * 0.92;
  const eh = ew * 0.62;
  ctx.fillStyle = CREAM;
  rr(ctx, p.x - ew / 2, cy - eh / 2, ew, eh, Math.max(2, 6 * p.s));
  ctx.fill();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = Math.max(1.2, 3 * p.s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x - ew / 2, cy - eh / 2);
  ctx.lineTo(p.x, cy + eh * 0.12);
  ctx.lineTo(p.x + ew / 2, cy - eh / 2);
  ctx.stroke();
  ctx.fillStyle = '#c23b31';
  ctx.beginPath();
  ctx.arc(p.x, cy + eh * 0.1, Math.max(2.5, 9 * p.s), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStorm(ctx, world, proj, storm) {
  const p = proj.at(storm.dist, storm.x, storm.alt);
  if (p.rel < -10 || p.rel > 280) return;
  const w = 300 * p.s;
  ctx.save();
  for (let b = 0; b < 7; b++) {
    const bx = p.x + (hash01(storm.seed + b * 3) - 0.5) * w;
    const by = p.y + (hash01(storm.seed + b * 5) - 0.5) * 56 * p.s;
    const br = (52 + hash01(storm.seed + b * 7) * 46) * p.s;
    ctx.fillStyle = b % 2 ? 'rgba(38,32,74,0.92)' : 'rgba(58,48,102,0.92)';
    ctx.beginPath();
    ctx.ellipse(bx, by, br, br * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hujan miring di bawah sel badai.
  ctx.strokeStyle = 'rgba(170,215,255,0.55)';
  ctx.lineWidth = Math.max(1, 2.4 * p.s);
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const rx = p.x + (hash01(storm.seed + i * 11) - 0.5) * w * 0.95;
    const ry = p.y + 30 * p.s + ((world.elapsed * 260 + i * 37) % Math.max(30, 130 * p.s));
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7 * p.s, ry + 20 * p.s);
  }
  ctx.stroke();
  // Petir sesekali.
  if (Math.sin(world.elapsed * 2.7 + storm.seed) > 0.93) {
    ctx.strokeStyle = '#ffe98a';
    ctx.lineWidth = Math.max(1.6, 4 * p.s);
    ctx.beginPath();
    let lx = p.x;
    let ly = p.y + 24 * p.s;
    ctx.moveTo(lx, ly);
    for (let seg = 0; seg < 4; seg++) {
      lx += (hash01(storm.seed + seg * 17 + Math.floor(world.elapsed * 3)) - 0.5) * 44 * p.s;
      ly += 34 * p.s;
      ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlock(ctx, world, proj, flock) {
  const p = proj.at(flock.dist, flock.x, flock.alt);
  if (p.rel < -8 || p.rel > 280) return;
  ctx.save();
  ctx.strokeStyle = flock.struck ? 'rgba(150,140,180,0.6)' : '#241a4e';
  ctx.lineCap = 'round';
  for (let b = 0; b < 6; b++) {
    const bx = p.x + (b % 3 - 1) * 44 * p.s + Math.sin(world.elapsed * 3 + b) * 4 * p.s;
    const by = p.y + Math.floor(b / 3) * 30 * p.s - Math.abs(b % 3 - 1) * 12 * p.s;
    const flap = Math.sin(world.elapsed * 11 + b * 1.4 + flock.seed) * 13 * p.s;
    const span = 24 * p.s;
    ctx.lineWidth = Math.max(1.4, 4.4 * p.s);
    ctx.beginPath();
    ctx.moveTo(bx - span, by + flap);
    ctx.quadraticCurveTo(bx - span * 0.4, by - 6 * p.s, bx, by);
    ctx.quadraticCurveTo(bx + span * 0.4, by - 6 * p.s, bx + span, by + flap);
    ctx.stroke();
    ctx.fillStyle = '#241a4e';
    ctx.beginPath();
    ctx.ellipse(bx, by + 2 * p.s, 7 * p.s, 4 * p.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRunway(ctx, world, proj) {
  const near = proj.at(LANDING_FROM, 0, 0);
  if (near.rel > 300) return;
  const corners = [
    proj.at(LANDING_FROM, -0.52, 0), proj.at(LANDING_FROM, 0.52, 0),
    proj.at(RUNWAY_DIST + 46, 0.52, 0), proj.at(RUNWAY_DIST + 46, -0.52, 0),
  ];
  ctx.save();
  // Hamparan rumput lalu aspal trapesium.
  ctx.fillStyle = '#2e7d4f';
  ctx.beginPath();
  const grass = [
    proj.at(LANDING_FROM - 8, -1.15, 0), proj.at(LANDING_FROM - 8, 1.15, 0),
    proj.at(RUNWAY_DIST + 70, 1.15, 0), proj.at(RUNWAY_DIST + 70, -1.15, 0),
  ];
  ctx.moveTo(grass[0].x, grass[0].groundY);
  for (const c of grass.slice(1)) ctx.lineTo(c.x, c.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a4a5e';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].groundY);
  for (const c of corners.slice(1)) ctx.lineTo(c.x, c.groundY);
  ctx.closePath();
  ctx.fill();
  // Garis tengah putus-putus.
  ctx.fillStyle = '#fff3d6';
  for (let d = LANDING_FROM + 4; d < RUNWAY_DIST + 40; d += 9) {
    const a = proj.at(d, -0.035, 0);
    const b = proj.at(d, 0.035, 0);
    const c = proj.at(d + 4.5, 0.035, 0);
    const e = proj.at(d + 4.5, -0.035, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.groundY);
    ctx.lineTo(b.x, b.groundY);
    ctx.lineTo(c.x, c.groundY);
    ctx.lineTo(e.x, e.groundY);
    ctx.closePath();
    ctx.fill();
  }
  // Lampu tepi landasan.
  for (let d = LANDING_FROM; d <= RUNWAY_DIST + 40; d += 13) {
    for (const side of [-0.56, 0.56]) {
      const p = proj.at(d, side, 0);
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath();
      ctx.arc(p.x, p.groundY - 3 * p.s, Math.max(1.6, 5 * p.s), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const labelP = proj.at(LANDING_FROM + 16, 0, 0);
  if (labelP.rel > -20) {
    const fs = clamp(44 * labelP.s, 13, 34);
    text(ctx, 'LANDASAN MAKASSAR', labelP.x, labelP.groundY + fs * 0.9, fs, CREAM, 'center', '800');
  }
  ctx.restore();
}

function drawPlane(ctx, world) {
  const shakeX = world.shake ? (hash01(Math.floor(world.elapsed * 40)) - 0.5) * 14 * world.shake : 0;
  const shakeY = world.shake ? (hash01(Math.floor(world.elapsed * 40) + 9) - 0.5) * 10 * world.shake : 0;
  const cx = 640 + world.roll * 46 + shakeX;
  const cy = 478 - world.pitch * 34 + shakeY;
  ctx.save();
  // Bayangan di laut.
  ctx.fillStyle = 'rgba(10,10,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, 672, 190, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(cx, cy);
  ctx.rotate(world.roll * 0.42);

  // Sayap utama emas, ujung batik merah, tulisan POS.
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, '#c23b31');
  wing.addColorStop(0.14, '#e8a83e');
  wing.addColorStop(0.5, '#f6c453');
  wing.addColorStop(0.86, '#e8a83e');
  wing.addColorStop(1, '#c23b31');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-262, 26);
  ctx.quadraticCurveTo(-268, -6, -228, -16);
  ctx.lineTo(228, -16);
  ctx.quadraticCurveTo(268, -6, 262, 26);
  ctx.quadraticCurveTo(120, 44, 0, 44);
  ctx.quadraticCurveTo(-120, 44, -262, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a1d';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Motif titik batik di ujung sayap.
  ctx.fillStyle = 'rgba(255,243,214,0.85)';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(side * (206 + (i % 3) * 20), -2 + Math.floor(i / 3) * 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  text(ctx, 'P O S', -138, 13, 34, '#7a2d1d', 'center', '900');
  text(ctx, 'P O S', 138, 13, 34, '#7a2d1d', 'center', '900');
  // Aileron bergerak mengikuti roll.
  ctx.fillStyle = '#d98f2e';
  ctx.save();
  ctx.translate(-196, 34);
  ctx.rotate(world.roll * 0.35);
  ctx.fillRect(-52, 0, 104, 13);
  ctx.restore();
  ctx.save();
  ctx.translate(196, 34);
  ctx.rotate(-world.roll * 0.35);
  ctx.fillRect(-52, 0, 104, 13);
  ctx.restore();

  // Badan merah kayu.
  const body = ctx.createLinearGradient(-40, 0, 40, 0);
  body.addColorStop(0, '#8e2721');
  body.addColorStop(0.5, '#d64541');
  body.addColorStop(1, '#8e2721');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 12, 40, 102, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6e1b16';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Garis papan kayu.
  ctx.strokeStyle = 'rgba(110,27,22,0.55)';
  ctx.lineWidth = 2;
  for (const off of [-22, -11, 11, 22]) {
    ctx.beginPath();
    ctx.moveTo(off, -66);
    ctx.quadraticCurveTo(off * 1.25, 10, off * 0.8, 92);
    ctx.stroke();
  }
  // Lambang amplop krem.
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(0, 46, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#a87f35';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-17, 36, 34, 21);
  ctx.beginPath();
  ctx.moveTo(-17, 36);
  ctx.lineTo(0, 49);
  ctx.lineTo(17, 36);
  ctx.stroke();
  ctx.fillStyle = '#c23b31';
  ctx.beginPath();
  ctx.arc(0, 48, 5, 0, Math.PI * 2);
  ctx.fill();

  // Ekor: stabilizer emas + sirip tegak.
  ctx.fillStyle = '#e8a83e';
  ctx.beginPath();
  ctx.moveTo(-96, 104);
  ctx.quadraticCurveTo(0, 88, 96, 104);
  ctx.quadraticCurveTo(0, 122, -96, 104);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a1d';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#c23b31';
  ctx.beginPath();
  ctx.moveTo(-6, 66);
  ctx.quadraticCurveTo(0, 116, 6, 66);
  ctx.quadraticCurveTo(0, 58, -6, 66);
  ctx.closePath();
  ctx.fill();

  // Kokpit kaca, pilot bertopi, syal oranye berkibar.
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath();
  ctx.ellipse(0, -34, 25, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b7d99';
  ctx.lineWidth = 3;
  ctx.stroke();
  const scarfWave = Math.sin(world.elapsed * 9) * 9;
  ctx.fillStyle = '#f07f2e';
  ctx.beginPath();
  ctx.moveTo(10, -44);
  ctx.quadraticCurveTo(46, -56 + scarfWave, 74, -38 + scarfWave * 1.6);
  ctx.quadraticCurveTo(46, -34 + scarfWave, 12, -32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c094';
  ctx.beginPath();
  ctx.arc(0, -46, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b3a24';
  ctx.beginPath();
  ctx.arc(0, -52, 14.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-17, -54, 34, 5);
  ctx.fillStyle = '#2b2150';
  ctx.beginPath();
  ctx.arc(-5, -45, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -45, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2150';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -40, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Pantulan kaca.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(-9, -52, 6, 16, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Hidung + baling-baling berputar.
  ctx.fillStyle = '#7a2d1d';
  ctx.beginPath();
  ctx.ellipse(0, -88, 17, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -96);
  ctx.fillStyle = 'rgba(240,230,210,0.20)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 86, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  const ang = world.elapsed * (14 + world.speed * 0.35);
  ctx.strokeStyle = 'rgba(70,44,26,0.9)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (let b = 0; b < 2; b++) {
    const a = ang + b * Math.PI;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -78, Math.sin(a) * 13);
    ctx.lineTo(Math.cos(a) * 78, Math.sin(a) * -13);
    ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Roda pendarat.
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 26, 44);
    ctx.lineTo(side * 52, 78);
    ctx.stroke();
    ctx.fillStyle = '#241a2e';
    ctx.beginPath();
    ctx.arc(side * 54, 84, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(side * 54, 84, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function dial(ctx, cx, cy, r, label, value, frac, unit) {
  ctx.save();
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 4, cx, cy, r);
  face.addColorStop(0, '#3d2f6e');
  face.addColorStop(1, '#1d1440');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? CREAM : 'rgba(255,243,214,0.55)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = '#ff9d5c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * r * 0.72, cy + Math.sin(na) * r * 0.72);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, label, cx, cy - r * 0.58, 11.5, CREAM, 'center', '800');
  text(ctx, `${value}${unit}`, cx, cy + r * 0.5, 16, '#ffd76e', 'center', '800');
  ctx.restore();
}

function drawHud(ctx, world) {
  const altM = Math.round(world.alt * 10);
  const hdg = Math.round(((world.heading % 360) + 360) % 360);
  // Panel kiri atas: bacaan besar.
  panel(ctx, 16, 14, 356, 116);
  text(ctx, '✈ POS UDARA NUSANTARA', 34, 36, 19, GOLD, 'left', '900');
  const cols = [
    ['KETINGGIAN · ALT', `${altM}`, 'm'],
    ['KECEPATAN · SPD', `${Math.round(world.speed)}`, 'kt'],
    ['ARAH · HDG', `${String(hdg).padStart(3, '0')}°`, ''],
  ];
  cols.forEach(([label, value, unit], i) => {
    const x = 34 + i * 118;
    text(ctx, label, x, 64, 11, '#cdbcf5', 'left', '800');
    text(ctx, value, x, 98, 34, CREAM, 'left', '900');
    if (unit) {
      ctx.font = '900 34px "Trebuchet MS", Verdana, sans-serif';
      text(ctx, unit, x + ctx.measureText(value).width + 5, 104, 16, '#ffd76e', 'left', '800');
    }
  });

  // Panel kanan atas: rute surat.
  panel(ctx, 928, 14, 336, 196);
  text(ctx, `SURAT ${world.letters}/${LETTERS_NEEDED}  ·  SKOR ${world.score}`, 946, 38, 20, GOLD, 'left', '900');
  world.rings.forEach((ring, i) => {
    const y = 70 + i * 23;
    const mark = ring.state === 'hit' ? '✉✓' : ring.state === 'missed' ? '✉✗' : '○';
    const color = ring.state === 'hit' ? '#7ee2a0' : ring.state === 'missed' ? '#ff9d9d' : CREAM;
    text(ctx, mark, 946, y, 17, color, 'left', '800');
    text(ctx, ring.name, 992, y, 16.5, CREAM, 'left', '700');
    text(ctx, ring.gloss, 1246, y, 12.5, '#b7a8e8', 'right', '600');
  });

  // Penunjuk target berikutnya di tengah atas.
  const ring = nextRing(world);
  if ((world.phase === 'fly' || world.phase === 'land') && ring) {
    const left = Math.max(0, Math.round(ring.dist - world.distance));
    const arrow = ring.x - world.x > 0.08 ? '▶' : ring.x - world.x < -0.08 ? '◀' : '▲';
    panel(ctx, 482, 14, 316, 46);
    text(ctx, `${arrow} Cincin ${ring.name} · ${left}`, 640, 38, 20, CREAM, 'center', '800');
  } else if (world.phase === 'land') {
    panel(ctx, 462, 14, 356, 46);
    text(ctx, `🛬 Landasan Makassar · ${Math.max(0, Math.round(RUNWAY_DIST - world.distance))}`, 640, 38, 20, CREAM, 'center', '800');
  }

  // Gugus instrumen bawah tengah: empat dial menyala.
  panel(ctx, 404, 584, 472, 122);
  dial(ctx, 478, 645, 47, 'ALTITUDE', altM, world.alt / 98, 'm');
  dial(ctx, 598, 645, 47, 'AIRSPEED', Math.round(world.speed), (world.speed - 34) / 64, 'kt');
  dial(ctx, 718, 645, 47, 'HEADING', `${String(hdg).padStart(3, '0')}°`, hdg / 360, '');
  dial(ctx, 838, 645, 47, 'FUEL', Math.round(world.fuel), world.fuel / 100, '%');

  // Kiri bawah: cahaya senja + angin.
  panel(ctx, 16, 596, 318, 110);
  ctx.textAlign = 'left';
  text(ctx, 'CAHAYA SENJA · DAYLIGHT', 34, 620, 14, '#cdbcf5', 'left', '800');
  ctx.fillStyle = 'rgba(255,243,214,0.18)';
  rr(ctx, 34, 634, 282, 16, 8);
  ctx.fill();
  const dayFrac = clamp(world.timeLeft / 210, 0, 1);
  const bar = ctx.createLinearGradient(34, 0, 316, 0);
  bar.addColorStop(0, '#f08a4b');
  bar.addColorStop(1, '#ffd76e');
  ctx.fillStyle = bar;
  if (dayFrac > 0.01) {
    rr(ctx, 34, 634, 282 * dayFrac, 16, 8);
    ctx.fill();
  }
  const windDir = world.wind > 0.03 ? '▶▶' : world.wind < -0.03 ? '◀◀' : '·';
  text(ctx, `ANGIN · WIND ${windDir}`, 34, 676, 16, CREAM, 'left', '800');
  text(ctx, `${Math.ceil(world.timeLeft)} dtk`, 316, 676, 16, '#ffd76e', 'right', '800');

  // Kanan bawah: pengingat kontrol.
  panel(ctx, 946, 612, 318, 94);
  text(ctx, '←→ miring · ↑↓ naik/turun', 964, 638, 16, CREAM, 'left', '700');
  text(ctx, 'Shift/Ctrl gas · tahan mouse kemudi', 964, 664, 16, CREAM, 'left', '700');
  text(ctx, 'M suara · Enter mulai lagi', 964, 690, 16, '#b7a8e8', 'left', '700');

  // Spanduk pesan di tengah.
  if (world.messageT > 0 && world.message && (world.phase === 'fly' || world.phase === 'land')) {
    ctx.font = '800 25px "Trebuchet MS", Verdana, sans-serif';
    const tw = ctx.measureText(world.message).width + 52;
    panel(ctx, 640 - tw / 2, 128, tw, 52);
    text(ctx, world.message, 640, 155, 25, '#ffe9b0', 'center', '800');
  }
  if (world.speed < 42 && (world.phase === 'fly' || world.phase === 'land')) {
    text(ctx, '⚠ STALL — tambah gas!', 640, 208, 24, '#ff9d9d', 'center', '900');
  }
}

function drawButton(ctx, label) {
  ctx.save();
  const g = ctx.createLinearGradient(BUTTON.x, BUTTON.y, BUTTON.x, BUTTON.y + BUTTON.h);
  g.addColorStop(0, '#f6c453');
  g.addColorStop(1, '#e07f2e');
  ctx.fillStyle = g;
  rr(ctx, BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#7a2d1d';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, BUTTON.x + BUTTON.w / 2, BUTTON.y + BUTTON.h / 2 + 1, 27, '#4a1e10', 'center', '900');
  ctx.restore();
}

function drawOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,44,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 96, 700, 392);
  if (world.phase === 'title') {
    text(ctx, 'POS UDARA', 640, 162, 74, GOLD, 'center', '900');
    text(ctx, 'N U S A N T A R A', 640, 218, 34, CREAM, 'center', '900');
    text(ctx, 'Surat Terakhir Si Kunang — pesawat pos kayu bersayap emas', 640, 262, 20, '#e8ddff', 'center', '700');
    text(ctx, 'Terbang menembus cincin emas di enam pulau, antar 4 surat,', 640, 304, 21, CREAM, 'center', '700');
    text(ctx, 'hindari badai & kawanan burung, lalu mendarat lembut di Makassar.', 640, 334, 21, CREAM, 'center', '700');
    text(ctx, '←→ / AD miring · ↑↓ / WS naik-turun · Shift/Ctrl gas · tahan mouse kemudi', 640, 380, 18, '#ffd76e', 'center', '700');
    text(ctx, 'Fly the mail plane through golden rings, deliver four letters, land at Makassar.', 640, 414, 16.5, '#b7a8e8', 'center', '600');
    text(ctx, 'Sunda Kelapa → Banten → Cirebon → Semarang → Surabaya → Makassar', 640, 450, 17, '#7ee2a0', 'center', '800');
    drawButton(ctx, 'TERBANG! · TAKE OFF');
  } else if (world.phase === 'win') {
    text(ctx, '✉ SURAT SAMPAI!', 640, 176, 62, '#7ee2a0', 'center', '900');
    text(ctx, 'Si Kunang mendarat lembut di Makassar sebelum gelap.', 640, 236, 22, CREAM, 'center', '700');
    text(ctx, `Surat terkirim: ${world.letters} dari 6 pulau`, 640, 292, 24, CREAM, 'center', '800');
    text(ctx, `Sisa bensin ${Math.round(world.fuel)}% · sisa cahaya ${Math.ceil(world.timeLeft)} detik`, 640, 334, 21, '#e8ddff', 'center', '700');
    text(ctx, `SKOR AKHIR ${world.score}`, 640, 392, 40, GOLD, 'center', '900');
    text(ctx, 'The last mail of the day is home. Kerja bagus, pilot pos!', 640, 440, 17, '#b7a8e8', 'center', '600');
    drawButton(ctx, 'TERBANG LAGI · FLY AGAIN');
  } else if (world.phase === 'lose') {
    text(ctx, 'POS GAGAL', 640, 176, 66, '#ff9d9d', 'center', '900');
    text(ctx, world.reason, 640, 244, 22, CREAM, 'center', '700');
    text(ctx, `Surat terkirim: ${world.letters} dari 6 pulau · skor ${world.score}`, 640, 304, 23, CREAM, 'center', '800');
    text(ctx, 'Senja berikutnya selalu datang. Coba rute ini sekali lagi, pilot.', 640, 352, 20, '#e8ddff', 'center', '700');
    text(ctx, 'The mail route closes for tonight — fly it again at dusk.', 640, 396, 16.5, '#b7a8e8', 'center', '600');
    drawButton(ctx, 'COBA LAGI · TRY AGAIN');
  }
  ctx.restore();
}

export function draw(ctx, world) {
  const proj = projector(world);
  drawSky(ctx, world, proj.horizon);
  drawSea(ctx, world, proj.horizon);

  // Gambar jauh-ke-dekat supaya pulau/cincin/badai bertumpuk benar.
  const ring = nextRing(world);
  const items = [];
  for (const r of world.rings) items.push({ dist: r.dist, kind: 'island', obj: r });
  for (const r of world.rings) items.push({ dist: r.dist, kind: 'ring', obj: r });
  for (const s of world.storms) items.push({ dist: s.dist, kind: 'storm', obj: s });
  for (const f of world.flocks) items.push({ dist: f.dist, kind: 'flock', obj: f });
  items.push({ dist: LANDING_FROM + 30, kind: 'runway', obj: null });
  items.sort((a, b) => b.dist - a.dist);
  for (const item of items) {
    if (item.kind === 'island') drawIsland(ctx, world, proj, item.obj, item.obj === ring || (!ring && item.obj.index === 5));
    else if (item.kind === 'ring') drawRing(ctx, world, proj, item.obj, item.obj === ring);
    else if (item.kind === 'storm') drawStorm(ctx, world, proj, item.obj);
    else if (item.kind === 'flock') drawFlock(ctx, world, proj, item.obj);
    else drawRunway(ctx, world, proj);
  }

  drawPlane(ctx, world);
  drawHud(ctx, world);
  if (world.phase === 'title' || world.phase === 'win' || world.phase === 'lose') {
    drawOverlay(ctx, world);
  }
  // Vinyet senja.
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  v.addColorStop(0, 'rgba(10,6,36,0)');
  v.addColorStop(1, 'rgba(10,6,36,0.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
