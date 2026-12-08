import type { ClimateGroup } from '../types/climate';

export interface ClimateGroupMeta {
  group: ClimateGroup;
  label: string;
  shortLabel: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  borderClass: string;
  description: string;
}

/**
 * 地図帳トーンのミュートされた気候帯カラーパレット
 */
export const CLIMATE_GROUP_META: Record<ClimateGroup, ClimateGroupMeta> = {
  A: {
    group: 'A',
    label: '熱帯 (A)',
    shortLabel: '熱帯',
    color: '#0F766E',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-900',
    borderClass: 'border-teal-200',
    description: '最寒月平均気温 18.0℃以上。一年中高温で樹木が育つ。',
  },
  B: {
    group: 'B',
    label: '乾燥帯 (B)',
    shortLabel: '乾燥帯',
    color: '#B45309',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-900',
    borderClass: 'border-amber-200',
    description: '年降水量が乾燥限界 r を下回る無樹木気候。',
  },
  C: {
    group: 'C',
    label: '温帯 (C)',
    shortLabel: '温帯',
    color: '#4D7C0F',
    badgeBg: 'bg-lime-50',
    badgeText: 'text-lime-900',
    borderClass: 'border-lime-200',
    description: '最寒月 -3.0℃以上 18.0℃未満、最暖月 10.0℃以上。',
  },
  D: {
    group: 'D',
    label: '冷帯 (D)',
    shortLabel: '冷帯',
    color: '#2E5A88',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    borderClass: 'border-slate-300',
    description: '最寒月 -3.0℃未満、最暖月 10.0℃以上。針葉樹林（タイガ）。',
  },
  E: {
    group: 'E',
    label: '寒帯 (E)',
    shortLabel: '寒帯',
    color: '#475569',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-700',
    borderClass: 'border-slate-300',
    description: '最暖月平均気温 10.0℃未満の無樹木気候。',
  },
  H: {
    group: 'H',
    label: '高山気候 (H)',
    shortLabel: '高山',
    color: '#5B21B6',
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-900',
    borderClass: 'border-violet-200',
    description: '標高が高く気温が低下する山地特有の気候（常春など）。',
  },
};

export const CLIMATE_GROUP_ORDER: ClimateGroup[] = ['A', 'B', 'C', 'D', 'E', 'H'];

export const KOPPEN_NAME_MAP: Record<string, string> = {
  Af: '熱帯雨林気候',
  Am: '熱帯モンスーン気候',
  Aw: 'サバナ気候',
  BWh: '砂漠気候（低緯度・高温）',
  BWk: '砂漠気候（中緯度・寒冷）',
  BSh: 'ステップ気候（低緯度・高温）',
  BSk: 'ステップ気候（中緯度・寒冷）',
  Cfa: '温暖湿潤気候',
  Cfb: '西岸海洋性気候',
  Cfc: '西岸海洋性気候（冷涼）',
  Cwa: '温暖冬季少雨気候',
  Cwb: '温暖冬季少雨気候（冷涼）',
  Csa: '地中海性気候（夏高温）',
  Csb: '地中海性気候（夏冷涼）',
  Dfa: '冷帯湿潤気候（夏高温）',
  Dfb: '冷帯湿潤気候（夏冷涼）',
  Dfc: '冷帯湿潤気候（亜寒帯）',
  Dfd: '冷帯湿潤気候（極寒）',
  Dwa: '冷帯冬季少雨気候（夏高温）',
  Dwb: '冷帯冬季少雨気候（夏冷涼）',
  Dwc: '冷帯冬季少雨気候（亜寒帯）',
  Dwd: '冷帯冬季少雨気候（極寒）',
  ET: 'ツンドラ気候',
  EF: '氷雪気候',
  H: '高山気候',
};

export function getKoppenJapaneseName(code: string): string {
  return KOPPEN_NAME_MAP[code] ?? code;
}
