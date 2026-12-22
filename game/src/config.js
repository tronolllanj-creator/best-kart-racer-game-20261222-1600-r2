export const CONFIG = {
  logicalWidth: 1280,
  logicalHeight: 720,
  width: 1280, // renderer reads CONFIG.width
  height: 720, // renderer reads CONFIG.height
  MAX_SPEED: 432, // engine hum normalisation in main.js
  scale: 0.82,
  trackWidth: 236,
  laps: 3, // three laps to the checkered finish,
  racers: 8,
  maxSpeed: 432,
  boostSpeed: 592,
  accel: 272,
  brakeDecel: 420,
  reverseSpeed: -118,
  grassMaxSpeed: 196,
  turnRate: 2.55,
  driftTurnRate: 3.7,
  countdownTime: 3.2
};

export const PALETTE = {
  grass: '#58a84c',
  grassDark: '#4c9a42',
  asphalt: '#3c414d',
  asphaltLight: '#4a505e',
  kerbRed: '#d84a4a',
  kerbWhite: '#f4f1e6',
  ink: '#1d2733',
  panel: 'rgba(20,32,40,0.82)',
  gold: '#ffd94d',
  cream: '#fff6dd',
  sky: '#bfe6f2',
  grassStripe: '#4c9a42',
  flowerPink: '#e86ab0',
  flowerYellow: '#ffd94d',
  flowerBed: '#c85a8a',
  treeTrunk: '#7a5230',
  treeCanopy: '#2e7a3e',
  treeCanopyLight: '#4ca85e',
  stem: '#3a8a3a',
  petalGold: '#ffcf3e',
  centerBrown: '#8a5a20',
  tentWall: '#fff6dd',
  tentRoof: '#d84a4a',
  hay: '#e8c85e',
  hayDark: '#c8a83e',
  grandstand: '#8a6a4a',
  grandstandRoof: '#d84a4a',
  hudBg: 'rgba(20,32,40,0.82)',
  hudBorder: '#ffd94d',
  hudText: '#fff6dd',
  itemBox: '#57c8e8',
  itemBoxBorder: '#ffffff',
  lineWhite: '#f4f1e6',
  lineYellow: '#ffd94d'
}; // every palette key the renderer reads

export const ITEMS = {
  chili: { name: 'Chili Boost', icon: 'CHILI', color: '#e2452e' },
  bubble: { name: 'Bubble Shield', icon: 'BUBBLE', color: '#57c8e8' },
  slick: { name: 'Ink Slick', icon: 'INK', color: '#2c2c3c' },
  bell: { name: 'Bell Shockwave', icon: 'BELL', color: '#e8b93e' }
};

export const RACERS = [
  { name: 'Pip', color: '#ffd94d', color2: '#e2452e', skill: 1.02, lane: 0 },
  { name: 'Milo', color: '#57c8e8', color2: '#2a6ea8', skill: 1.00, lane: -42 },
  { name: 'Zara', color: '#e86ab0', color2: '#9a3a7a', skill: 0.98, lane: 42 },
  { name: 'Bibi', color: '#7ad46a', color2: '#3a8a3a', skill: 0.96, lane: -62 },
  { name: 'Otto', color: '#e88a3e', color2: '#a85a1e', skill: 0.95, lane: 62 },
  { name: 'Nia', color: '#9a7ae8', color2: '#5e3aa8', skill: 0.93, lane: -20 },
  { name: 'Rex', color: '#e2452e', color2: '#8a2015', skill: 0.91, lane: 20 },
  { name: 'Luna', color: '#e8e8f2', color2: '#8a8ab0', skill: 0.90, lane: -52 }
]; // eight racers on the grid
