import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  MapPin,
  Mountain,
  ScanEye,
  Trash2,
  X,
} from 'lucide-react';
import type { CityData, MasteryStatus } from '../types/climate';
import { CLIMATE_GROUP_META, getKoppenJapaneseName } from '../utils/climateMeta';
import { evaluateKoppen } from '../utils/koppen';
import { ClimateChart, type ChartMode } from './ClimateChart';
import { ClimateIllustration } from './ClimateIllustration';
import { MasteryBadge } from './MasteryBadge';

interface CityDetailSheetProps {
  city: CityData;
  mastery: MasteryStatus;
  totalCities: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDeleteCustom?: (cityId: string) => void;
}

export const CityDetailSheet: React.FC<CityDetailSheetProps> = ({
  city,
  mastery,
  totalCities,
  onClose,
  onPrev,
  onNext,
  onDeleteCustom,
}) => {
  const [chartType, setChartType] = useState<ChartMode>('climograph');
  const [showThresholds, setShowThresholds] = useState<boolean>(true);
  const [showSilhouetteGuide, setShowSilhouetteGuide] = useState<boolean>(true);
  const [showSteps, setShowSteps] = useState<boolean>(false);

  const meta = CLIMATE_GROUP_META[city.group];
  const evaluation = useMemo(() => evaluateKoppen(city), [city]);

  const latLabel =
    city.lat >= 0 ? `北緯 ${city.lat.toFixed(2)}°` : `南緯 ${Math.abs(city.lat).toFixed(2)}°`;
  const lngLabel =
    city.lng >= 0 ? `東経 ${city.lng.toFixed(2)}°` : `西経 ${Math.abs(city.lng).toFixed(2)}°`;

  return (
    <motion.aside
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 16, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="tablet-split-side fixed inset-x-0 bottom-14 z-[1100] flex max-h-[64dvh] flex-col rounded-t-xl border-t border-stone-200 bg-white shadow-panel lg:static lg:z-auto lg:h-full lg:max-h-none lg:w-[35%] lg:min-w-[380px] lg:max-w-[500px] lg:shrink-0 lg:rounded-none lg:border-l lg:border-t-0 lg:shadow-none"
    >
      {/* Mobile drag indicator */}
      <div className="flex justify-center pt-2 lg:hidden">
        <div className="h-1 w-10 rounded-full bg-stone-300" />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-5 pb-3.5 pt-3 lg:pt-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="font-metric inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold text-white"
              style={{ backgroundColor: meta.color }}
            >
              {city.koppen}
            </span>
            <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText} ${meta.borderClass}`}>
              {getKoppenJapaneseName(city.koppen)}
            </span>
            <MasteryBadge status={mastery} />
            {city.hemisphere === 'S' && (
              <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                南半球
              </span>
            )}
            {city.isCustom && (
              <span className="rounded-md border border-stone-300 bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                My都市
              </span>
            )}
          </div>

          <h2 className="mt-1.5 truncate text-lg font-bold tracking-tight text-stone-900">
            {city.name}
          </h2>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1 font-medium text-stone-700">
              <MapPin className="h-3.5 w-3.5 text-stone-400" />
              {city.country}
            </span>
            <span className="font-metric inline-flex items-center gap-1">
              <Compass className="h-3.5 w-3.5 text-stone-400" />
              {latLabel} / {lngLabel}
            </span>
            <span className="font-metric inline-flex items-center gap-1">
              <Mountain className="h-3.5 w-3.5 text-stone-400" />
              標高 {city.elevation}m
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {city.isCustom && onDeleteCustom && (
            <button
              type="button"
              onClick={() => onDeleteCustom(city.id)}
              aria-label="My都市を削除"
              title="このMy都市を削除"
              className="flex h-11 w-11 items-center justify-center rounded-md text-stone-400 transition hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="詳細パネルを閉じる"
            className="flex h-11 w-11 items-center justify-center rounded-md text-stone-400 transition hover:bg-stone-100 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <ClimateIllustration type={city.illustrationType} motifs={city.motifs} compact />

        {/* Key Numeric Summary */}
        <div className="grid grid-cols-4 gap-2">
          <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] px-2 py-2 text-center">
            <div className="text-[10px] font-medium text-stone-500">最暖月</div>
            <div className="font-metric mt-0.5 text-sm font-bold text-red-700">
              {evaluation.tMax.toFixed(1)}℃
            </div>
          </div>
          <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] px-2 py-2 text-center">
            <div className="text-[10px] font-medium text-stone-500">最寒月</div>
            <div className="font-metric mt-0.5 text-sm font-bold text-slate-700">
              {evaluation.tMin.toFixed(1)}℃
            </div>
          </div>
          <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] px-2 py-2 text-center">
            <div className="text-[10px] font-medium text-stone-500">年較差</div>
            <div className="font-metric mt-0.5 text-sm font-bold text-stone-900">
              {evaluation.tRange.toFixed(1)}℃
            </div>
          </div>
          <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] px-2 py-2 text-center">
            <div className="text-[10px] font-medium text-stone-500">年降水量</div>
            <div className="font-metric mt-0.5 text-sm font-bold text-blue-800">
              {Math.round(evaluation.pAnnual)}mm
            </div>
          </div>
        </div>

        {/* Chart Controls + Chart */}
        <section className="rounded-lg border border-stone-200 bg-white p-3.5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-md border border-stone-200 bg-[#F8F7F4] p-0.5">
              <button
                type="button"
                onClick={() => setChartType('climograph')}
                className={`min-h-[36px] rounded px-3 text-xs font-semibold transition ${
                  chartType === 'climograph'
                    ? 'bg-white text-stone-900 shadow-subtle'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                雨温図
              </button>
              <button
                type="button"
                onClick={() => setChartType('hythergraph')}
                className={`min-h-[36px] rounded px-3 text-xs font-semibold transition ${
                  chartType === 'hythergraph'
                    ? 'bg-white text-stone-900 shadow-subtle'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                ハイサーグラフ
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowThresholds((prev) => !prev)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition ${
                  showThresholds
                    ? 'border-teal-300 bg-teal-50 text-teal-900'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                判定ライン
              </button>

              {chartType === 'hythergraph' && (
                <button
                  type="button"
                  onClick={() => setShowSilhouetteGuide((prev) => !prev)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition ${
                    showSilhouetteGuide
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  <ScanEye className="h-3.5 w-3.5" />
                  シルエット判定
                </button>
              )}
            </div>
          </div>

          <ClimateChart
            city={city}
            chartType={chartType}
            showThresholds={showThresholds}
            showSilhouetteGuide={showSilhouetteGuide}
            compact
          />
        </section>

        {/* Climate Factor Tags */}
        <div className="flex flex-wrap gap-1.5">
          {city.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-stone-200 bg-[#F8F7F4] px-2.5 py-1 text-xs font-medium text-stone-700"
            >
              #{tag}
            </span>
          ))}
        </div>

        {/* Mechanism Story */}
        <section className="rounded-lg border border-stone-200 bg-[#F8F7F4] p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
            <BookOpen className="h-4 w-4 text-amber-700" />
            なぜこの気候になる？（メカニズム解説）
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-700">{city.funFact}</p>
        </section>

        {/* Koppen Formula Verification Collapsible */}
        <section className="rounded-lg border border-stone-200 bg-white p-3.5">
          <button
            type="button"
            onClick={() => setShowSteps((v) => !v)}
            className="flex min-h-[36px] w-full items-center justify-between text-left text-xs font-bold text-stone-700"
          >
            <span>
              ケッペン判定ロジックの根拠（算出:{' '}
              <span className="font-metric text-stone-900">{evaluation.code}</span>）
            </span>
            <span className="text-teal-800">{showSteps ? '閉じる' : '詳しく見る'}</span>
          </button>

          {showSteps && (
            <div className="mt-2.5 space-y-1.5 border-t border-stone-200 pt-2.5 text-xs leading-relaxed text-stone-600">
              {evaluation.steps.map((step, i) => (
                <div key={i} className="flex gap-2">
                  <span className="font-metric font-bold text-stone-400">{i + 1}.</span>
                  <span>{step}</span>
                </div>
              ))}
              {(city.id === 'quito' || city.id === 'lapaz') && (
                <p className="mt-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-medium text-violet-900">
                  注記: 数式判定は {evaluation.code} ですが、標高 {city.elevation}m の高山にあるため共通テストでは高山気候 (H) に分類されます。
                </p>
              )}
              {city.id === 'yakutsk' && (
                <p className="mt-1 rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-800">
                  注記: 収録平年値では最寒月 -37.6℃（d境界 -38℃ に僅差）かつ冬少雨傾向（夏半年70.2%）のため数式上 {evaluation.code} となりますが、教材上の代表区分は Dwd です。
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Footer Prev/Next Navigation */}
      <div className="flex items-center justify-between border-t border-stone-200 bg-[#F8F7F4] px-4 py-2">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-3 text-xs font-semibold text-stone-700 transition hover:bg-white"
        >
          <ChevronLeft className="h-4 w-4" />
          前の都市
        </button>
        <span className="font-metric text-[11px] font-medium text-stone-500">
          {totalCities}都市を探索中
        </span>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-3 text-xs font-semibold text-stone-700 transition hover:bg-white"
        >
          次の都市
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </motion.aside>
  );
};
