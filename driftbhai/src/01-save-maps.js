/* 01-save-maps.js — Paints, upgrade costs, map definitions (track shapes, skies, city settings), save data */
/* ---------- save + catalogue ---------- */
const PAINTS = [
  ['Snow White', '#e9edf1', 0],
  ['Himalayan Blue', '#2f6fe0', 250],
  ['Maggi Yellow', '#ffc61a', 300],
  ['Chilli Red', '#d9262e', 300],
  ['Pine Green', '#1f7a4d', 350],
  ['Midnight Black', '#15181d', 400],
  ['Saffron', '#ff7a1a', 450],
  ['Rani Pink', '#e83e8c', 500]
];
const UPS = [
  ['engine', 'Engine', 'More top speed and pickup'],
  ['tyres', 'Tyres', 'Less speed lost when sliding']
];
const COST = [150, 300, 550, 850, 1250];
const MAPS = {
  manali: {
    name: 'Midnight Manali',
    desc: 'Pine forest, lamps, prayer flags',
    sky: ['#04121d', '#0d3442', '#2a6b77', '#1d5462'],
    fog: '#1d5462',
    fd: 0.0042,
    hemi: ['#8fd3e0', '#1a2c3a', 0.9],
    sun: ['#bfe3ff', 1.25, [30, 60, -20]],
    exp: 1.05,
    stars: 1,
    lamps: 1,
    snow: 1,
    peaks: '#9fc3d0',
    cp: [
      [0, 0],
      [130, -24],
      [236, 6],
      [270, 92],
      [224, 156],
      [142, 146],
      [104, 196],
      [146, 258],
      [262, 272],
      [326, 342],
      [262, 414],
      [118, 404],
      [34, 334],
      [-48, 366],
      [-132, 322],
      [-152, 228],
      [-86, 168],
      [-140, 96],
      [-118, 18]
    ]
  },
  solang: {
    name: 'Solang Sunset',
    desc: 'Tight hairpins, golden hour',
    sky: ['#2b1b3d', '#7a3f6b', '#ff9a5c', '#e59c80'],
    fog: '#c98a7c',
    fd: 0.0036,
    hemi: ['#ffcfae', '#3a2a3a', 1.0],
    sun: ['#ffb27a', 1.7, [70, 22, -50]],
    exp: 1.0,
    stars: 0,
    lamps: 1,
    snow: 0.45,
    peaks: '#c7a2a8',
    cp: [
      [0, 0],
      [110, -10],
      [200, 30],
      [210, 110],
      [150, 150],
      [90, 120],
      [40, 170],
      [80, 240],
      [190, 250],
      [240, 320],
      [170, 380],
      [60, 360],
      [-20, 300],
      [-90, 330],
      [-150, 270],
      [-130, 190],
      [-60, 150],
      [-110, 80],
      [-90, 10]
    ]
  },
  rohtang: {
    name: 'Rohtang Pass',
    desc: 'Bright day, heavy snow, long sweepers',
    sky: ['#4f86b3', '#8fbbd8', '#dbeaf3', '#e6f0f5'],
    fog: '#d9e6ee',
    fd: 0.0058,
    hemi: ['#ffffff', '#9fb0c0', 1.25],
    sun: ['#fff6e8', 2.1, [40, 70, 30]],
    exp: 0.92,
    stars: 0,
    lamps: 0,
    snow: 1.7,
    peaks: '#e9f3f8',
    cp: [
      [0, 0],
      [150, 0],
      [260, 40],
      [300, 130],
      [250, 200],
      [160, 190],
      [120, 250],
      [180, 320],
      [300, 330],
      [340, 420],
      [240, 480],
      [100, 460],
      [20, 390],
      [-80, 420],
      [-160, 350],
      [-170, 250],
      [-90, 200],
      [-150, 110],
      [-110, 30]
    ]
  },
  bangalore: {
    name: 'Bangalore Nights',
    desc: 'Traffic, autos, flyovers',
    city: 'blr',
    win: 'Namma Bengaluru king!',
    riv: [
      ['SWALPA ADJUST MAADI!', 'NAANU MUNDE, NEENU HINDE!', 'TRAFFIC ALLI DRIFT? SAKKATH!'],
      ['BETA, SILK BOARD SE AAYA HOON!', 'HORN HAAKI, GURU!', 'YEN GURU, SPEED!'],
      ['BANGALORE MEIN BHI MAIN HI KING!', 'ORR MERA HAI!', 'AUTO SE BHI SLOW HAI TU!']
    ],
    bike: ['NANDI HILLS JA RAHE!', 'DHAK DHAK MAGA!', 'SUNDAY RIDE, GURU!'],
    cheers: ['SAKKATH MAGA!', 'GO GO GO!', 'SUPER DRIFT GURU!', 'DRIFT MAADI!', 'ONE MORE GURU!'],
    night: 1,
    sky: ['#07061a', '#221a44', '#9c4a74', '#2e2440'],
    fog: '#2b2440',
    fd: 0.0042,
    hemi: ['#b8a6ff', '#1d1830', 0.8],
    sun: ['#ffc89a', 0.9, [40, 60, -30]],
    exp: 1.05,
    stars: 0,
    lamps: 1,
    snow: 0,
    ground: '#3a4234',
    tints: ['#ffffff', '#e6e9ef', '#d6dbe4', '#efe4d2', '#c9d3df', '#f3d9c4'],
    signs: [
      [['SILK BOARD', '2 HRS AHEAD'], '#0f5a3c'],
      [['HONK', 'IF LATE FOR STANDUP'], '#c0392b'],
      [['FILTER COFFEE ₹25', 'DOSA ₹40'], '#7a3b0c'],
      [['KORAMANGALA', '5TH BLOCK →'], '#1a4fa0'],
      [['ORR', 'DRIFT AT OWN RISK'], '#111827', '#ffd21f'],
      [['NAMMA ROAD', 'NAMMA DRIFT'], '#0f5a3c']
    ],
    cp: [
      [0, 0],
      [150, 0],
      [220, 40],
      [230, 150],
      [160, 190],
      [160, 280],
      [250, 320],
      [260, 420],
      [150, 450],
      [40, 420],
      [0, 330],
      [-90, 330],
      [-160, 400],
      [-260, 370],
      [-270, 250],
      [-180, 200],
      [-200, 100],
      [-120, 40]
    ]
  },
  vizag: {
    name: 'Vizag Beach Road',
    desc: 'Sea on your side, hills behind',
    city: 'vzg',
    win: 'Vizag lo keka king!',
    riv: [
      ['EM CHESTHUNNAV?', 'BEACH ROAD NAADI!', 'BABOI, SPEED!'],
      ['ABBA, KEKA DRIFT!', 'PUNUGULU TINU, THARVATHA RACE!', 'CHALA SPEED BABU!'],
      ['VIZAG MEIN BHI DILLI WALA!', 'SEA DEKH, ROAD NAHI!', 'ARAKU TAK RACE KAREGA?']
    ],
    bike: ['ARAKU RIDE KI VELTHUNNAM!', 'BEACH ROAD MANADE!', 'DHAK DHAK BABOI!'],
    cheers: ['KEKA!', 'GO GO GO!', 'SUPER BABU!', 'INKA SPEED!', 'ADIRINDI!'],
    night: 0,
    sky: ['#3b3470', '#c9708f', '#ffb36b', '#f4c59b'],
    fog: '#e3a98f',
    fd: 0.0028,
    hemi: ['#ffe4c8', '#4a3a4a', 1.05],
    sun: ['#ffb37a', 1.6, [-60, 30, 90]],
    exp: 1.0,
    stars: 0,
    lamps: 1,
    snow: 0,
    ground: '#6f8a52',
    sea: '#2f6f86',
    peaks: '#4f6e48',
    facade: '#d9d2c4',
    tints: ['#ffffff', '#fff3e0', '#e8f1f7', '#f7e1d4', '#e3efe1'],
    coastZ: x => 446 + 0.00016 * (x - 50) * (x - 50),
    signs: [
      [['RK BEACH', '→'], '#1a4fa0'],
      [['KAILASAGIRI', 'UPHILL VIBES'], '#0f5a3c'],
      [['PUNUGULU ₹30', 'CORN ₹20'], '#7a3b0c'],
      [['CITY OF DESTINY', 'VIZAG'], '#111827', '#ffd21f'],
      [['BEACH ROAD', 'WAVES ONLY ON LEFT'], '#1a4fa0'],
      [['SUBMARINE', 'MUSEUM →'], '#0f5a3c']
    ],
    cp: [
      [0, 0],
      [140, -20],
      [250, 30],
      [290, 140],
      [260, 260],
      [290, 360],
      [250, 410],
      [150, 425],
      [50, 430],
      [-50, 425],
      [-150, 410],
      [-220, 350],
      [-200, 250],
      [-120, 200],
      [-160, 110],
      [-110, 30]
    ]
  },
  marine: {
    name: 'Marine Drive',
    desc: "Queen's Necklace by the sea",
    city: 'mum',
    win: 'Mumbai ka asli hero!',
    riv: [
      ['AYE, SIDE DE NA!', 'APUN KA ROAD HAI!', 'KYA RE, DARR GAYA?'],
      ['BHIDU, VADA PAV KHAKE AAYA!', 'TAXI SE TEZ, SAMJHA?', 'EKDUM KADAK!'],
      ['MUMBAI MEIN BHI DILLI KA SWAG!', 'SEA FACE MERA HAI!', 'LOCAL TRAIN SE TEZ!']
    ],
    bike: ['LONAVALA JA RAHE!', 'DHAK DHAK BHIDU!', 'CHAI PE MILTE!'],
    cheers: ['EKDUM JHAKAAS!', 'GO GO GO!', 'BHIDU, AAG HAI!', 'KYA BAAT HAI!', 'APUN KA HERO!'],
    night: 1,
    sky: ['#040817', '#101c3d', '#33416b', '#1b2645'],
    fog: '#1b2541',
    fd: 0.0034,
    hemi: ['#a9b8ff', '#151a2a', 0.75],
    sun: ['#ffd9b0', 0.8, [-50, 60, 40]],
    exp: 1.05,
    stars: 1,
    lamps: 1,
    snow: 0,
    ground: '#7c8086',
    sea: '#12263f',
    facade: '#3a3530',
    tints: ['#fff3dc', '#f5e6c8', '#efe2cf', '#e8d6b8', '#fdf0e0'],
    coastZ: x => 394 - 0.0012 * x * x,
    signs: [
      [['MARINE DRIVE', "QUEEN'S NECKLACE"], '#1a4fa0'],
      [['VADA PAV ₹20', 'CUTTING ₹15'], '#7a3b0c'],
      [['NARIMAN POINT', '→'], '#0f5a3c'],
      [['MUMBAI', 'NEVER SLEEPS'], '#111827', '#ffd21f'],
      [['CHOWPATTY', '2 KM'], '#1a4fa0'],
      [['HORN NOT OK', 'PLEASE'], '#c0392b']
    ],
    cp: [
      [0, 0],
      [120, 30],
      [210, -20],
      [300, 40],
      [320, 170],
      [300, 272],
      [230, 322],
      [150, 359],
      [70, 380],
      [0, 386],
      [-70, 380],
      [-150, 359],
      [-230, 322],
      [-300, 272],
      [-330, 170],
      [-260, 90],
      [-180, 120],
      [-100, 40]
    ]
  }
};
const DEF = {
  coins: 0,
  up: {handling: 0, engine: 0, tyres: 0},
  paint: 1,
  owned: [0, 1],
  map: 'manali',
  best: {},
  car: 1,
  cars: [1]
};
const CHOTU_COST = 1500,
  OMNI_COST = 3000,
  KING_COST = 8000;
let SAVE;
try {
  SAVE = Object.assign({}, DEF, JSON.parse(localStorage.getItem('md-save') || '{}'));
  SAVE.up = Object.assign({}, DEF.up, SAVE.up);
  if (!Array.isArray(SAVE.cars)) SAVE.cars = [1];
  SAVE.cars = SAVE.cars.filter(c => c);
  if (!SAVE.cars.includes(1)) SAVE.cars.unshift(1);
  if (!SAVE.cars.includes(SAVE.car)) SAVE.car = 1;
} catch {
  SAVE = structuredClone(DEF);
}
const persist = () => {
  try {
    localStorage.setItem('md-save', JSON.stringify(SAVE));
  } catch {}
};
const MAP = MAPS[SAVE.map] || MAPS.manali;
