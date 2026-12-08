import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CityData } from '../src/types/climate';
import { evaluateKoppen } from '../src/utils/koppen';

const __dirname = dirname(fileURLToPath(import.meta.url));
const citiesPath = resolve(__dirname, '../src/data/cities.json');

interface KnownBoundaryNote {
  expectedComputed: string;
  note: string;
}

const KNOWN_NOTES: Record<string, KnownBoundaryNote> = {
  quito: {
    expectedComputed: 'Cfb',
    note: '高山気候(H): 標高 2,850m による常春気候。ケッペン数式上は Cfb と一致（仕様上許容済み）。',
  },
  lapaz: {
    expectedComputed: 'Cwc',
    note: '高山気候(H): 標高 3,640m（基準観測点エルアルト 4,058m）の高山都市。ケッペン数式上は Cwc と一致（仕様上許容済み）。',
  },
  yakutsk: {
    expectedComputed: 'Dfc',
    note: '近年の平年値境界ケース: 最寒月 -37.6℃（d境界 -38.0℃ に 0.4℃ 差）、夏冬降水比 40/6=6.67倍（w境界 10倍未満だが夏半年降水比 70.2% と強い冬少雨傾向）。教材区分 Dwd に対し数式判定 Dfc を検証。',
  },
};

function main(): void {
  const raw = readFileSync(citiesPath, 'utf-8');
  const cities = JSON.parse(raw) as CityData[];

  if (!Array.isArray(cities) || cities.length !== 55) {
    console.error(`FAIL: 都市数は 55 件である必要があります (実測: ${Array.isArray(cities) ? cities.length : 'invalid'})`);
    process.exit(1);
  }

  let hasError = false;
  let exactMatches = 0;
  let notedMatches = 0;

  console.log('=== Climate Atlas: cities.json & Koppen Verification ===\n');

  for (const city of cities) {
    if (city.temp.length !== 12 || city.precip.length !== 12) {
      console.error(`FAIL [${city.id}]: temp/precip は 12 ヶ月分必要です。`);
      hasError = true;
      continue;
    }

    const expectedHemi = city.lat >= 0 ? 'N' : 'S';
    if (city.hemisphere !== expectedHemi) {
      console.error(`FAIL [${city.id}]: lat=${city.lat} と hemisphere=${city.hemisphere} が不整合です。`);
      hasError = true;
      continue;
    }

    const evalResult = evaluateKoppen(city);
    const known = KNOWN_NOTES[city.id];

    if (evalResult.code === city.koppen) {
      exactMatches += 1;
      console.log(
        `PASS [EXACT] ${city.name} (${city.id}): defined=${city.koppen}, computed=${evalResult.code} | Tmax=${evalResult.tMax}℃, Tmin=${evalResult.tMin}℃, P=${evalResult.pAnnual}mm`,
      );
    } else if (known && evalResult.code === known.expectedComputed) {
      notedMatches += 1;
      console.log(
        `PASS [NOTE ] ${city.name} (${city.id}): defined=${city.koppen}, computed=${evalResult.code} | ${known.note}`,
      );
    } else {
      hasError = true;
      console.error(
        `FAIL [MISMATCH] ${city.name} (${city.id}): defined=${city.koppen}, computed=${evalResult.code}`,
      );
      for (const step of evalResult.steps) {
        console.error(`   - ${step}`);
      }
    }
  }

  console.log('\n--------------------------------------------------------');
  console.log(
    `Total: ${cities.length} | Exact match: ${exactMatches} | Documented boundary/H match: ${notedMatches}`,
  );

  if (hasError) {
    console.error('Verification FAILED.');
    process.exit(1);
  }

  console.log(`Verification PASSED (100% of ${cities.length} cities verified).`);
}

main();
