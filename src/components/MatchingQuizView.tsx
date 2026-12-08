import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Layers,
  ListChecks,
  RotateCcw,
  ScanEye,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import type { CityData } from '../types/climate';
import { CLIMATE_GROUP_META, getKoppenJapaneseName } from '../utils/climateMeta';
import { evaluateKoppen } from '../utils/koppen';
import { ClimateChart, computeSharedScale, type ChartMode } from './ClimateChart';

interface MatchingQuizViewProps {
  cities: CityData[];
  onRecordAnswer: (cityId: string, isCorrect: boolean) => void;
  onInspectInAtlas: (cityId: string) => void;
  onExit: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;
type PinLetter = (typeof LETTERS)[number];

const GRAPH_NUMBERS = ['①', '②', '③', '④'] as const;

const PIN_COLORS: Record<PinLetter, string> = {
  A: '#B91C1C',
  B: '#1D4ED8',
  C: '#0F766E',
  D: '#6D28D9',
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 共通テスト本番のように気候帯や半球が適度に散らばった4都市を選出する
 */
function pickFourDiverseCities(cities: CityData[]): CityData[] {
  const shuffled = shuffle(cities);
  const picked: CityData[] = [];
  const usedGroups = new Set<string>();

  for (const c of shuffled) {
    if (!usedGroups.has(c.group) && picked.length < 4) {
      picked.push(c);
      usedGroups.add(c.group);
    }
  }
  for (const c of shuffled) {
    if (picked.length >= 4) break;
    if (!picked.some((p) => p.id === c.id)) {
      picked.push(c);
    }
  }
  return picked;
}

const FitBoundsController: React.FC<{ cities: CityData[] }> = ({ cities }) => {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (cities.length > 0) {
        const bounds = L.latLngBounds(cities.map((c) => [c.lat, c.lng] as [number, number]));
        map.fitBounds(bounds, {
          paddingTopLeft: [42, 46],
          paddingBottomRight: [42, 46],
          maxZoom: 2.25,
        });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [map, cities]);

  return null;
};

function createLetterPin(letter: PinLetter, isSubmitted: boolean, isCorrect?: boolean): L.DivIcon {
  const bg = isSubmitted
    ? isCorrect
      ? '#0F766E'
      : '#B91C1C'
    : PIN_COLORS[letter];
  return L.divIcon({
    className: 'climate-pin-wrapper',
    html: `<div class="climate-pin border-2 border-white shadow-sm" style="width:28px;height:28px;background-color:${bg};font-size:12px;">${letter}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function buildEliminationPoints(pinCities: { letter: PinLetter; city: CityData }[]): string[] {
  const evals = pinCities.map((p) => ({
    letter: p.letter,
    city: p.city,
    ev: evaluateKoppen(p.city),
  }));

  const points: string[] = [];

  const south = evals.filter((e) => e.city.hemisphere === 'S');
  if (south.length > 0 && south.length < 4) {
    points.push(
      `南半球の反転に注目：${south.map((s) => `${s.letter}（${s.city.name}）`).join('・')} は7月頃に気温の谷が来る。`,
    );
  }

  const tropical = evals.filter((e) => e.ev.tMin >= 18);
  const cold = evals.filter((e) => e.ev.tMin < -3);
  if (tropical.length > 0) {
    points.push(
      `最寒月 18.0℃以上で熱帯(A)を切り分け：${tropical.map((t) => `${t.letter}（${t.city.name}: ${t.ev.tMin.toFixed(1)}℃）`).join('・')}。`,
    );
  }
  if (cold.length > 0) {
    points.push(
      `最寒月 -3.0℃未満で冷帯(D)または寒帯・高緯度乾燥帯を特定：${cold.map((c) => `${c.letter}（${c.city.name}: ${c.ev.tMin.toFixed(1)}℃）`).join('・')}。`,
    );
  }

  const byRange = [...evals].sort((a, b) => b.ev.tRange - a.ev.tRange);
  const maxR = byRange[0];
  const minR = byRange[byRange.length - 1];
  if (maxR && minR && maxR.letter !== minR.letter) {
    points.push(
      `年較差の最大と最小で確定：最大は ${maxR.letter}（${maxR.city.name} ${maxR.ev.tRange.toFixed(1)}℃）、最小は ${minR.letter}（${minR.city.name} ${minR.ev.tRange.toFixed(1)}℃）。`,
    );
  }

  const byPrecip = [...evals].sort((a, b) => b.ev.pAnnual - a.ev.pAnnual);
  const wet = byPrecip[0];
  const dry = byPrecip[byPrecip.length - 1];
  if (wet && dry && wet.letter !== dry.letter) {
    points.push(
      `年降水量の比較：最多は ${wet.letter}（${wet.city.name} ${Math.round(wet.ev.pAnnual)}mm）、最少は ${dry.letter}（${dry.city.name} ${Math.round(dry.ev.pAnnual)}mm）。`,
    );
  }

  const med = evals.filter((e) => e.city.koppen.startsWith('Cs'));
  if (med.length > 0) {
    points.push(
      `夏乾燥（気温山と降水谷が逆位相）の Cs 判定：${med.map((m) => `${m.letter}（${m.city.name}）`).join('・')}。`,
    );
  }

  return points.slice(0, 5);
}

export const MatchingQuizView: React.FC<MatchingQuizViewProps> = ({
  cities,
  onRecordAnswer,
  onInspectInAtlas,
  onExit,
}) => {
  const [roundKey, setRoundKey] = useState<number>(0);
  const [chartType, setChartType] = useState<ChartMode>('climograph');
  const [showThresholds, setShowThresholds] = useState<boolean>(false);
  const [showSilhouetteGuide, setShowSilhouetteGuide] = useState<boolean>(false);
  const [unifyScale, setUnifyScale] = useState<boolean>(true);
  const [assignments, setAssignments] = useState<Record<number, PinLetter | null>>({
    0: null,
    1: null,
    2: null,
    3: null,
  });
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const roundData = useMemo(() => {
    const picked = pickFourDiverseCities(cities);
    const pinCities = LETTERS.map((letter, idx) => ({
      letter,
      city: picked[idx],
    }));
    const shuffledGraphs = shuffle(pinCities);
    return { pinCities, shuffledGraphs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cities, roundKey]);

  const sharedScale = useMemo(
    () => computeSharedScale(roundData.pinCities.map((p) => p.city)),
    [roundData.pinCities],
  );

  // 自動入れ替えを廃止：該当グラフの選択だけを変更し、他カードの選択は絶対に維持する
  const handleAssign = (graphIdx: number, letter: PinLetter) => {
    if (isSubmitted) return;
    setAssignments((prev) => ({
      ...prev,
      [graphIdx]: prev[graphIdx] === letter ? null : letter,
    }));
  };

  const duplicateLetters = useMemo(() => {
    const counts = new Map<PinLetter, number>();
    for (let i = 0; i < 4; i += 1) {
      const val = assignments[i];
      if (val) {
        counts.set(val, (counts.get(val) ?? 0) + 1);
      }
    }
    const dups = new Set<PinLetter>();
    counts.forEach((count, letter) => {
      if (count > 1) dups.add(letter);
    });
    return dups;
  }, [assignments]);

  const allAssigned = [0, 1, 2, 3].every((idx) => assignments[idx] !== null);
  const canSubmit = allAssigned && duplicateLetters.size === 0;

  const handleSubmit = () => {
    if (!canSubmit || isSubmitted) return;
    setIsSubmitted(true);
    roundData.shuffledGraphs.forEach((item, idx) => {
      const chosen = assignments[idx];
      const ok = chosen === item.letter;
      onRecordAnswer(item.city.id, ok);
    });
  };

  const handleNextRound = () => {
    setRoundKey((k) => k + 1);
    setAssignments({ 0: null, 1: null, 2: null, 3: null });
    setIsSubmitted(false);
  };

  const score = useMemo(() => {
    if (!isSubmitted) return 0;
    return roundData.shuffledGraphs.reduce((sum, item, idx) => {
      return sum + (assignments[idx] === item.letter ? 1 : 0);
    }, 0);
  }, [isSubmitted, roundData.shuffledGraphs, assignments]);

  const eliminationPoints = useMemo(
    () => buildEliminationPoints(roundData.pinCities),
    [roundData.pinCities],
  );

  return (
    <div className="custom-scrollbar h-full overflow-y-auto bg-[#F8F7F4] px-2.5 pb-16 pt-2 sm:px-4 lg:pb-4">
      <div className="mx-auto max-w-7xl space-y-2">
        {/* Compact Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-stone-200 bg-[#F8F7F4] px-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              戻る
            </button>
            <h2 className="text-xs font-bold text-stone-900 sm:text-sm">
              4地点マッチング（共通テスト形式）
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-md border border-stone-200 bg-[#F8F7F4] p-0.5">
              <button
                type="button"
                onClick={() => setChartType('climograph')}
                className={`min-h-[30px] rounded px-2 text-[11px] font-semibold transition ${
                  chartType === 'climograph' ? 'bg-white text-stone-900 shadow-subtle' : 'text-stone-600'
                }`}
              >
                雨温図
              </button>
              <button
                type="button"
                onClick={() => setChartType('hythergraph')}
                className={`min-h-[30px] rounded px-2 text-[11px] font-semibold transition ${
                  chartType === 'hythergraph' ? 'bg-white text-stone-900 shadow-subtle' : 'text-stone-600'
                }`}
              >
                ハイサー
              </button>
            </div>

            <button
              type="button"
              onClick={() => setUnifyScale((v) => !v)}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition ${
                unifyScale
                  ? 'border-teal-300 bg-teal-50 text-teal-900'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              {unifyScale ? '軸を統一' : '自動調整'}
            </button>

            <button
              type="button"
              onClick={() => setShowThresholds((v) => !v)}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition ${
                showThresholds || isSubmitted
                  ? 'border-teal-300 bg-teal-50 text-teal-900'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Layers className="h-3 w-3" />
              基準線
            </button>

            {chartType === 'hythergraph' && (
              <button
                type="button"
                onClick={() => setShowSilhouetteGuide((v) => !v)}
                className={`inline-flex min-h-[32px] items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition ${
                  showSilhouetteGuide
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <ScanEye className="h-3 w-3" />
                シルエット
              </button>
            )}
          </div>
        </div>

        {/* Map with A, B, C, D pins (no permanent tooltip bubbles) */}
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
          <div className="h-[190px] w-full sm:h-[205px] md:h-[210px] lg:h-[225px]">
            <MapContainer
              center={[15, 10]}
              zoom={1}
              zoomSnap={0.1}
              minZoom={0}
              maxZoom={6}
              zoomControl={false}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBoundsController cities={roundData.pinCities.map((p) => p.city)} />
              <Polyline
                positions={[
                  [0, -180],
                  [0, 180],
                ]}
                pathOptions={{ color: '#B91C1C', weight: 1.4, dashArray: '5 5', opacity: 0.6 }}
              />
              {roundData.pinCities.map(({ letter, city }) => {
                const graphIdx = roundData.shuffledGraphs.findIndex((g) => g.letter === letter);
                const isCorrect = graphIdx >= 0 && assignments[graphIdx] === letter;
                return (
                  <Marker
                    key={`${roundKey}-${letter}`}
                    position={[city.lat, city.lng]}
                    icon={createLetterPin(letter, isSubmitted, isCorrect)}
                  >
                    {isSubmitted && (
                      <Tooltip direction="top" offset={[0, -16]}>
                        <span className="font-metric font-bold">
                          {letter}: {city.name} ({city.koppen})
                        </span>
                      </Tooltip>
                    )}
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
          {/* Shared Compact Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-[#F8F7F4] px-3 py-1 text-[10.5px] text-stone-600">
            <div className="flex flex-wrap items-center gap-3">
              {chartType === 'climograph' ? (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-0.5 w-3 bg-red-600" />
                    気温 (℃・左軸)
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-600/70" />
                    降水量 (mm・右軸)
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    1月
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <span className="h-2 w-2 rounded-full bg-blue-700" />
                    7月
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <span className="h-2 w-2 rounded-full bg-teal-700" />
                    1→12月推移
                  </span>
                </>
              )}
            </div>
            <span className="font-metric text-[10px] font-semibold text-stone-500">
              {unifyScale
                ? `統一軸: ${sharedScale.tempBounds.min}〜${sharedScale.tempBounds.max}℃ / 0〜${sharedScale.precipMax}mm`
                : '自動スケール'}
            </span>
          </div>
        </div>

        {/* 4 Shuffled Graphs Grid: 2x2 on mobile portrait, 4-in-a-row on tablet & PC */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {roundData.shuffledGraphs.map((item, idx) => {
            const chosen = assignments[idx];
            const isDup = chosen !== null && duplicateLetters.has(chosen);
            const isCorrect = isSubmitted && chosen === item.letter;
            const meta = CLIMATE_GROUP_META[item.city.group];

            return (
              <div
                key={`${roundKey}-${item.city.id}`}
                className={`rounded-lg border bg-white p-2 transition ${
                  isSubmitted
                    ? isCorrect
                      ? 'border-teal-500 bg-teal-50/20'
                      : 'border-rose-400 bg-rose-50/20'
                    : isDup
                      ? 'border-amber-500'
                      : 'border-stone-200'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-1">
                  <div className="flex min-w-0 items-center gap-1">
                    <span className="font-metric inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-stone-900 text-[10.5px] font-bold text-white">
                      {GRAPH_NUMBERS[idx]}
                    </span>
                    {isSubmitted ? (
                      <div className="flex min-w-0 items-center gap-1">
                        {isCorrect ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-700" />
                        )}
                        <span className="truncate text-[10.5px] font-bold text-stone-900">
                          {item.letter}:{item.city.name}
                        </span>
                        <span
                          className="font-metric shrink-0 rounded px-1 py-0.5 text-[9px] font-bold text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          {item.city.koppen}
                        </span>
                      </div>
                    ) : (
                      <span className="truncate text-[10.5px] font-semibold text-stone-500">
                        地点割当
                      </span>
                    )}
                  </div>

                  {isSubmitted && (
                    <button
                      type="button"
                      onClick={() => onInspectInAtlas(item.city.id)}
                      className="shrink-0 rounded border border-stone-200 bg-white px-1.5 py-0.5 text-[9.5px] font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      詳細
                    </button>
                  )}
                </div>

                {/* Compact Textbook-style Chart */}
                <div className="w-full min-w-0">
                  <ClimateChart
                    city={item.city}
                    chartType={chartType}
                    showThresholds={isSubmitted || showThresholds}
                    showSilhouetteGuide={showSilhouetteGuide}
                    compact
                    ultraCompact
                    hideLegend
                    heightClass="h-[144px] md:h-[154px] lg:h-[168px]"
                    tempBounds={unifyScale ? sharedScale.tempBounds : undefined}
                    precipMax={unifyScale ? sharedScale.precipMax : undefined}
                  />
                </div>

                {/* Duplicate note */}
                {!isSubmitted && isDup && chosen && (
                  <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-semibold text-amber-800">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span className="font-metric">{chosen}</span> が重複
                  </div>
                )}

                {/* Compact A B C D Assignment Buttons */}
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {LETTERS.map((letter) => {
                    const isSelected = chosen === letter;
                    const isLetterDuplicated = isSelected && duplicateLetters.has(letter);

                    return (
                      <button
                        key={letter}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleAssign(idx, letter)}
                        className={`font-metric h-[34px] rounded border text-xs font-bold transition ${
                          isLetterDuplicated
                            ? 'border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-500'
                            : isSelected
                              ? 'border-stone-900 bg-stone-900 text-white'
                              : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
                        } ${isSubmitted && item.letter === letter ? 'ring-2 ring-teal-600' : ''}`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Submit Action or Post-Submit Elimination Explanation */}
        {!isSubmitted ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-stone-600">
              <span>
                選択済み：
                <span className="font-metric font-bold text-stone-900">
                  {Object.values(assignments).filter(Boolean).length} / 4
                </span>
              </span>
              {duplicateLetters.size > 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span className="font-metric">{Array.from(duplicateLetters).join('・')}</span> が重複しています
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-md bg-stone-900 px-5 text-xs font-bold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <ListChecks className="h-4 w-4" />
              一括採点する
            </button>
          </div>
        ) : (
          <div className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
              <div>
                <div className="font-metric text-base font-bold text-stone-900">
                  採点結果：{score} / 4 正解
                </div>
                <div className="text-xs text-stone-600">
                  4都市すべての結果が学習履歴に自動保存されました
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-stone-900 px-5 text-xs font-bold text-white transition hover:bg-stone-800"
              >
                <RotateCcw className="h-4 w-4" />
                次の4地点に挑戦
              </button>
            </div>

            {/* Elimination Logic Points */}
            <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] p-3.5">
              <h3 className="text-xs font-bold text-stone-900">
                消去法で解くための比較ポイント
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-stone-700">
                {eliminationPoints.map((pt, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-metric font-bold text-stone-400">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Summary per Location A..D */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {roundData.pinCities.map(({ letter, city }) => {
                const meta = CLIMATE_GROUP_META[city.group];
                return (
                  <div
                    key={city.id}
                    className="rounded-md border border-stone-200 bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-metric inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold text-white"
                          style={{ backgroundColor: PIN_COLORS[letter] }}
                        >
                          {letter}
                        </span>
                        <span className="text-xs font-bold text-stone-900">
                          {city.name}（{city.country}）
                        </span>
                      </div>
                      <span
                        className="font-metric rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {city.koppen} · {getKoppenJapaneseName(city.koppen)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-stone-600">{city.funFact}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
