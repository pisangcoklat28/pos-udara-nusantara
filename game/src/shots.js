// Pementasan screenshot (?shot=play|title|win|loss&seed=N).
// Adegan dimainkan maju dengan aturan asli + autopilot, bukan gambar tempelan:
// play = terbang sampai jarak 260 (2 surat sampai, cincin Cirebon di depan),
// title = latar rute senja di balik panel judul, win = penerbangan penuh
// sampai menyentuh landasan, loss = menukik tanpa tangan ke laut.
import { createWorld, step, autopilot } from './world.js';

const DT = 1 / 60;

function flyUntil(world, done, maxSteps = 60 * 240) {
  world.phase = 'fly';
  for (let i = 0; i < maxSteps && !done(world); i++) {
    if (world.phase !== 'fly' && world.phase !== 'land') break;
    step(world, autopilot(world), DT);
  }
  return world;
}

export function stageShot(shot, seed) {
  const world = createWorld(seed);
  if (shot === 'play') {
    flyUntil(world, (w) => w.distance >= 260);
    world.message = '✉ Surat Banten sampai! (2/4)';
    world.messageT = 2.6;
  } else if (shot === 'title') {
    flyUntil(world, (w) => w.distance >= 150);
    // Latar rute senja, tetapi papan skor kembali bersih seperti awal main.
    world.phase = 'title';
    world.messageT = 0;
    world.letters = 0;
    world.score = 0;
    world.fuel = 100;
    world.timeLeft = 210;
    for (const ring of world.rings) ring.state = 'pending';
  } else if (shot === 'win') {
    flyUntil(world, (w) => w.phase === 'win' || w.phase === 'lose');
  } else if (shot === 'loss') {
    world.phase = 'fly';
    for (let i = 0; i < 60 * 60 && world.phase === 'fly'; i++) {
      step(world, { roll: 0.25, pitch: -1, throttle: 0 }, DT);
    }
  }
  world.events.length = 0;
  return world;
}
