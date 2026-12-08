import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import {
  Compass,
  Gem,
  GitCompareArrows,
  Globe2,
  List,
  Plus,
  Sun,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import {
  LANDFORM_CATEGORY_META,
  LANDFORM_CATEGORY_ORDER,
  type LandformCategory,
} from '../data/landforms';
import {
  RESOURCE_CATEGORY_ORDER,
  RESOURCE_DEPOSITS,
  RESOURCE_META,
  type ResourceCategory,
} from '../data/resources';
import type { CityData, ClimateGroup, MasteryStatus } from '../types/climate';
import { CLIMATE_GROUP_META, CLIMATE_GROUP_ORDER } from '../utils/climateMeta';
import { CityDetailSheet } from './CityDetailSheet';
import { LandformsLayer } from './LandformsLayer';
import { MasteryBadge } from './MasteryBadge';
import { OceanCurrentsLayer } from './OceanCurrentsLayer';
import { PlateBoundariesLayer } from './PlateBoundariesLayer';
import { PressureBeltsLayer } from './PressureBeltsLayer';
import { ResourcesLayer } from './ResourcesLayer';

interface ExploreViewProps {
  cities: CityData[];
  selectedCityId: string | null;
  onSelectCity: (cityId: string | null) => void;
  getMastery: (cityId: string) => MasteryStatus;
  onOpenAddCity: () => void;
  onDeleteCustomCity: (cityId: string) => void;
}

const TROPIC_LAT = 23.436;

interface MapControllerProps {
  selectedCity: CityData | null;
  hasPanel: boolean;
  layerSignature: string;
}

const MapController: React.FC<MapControllerProps> = ({ selectedCity, hasPanel, layerSignature }) => {
  const map = useMap();

  useEffect(() => {
    map.closePopup();
  }, [map, layerSignature]);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 180);
    return () => clearTimeout(timer);
  }, [map, hasPanel]);

  useEffect(() => {
    if (!selectedCity) return;
    const isMobileOverlay =
      window.innerWidth < 1024 &&
      !window.matchMedia('(min-width: 768px) and (orientation: landscape)').matches;
    const targetLat = isMobileOverlay ? selectedCity.lat - 12 : selectedCity.lat;
    map.flyTo(
      [Math.max(-80, Math.min(80, targetLat)), selectedCity.lng],
      Math.max(map.getZoom(), 3),
      { duration: 0.55 },
    );
  }, [map, selectedCity]);

  return null;
};

function createCityPinIcon(city: CityData, isSelected: boolean): L.DivIcon {
  const color = CLIMATE_GROUP_META[city.group].color;
  const size = isSelected ? 34 : 28;
  // 44x44px wrapper keeps touch/stylus target comfortable while visual pin stays crisp
  return L.divIcon({
    className: 'climate-pin-wrapper',
    html: `<div class="climate-pin ${isSelected ? 'climate-pin--selected' : ''}" style="width:${size}px;height:${size}px;background-color:${color};font-size:${city.koppen.length > 2 ? 9.5 : 10.5}px;">${city.koppen}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function createLatitudeLabel(text: string, color: string): L.DivIcon {
  return L.divIcon({
    className: 'latitude-label-icon',
    html: `<div style="background:rgba(255,255,255,0.92);color:${color};border:1px solid ${color};border-radius:4px;padding:1px 6px;font-size:10px;font-weight:700;white-space:nowrap;">${text}</div>`,
    iconSize: [96, 20],
    iconAnchor: [48, 10],
  });
}

function getSeasonExplanation(month: number): { label: string; detail: string } {
  if (month <= 2) {
    return {
      label: '1〜2月（北半球の冬）',
      detail: '気圧帯が南へ移動。地中海沿岸(Cs)は偏西風帯に入り雨季、南半球のサバナ(Aw)周辺にITCZが南下。',
    };
  }
  if (month <= 5) {
    return {
      label: `${month}月（春分〜初夏）`,
      detail: '太陽の北上とともに赤道低圧帯(ITCZ)と亜熱帯高圧帯が北へ移動中。季節風の向きが切り替わる時期。',
    };
  }
  return {
    label: `${month}月（北半球の夏）`,
    detail: '気圧帯が北へ移動。地中海沿岸(Cs)は亜熱帯高圧帯に覆われて乾燥、北半球のサバナ(Aw)はITCZで雨季。',
  };
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  cities,
  selectedCityId,
  onSelectCity,
  getMastery,
  onOpenAddCity,
  onDeleteCustomCity,
}) => {
  const [activeGroup, setActiveGroup] = useState<ClimateGroup | 'ALL'>('ALL');
  const [showLatLines, setShowLatLines] = useState<boolean>(true);
  const [showOceanCurrents, setShowOceanCurrents] = useState<boolean>(false);
  const [showPressureBelts, setShowPressureBelts] = useState<boolean>(false);
  const [showPlateBoundaries, setShowPlateBoundaries] = useState<boolean>(false);
  const [activeLandforms, setActiveLandforms] = useState<LandformCategory[]>([]);
  const [activeResources, setActiveResources] = useState<ResourceCategory[]>([]);
  const [forceShowCities, setForceShowCities] = useState<boolean>(false);
  const [seasonMonth, setSeasonMonth] = useState<number>(1);
  const [showCityDrawer, setShowCityDrawer] = useState<boolean>(false);

  const filteredCities = useMemo(() => {
    if (activeGroup === 'ALL') return cities;
    return cities.filter((c) => c.group === activeGroup);
  }, [cities, activeGroup]);

  const selectedCity = useMemo(
    () => cities.find((c) => c.id === selectedCityId) ?? null,
    [cities, selectedCityId],
  );

  const masterySummary = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let unattempted = 0;
    for (const c of cities) {
      const m = getMastery(c.id);
      if (m === 'mastered') mastered += 1;
      else if (m === 'review') review += 1;
      else unattempted += 1;
    }
    return { mastered, review, unattempted };
  }, [cities, getMastery]);

  const resourceCounts = useMemo(() => {
    const map: Record<ResourceCategory, number> = {
      oil: 0,
      iron: 0,
      coal: 0,
      copper: 0,
      bauxite: 0,
      raremetal: 0,
      precious: 0,
    };
    for (const d of RESOURCE_DEPOSITS) {
      map[d.category] += 1;
    }
    return map;
  }, []);

  const visibleResourceCount = useMemo(() => {
    const allowed = new Set(activeResources);
    return RESOURCE_DEPOSITS.filter((d) => allowed.has(d.category)).length;
  }, [activeResources]);

  const hasLandforms = activeLandforms.length > 0;
  const hasResources = activeResources.length > 0;
  const autoHideCities = showPlateBoundaries || hasLandforms || hasResources;
  const shouldRenderCities = !autoHideCities || forceShowCities;

  const handleSelectClimateGroup = (group: ClimateGroup | 'ALL') => {
    setActiveGroup(group);
    if (autoHideCities) {
      setForceShowCities(true);
    }
  };

  const handleToggleLandform = (cat: LandformCategory) => {
    setActiveLandforms((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const handleToggleResource = (cat: ResourceCategory) => {
    setActiveResources((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const handleToggleAllResources = () => {
    setActiveResources((prev) =>
      prev.length === RESOURCE_CATEGORY_ORDER.length ? [] : RESOURCE_CATEGORY_ORDER,
    );
  };

  const handleCycleCity = (direction: -1 | 1) => {
    const list = filteredCities.length > 0 ? filteredCities : cities;
    if (!selectedCity) {
      onSelectCity(list[0]?.id ?? null);
      return;
    }
    const idx = list.findIndex((c) => c.id === selectedCity.id);
    const nextIdx = idx === -1 ? 0 : (idx + direction + list.length) % list.length;
    onSelectCity(list[nextIdx].id);
  };

  const seasonInfo = getSeasonExplanation(seasonMonth);

  return (
    <div className="tablet-split-row flex h-full w-full flex-col overflow-hidden bg-[#F8F7F4] lg:flex-row">
      {/* Map Area (65% on PC, flex-1 on tablet landscape & mobile) */}
      <div className="relative h-full min-w-0 flex-1 overflow-hidden">
        {/* Top Controls: Unified 3-Row Bar */}
        <div className="pointer-events-none absolute inset-x-0 top-2.5 z-[900] flex flex-col gap-1.5 px-3 sm:px-4">
          {/* Row 1: Climate Group Filter + City List & Add City */}
          <div className="pointer-events-auto flex w-full items-center gap-1.5 rounded-lg border border-stone-200 bg-white p-1 shadow-subtle">
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => handleSelectClimateGroup('ALL')}
                className={`min-h-[36px] shrink-0 rounded-md px-2.5 text-xs font-semibold transition ${
                  activeGroup === 'ALL'
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                すべて <span className="font-metric">({cities.length})</span>
              </button>

              {CLIMATE_GROUP_ORDER.map((g) => {
                const meta = CLIMATE_GROUP_META[g];
                const count = cities.filter((c) => c.group === g).length;
                const isActive = activeGroup === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleSelectClimateGroup(g)}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-semibold transition ${
                      isActive ? 'text-white' : 'text-stone-700 hover:bg-stone-100'
                    }`}
                    style={isActive ? { backgroundColor: meta.color } : undefined}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: isActive ? '#FFFFFF' : meta.color }}
                    />
                    {meta.shortLabel} <span className="font-metric">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1 border-l border-stone-200 pl-1.5">
              <button
                type="button"
                onClick={() => setShowCityDrawer((v) => !v)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition ${
                  showCityDrawer
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                都市一覧
              </button>

              <button
                type="button"
                onClick={onOpenAddCity}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-md border border-stone-200 bg-[#F8F7F4] px-2.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
              >
                <Plus className="h-3.5 w-3.5" />
                追加
              </button>
            </div>
          </div>

          {/* Row 2: Natural / Tectonic / Landform Layer Toggles */}
          <div className="pointer-events-auto no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setShowLatLines((v) => !v)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold shadow-subtle transition ${
                showLatLines
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5" />
              赤道・回帰線
            </button>

            <button
              type="button"
              onClick={() => setShowOceanCurrents((v) => !v)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold shadow-subtle transition ${
                showOceanCurrents
                  ? 'border-sky-300 bg-sky-50 text-sky-900'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Waves className="h-3.5 w-3.5" />
              海流
            </button>

            <button
              type="button"
              onClick={() => setShowPressureBelts((v) => !v)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold shadow-subtle transition ${
                showPressureBelts
                  ? 'border-teal-300 bg-teal-50 text-teal-900'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              気圧帯
            </button>

            <button
              type="button"
              onClick={() => setShowPlateBoundaries((v) => !v)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold shadow-subtle transition ${
                showPlateBoundaries
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              プレート
            </button>

            <span className="h-5 w-px shrink-0 bg-stone-300/70" aria-hidden="true" />

            {LANDFORM_CATEGORY_ORDER.map((cat) => {
              const meta = LANDFORM_CATEGORY_META[cat];
              const isActive = activeLandforms.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleToggleLandform(cat)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold shadow-subtle transition ${
                    isActive
                      ? 'border-transparent text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                  style={isActive ? { backgroundColor: meta.color } : undefined}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-black/10"
                    style={{ backgroundColor: isActive ? '#FFFFFF' : meta.color }}
                  />
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Row 3: Direct Material Resource Pin Toggles */}
          <div className="pointer-events-auto no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={handleToggleAllResources}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold shadow-subtle transition ${
                activeResources.length === RESOURCE_CATEGORY_ORDER.length
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : hasResources
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Gem className="h-3.5 w-3.5" />
              {hasResources ? (
                <>
                  資源 <span className="font-metric">({visibleResourceCount}/{RESOURCE_DEPOSITS.length})</span>
                </>
              ) : (
                '全資源'
              )}
            </button>

            {hasResources && activeResources.length < RESOURCE_CATEGORY_ORDER.length && (
              <button
                type="button"
                onClick={() => setActiveResources([])}
                aria-label="選択中の資源をすべて解除"
                title="選択中の資源をすべて解除"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-0.5 rounded-md border border-stone-200 bg-white px-2 text-[11px] font-semibold text-stone-600 shadow-subtle hover:bg-stone-50"
              >
                <X className="h-3.5 w-3.5" />
                解除
              </button>
            )}

            {RESOURCE_CATEGORY_ORDER.map((cat) => {
              const meta = RESOURCE_META[cat];
              const isActive = activeResources.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleToggleResource(cat)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold shadow-subtle transition ${
                    isActive
                      ? 'border-transparent text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                  style={isActive ? { backgroundColor: meta.color } : undefined}
                >
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded"
                    style={{
                      backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : meta.color,
                    }}
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{ __html: meta.svgInner }}
                    />
                  </span>
                  <span>{meta.shortLabel}</span>
                  <span className="font-metric opacity-80">({resourceCounts[cat]})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* City Quick List Drawer */}
        {showCityDrawer && (
          <div className="absolute left-3 top-[152px] z-[950] flex max-h-[55vh] w-72 flex-col rounded-lg border border-stone-200 bg-white shadow-panel sm:left-4">
            <div className="flex items-center justify-between border-b border-stone-200 px-3.5 py-2.5">
              <span className="text-xs font-bold text-stone-800">
                収録都市一覧 <span className="font-metric">({filteredCities.length})</span>
              </span>
              <button
                type="button"
                onClick={() => setShowCityDrawer(false)}
                aria-label="都市一覧を閉じる"
                className="flex h-8 w-8 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="custom-scrollbar flex-1 divide-y divide-stone-100 overflow-y-auto p-1">
              {filteredCities.map((c) => {
                const meta = CLIMATE_GROUP_META[c.group];
                const isSelected = c.id === selectedCityId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectCity(c.id);
                      if (autoHideCities) {
                        setForceShowCities(true);
                      }
                      if (window.innerWidth < 768) {
                        setShowCityDrawer(false);
                      }
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition ${
                      isSelected ? 'bg-stone-900 text-white' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold">{c.name}</span>
                        {c.isCustom && (
                          <span className="rounded bg-stone-200 px-1 py-0.5 text-[9px] font-semibold text-stone-700">
                            My
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {c.country}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {!isSelected && <MasteryBadge status={getMastery(c.id)} compact />}
                      <span
                        className="font-metric rounded px-1.5 py-0.5 text-[11px] font-bold text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {c.koppen}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Combined Layer Legends when active */}
        {(showOceanCurrents || showPlateBoundaries || hasLandforms || hasResources) && (
          <div className="pointer-events-none absolute right-3 top-[152px] z-[880] flex max-w-[240px] flex-col gap-1.5 sm:right-4">
            {autoHideCities && (
              <button
                type="button"
                onClick={() => setForceShowCities((v) => !v)}
                className={`pointer-events-auto flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-semibold shadow-subtle transition ${
                  forceShowCities
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white/95 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>都市ピンを重ねて表示</span>
                <span className="font-metric rounded px-1.5 py-0.5 text-[10px] font-bold uppercase">
                  {forceShowCities ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

            {showOceanCurrents && (
              <div className="rounded-lg border border-stone-200 bg-white/95 px-3 py-2 text-[11px] shadow-subtle">
                <div className="font-bold text-stone-800">主要海流（タップで解説）</div>
                <div className="mt-1 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                    <span className="h-0.5 w-4 bg-red-600" />
                    暖流
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-blue-700" />
                    寒流
                  </span>
                </div>
              </div>
            )}

            {showPlateBoundaries && (
              <div className="rounded-lg border border-stone-200 bg-white/95 px-3 py-2 text-[11px] shadow-subtle">
                <div className="font-bold text-stone-800">プレート境界（タップで解説）</div>
                <div className="mt-1 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-red-700">
                    <span className="h-0.5 w-4 bg-red-600" />
                    <span className="font-metric">→←</span> 狭まる（海溝・山脈）
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold text-sky-700">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-600" />
                    <span className="font-metric">←→</span> 広がる（海嶺・地溝）
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold text-amber-700">
                    <span className="h-0.5 w-4 border-t-2 border-dotted border-amber-600" />
                    <span className="font-metric">⇄</span> ずれる（断層）
                  </div>
                </div>
              </div>
            )}

            {hasLandforms && (
              <div className="rounded-lg border border-stone-200 bg-white/95 px-3 py-2 text-[11px] shadow-subtle">
                <div className="font-bold text-stone-800">大地形（タップで解説）</div>
                <div className="mt-1 space-y-1">
                  {activeLandforms.map((cat) => {
                    const meta = LANDFORM_CATEGORY_META[cat];
                    return (
                      <div key={cat} className="flex items-center gap-1.5 font-medium text-stone-700">
                        <span
                          className="h-2.5 w-3.5 shrink-0 rounded-sm border border-black/15"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>
                          {meta.shortLabel}（{meta.era}）
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* World Map */}
        <MapContainer
          center={[20, 15]}
          zoom={2}
          minZoom={2}
          maxZoom={10}
          worldCopyJump
          zoomControl={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController
            selectedCity={selectedCity}
            hasPanel={selectedCity !== null}
            layerSignature={`${showOceanCurrents}-${showPlateBoundaries}-${activeLandforms.join(',')}-${activeResources.join(',')}`}
          />

          {hasLandforms && <LandformsLayer activeCategories={activeLandforms} />}

          {showPressureBelts && <PressureBeltsLayer seasonMonth={seasonMonth} />}

          {showPlateBoundaries && <PlateBoundariesLayer />}

          {showLatLines && (
            <>
              <Polyline
                positions={[
                  [0, -180],
                  [0, 180],
                ]}
                pathOptions={{ color: '#B91C1C', weight: 1.5, dashArray: '6 5', opacity: 0.65 }}
              />
              <Marker
                position={[0, -140]}
                icon={createLatitudeLabel('赤道 0°', '#B91C1C')}
                interactive={false}
              />

              <Polyline
                positions={[
                  [TROPIC_LAT, -180],
                  [TROPIC_LAT, 180],
                ]}
                pathOptions={{ color: '#B45309', weight: 1.3, dashArray: '4 6', opacity: 0.65 }}
              />
              <Marker
                position={[TROPIC_LAT, -140]}
                icon={createLatitudeLabel('北回帰線 23.4°N', '#B45309')}
                interactive={false}
              />

              <Polyline
                positions={[
                  [-TROPIC_LAT, -180],
                  [-TROPIC_LAT, 180],
                ]}
                pathOptions={{ color: '#B45309', weight: 1.3, dashArray: '4 6', opacity: 0.65 }}
              />
              <Marker
                position={[-TROPIC_LAT, -140]}
                icon={createLatitudeLabel('南回帰線 23.4°S', '#B45309')}
                interactive={false}
              />
            </>
          )}

          {showOceanCurrents && <OceanCurrentsLayer />}

          {shouldRenderCities &&
            filteredCities.map((city) => {
              const isSelected = city.id === selectedCityId;
              return (
                <Marker
                  key={city.id}
                  position={[city.lat, city.lng]}
                  icon={createCityPinIcon(city, isSelected)}
                  eventHandlers={{
                    click: () => onSelectCity(city.id),
                  }}
                >
                  <Tooltip direction="top" offset={[0, -18]} opacity={0.96}>
                    <span className="font-bold">{city.name}</span>{' '}
                    <span className="font-metric">({city.koppen})</span>
                  </Tooltip>
                </Marker>
              );
            })}

          {hasResources && <ResourcesLayer visibleCategories={activeResources} />}
        </MapContainer>

        {/* Pressure Belt Seasonal Slider Bar */}
        {showPressureBelts && (
          <div
            className={`absolute inset-x-3 bottom-3 z-[920] mx-auto max-w-xl rounded-lg border border-stone-200 bg-white p-3 shadow-panel sm:inset-x-6 ${
              selectedCity ? 'hidden md:block' : 'block'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                <Sun className="h-4 w-4 text-amber-700" />
                <span>気圧帯の季節移動：</span>
                <span className="font-metric text-teal-800">{seasonInfo.label}</span>
              </div>
              <div className="flex items-center gap-1">
                {[
                  { m: 1, text: '1月(冬)' },
                  { m: 4, text: '4月' },
                  { m: 7, text: '7月(夏)' },
                ].map((preset) => (
                  <button
                    key={preset.m}
                    type="button"
                    onClick={() => setSeasonMonth(preset.m)}
                    className={`rounded border px-2 py-1 text-[11px] font-semibold transition ${
                      seasonMonth === preset.m
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-[#F8F7F4] text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {preset.text}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              min={1}
              max={7}
              step={1}
              aria-label="気圧帯の季節移動スライダー（1月から7月）"
              value={seasonMonth}
              onChange={(e) => setSeasonMonth(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-teal-700"
            />

            <p className="mt-1.5 text-[11px] leading-relaxed text-stone-600">{seasonInfo.detail}</p>
          </div>
        )}

        {/* Mobile hint when nothing is selected */}
        {!selectedCity && !showPressureBelts && !hasResources && !hasLandforms && !showPlateBoundaries && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[850] flex justify-center px-4 lg:hidden">
            <div className="rounded-md border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-subtle">
              地図上のピンをタップして気候データとメカニズムを表示
            </div>
          </div>
        )}
      </div>

      {/* Detail Panel: Bottom Sheet on mobile portrait, Fixed Right Panel (35%) on desktop & tablet landscape */}
      {selectedCity ? (
        <CityDetailSheet
          city={selectedCity}
          mastery={getMastery(selectedCity.id)}
          totalCities={cities.length}
          onClose={() => onSelectCity(null)}
          onPrev={() => handleCycleCity(-1)}
          onNext={() => handleCycleCity(1)}
          onDeleteCustom={onDeleteCustomCity}
        />
      ) : (
        <aside className="tablet-split-side hidden md:landscape:flex lg:flex lg:h-full lg:w-[35%] lg:min-w-[380px] lg:max-w-[500px] lg:shrink-0 lg:flex-col lg:border-l lg:border-stone-200 lg:bg-white">
          <div className="border-b border-stone-200 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <Compass className="h-4 w-4 text-teal-800" />
              都市を選択して詳細を表示
            </div>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              地図上のピンをクリックすると、雨温図・ハイサーグラフ・判定ライン・メカニズム解説がここに表示されます。
            </p>
          </div>

          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
            <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] p-3.5">
              <div className="text-xs font-bold text-stone-800">学習状況サマリー</div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md border border-teal-200 bg-teal-50 p-2">
                  <div className="text-[10px] font-semibold text-teal-900">習得済み</div>
                  <div className="font-metric mt-0.5 text-base font-bold text-teal-900">
                    {masterySummary.mastered}
                  </div>
                </div>
                <div className="rounded-md border border-amber-200 bg-amber-50 p-2">
                  <div className="text-[10px] font-semibold text-amber-900">要復習</div>
                  <div className="font-metric mt-0.5 text-base font-bold text-amber-900">
                    {masterySummary.review}
                  </div>
                </div>
                <div className="rounded-md border border-stone-200 bg-white p-2">
                  <div className="text-[10px] font-semibold text-stone-600">未挑戦</div>
                  <div className="font-metric mt-0.5 text-base font-bold text-stone-800">
                    {masterySummary.unattempted}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-stone-700">気候帯カラー凡例</div>
              {CLIMATE_GROUP_ORDER.map((g) => {
                const meta = CLIMATE_GROUP_META[g];
                return (
                  <div
                    key={g}
                    className="flex items-start gap-2.5 rounded-md border border-stone-200 bg-white px-3 py-2"
                  >
                    <span
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900">{meta.label}</div>
                      <div className="text-[11px] text-stone-600">{meta.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
