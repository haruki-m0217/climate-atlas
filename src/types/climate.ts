export type ClimateGroup = 'A' | 'B' | 'C' | 'D' | 'E' | 'H';

export type IllustrationType =
  | 'Af'
  | 'Aw'
  | 'BW'
  | 'BS'
  | 'Cs'
  | 'Cfb'
  | 'Cfa'
  | 'D'
  | 'ET'
  | 'EF'
  | 'H';

export type Hemisphere = 'N' | 'S';

export interface CityData {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  elevation: number;
  koppen: string;
  group: ClimateGroup;
  hemisphere: Hemisphere;
  temp: number[];
  precip: number[];
  tags: string[];
  illustrationType: IllustrationType;
  motifs: string[];
  funFact: string;
  isCustom?: boolean;
}

export interface KoppenEvaluation {
  code: string;
  group: ClimateGroup;
  tMax: number;
  tMin: number;
  tMean: number;
  tRange: number;
  monthsAbove10: number;
  pAnnual: number;
  pMin: number;
  pMax: number;
  pSummer: number;
  pWinter: number;
  summerPrecipRatio: number;
  winterPrecipRatio: number;
  pSmin: number;
  pSmax: number;
  pWmin: number;
  pWmax: number;
  aridityConstantA: number | null;
  aridityThresholdR: number | null;
  steps: string[];
}

export type MasteryStatus = 'unattempted' | 'review' | 'mastered';

export interface CityStudyStat {
  correctCount: number;
  wrongCount: number;
  lastWrongAt: number | null;
  lastAnsweredAt: number | null;
}

export type StudyStatsMap = Record<string, CityStudyStat>;

export type SilhouettePattern = 'down-right' | 'up-right' | 'tall-narrow' | 'compact-round';
