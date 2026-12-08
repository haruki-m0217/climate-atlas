export type PlateBoundaryType = 'convergent' | 'divergent' | 'transform';

export interface PlateBoundary {
  id: string;
  name: string;
  type: PlateBoundaryType;
  plates: string;
  landforms: string;
  description: string;
  coords: [number, number][];
  motionPointIndex: number;
}

export interface MajorPlateLabel {
  id: string;
  name: string;
  position: [number, number];
  minor?: boolean;
}

export interface PlatePolygon {
  id: string;
  name: string;
  color: string;
  coords: [number, number][];
}

export interface PlateDriftArrow {
  id: string;
  plateName: string;
  directionLabel: string;
  description: string;
  position: [number, number];
  /** Screen bearing: 0 = East, 90 = South, 180 = West, -90 = North, -145 = NW */
  bearingDeg: number;
  color: string;
}

export interface OrogenicBeltSegment {
  id: string;
  beltName: string;
  region: string;
  landforms: string;
  description: string;
  coords: [number, number][];
}

export const PLATE_BOUNDARY_META: Record<
  PlateBoundaryType,
  { label: string; shortLabel: string; color: string; symbol: string }
> = {
  convergent: {
    label: '狭まる境界（収束型）',
    shortLabel: '狭まる',
    color: '#DC2626',
    symbol: '→ ←',
  },
  divergent: {
    label: '広がる境界（発散型）',
    shortLabel: '広がる',
    color: '#0284C7',
    symbol: '← →',
  },
  transform: {
    label: 'ずれる境界（トランスフォーム）',
    shortLabel: 'ずれる',
    color: '#D97706',
    symbol: '⇄',
  },
};

type LatLng = [number, number];

function rev(chain: LatLng[]): LatLng[] {
  return [...chain].reverse();
}

function samePoint(a: LatLng, b: LatLng): boolean {
  return Math.abs(a[0] - b[0]) < 1e-4 && Math.abs(a[1] - b[1]) < 1e-4;
}

function concatChains(...chains: LatLng[][]): LatLng[] {
  const out: LatLng[] = [];
  for (const chain of chains) {
    for (const pt of chain) {
      if (out.length === 0 || !samePoint(out[out.length - 1], pt)) {
        out.push(pt);
      }
    }
  }
  if (out.length > 2 && samePoint(out[0], out[out.length - 1])) {
    out.pop();
  }
  return out;
}

// ============================================================================
// Shared Topological Edge Chains (keeps neighboring plate polygons flush)
// ============================================================================

// Mid-Atlantic Ridge (North: Arctic -> Azores triple junction -> 15N)
const EDGE_MAR_NORTH: LatLng[] = [
  [78, 4],
  [73, 7],
  [71, -8],
  [67, -17],
  [64, -20],
  [58, -32],
  [50, -29],
  [42, -29],
  [37, -32], // Azores (EU/NA/AF)
];

const EDGE_MAR_CENTRAL: LatLng[] = [
  [37, -32],
  [30, -42],
  [22, -45],
  [15, -45], // 15N (NA/SA/AF)
];

const EDGE_MAR_SOUTH: LatLng[] = [
  [15, -45],
  [8, -38],
  [2, -31],
  [0, -18],
  [-10, -13],
  [-20, -12],
  [-35, -15],
  [-47, -11],
  [-55, -2], // Bouvet (SA/AF/AN)
];

// Azores -> Mediterranean -> Levant (EU / AF)
const EDGE_EU_AF: LatLng[] = [
  [37, -32],
  [37, -20],
  [36, -6],
  [36.5, 3],
  [37.5, 13],
  [35, 22],
  [34.5, 28],
  [35.5, 33],
  [36.5, 36], // Hatay/Levant (EU/AF/AR)
];

// Levant -> Red Sea -> Gulf of Aden -> Owen FZ (AF / AR)
const EDGE_AF_AR: LatLng[] = [
  [36.5, 36],
  [31, 35.5],
  [28, 34.5],
  [21, 38],
  [14, 42.5],
  [12, 44],
  [12.5, 50],
  [14, 57], // Owen triple junction (AF/AR/IN)
];

// Levant -> Bitlis -> Zagros -> Makran (EU / AR)
const EDGE_EU_AR: LatLng[] = [
  [36.5, 36],
  [38.5, 41],
  [35.5, 45.5],
  [31, 51],
  [27, 56],
  [25, 62], // Makran triple junction (EU/AR/IN)
];

// Owen FZ -> Arabian Sea -> Makran (AR / IN)
const EDGE_AR_IN: LatLng[] = [
  [14, 57],
  [20, 60.5],
  [25, 62],
];

// Makran -> Himalaya -> Myanmar -> Sunda -> Banda -> Halmahera (EU / IN)
const EDGE_EU_IN: LatLng[] = [
  [25, 62],
  [30, 68],
  [35, 72],
  [33, 77],
  [30, 81],
  [28, 86],
  [27, 94],
  [22, 95],
  [15, 93],
  [8, 94],
  [3, 96],
  [-3, 100],
  [-8, 106],
  [-10, 114],
  [-10, 122],
  [-7, 129],
  [-3, 130],
  [2, 128], // Halmahera junction (EU/IN/PH)
];

// Halmahera -> Philippine Trench -> Taiwan -> Ryukyu -> Nankai -> Mt.Fuji (EU / PH)
const EDGE_EU_PH: LatLng[] = [
  [2, 128],
  [7, 127],
  [14, 124],
  [21, 122],
  [24.5, 122],
  [27, 127],
  [30, 131.5],
  [32.5, 135],
  [35, 139], // Central Japan / Mt.Fuji (EU/NA-Okhotsk/PH)
];

// Central Japan -> Sakhalin -> Verkhoyansk -> Arctic Laptev (EU / NA-Okhotsk)
const EDGE_EU_NA_SIBERIA: LatLng[] = [
  [35, 139],
  [39, 138.5],
  [44, 140],
  [50, 142],
  [55, 140],
  [61, 139],
  [68, 135],
  [74, 132],
  [78, 132],
];

// Central Japan -> Izu-Bonin -> Mariana -> Yap -> Halmahera (PH / PA)
const EDGE_PH_PA: LatLng[] = [
  [35, 139],
  [31, 142],
  [24, 144],
  [18, 147],
  [12, 145],
  [8, 138],
  [4, 134],
  [2, 128],
];

// Central Japan -> Japan Trench -> Kuril -> Kamchatka -> West Aleutian (+180) (NA-Okhotsk / PA-West)
const EDGE_NA_PA_WEST: LatLng[] = [
  [35, 139],
  [38, 144],
  [42, 146],
  [46, 154],
  [52, 160],
  [55, 165],
  [53, 174],
  [51.8, 180],
];

// East Aleutian (-180) -> Alaska -> Queen Charlotte -> Cascadia -> San Andreas -> Gulf of Calif (NA / PA-East)
const EDGE_NA_PA_EAST: LatLng[] = [
  [51.8, -180],
  [52, -170],
  [55, -158],
  [59, -147],
  [57, -137],
  [51, -131],
  [45, -125],
  [40.5, -124.5],
  [37.5, -122],
  [34.5, -119],
  [32, -115],
  [25, -109],
  [20, -105], // Rivera/Middle America junction (NA/CO/PA)
];

// Halmahera -> New Guinea -> Solomon -> Vanuatu -> Fiji (+180) (IN / PA-West)
const EDGE_IN_PA_MELANESIA: LatLng[] = [
  [2, 128],
  [-1, 135],
  [-3, 142],
  [-6, 151],
  [-10, 161],
  [-16, 167],
  [-17, 174],
  [-15, 180],
];

// Tonga-Kermadec East sliver (-180 -> -172 -> -180)
const EDGE_TONGA_EAST: LatLng[] = [
  [-15, -180],
  [-15, -172],
  [-23, -175],
  [-32, -178],
  [-36, -180],
];

// Kermadec South -> New Zealand Alpine Fault -> Macquarie -> AN triple (-62, 162) (IN / PA-West)
const EDGE_IN_PA_NZ: LatLng[] = [
  [-36, 180],
  [-39, 178],
  [-41.5, 173],
  [-45, 168],
  [-52, 162],
  [-58, 158],
  [-62, 162], // Macquarie triple (IN/PA/AN)
];

// North America / Caribbean boundary (Mexico/Guatemala -> Cayman -> Puerto Rico -> Lesser Antilles N)
const EDGE_NA_CA: LatLng[] = [
  [15, -92],
  [16, -86],
  [19, -78],
  [19.5, -67],
  [17, -60],
  [15, -45], // Meets Mid-Atlantic Ridge at 15N
];

// Caribbean / Cocos-Middle America -> South America
const EDGE_NA_CO: LatLng[] = [
  [20, -105],
  [17, -101],
  [15, -92],
];

const EDGE_CO_CA: LatLng[] = [
  [15, -92],
  [12, -88],
  [8, -83], // Panama triple (CO/CA/NAZ)
];

const EDGE_CA_SA: LatLng[] = [
  [15, -45],
  [13, -59],
  [10, -63],
  [11, -72],
  [9, -78],
  [8, -83], // Meets Cocos/Nazca
];

// Galapagos / East Pacific Rise / Chile Rise
const EDGE_CO_PA: LatLng[] = [
  [20, -105],
  [13, -104],
  [7, -102],
  [2, -102], // Galapagos triple (PA/CO/NAZ)
];

const EDGE_CO_NAZ: LatLng[] = [
  [2, -102],
  [3, -92],
  [5, -83],
  [8, -83],
];

const EDGE_NAZ_SA: LatLng[] = [
  [8, -83],
  [2, -79],
  [-6, -81],
  [-15, -76],
  [-22, -71],
  [-34, -72],
  [-45, -75], // Chile Triple Junction (NAZ/SA/AN)
];

const EDGE_PA_NAZ: LatLng[] = [
  [2, -102],
  [-6, -106],
  [-17, -113],
  [-28, -112],
  [-36, -110], // Juan Fernandez triple (PA/NAZ/AN)
];

const EDGE_NAZ_AN: LatLng[] = [
  [-36, -110],
  [-40, -95],
  [-43, -82],
  [-45, -75],
];

// Pacific-Antarctic Ridge (-36,-110 -> -180) and (+180 -> -62,162)
const EDGE_PA_AN_EAST: LatLng[] = [
  [-36, -110],
  [-46, -114],
  [-55, -125],
  [-60, -145],
  [-64, -170],
  [-64, -180],
];

const EDGE_PA_AN_WEST: LatLng[] = [
  [-64, 180],
  [-62, 162],
];

// Scotia / South America Southern tip -> Bouvet
const EDGE_SA_AN: LatLng[] = [
  [-45, -75],
  [-54, -71],
  [-57, -55],
  [-57, -30],
  [-55, -2],
];

// Indian Ocean Ridges (AF / IN / AN)
const EDGE_AF_IN: LatLng[] = [
  [14, 57],
  [7, 60],
  [0, 66],
  [-12, 67],
  [-25, 70], // Rodrigues triple (AF/IN/AN)
];

const EDGE_AF_AN: LatLng[] = [
  [-55, -2],
  [-52, 15],
  [-44, 38],
  [-35, 54],
  [-25, 70],
];

const EDGE_IN_AN: LatLng[] = [
  [-25, 70],
  [-36, 82],
  [-44, 102],
  [-49, 126],
  [-53, 145],
  [-62, 162],
];

export const PLATE_BOUNDARIES: PlateBoundary[] = [
  // 1. 狭まる境界 (Convergent: 海溝・褶曲山脈)
  {
    id: 'japan-kuril-mariana',
    name: '日本海溝・千島〜マリアナ海溝',
    type: 'convergent',
    plates: '太平洋プレート → ← 北アメリカ・フィリピン海プレート',
    landforms: '海溝・島弧（日本列島）・火山帯',
    description: '重い海洋プレート（太平洋プレート）が大陸側プレートの下に沈み込み、日本海溝や活発な火山・地震帯をつくります。',
    coords: [
      [55, 165],
      [46, 154],
      [38, 144],
      [31, 142],
      [20, 146],
      [12, 145],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'nankai-ryukyu',
    name: '南海トラフ・琉球海溝',
    type: 'convergent',
    plates: 'フィリピン海プレート → ← ユーラシアプレート',
    landforms: 'トラフ・海溝・南西諸島',
    description: 'フィリピン海プレートがユーラシアプレートの下へ沈み込む境界。西日本〜九州・沖縄の地震と火山活動に関わります。',
    coords: [
      [35, 139],
      [32.5, 135],
      [29, 130],
      [24.5, 122],
      [18, 123],
    ],
    motionPointIndex: 1,
  },
  {
    id: 'sunda-java',
    name: 'スンダ海溝（ジャワ海溝）',
    type: 'convergent',
    plates: 'インド・オーストラリアプレート → ← ユーラシアプレート',
    landforms: '海溝・スンダ列島（火山列島）',
    description: 'インド・オーストラリアプレートが北上してユーラシア側へ沈み込み、スマトラ・ジャワ島の火山帯を形成します。',
    coords: [
      [15, 93],
      [4, 96],
      [-5, 102],
      [-10, 114],
      [-10, 123],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'himalaya-collision',
    name: 'ヒマラヤ造山帯（大陸衝突帯）',
    type: 'convergent',
    plates: 'インド・オーストラリアプレート → ← ユーラシアプレート',
    landforms: '大山脈（ヒマラヤ）・チベット高原',
    description: '大陸プレート同士が正面衝突して隆起。世界で最も高いヒマラヤ山脈やチベット高原を押し上げ続けています。',
    coords: [
      [35, 72],
      [30, 81],
      [28, 86],
      [27, 94],
      [22, 95],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'alps-zagros',
    name: 'アルプス〜ザグロス衝突帯',
    type: 'convergent',
    plates: 'アフリカ・アラビアプレート → ← ユーラシアプレート',
    landforms: '褶曲山脈（アルプス・ザグロス）・地震帯',
    description: 'アフリカ・アラビア両プレートの北上により、地中海北部〜イランにかけて険しい褶曲山脈が形成されています。',
    coords: [
      [36, -6],
      [38, 12],
      [45, 12],
      [39, 24],
      [38, 35],
      [34, 47],
      [27, 56],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'peru-chile-andes',
    name: 'ペルー・チリ海溝＆アンデス山脈',
    type: 'convergent',
    plates: 'ナスカプレート → ← 南アメリカプレート',
    landforms: '海溝・褶曲山脈（アンデス）・銅鉱床',
    description: 'ナスカプレートが南米大陸の下に沈み込むことで、ペルー・チリ海溝と標高6000m級のアンデス山脈が形成されます。',
    coords: [
      [4, -80],
      [-8, -81],
      [-18, -74],
      [-32, -72],
      [-45, -75],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'middle-america-trench',
    name: '中央アメリカ海溝',
    type: 'convergent',
    plates: 'ココスプレート → ← 北アメリカ・カリブプレート',
    landforms: '海溝・メキシコ〜中米火山弧',
    description: 'ココスプレートが北アメリカ・カリブプレートの下に沈み込む収束境界。メキシコ南部や中米の火山帯・地震帯を形成します。',
    coords: [
      [20, -105],
      [16, -98],
      [13, -90],
      [9, -84],
    ],
    motionPointIndex: 1,
  },
  {
    id: 'aleutian-west',
    name: 'アリューシャン海溝（西側）',
    type: 'convergent',
    plates: '太平洋プレート → ← 北アメリカプレート',
    landforms: '海溝・アリューシャン列島（火山弧）',
    description: '北太平洋の太平洋プレートが北アメリカプレートの下に沈み込む境界です（日付変更線西側）。',
    coords: [
      [55, 165],
      [53, 174],
      [51.8, 180],
    ],
    motionPointIndex: 1,
  },
  {
    id: 'aleutian-east',
    name: 'アリューシャン海溝（東側）',
    type: 'convergent',
    plates: '太平洋プレート → ← 北アメリカプレート',
    landforms: '海溝・アラスカ湾火山弧',
    description: '北太平洋の太平洋プレートが北アメリカプレートの下に沈み込む境界です（日付変更線東側）。',
    coords: [
      [51.8, -180],
      [52, -170],
      [55, -158],
      [59, -147],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'tonga-kermadec-east',
    name: 'トンガ・ケルマデック海溝',
    type: 'convergent',
    plates: '太平洋プレート → ← インド・オーストラリアプレート',
    landforms: '深い海溝・火山島弧',
    description: '太平洋プレートが西側へ沈み込む南太平洋の急峻な収束境界です。',
    coords: [
      [-15, -172],
      [-23, -175],
      [-32, -178],
      [-36, -180],
    ],
    motionPointIndex: 1,
  },

  // 2. 広がる境界 (Divergent: 海嶺・大地溝帯)
  {
    id: 'mid-atlantic-ridge',
    name: '大西洋中央海嶺',
    type: 'divergent',
    plates: '北アメリカ・南アメリカ ← → ユーラシア・アフリカ',
    landforms: '海底山脈（海嶺）・火山島（アイスランド）',
    description: 'マントルの上昇により新しい海洋地殻がつくられ、大西洋が東西に広がり続けています。アイスランドは海嶺が地上に現れた島です。',
    coords: [
      [73, 7],
      [64, -20],
      [50, -29],
      [37, -32],
      [22, -45],
      [2, -31],
      [-10, -13],
      [-35, -15],
      [-55, -2],
    ],
    motionPointIndex: 3,
  },
  {
    id: 'east-pacific-rise',
    name: '東太平洋海膨',
    type: 'divergent',
    plates: '太平洋プレート ← → ナスカ・ココスプレート',
    landforms: '海嶺（なだらかな海底膨らみ）',
    description: '拡大速度が非常に速い発散境界。ここで生まれたナスカプレートが東へ動き、南米西岸へ沈み込みます。',
    coords: [
      [20, -105],
      [7, -102],
      [-6, -106],
      [-17, -113],
      [-36, -110],
      [-55, -125],
    ],
    motionPointIndex: 3,
  },
  {
    id: 'east-african-rift',
    name: 'アフリカ大地溝帯・紅海',
    type: 'divergent',
    plates: 'アフリカプレート内部の分裂（東アフリカ〜紅海）',
    landforms: '地溝（リフトバレー）・細長い湖・火山（キリマンジャロ）',
    description: '大陸の内部でプレートが左右に引き裂かれている境界。紅海からタンガニーカ湖・マラウイ湖など深い谷が連なります。',
    coords: [
      [28, 34.5],
      [21, 38],
      [12, 43],
      [4, 37],
      [-3, 35],
      [-12, 34],
    ],
    motionPointIndex: 2,
  },
  {
    id: 'indian-ridge',
    name: '中央〜南東インド洋海嶺',
    type: 'divergent',
    plates: 'アフリカ・南極 ← → インド・オーストラリア',
    landforms: '海嶺・海底火山',
    description: 'インド洋の海底を押し広げ、インド・オーストラリアプレートを北東方向へ押し出す発散境界です。',
    coords: [
      [12.5, 50],
      [7, 60],
      [-12, 67],
      [-25, 70],
      [-44, 102],
      [-53, 145],
    ],
    motionPointIndex: 2,
  },

  // 3. ずれる境界 (Transform: トランスフォーム断層)
  {
    id: 'san-andreas',
    name: 'サンアンドレアス断層',
    type: 'transform',
    plates: '太平洋プレート ⇄ 北アメリカプレート',
    landforms: '横ずれ断層・大地震帯（カリフォルニア）',
    description: '北米西岸で太平洋プレートが北西へ、北米プレートが南東へ水平にすれ違う代表的なずれる境界です。',
    coords: [
      [40.5, -124.5],
      [37.5, -122],
      [34.5, -119],
      [32, -115],
    ],
    motionPointIndex: 1,
  },
  {
    id: 'alpine-fault-nz',
    name: 'アルパイン断層（ニュージーランド）',
    type: 'transform',
    plates: '太平洋プレート ⇄ インド・オーストラリアプレート',
    landforms: '横ずれ断層・サザンアルプス山脈',
    description: 'ニュージーランド南島を斜めに縦断し、両側のプレートが水平にすれ違う境界です。',
    coords: [
      [-39, 178],
      [-41.5, 173],
      [-45, 168],
    ],
    motionPointIndex: 1,
  },
  {
    id: 'north-anatolian',
    name: '北アナトリア断層（トルコ）',
    type: 'transform',
    plates: 'ユーラシアプレート ⇄ アナトリア小プレート',
    landforms: '横ずれ断層・地震帯',
    description: 'アラビアプレートに西へ押し出されたアナトリア側が、ユーラシアプレートと横ずれを起こす境界です。',
    coords: [
      [40.5, 27],
      [40.8, 33],
      [39.8, 40],
    ],
    motionPointIndex: 1,
  },
];

export const MAJOR_PLATES: MajorPlateLabel[] = [
  { id: 'pacific', name: '太平洋プレート', position: [12, -155] },
  { id: 'eurasian', name: 'ユーラシアプレート', position: [52, 82] },
  { id: 'north-american', name: '北アメリカプレート', position: [48, -100] },
  { id: 'south-american', name: '南アメリカプレート', position: [-15, -58] },
  { id: 'african', name: 'アフリカプレート', position: [10, 18] },
  { id: 'indo-australian', name: 'インド・オーストラリアプレート', position: [-22, 126] },
  { id: 'nazca', name: 'ナスカプレート', position: [-18, -92] },
  { id: 'philippine', name: 'フィリピン海プレート', position: [21, 134] },
  { id: 'arabian', name: 'アラビアプレート', position: [23, 46], minor: true },
  { id: 'caribbean', name: 'カリブプレート', position: [15, -75], minor: true },
  { id: 'cocos', name: 'ココスプレート', position: [11, -94], minor: true },
  { id: 'antarctic', name: '南極プレート', position: [-72, 20] },
];

export const PLATE_POLYGONS: PlatePolygon[] = [
  {
    id: 'eurasian-poly',
    name: 'ユーラシアプレート',
    color: '#D97706',
    coords: concatChains(
      [[78, 4], [78, 132]],
      rev(EDGE_EU_NA_SIBERIA),
      rev(EDGE_EU_PH),
      rev(EDGE_EU_IN),
      rev(EDGE_EU_AR),
      rev(EDGE_EU_AF),
      rev(EDGE_MAR_NORTH),
    ),
  },
  {
    id: 'north-american-west-poly',
    name: '北アメリカプレート',
    color: '#0F766E',
    coords: concatChains(
      [[78, -180], [78, 4]],
      EDGE_MAR_NORTH,
      EDGE_MAR_CENTRAL,
      rev(EDGE_NA_CA),
      rev(EDGE_NA_CO),
      rev(EDGE_NA_PA_EAST),
      [[51.8, -180], [78, -180]],
    ),
  },
  {
    id: 'north-american-siberia-poly',
    name: '北アメリカプレート（東シベリア・東北日本側）',
    color: '#0F766E',
    coords: concatChains(
      [[78, 132], [78, 180], [51.8, 180]],
      rev(EDGE_NA_PA_WEST),
      rev(EDGE_EU_NA_SIBERIA),
    ),
  },
  {
    id: 'south-american-poly',
    name: '南アメリカプレート',
    color: '#4D7C0F',
    coords: concatChains(
      EDGE_CA_SA,
      EDGE_NAZ_SA,
      EDGE_SA_AN,
      rev(EDGE_MAR_SOUTH),
    ),
  },
  {
    id: 'african-poly',
    name: 'アフリカプレート',
    color: '#B45309',
    coords: concatChains(
      EDGE_EU_AF,
      EDGE_AF_AR,
      EDGE_AF_IN,
      rev(EDGE_AF_AN),
      rev(EDGE_MAR_SOUTH),
      rev(EDGE_MAR_CENTRAL),
    ),
  },
  {
    id: 'arabian-poly',
    name: 'アラビアプレート',
    color: '#CA8A04',
    coords: concatChains(EDGE_EU_AR, rev(EDGE_AR_IN), rev(EDGE_AF_AR)),
  },
  {
    id: 'caribbean-poly',
    name: 'カリブプレート',
    color: '#0E7490',
    coords: concatChains(EDGE_NA_CA, EDGE_CA_SA, rev(EDGE_CO_CA)),
  },
  {
    id: 'cocos-poly',
    name: 'ココスプレート',
    color: '#EA580C',
    coords: concatChains(EDGE_NA_CO, EDGE_CO_CA, rev(EDGE_CO_NAZ), rev(EDGE_CO_PA)),
  },
  {
    id: 'indo-australian-poly',
    name: 'インド・オーストラリアプレート',
    color: '#6D28D9',
    coords: concatChains(
      EDGE_EU_IN,
      EDGE_IN_PA_MELANESIA,
      [[-15, 180], [-36, 180]],
      EDGE_IN_PA_NZ,
      rev(EDGE_IN_AN),
      rev(EDGE_AF_IN),
      EDGE_AR_IN,
    ),
  },
  {
    id: 'indo-australian-east-poly',
    name: 'インド・オーストラリアプレート（トンガ東縁）',
    color: '#6D28D9',
    coords: EDGE_TONGA_EAST,
  },
  {
    id: 'philippine-poly',
    name: 'フィリピン海プレート',
    color: '#0D9488',
    coords: concatChains(EDGE_EU_PH, EDGE_PH_PA),
  },
  {
    id: 'pacific-west-poly',
    name: '太平洋プレート',
    color: '#0284C7',
    coords: concatChains(
      EDGE_NA_PA_WEST,
      [[51.8, 180], [-15, 180]],
      rev(EDGE_IN_PA_MELANESIA),
      rev(EDGE_PH_PA),
    ),
  },
  {
    id: 'pacific-sw-poly',
    name: '太平洋プレート（南西縁）',
    color: '#0284C7',
    coords: concatChains(EDGE_IN_PA_NZ, rev(EDGE_PA_AN_WEST), [[-64, 180], [-36, 180]]),
  },
  {
    id: 'pacific-east-poly',
    name: '太平洋プレート',
    color: '#0284C7',
    coords: concatChains(
      EDGE_NA_PA_EAST,
      EDGE_CO_PA,
      EDGE_PA_NAZ,
      EDGE_PA_AN_EAST,
      [[-64, -180], [-36, -180]],
      rev(EDGE_TONGA_EAST),
      [[-15, -180], [51.8, -180]],
    ),
  },
  {
    id: 'nazca-poly',
    name: 'ナスカプレート',
    color: '#DC2626',
    coords: concatChains(EDGE_CO_NAZ, EDGE_NAZ_SA, rev(EDGE_NAZ_AN), rev(EDGE_PA_NAZ)),
  },
  {
    id: 'antarctic-east-poly',
    name: '南極プレート',
    color: '#475569',
    coords: concatChains(
      rev(EDGE_PA_AN_WEST),
      rev(EDGE_IN_AN),
      rev(EDGE_AF_AN),
      rev(EDGE_SA_AN),
      rev(EDGE_NAZ_AN),
      EDGE_PA_AN_EAST,
      [[-64, -180], [-84, -180], [-84, 180], [-64, 180]],
    ),
  },
];

export const PLATE_DRIFT_ARROWS: PlateDriftArrow[] = [
  {
    id: 'drift-pacific-nw',
    plateName: '太平洋プレート',
    directionLabel: '北西へ移動（年約8〜10cm）',
    description: '東太平洋海膨で拡大し、日本海溝・アリューシャン海溝に向かって北西方向へ沈み込みます。',
    position: [34, 156],
    bearingDeg: -145,
    color: '#0369A1',
  },
  {
    id: 'drift-pacific-central',
    plateName: '太平洋プレート',
    directionLabel: '北西へ移動',
    description: '太平洋プレート全体が北西方向へ移動しているため、ハワイ諸島などのホットスポット火山列が北西へ連なります。',
    position: [18, -142],
    bearingDeg: -145,
    color: '#0369A1',
  },
  {
    id: 'drift-pacific-sw',
    plateName: '太平洋プレート',
    directionLabel: '西〜北西へ移動',
    description: '東太平洋海膨から西へ向かい、トンガ・ケルマデック海溝へ沈み込みます。',
    position: [-24, -158],
    bearingDeg: -165,
    color: '#0369A1',
  },
  {
    id: 'drift-philippine-nw',
    plateName: 'フィリピン海プレート',
    directionLabel: '北西へ移動（年約4〜6cm）',
    description: '南海トラフ・琉球海溝の下へと北西方向に沈み込んでいます。',
    position: [24, 134],
    bearingDeg: -135,
    color: '#0F766E',
  },
  {
    id: 'drift-eurasian-e',
    plateName: 'ユーラシアプレート',
    directionLabel: '東〜南東へ移動（年約2〜3cm）',
    description: '大西洋中央海嶺から押し出され、東アジア側では太平洋・フィリピン海プレートの沈み込みを受け止めています。',
    position: [48, 36],
    bearingDeg: 10,
    color: '#B45309',
  },
  {
    id: 'drift-eurasian-se',
    plateName: 'ユーラシアプレート',
    directionLabel: '東〜南東へゆっくり移動',
    description: '東岸では海洋プレートが沈み込み、南側からはインド・オーストラリアプレートが衝突しています。',
    position: [38, 114],
    bearingDeg: 25,
    color: '#B45309',
  },
  {
    id: 'drift-indo-aus-ne',
    plateName: 'インド・オーストラリアプレート',
    directionLabel: '北〜北東へ移動（年約5〜7cm）',
    description: 'インド洋海嶺から北上・北東進し、ユーラシアプレートに衝突してヒマラヤ山脈やスンダ海溝を形成します。',
    position: [10, 74],
    bearingDeg: -65,
    color: '#5B21B6',
  },
  {
    id: 'drift-indo-aus-n',
    plateName: 'インド・オーストラリアプレート',
    directionLabel: '北〜北東へ移動',
    description: 'オーストラリア大陸を乗せて北上し、スンダ列島やニューギニア付近で衝突・沈み込みを起こしています。',
    position: [-14, 116],
    bearingDeg: -70,
    color: '#5B21B6',
  },
  {
    id: 'drift-african-ne',
    plateName: 'アフリカプレート',
    directionLabel: '北〜北東へ移動（年約2cm）',
    description: '地中海側でユーラシアプレートへ押し寄せ（アルプス造山帯）、東アフリカでは地溝帯が左右に開いています。',
    position: [22, 16],
    bearingDeg: -60,
    color: '#92400E',
  },
  {
    id: 'drift-north-american-w',
    plateName: '北アメリカプレート',
    directionLabel: '西〜南西へ移動（年約2〜3cm）',
    description: '大西洋中央海嶺から離れて西へ移動し、西岸で太平洋プレートとすれ違い（サンアンドレアス断層）・沈み込みを起こします。',
    position: [42, -76],
    bearingDeg: 170,
    color: '#0F766E',
  },
  {
    id: 'drift-north-american-sw',
    plateName: '北アメリカプレート',
    directionLabel: '西〜南西へ移動',
    description: '西岸ロッキー山脈〜カスケード山脈一帯で太平洋側の海洋プレートとせめぎ合います。',
    position: [40, -110],
    bearingDeg: 165,
    color: '#0F766E',
  },
  {
    id: 'drift-south-american-w',
    plateName: '南アメリカプレート',
    directionLabel: '西へ移動（年約3cm）',
    description: '大西洋中央海嶺の拡大に伴って西進し、東から来るナスカプレートとアンデス西岸で衝突します。',
    position: [-16, -42],
    bearingDeg: 180,
    color: '#3F6212',
  },
  {
    id: 'drift-nazca-e',
    plateName: 'ナスカプレート',
    directionLabel: '東へ移動（年約7〜8cm）',
    description: '東太平洋海膨で生成されて東進し、ペルー・チリ海溝から南アメリカ大陸の下へ勢いよく沈み込みます。',
    position: [-16, -86],
    bearingDeg: 0,
    color: '#B91C1C',
  },
];

export const OROGENIC_BELTS: OrogenicBeltSegment[] = [
  {
    id: 'circum-pacific-west',
    beltName: '環太平洋造山帯（西岸）',
    region: '日本列島・フィリピン・ニュージーランド',
    landforms: '海溝・島弧・活火山・地震帯',
    description: '太平洋を取り囲む新期造山帯。急峻な山地と火山・地震が多く、石油・天然ガスや金属資源を伴う地域もあります。',
    coords: [
      [56, 161],
      [44, 146],
      [36, 138],
      [25, 121],
      [14, 121],
      [-2, 128],
      [-12, 155],
      [-38, 176],
      [-45, 168],
    ],
  },
  {
    id: 'circum-pacific-east',
    beltName: '環太平洋造山帯（東岸：コルディレラ・アンデス）',
    region: 'アラスカ〜ロッキー山脈〜アンデス山脈',
    landforms: 'ロッキー山脈・シェラマドレ山脈・アンデス山脈',
    description: '南北アメリカ大陸の西岸に沿って連なる新期造山帯。アンデス山脈では銅などの鉱産資源も豊富です。',
    coords: [
      [62, -150],
      [52, -124],
      [42, -112],
      [22, -102],
      [8, -75],
      [-10, -76],
      [-25, -68],
      [-46, -73],
    ],
  },
  {
    id: 'alpine-himalayan',
    beltName: 'アルプス＝ヒマラヤ造山帯',
    region: '地中海・アルプス〜ヒマラヤ〜インドネシア',
    landforms: 'ピレネー・アルプス・ザグロス・ヒマラヤ・スンダ列島',
    description: '地中海沿岸からヒマラヤを経て東南アジアへ伸びる新期造山帯。プレートの衝突により険しい褶曲山脈が形成されています。',
    coords: [
      [37, -4],
      [46, 9],
      [42, 22],
      [38, 36],
      [32, 52],
      [34, 74],
      [28, 87],
      [20, 96],
      [4, 98],
      [-7, 108],
      [-9, 120],
    ],
  },
];
