// POS UDARA NUSANTARA — Surat Terakhir Si Kunang.
// Konfigurasi rute pos udara senja melintasi enam pulau Nusantara.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const ROUTE = [
  { name: 'Sunda Kelapa', gloss: 'Jakarta old port' },
  { name: 'Banten', gloss: 'pepper harbour' },
  { name: 'Cirebon', gloss: 'shrimp city' },
  { name: 'Semarang', gloss: 'Lawang Sewu' },
  { name: 'Surabaya', gloss: 'city of heroes' },
  { name: 'Makassar', gloss: 'final landing' },
];

export const LEG = 100;              // jarak antar cincin surat
export const RING_COUNT = 6;
export const LETTERS_NEEDED = 4;
export const RUNWAY_DIST = 670;      // ujung landasan Makassar
export const LANDING_FROM = 618;     // fase mendarat dimulai di sini

export const START_ALT = 55;
export const START_SPEED = 62;
export const START_FUEL = 100;
export const DAYLIGHT = 210;         // detik cahaya senja tersisa

export const SPEED_MIN = 34;
export const SPEED_MAX = 98;
export const STALL_SPEED = 42;
export const STALL_SINK = 7;

export const RING_X_TOL = 0.24;
export const RING_ALT_TOL = 12;

export const LAND_X_TOL = 0.34;
export const LAND_ALT_MAX = 14;
export const LAND_SPEED_MAX = 58;

export const STORM_COUNT = 7;
export const FLOCK_COUNT = 6;
