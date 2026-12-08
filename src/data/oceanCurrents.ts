export type OceanCurrentType = 'warm' | 'cold';

export interface OceanCurrent {
  id: string;
  name: string;
  type: OceanCurrentType;
  coords: [number, number][];
  effect: string;
}

export const OCEAN_CURRENTS: OceanCurrent[] = [
  // 暖流 (Warm currents)
  {
    id: 'kuroshio',
    name: '黒潮（日本海流）',
    type: 'warm',
    coords: [
      [18, 124],
      [25, 126],
      [31, 132],
      [34, 138],
      [36, 145],
    ],
    effect: '日本の太平洋岸に暖かく湿った空気をもたらし、冬の気温低下を和らげます。',
  },
  {
    id: 'gulf-stream',
    name: 'メキシコ湾流',
    type: 'warm',
    coords: [
      [24, -81],
      [30, -78],
      [36, -73],
      [41, -60],
      [43, -48],
    ],
    effect: '世界最大級の暖流。北アメリカ東岸から大西洋へ大量の熱を運びます。',
  },
  {
    id: 'north-atlantic',
    name: '北大西洋海流',
    type: 'warm',
    coords: [
      [44, -46],
      [49, -30],
      [54, -14],
      [61, 2],
      [68, 12],
    ],
    effect: '上空を吹く偏西風が暖められ、北緯50〜60°のロンドンやベルゲンを高緯度でも温暖（不凍港）にします。',
  },
  {
    id: 'brazil',
    name: 'ブラジル海流',
    type: 'warm',
    coords: [
      [-10, -34],
      [-18, -37],
      [-25, -43],
      [-35, -51],
    ],
    effect: '南アメリカ東岸を南下する暖流。ブエノスアイレス周辺の湿潤な環境に寄与します。',
  },
  {
    id: 'east-australian',
    name: '東オーストラリア海流',
    type: 'warm',
    coords: [
      [-16, 152],
      [-24, 155],
      [-32, 153],
      [-38, 150],
    ],
    effect: 'オーストラリア東岸を南下し、シドニーなどの東岸に温暖で湿潤な気候をもたらします。',
  },
  {
    id: 'agulhas',
    name: 'アガラス海流',
    type: 'warm',
    coords: [
      [-16, 42],
      [-25, 36],
      [-32, 30],
      [-36, 22],
    ],
    effect: 'アフリカ南東岸を南下する暖流。インド洋からの水蒸気供給に関わります。',
  },

  // 寒流 (Cold currents)
  {
    id: 'peru',
    name: 'ペルー海流（フンボルト海流）',
    type: 'cold',
    coords: [
      [-42, -76],
      [-31, -73],
      [-20, -72],
      [-12, -78],
      [-4, -83],
    ],
    effect: '冷たい海水が沿岸の空気を冷やして上昇気流を抑えるため、熱帯のリマ周辺でも海岸砂漠（アタカマ砂漠）になります。',
  },
  {
    id: 'benguela',
    name: 'ベンゲラ海流',
    type: 'cold',
    coords: [
      [-34, 17],
      [-26, 14],
      [-18, 11],
      [-10, 11],
    ],
    effect: 'アフリカ南西岸を北上する寒流。大気が安定しナミブ砂漠を形成する主要因です。',
  },
  {
    id: 'california',
    name: 'カリフォルニア海流',
    type: 'cold',
    coords: [
      [45, -127],
      [38, -125],
      [30, -119],
      [22, -112],
    ],
    effect: '北アメリカ西岸を南下する寒流。夏に沿岸で霧が発生しやすく、地中海性〜乾燥気候の気温を抑えます。',
  },
  {
    id: 'canary',
    name: 'カナリア海流',
    type: 'cold',
    coords: [
      [40, -11],
      [33, -13],
      [26, -16],
      [16, -18],
    ],
    effect: 'アフリカ北西岸を南下する寒流。サハラ砂漠の西縁をさらに乾燥させます。',
  },
  {
    id: 'west-australian',
    name: '西オーストラリア海流',
    type: 'cold',
    coords: [
      [-36, 108],
      [-30, 113],
      [-23, 112],
      [-16, 114],
    ],
    effect: 'オーストラリア西岸を北上する寒流。パース北方の乾燥帯形成に影響します。',
  },
  {
    id: 'oyashio',
    name: '親潮（千島海流）',
    type: 'cold',
    coords: [
      [52, 160],
      [46, 152],
      [42, 146],
      [38, 142],
    ],
    effect: '北方から北海道・東北沖を南下する寒流。夏に海霧（やませ）をもたらすことがあります。',
  },
];

/**
 * Catmull-Rom スプライン補間で海流ポリラインを滑らかな曲線にする
 */
export function smoothCurrentPath(points: [number, number][], segmentsPerSpan = 8): [number, number][] {
  if (points.length < 3) return points;
  const result: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    for (let s = 0; s < segmentsPerSpan; s += 1) {
      const t = s / segmentsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;

      const lat =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);

      const lng =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);

      result.push([lat, lng]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}
