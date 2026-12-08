import type { CityData, ClimateGroup, KoppenEvaluation } from '../types/climate';

const NORTH_SUMMER_INDICES = [3, 4, 5, 6, 7, 8]; // Apr - Sep
const NORTH_WINTER_INDICES = [9, 10, 11, 0, 1, 2]; // Oct - Mar

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * ケッペンの気候区分（高校地理・原法 -3℃ 境界）を月別気温・降水量から自動判定する。
 * アルゴリズム順: E(寒帯) -> B(乾燥帯) -> A(熱帯) -> C(温帯)/D(冷帯)
 */
export function evaluateKoppen(
  city: Pick<CityData, 'lat' | 'temp' | 'precip'>,
): KoppenEvaluation {
  const { lat, temp, precip } = city;
  const steps: string[] = [];

  const tMax = Math.max(...temp);
  const tMin = Math.min(...temp);
  const tMean = temp.reduce((sum, v) => sum + v, 0) / temp.length;
  const tRange = round1(tMax - tMin);
  const monthsAbove10 = temp.filter((v) => v >= 10).length;

  const pAnnual = precip.reduce((sum, v) => sum + v, 0);
  const pMin = Math.min(...precip);
  const pMax = Math.max(...precip);

  const isNorthern = lat >= 0;
  const summerIdx = isNorthern ? NORTH_SUMMER_INDICES : NORTH_WINTER_INDICES;
  const winterIdx = isNorthern ? NORTH_WINTER_INDICES : NORTH_SUMMER_INDICES;

  const summerPrecipValues = summerIdx.map((i) => precip[i]);
  const winterPrecipValues = winterIdx.map((i) => precip[i]);

  const pSummer = summerPrecipValues.reduce((sum, v) => sum + v, 0);
  const pWinter = winterPrecipValues.reduce((sum, v) => sum + v, 0);

  const summerPrecipRatio = pAnnual > 0 ? pSummer / pAnnual : 0;
  const winterPrecipRatio = pAnnual > 0 ? pWinter / pAnnual : 0;

  const pSmin = Math.min(...summerPrecipValues);
  const pSmax = Math.max(...summerPrecipValues);
  const pWmin = Math.min(...winterPrecipValues);
  const pWmax = Math.max(...winterPrecipValues);

  const hemiLabel = isNorthern ? '北半球（夏半年: 4〜9月）' : '南半球（夏半年: 10〜3月）';
  steps.push(
    `基礎統計: 最暖月 ${round1(tMax)}℃ / 最寒月 ${round1(tMin)}℃ / 年平均 ${round1(tMean)}℃ / 年降水量 ${Math.round(pAnnual)}mm（${hemiLabel}）`,
  );

  // 1. E: 寒帯判定 (最暖月 < 10℃)
  if (tMax < 10) {
    const code = tMax >= 0 ? 'ET' : 'EF';
    steps.push(
      `最暖月平均気温が ${round1(tMax)}℃ (< 10℃) のため寒帯(E)と判定。`,
    );
    steps.push(
      tMax >= 0
        ? `最暖月が 0℃ 以上 10℃ 未満のためツンドラ気候 (ET) に分類。`
        : `最暖月が 0℃ 未満のため氷雪気候 (EF) に分類。`,
    );
    return {
      code,
      group: 'E',
      tMax,
      tMin,
      tMean: round1(tMean),
      tRange,
      monthsAbove10,
      pAnnual,
      pMin,
      pMax,
      pSummer,
      pWinter,
      summerPrecipRatio,
      winterPrecipRatio,
      pSmin,
      pSmax,
      pWmin,
      pWmax,
      aridityConstantA: null,
      aridityThresholdR: null,
      steps,
    };
  }

  // 2. B: 乾燥帯判定 r = 20 * (t + a)
  let a = 7;
  let seasonNote = '年中均等型 (a = 7)';
  if (summerPrecipRatio >= 0.7) {
    a = 14;
    seasonNote = `夏雨型（夏半年降水比 ${round1(summerPrecipRatio * 100)}% ≥ 70%、a = 14）`;
  } else if (winterPrecipRatio >= 0.7) {
    a = 0;
    seasonNote = `冬雨型（冬半年降水比 ${round1(winterPrecipRatio * 100)}% ≥ 70%、a = 0）`;
  }

  const r = 20 * (tMean + a);
  steps.push(
    `乾燥限界 r = 20 × (${round1(tMean)} + ${a}) = ${round1(r)}mm（${seasonNote}）`,
  );

  if (pAnnual < r) {
    const second = pAnnual < r / 2 ? 'W' : 'S';
    const third = tMean >= 18 ? 'h' : 'k';
    const code = `B${second}${third}`;
    steps.push(
      `年降水量 ${pAnnual}mm < 乾燥限界 ${round1(r)}mm のため乾燥帯(B)。`,
    );
    steps.push(
      second === 'W'
        ? `年降水量 ${pAnnual}mm < r/2 (${round1(r / 2)}mm) のため砂漠気候 (BW)。`
        : `年降水量 ${pAnnual}mm ≥ r/2 (${round1(r / 2)}mm) のためステップ気候 (BS)。`,
    );
    steps.push(
      third === 'h'
        ? `年平均気温 ${round1(tMean)}℃ ≥ 18℃ のため低緯度高温型 (h) → ${code}。`
        : `年平均気温 ${round1(tMean)}℃ < 18℃ のため中緯度寒冷型 (k) → ${code}。`,
    );

    return {
      code,
      group: 'B',
      tMax,
      tMin,
      tMean: round1(tMean),
      tRange,
      monthsAbove10,
      pAnnual,
      pMin,
      pMax,
      pSummer,
      pWinter,
      summerPrecipRatio,
      winterPrecipRatio,
      pSmin,
      pSmax,
      pWmin,
      pWmax,
      aridityConstantA: a,
      aridityThresholdR: round1(r),
      steps,
    };
  }

  // 3. A: 熱帯判定 (最寒月 >= 18℃)
  if (tMin >= 18) {
    let code = 'Aw';
    if (pMin >= 60) {
      code = 'Af';
      steps.push(
        `最寒月 ${round1(tMin)}℃ ≥ 18℃ かつ最少雨月 ${pMin}mm ≥ 60mm のため熱帯雨林気候 (Af)。`,
      );
    } else {
      const amThreshold = 100 - pAnnual / 25;
      if (pMin >= amThreshold) {
        code = 'Am';
        steps.push(
          `最寒月 ${round1(tMin)}℃ ≥ 18℃、最少雨月 ${pMin}mm < 60mm だが 100 - r/25 (${round1(amThreshold)}mm) 以上のため熱帯モンスーン気候 (Am)。`,
        );
      } else {
        code = 'Aw';
        steps.push(
          `最寒月 ${round1(tMin)}℃ ≥ 18℃ かつ最少雨月 ${pMin}mm < ${round1(amThreshold)}mm のためサバナ気候 (Aw)。`,
        );
      }
    }

    return {
      code,
      group: 'A',
      tMax,
      tMin,
      tMean: round1(tMean),
      tRange,
      monthsAbove10,
      pAnnual,
      pMin,
      pMax,
      pSummer,
      pWinter,
      summerPrecipRatio,
      winterPrecipRatio,
      pSmin,
      pSmax,
      pWmin,
      pWmax,
      aridityConstantA: a,
      aridityThresholdR: round1(r),
      steps,
    };
  }

  // 4. C (温帯) / D (冷帯)
  const first: ClimateGroup = tMin >= -3 ? 'C' : 'D';
  steps.push(
    first === 'C'
      ? `年降水量 ${pAnnual}mm ≥ 乾燥限界 ${round1(r)}mm、最寒月 ${round1(tMin)}℃ (-3℃以上18℃未満) のため温帯 (C)。`
      : `年降水量 ${pAnnual}mm ≥ 乾燥限界 ${round1(r)}mm、最寒月 ${round1(tMin)}℃ (< -3℃) のため冷帯 (D)。`,
  );

  let second = 'f';
  if (pSmin < 40 && pSmin < pWmin && pWmax >= 3 * pSmin) {
    second = 's';
    steps.push(
      `夏最少雨月 ${pSmin}mm (< 40mm) かつ 冬最多雨月 ${pWmax}mm ≥ 3 × ${pSmin}mm のため夏乾燥 (s)。`,
    );
  } else if (pSmax >= 10 * pWmin) {
    second = 'w';
    steps.push(
      `夏最多雨月 ${pSmax}mm ≥ 10 × 冬最少雨月 ${pWmin}mm のため冬乾燥 (w)。`,
    );
  } else {
    second = 'f';
    steps.push(
      `s（夏乾燥）・w（冬乾燥）の条件に該当しないため年中湿潤 (f)（夏最多 ${pSmax}mm / 冬最少 ${pWmin}mm）。`,
    );
  }

  let third = 'c';
  if (tMax >= 22) {
    third = 'a';
    steps.push(`最暖月 ${round1(tMax)}℃ ≥ 22℃ のため第3文字は (a)。`);
  } else if (monthsAbove10 >= 4) {
    third = 'b';
    steps.push(`最暖月 < 22℃ かつ 月平均10℃以上が ${monthsAbove10}ヶ月 (≥ 4) のため第3文字は (b)。`);
  } else if (first === 'D' && tMin < -38) {
    third = 'd';
    steps.push(`冷帯(D)かつ最寒月 ${round1(tMin)}℃ < -38℃ のため第3文字は (d)。`);
  } else {
    third = 'c';
    steps.push(`月平均10℃以上が ${monthsAbove10}ヶ月 (< 4) かつ最寒月 ${round1(tMin)}℃ ≥ -38℃ のため第3文字は (c)。`);
  }

  const code = `${first}${second}${third}`;
  return {
    code,
    group: first,
    tMax,
    tMin,
    tMean: round1(tMean),
    tRange,
    monthsAbove10,
    pAnnual,
    pMin,
    pMax,
    pSummer,
    pWinter,
    summerPrecipRatio,
    winterPrecipRatio,
    pSmin,
    pSmax,
    pWmin,
    pWmax,
    aridityConstantA: a,
    aridityThresholdR: round1(r),
    steps,
  };
}
