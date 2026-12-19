// Titik masuk POS UDARA NUSANTARA: loop permainan, pergantian fase,
// baris status pembaca layar, dan mode pementasan screenshot.
import { createWorld, step } from './world.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

const audio = createAudio();
let world = shot ? stageShot(shot, seed) : createWorld(seed);
let announcedPhase = '';

function announce() {
  if (world.phase === announcedPhase) return;
  announcedPhase = world.phase;
  const lines = {
    title: 'POS UDARA NUSANTARA. Tekan Enter atau klik TERBANG untuk mulai.',
    fly: 'Terbang! Kejar cincin emas berikutnya dan antar suratnya.',
    land: 'Fase mendarat: sejajarkan dengan landasan Makassar, kecepatan di bawah 58 knot.',
    win: `Surat sampai! Skor akhir ${world.score}.`,
    lose: `Pos gagal. ${world.reason}`,
  };
  status.textContent = lines[world.phase] || '';
}

function start() {
  if (shot) return;
  audio.gesture();
  if (world.phase === 'title') {
    world.phase = 'fly';
    world.message = '✈ Si Kunang lepas landas — cincin Sunda Kelapa di depan!';
    world.messageT = 2.6;
    audio.play('click');
  } else if (world.phase === 'win' || world.phase === 'lose') {
    world = createWorld(seed);
    world.phase = 'fly';
    audio.play('click');
  }
  announce();
}

const input = createInput(canvas, {
  onStart: start,
  onGesture: () => audio.gesture(),
  onMute: (m) => {
    audio.setMuted(m);
    status.textContent = m ? 'Suara dimatikan.' : 'Suara dinyalakan.';
  },
});

// Kait uji untuk playtest headless: keadaan dunia yang sedang tampil.
window.__game = {
  get world() { return world; },
  get muted() { return input.state.muted; },
  start,
};

if (shot) {
  // Adegan beku satu bingkai: render persis seperti yang difoto.
  draw(ctx, world);
  announce();
  document.title = `POS UDARA NUSANTARA — ${shot}`;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    if (world.phase === 'fly' || world.phase === 'land') {
      step(world, input.read(), dt);
    } else {
      world.elapsed += dt; // langit judul tetap hidup: baling-baling & awan bergerak
    }
    for (const event of world.events.splice(0)) audio.play(event);
    audio.update(world);
    draw(ctx, world);
    announce();
    requestAnimationFrame(frame);
  }
  draw(ctx, world);
  announce();
  requestAnimationFrame(frame);
}
