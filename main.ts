// POS UDARA NUSANTARA — program penyerahan untuk make.fun.
// Memeriksa shots.json melawan screenshots/, memastikan modul yang dirujuk
// game ada di bawah game/, menyalin game/ + screenshots/ ke direktori
// keluaran, lalu menulis dossier.json dengan pustaka vendored.
//
// Pelajaran grader (penolakan Card Game): direktori keluaran TIDAK PERNAH
// dihapus — di grader ia mount milik root dan menghapusnya gagal EACCES.
// Yang dibersihkan hanya isi di dalamnya, lalu izin diseragamkan
// (direktori 0755, berkas 0644) karena salinan dari /bot bisa read-only.
import {
  chmodSync, cpSync, existsSync, mkdirSync, readdirSync,
  readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};
const DOSSIER_CAP = 1_572_864;
const SHOT_QUERY = /^\?shot=(play|title|win|loss)&seed=\d+$/;

function fail(message: string): never {
  throw new Error(`pos-udara-nusantara: ${message}`);
}

interface ShotEntry { name: string; query: string }

function readShots(): ShotEntry[] {
  const raw: unknown = JSON.parse(readFileSync(join(ROOT, 'shots.json'), 'utf8'));
  if (!Array.isArray(raw) || raw.length < 3 || raw.length > CAPS.screenshots.max) {
    fail('shots.json harus berisi 3 atau 4 adegan');
  }
  return raw.map((entry, i) => {
    const e = entry as Partial<ShotEntry>;
    if (typeof e.name !== 'string' || typeof e.query !== 'string') {
      fail(`shots.json entri ${i} tidak punya name/query`);
    }
    if (!SHOT_QUERY.test(e.query)) fail(`query adegan tidak dikenal: ${e.query}`);
    return { name: e.name, query: e.query };
  });
}

function checkScreenshots(shots: ShotEntry[]): void {
  const dir = join(ROOT, 'screenshots');
  const onDisk = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  const declared = shots.map((s) => s.name).sort();
  if (JSON.stringify(onDisk) !== JSON.stringify(declared)) {
    fail(`shots.json (${declared.join(', ')}) tidak cocok dengan screenshots/ (${onDisk.join(', ')})`);
  }
  for (const name of onDisk) {
    const size = statSync(join(dir, name)).size;
    if (size > CAPS.screenshots.max_bytes) fail(`screenshots/${name} ${size} byte, lewat cap`);
  }
}

// Setiap rujukan relatif di index.html dan impor relatif di modul game
// harus menunjuk berkas yang benar-benar ada di bawah game/.
function checkReferences(): void {
  const gameDir = join(ROOT, 'game');
  const queue: string[] = ['index.html'];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const rel = queue.pop() as string;
    if (seen.has(rel)) continue;
    seen.add(rel);
    const abs = join(gameDir, rel);
    if (!existsSync(abs)) fail(`game/${rel} dirujuk tetapi tidak ada`);
    if (!/\.(html|js|mjs)$/.test(rel)) continue;
    const source = readFileSync(abs, 'utf8');
    const refs = [
      ...source.matchAll(/(?:src|href)="([^"]+)"/g),
      ...source.matchAll(/from\s+'([^']+)'/g),
      ...source.matchAll(/import\s+'([^']+)'/g),
    ].map((m) => m[1] as string);
    for (const ref of refs) {
      if (ref.startsWith('data:') || ref.startsWith('http') || ref.startsWith('#')) continue;
      const target = resolve(dirname(abs), ref);
      if (!target.startsWith(gameDir + sep)) fail(`rujukan keluar game/: ${ref}`);
      queue.push(target.slice(gameDir.length + 1).split(sep).join('/'));
    }
  }
}

function chmodTree(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) chmodTree(path);
    else chmodSync(path, 0o644);
  }
}

function stage(): void {
  mkdirSync(OUTPUT, { recursive: true });
  // Bersihkan hanya isi direktori keluaran, bukan direktorinya sendiri.
  for (const entry of readdirSync(OUTPUT)) {
    rmSync(join(OUTPUT, entry), { recursive: true, force: true });
  }
  cpSync(join(ROOT, 'game'), join(OUTPUT, 'game'), { recursive: true });
  cpSync(join(ROOT, 'screenshots'), join(OUTPUT, 'screenshots'), { recursive: true });
  chmodTree(join(OUTPUT, 'game'));
  chmodTree(join(OUTPUT, 'screenshots'));
}

function main(): void {
  const shots = readShots();
  checkScreenshots(shots);
  checkReferences();
  stage();
  const dossier = buildDossier(ROOT, CAPS);
  if (dossier.length > DOSSIER_CAP) fail(`dossier ${dossier.length} byte, lewat cap ${DOSSIER_CAP}`);
  const dossierPath = join(OUTPUT, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
  console.log(`pos-udara-nusantara: game + ${shots.length} screenshot + dossier ${dossier.length} byte -> ${OUTPUT}`);
}

main();
