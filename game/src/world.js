// Dunia murni POS UDARA NUSANTARA — tanpa DOM, tanpa canvas.
// Browser hanya menggambar dan membaca input; bot penguji di Node
// menerbangkan aturan yang persis sama lewat step() dan autopilot().
import {
  ROUTE, LEG, RING_COUNT, LETTERS_NEEDED, RUNWAY_DIST, LANDING_FROM,
  START_ALT, START_SPEED, START_FUEL, DAYLIGHT,
  SPEED_MIN, SPEED_MAX, STALL_SPEED, STALL_SINK,
  RING_X_TOL, RING_ALT_TOL, LAND_X_TOL, LAND_ALT_MAX, LAND_SPEED_MAX,
  STORM_COUNT, FLOCK_COUNT,
} from './config.js';
import { mulberry32, clamp } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed * 2654435761);
  const rings = [];
  for (let i = 0; i < RING_COUNT; i++) {
    rings.push({
      index: i,
      name: ROUTE[i].name,
      gloss: ROUTE[i].gloss,
      dist: LEG * (i + 1),
      x: -0.55 + rng() * 1.1,
      alt: 38 + rng() * 40,
      state: 'pending', // pending | hit | missed
    });
  }
  const storms = [];
  for (let i = 0; i < STORM_COUNT; i++) {
    storms.push({
      dist: 70 + rng() * 530,
      x: -0.8 + rng() * 1.6,
      alt: 30 + rng() * 55,
      strength: 0.5 + rng() * 0.5,
      seed: rng() * 100,
    });
  }
  const flocks = [];
  for (let i = 0; i < FLOCK_COUNT; i++) {
    flocks.push({
      dist: 55 + rng() * 540,
      x: -0.7 + rng() * 1.4,
      alt: 34 + rng() * 48,
      struck: false,
      seed: rng() * 100,
    });
  }
  return {
    seed,
    phase: 'title', // title -> fly -> land -> win | lose
    elapsed: 0,
    distance: 0,
    x: 0,
    alt: START_ALT,
    speed: START_SPEED,
    roll: 0,
    pitch: 0,
    fuel: START_FUEL,
    timeLeft: DAYLIGHT,
    letters: 0,
    score: 0,
    rings,
    storms,
    flocks,
    wind: 0,
    gust: 0,
    heading: 92,
    shake: 0,
    message: '',
    messageT: 0,
    reason: '',
    events: [],
  };
}

export function nextRing(world) {
  return world.rings.find((r) => r.state === 'pending') || null;
}

function say(world, text) {
  world.message = text;
  world.messageT = 2.6;
}

function lose(world, reason) {
  world.phase = 'lose';
  world.reason = reason;
  world.events.push('lose');
}

function judgeTouchdown(world) {
  if (world.letters < LETTERS_NEEDED) {
    lose(world, `Surat kurang: baru ${world.letters} dari ${LETTERS_NEEDED} yang sampai.`);
  } else if (Math.abs(world.x) > LAND_X_TOL) {
    lose(world, 'Mendarat di luar landasan — Si Kunang nyangkut di rumput Makassar.');
  } else if (world.speed > LAND_SPEED_MAX) {
    lose(world, `Terlalu kencang menyentuh landasan (${Math.round(world.speed)} kt).`);
  } else if (world.alt > LAND_ALT_MAX) {
    lose(world, 'Terbang melewati ujung landasan — ketinggian belum turun.');
  } else {
    world.phase = 'win';
    world.score += Math.round(world.fuel * 4 + world.timeLeft * 2 + world.letters * 100);
    say(world, 'SURAT SAMPAI!');
    world.events.push('win');
  }
}

// Satu langkah simulasi. input = { roll, pitch, throttle } masing-masing -1..1.
// Pitch positif = hidung naik (mendaki), roll positif = miring ke kanan.
export function step(world, input, dt) {
  if (world.phase !== 'fly' && world.phase !== 'land') return world;
  const ease = Math.min(1, 5 * dt);
  world.roll += (clamp(input.roll, -1, 1) - world.roll) * ease;
  world.pitch += (clamp(input.pitch, -1, 1) - world.pitch) * ease;

  world.elapsed += dt;
  world.timeLeft -= dt;
  world.wind = Math.sin(world.elapsed * 0.35 + world.seed) * 0.16;

  // Sel badai mendorong pesawat menyamping saat dilewati terlalu dekat.
  let gust = 0;
  for (const s of world.storms) {
    const dd = Math.abs(world.distance - s.dist);
    if (dd < 14 && Math.abs(world.x - s.x) < 0.55 && Math.abs(world.alt - s.alt) < 30) {
      const dir = world.x >= s.x ? 1 : -1;
      gust += dir * s.strength * (1 - dd / 14);
    }
  }
  world.gust = gust;
  if (Math.abs(gust) > 0.25) world.shake = Math.max(world.shake, Math.min(1, Math.abs(gust)));

  world.x = clamp(world.x + (world.roll * 0.85 + world.wind + gust * 0.7) * dt, -1.15, 1.15);
  const sink = world.speed < STALL_SPEED ? STALL_SINK : 0;
  world.alt = clamp(world.alt + world.pitch * 26 * dt - sink * dt, 0, 98);
  world.speed = clamp(
    world.speed + clamp(input.throttle, -1, 1) * 22 * dt - world.pitch * 6 * dt,
    SPEED_MIN, SPEED_MAX,
  );
  world.heading = 92 + world.roll * 38 + world.wind * 30;

  const prev = world.distance;
  world.distance += (world.speed / 10) * 1.55 * dt;
  world.fuel -= 0.82 * (0.55 + 0.7 * (world.speed / 62) ** 2) * dt;

  // Cincin surat: dinilai tepat saat jaraknya terlewati.
  for (const ring of world.rings) {
    if (ring.state !== 'pending') continue;
    if (prev < ring.dist && world.distance >= ring.dist) {
      const dx = Math.abs(world.x - ring.x);
      const da = Math.abs(world.alt - ring.alt);
      if (dx <= RING_X_TOL && da <= RING_ALT_TOL) {
        ring.state = 'hit';
        world.letters += 1;
        const centre = 1 - Math.max(dx / RING_X_TOL, da / RING_ALT_TOL);
        world.score += 200 + Math.round(150 * Math.max(0, centre));
        say(world, `✉ Surat ${ring.name} sampai! (${world.letters}/${LETTERS_NEEDED})`);
        world.events.push('ring');
      } else {
        ring.state = 'missed';
        say(world, `Cincin ${ring.name} terlewat…`);
        world.events.push('miss');
      }
    }
  }

  // Kawanan burung: tabrakan memangkas kecepatan dan skor.
  for (const flock of world.flocks) {
    if (flock.struck) continue;
    if (prev < flock.dist && world.distance >= flock.dist) {
      if (Math.abs(world.x - flock.x) < 0.18 && Math.abs(world.alt - flock.alt) < 10) {
        flock.struck = true;
        world.speed = Math.max(SPEED_MIN, world.speed - 16);
        world.score = Math.max(0, world.score - 40);
        world.shake = 1;
        say(world, '🦅 Nabrak kawanan burung! Kecepatan turun.');
        world.events.push('bird');
      }
    }
  }

  if (world.phase === 'fly' && world.distance >= LANDING_FROM) {
    world.phase = 'land';
    say(world, 'Landasan Makassar di depan — turunkan kecepatan & ketinggian!');
    world.events.push('landing');
  }

  if (world.distance >= RUNWAY_DIST) {
    judgeTouchdown(world);
  } else if (world.alt <= 0) {
    lose(world, 'Si Kunang menyentuh laut sebelum sampai Makassar.');
  } else if (world.fuel <= 0) {
    world.fuel = 0;
    lose(world, 'Bensin habis di tengah rute pos.');
  } else if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    lose(world, 'Senja keburu gelap — rute pos ditutup malam ini.');
  }

  world.messageT = Math.max(0, world.messageT - dt);
  world.shake = Math.max(0, world.shake - dt * 1.6);
  return world;
}

// Pilot otomatis untuk pementasan screenshot dan sapuan keseimbangan bot.
// Mengejar cincin berikutnya, lalu garis tengah landasan.
export function autopilot(world) {
  const ring = nextRing(world);
  let tx = 0;
  let talt = 55;
  let tspeed = 68;
  if (world.phase === 'land' || !ring) {
    const remaining = Math.max(0, RUNWAY_DIST - world.distance);
    tx = 0;
    talt = Math.max(6, Math.min(46, remaining * 0.8));
    tspeed = 50;
  } else {
    tx = ring.x;
    talt = ring.alt;
    tspeed = ring.dist - world.distance < 35 ? 56 : 68;
  }
  // Gain dasar sesuai rancangan, ditambah redaman kecil dari roll/pitch
  // saat ini supaya bot yang terlambat bereaksi tidak berosilasi liar.
  return {
    roll: clamp((tx - world.x) * 2.32 - world.wind * 0.8 - world.roll * 0.275, -1, 1),
    pitch: clamp((talt - world.alt) / 16 - world.pitch * 0.135, -1, 1),
    throttle: clamp((tspeed - world.speed) / 14, -1, 1),
  };
}
