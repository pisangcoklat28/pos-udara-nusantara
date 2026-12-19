// Suara tersintesis WebAudio — dengung baling-baling mengikuti kecepatan,
// denting cincin, geseran gagal, pekik burung, jingle menang/kalah.
// Tanpa berkas audio; konteks dibuat hanya setelah gestur pengguna.
export function createAudio() {
  let ctx = null;
  let master = null;
  let propOsc = null;
  let propGain = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    // Dengung prop: osilator gergaji lewat lowpass, nada mengikuti kecepatan.
    propOsc = ctx.createOscillator();
    propOsc.type = 'sawtooth';
    propOsc.frequency.value = 62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    propGain = ctx.createGain();
    propGain.gain.value = 0;
    propOsc.connect(filter).connect(propGain).connect(master);
    propOsc.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    gesture() { ensure(); },
    setMuted(m) {
      muted = m;
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.03);
    },
    get muted() { return muted; },
    update(world) {
      if (!ctx || !propOsc) return;
      const flying = world.phase === 'fly' || world.phase === 'land';
      const target = flying && !muted ? 0.035 : 0;
      propGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      propOsc.frequency.setTargetAtTime(38 + world.speed * 0.85, ctx.currentTime, 0.1);
    },
    play(event) {
      if (!ctx || muted) return;
      if (event === 'ring') {
        tone(880, 0.22, 'sine', 0.18);
        tone(1318, 0.34, 'sine', 0.16, null, 0.09);
      } else if (event === 'miss') {
        tone(520, 0.32, 'triangle', 0.13, 260);
      } else if (event === 'bird') {
        tone(1500, 0.16, 'square', 0.07, 900);
        tone(1700, 0.14, 'square', 0.06, 800, 0.12);
      } else if (event === 'landing') {
        tone(660, 0.18, 'sine', 0.14);
        tone(660, 0.18, 'sine', 0.14, null, 0.24);
      } else if (event === 'click') {
        tone(720, 0.08, 'triangle', 0.12);
      } else if (event === 'win') {
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.17, null, i * 0.14));
      } else if (event === 'lose') {
        [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.15, null, i * 0.17));
      }
    },
  };
}
