// Tom's Thanksgiving Escape — tuning constants.
// A side-scrolling runner: a turkey flees the farm at dawn, through the cornfield at dusk,
// to the forest edge at night. One lane, two moves (jump / slide), three zones.
export const VIEW = { width: 960, height: 540, groundY: 462 };

export const TURKEY = {
  x: 150,
  width: 58,
  standHeight: 66,
  slideHeight: 34,
  gravity: 2000,
  jumpVelocity: -950,
  maxFall: 1200,
};

export const RUN = {
  winDistanceM: 600,
  pxPerM: 50,
  baseSpeed: 300,
  maxSpeed: 540,
  speedPerM: 0.38,
  startLives: 3,
  maxLives: 3,
  invincibleSeconds: 1.6,
  farmerStartGapM: 32,
  farmerCatchGapM: 0,
  farmerGainOnHitM: 9,
  farmerRecoverMps: 0.55,
};

// The escape route: three zones, each with its own sky, ground and dangers.
// Zone boundaries are distances in metres; the sky darkens as the run goes on.
export const ZONES = [
  {
    name: '农场院 · 清晨',
    nameEn: 'Farmyard — dawn',
    fromM: 0,
    skyTop: '#ffd98e',
    skyBottom: '#fff3c4',
    sun: '#ffdf6b',
    ground: '#b98a4a',
    grass: '#7fae4e',
    hill: '#8fbf62',
  },
  {
    name: '玉米地 · 黄昏',
    nameEn: 'Cornfield — dusk',
    fromM: 200,
    skyTop: '#ff9d5c',
    skyBottom: '#ffc98a',
    sun: '#ff7a3c',
    ground: '#a8763e',
    grass: '#c98f2e',
    hill: '#b57a28',
  },
  {
    name: '森林边缘 · 夜晚',
    nameEn: 'Forest edge — night',
    fromM: 400,
    skyTop: '#1c2a52',
    skyBottom: '#4a4a7d',
    sun: '#f4ead0',
    ground: '#5d4a33',
    grass: '#3f6b3a',
    hill: '#2c4a2e',
  },
];

export const OBSTACLES = {
  fence: { width: 34, height: 66, clear: 'jump', label: '栅栏' },
  haybale: { width: 62, height: 54, clear: 'jump', label: '草垛' },
  branch: { width: 70, height: 40, clear: 'slide', topGap: 30, label: '低枝' },
  oven: { width: 74, height: 98, clear: 'jump', label: '烤箱' },
  knife: { width: 46, height: 34, clear: 'jump', label: '切肉刀' },
};

export const PICKUPS = {
  corn: { value: 10, radius: 13 },
  goldenCorn: { value: 50, radius: 15 },
  feather: { value: 25, radius: 14 },
};

export const STEP = 1 / 60;
