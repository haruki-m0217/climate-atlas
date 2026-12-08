import type { CityData, SilhouettePattern } from '../types/climate';

export interface SilhouetteInfo {
  id: SilhouettePattern;
  symbol: string;
  label: string;
  climates: string;
  summary: string;
  color: string;
  bgClass: string;
  borderClass: string;
}

export const SILHOUETTE_PATTERNS: Record<SilhouettePattern, SilhouetteInfo> = {
  'down-right': {
    id: 'down-right',
    symbol: '＼',
    label: '右下がり',
    climates: 'Cs（地中海性）',
    summary: '気温が高い夏に降水量が減り、冬に雨が増えるため右下がりの帯になる。',
    color: '#B45309',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
  },
  'up-right': {
    id: 'up-right',
    symbol: '／',
    label: '右上がり',
    climates: 'Cw・Cfa・Aw',
    summary: '高温になる夏に雨が集中し、冬の降水量が少ないため右上へ伸びる。',
    color: '#0F766E',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-300',
  },
  'tall-narrow': {
    id: 'tall-narrow',
    symbol: '｜',
    label: '縦に細長い',
    climates: 'D（冷帯）・BS・BW・E',
    summary: '年間を通じて降水量が少なく、上下（気温の年較差）に細長く伸びる。',
    color: '#2E5A88',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-300',
  },
  'compact-round': {
    id: 'compact-round',
    symbol: '●',
    label: '小さく丸い',
    climates: 'Af（熱帯雨林）・H（高山）',
    summary: '気温の年較差が極めて小さく、上下に広がらないコンパクトな形になる。',
    color: '#5B21B6',
    bgClass: 'bg-violet-50',
    borderClass: 'border-violet-300',
  },
};

export const SILHOUETTE_ORDER: SilhouettePattern[] = [
  'down-right',
  'up-right',
  'tall-narrow',
  'compact-round',
];

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n === 0) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : num / den;
}

export function classifyHythergraphSilhouette(
  city: Pick<CityData, 'koppen' | 'temp' | 'precip'>,
): SilhouetteInfo {
  const tRange = Math.max(...city.temp) - Math.min(...city.temp);
  const pRange = Math.max(...city.precip) - Math.min(...city.precip);
  const corr = pearsonCorrelation(city.precip, city.temp);

  let pattern: SilhouettePattern;
  if (tRange < 3.0) {
    pattern = 'compact-round';
  } else if (city.koppen.startsWith('Cs') || (corr <= -0.5 && pRange >= 60)) {
    pattern = 'down-right';
  } else if (pRange <= 85) {
    pattern = 'tall-narrow';
  } else if (corr >= 0.35) {
    pattern = 'up-right';
  } else {
    pattern = corr < 0 ? 'down-right' : 'up-right';
  }

  return SILHOUETTE_PATTERNS[pattern];
}
