import React, { useMemo, useState } from 'react';
import { Mountain, Plus, X } from 'lucide-react';
import type { CityData, ClimateGroup, IllustrationType } from '../types/climate';
import { CLIMATE_GROUP_META, getKoppenJapaneseName } from '../utils/climateMeta';
import { evaluateKoppen } from '../utils/koppen';

interface AddCityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCity: (city: CityData) => void;
}

const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

const DEFAULT_TEMP = ['4.2', '5.1', '8.9', '14.5', '19.1', '22.4', '26.2', '27.4', '23.8', '18.2', '12.3', '6.9'];
const DEFAULT_PRECIP = ['45', '52', '98', '115', '132', '165', '148', '142', '190', '168', '82', '48'];

function mapKoppenToIllustration(code: string): { illustrationType: IllustrationType; motifs: string[] } {
  if (code === 'H') return { illustrationType: 'H', motifs: ['高山地形', '段々畑', 'アルパカ'] };
  if (code === 'Af' || code === 'Am') return { illustrationType: 'Af', motifs: ['熱帯雨林', '高床式住居', 'ヤシ'] };
  if (code === 'Aw') return { illustrationType: 'Aw', motifs: ['サバナ', 'バオバブ', 'ゾウ'] };
  if (code.startsWith('BW')) return { illustrationType: 'BW', motifs: ['砂漠', '日干しレンガ', 'ラクダ'] };
  if (code.startsWith('BS')) return { illustrationType: 'BS', motifs: ['ステップ草原', '移動式住居', '羊'] };
  if (code.startsWith('Cs')) return { illustrationType: 'Cs', motifs: ['オリーブ', '白い漆喰の家', '硬葉樹'] };
  if (code === 'Cfb' || code === 'Cfc') return { illustrationType: 'Cfb', motifs: ['落葉広葉樹', 'レンガの家', '牧草地'] };
  if (code.startsWith('C')) return { illustrationType: 'Cfa', motifs: ['水田・稲作', '照葉樹林', '木造家屋'] };
  if (code.startsWith('D')) return { illustrationType: 'D', motifs: ['針葉樹林（タイガ）', '丸太小屋', '雪'] };
  if (code === 'ET') return { illustrationType: 'ET', motifs: ['ツンドラ苔', 'トナカイ', '高床建築'] };
  return { illustrationType: 'EF', motifs: ['氷床・氷山', 'ペンギン', '観測基地'] };
}

export const AddCityModal: React.FC<AddCityModalProps> = ({ isOpen, onClose, onAddCity }) => {
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [latStr, setLatStr] = useState('34.69');
  const [lngStr, setLngStr] = useState('135.50');
  const [elevStr, setElevStr] = useState('23');
  const [temps, setTemps] = useState<string[]>(DEFAULT_TEMP);
  const [precips, setPrecips] = useState<string[]>(DEFAULT_PRECIP);
  const [tagsText, setTagsText] = useState('My都市, 模試復習');
  const [memo, setMemo] = useState('');
  const [markAsHighland, setMarkAsHighland] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedInput = useMemo(() => {
    const lat = Number(latStr);
    const lng = Number(lngStr);
    const elevation = Number(elevStr);
    const tempNums = temps.map((v) => Number(v));
    const precipNums = precips.map((v) => Number(v));

    const validNumbers =
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180 &&
      Number.isFinite(elevation) &&
      tempNums.every((n) => Number.isFinite(n) && n >= -80 && n <= 60) &&
      precipNums.every((n) => Number.isFinite(n) && n >= 0 && n <= 3000);

    if (!validNumbers) return null;
    const evalResult = evaluateKoppen({ lat, temp: tempNums, precip: precipNums });
    return { lat, lng, elevation, tempNums, precipNums, evalResult };
  }, [latStr, lngStr, elevStr, temps, precips]);

  if (!isOpen) return null;

  const effectiveCode =
    parsedInput && markAsHighland && parsedInput.elevation >= 1500
      ? 'H'
      : (parsedInput?.evalResult.code ?? 'Cfa');
  const effectiveGroup: ClimateGroup =
    effectiveCode === 'H' ? 'H' : (parsedInput?.evalResult.group ?? 'C');

  const handleLoadSample = (preset: 'osaka' | 'nairobi' | 'athens') => {
    if (preset === 'osaka') {
      setName('大阪');
      setCountry('日本');
      setLatStr('34.69');
      setLngStr('135.50');
      setElevStr('23');
      setTemps(['6.0', '6.3', '9.4', '15.1', '19.7', '23.2', '27.4', '28.8', '25.0', '19.0', '13.6', '8.6']);
      setPrecips(['45', '61', '104', '103', '145', '184', '157', '99', '160', '112', '69', '41']);
      setTagsText('瀬戸内寄り, 温暖湿潤');
      setMemo('夏の高温と6月・9月の降水ピークが特徴。');
      setMarkAsHighland(false);
    } else if (preset === 'nairobi') {
      setName('ナイロビ');
      setCountry('ケニア');
      setLatStr('-1.29');
      setLngStr('36.82');
      setElevStr('1795');
      setTemps(['19.7', '20.2', '20.7', '20.2', '19.1', '17.8', '16.7', '17.2', '18.6', '19.8', '19.3', '19.2']);
      setPrecips(['58', '50', '92', '219', '176', '42', '18', '24', '31', '55', '154', '101']);
      setTagsText('東アフリカ高原, 常春');
      setMemo('赤道直下だが標高約1800mのため年中17〜21℃と冷涼。');
      setMarkAsHighland(true);
    } else {
      setName('アテネ');
      setCountry('ギリシャ');
      setLatStr('37.98');
      setLngStr('23.73');
      setElevStr('107');
      setTemps(['10.2', '10.8', '12.6', '16.1', '20.9', '25.6', '28.5', '28.4', '24.4', '19.6', '15.2', '11.6']);
      setPrecips(['48', '41', '41', '26', '16', '6', '5', '6', '14', '46', '58', '65']);
      setTagsText('地中海性気候, 夏乾燥');
      setMemo('7〜8月はほとんど降らず、冬に雨が集中する典型的なCsa。');
      setMarkAsHighland(false);
    }
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !country.trim()) {
      setErrorMsg('都市名と国名を入力してください。');
      return;
    }
    if (!parsedInput) {
      setErrorMsg('緯度・経度・標高・12ヶ月の気温/降水量を正しい数値で入力してください。');
      return;
    }

    const { illustrationType, motifs } = mapKoppenToIllustration(effectiveCode);
    const parsedTags = tagsText
      .split(/[,、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const newCity: CityData = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      country: country.trim(),
      lat: parsedInput.lat,
      lng: parsedInput.lng,
      elevation: Math.round(parsedInput.elevation),
      koppen: effectiveCode,
      group: effectiveGroup,
      hemisphere: parsedInput.lat >= 0 ? 'N' : 'S',
      temp: parsedInput.tempNums,
      precip: parsedInput.precipNums,
      tags: parsedTags.length > 0 ? parsedTags : ['My都市', effectiveCode],
      illustrationType,
      motifs,
      funFact:
        memo.trim() ||
        `ユーザーが追加した学習都市です。最暖月 ${parsedInput.evalResult.tMax}℃・最寒月 ${parsedInput.evalResult.tMin}℃・年降水量 ${parsedInput.evalResult.pAnnual}mm から ${effectiveCode} と判定されました。`,
      isCustom: true,
    };

    onAddCity(newCity);
    onClose();
  };

  const groupMeta = CLIMATE_GROUP_META[effectiveGroup];

  return (
    <div
      className="fixed inset-0 z-[1400] flex items-end justify-center bg-stone-900/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-city-modal-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-xl border border-stone-200 bg-white shadow-panel sm:rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
          <div>
            <h2 id="add-city-modal-title" className="text-base font-bold text-stone-900">
              My都市を追加（気候データ登録）
            </h2>
            <p className="text-xs text-stone-500">
              模試や過去問のデータを入力すると自動でケッペン区分を判定します
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="flex h-11 w-11 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 bg-[#F8F7F4] p-2.5">
            <span className="text-xs font-semibold text-stone-600">サンプル読込:</span>
            <button
              type="button"
              onClick={() => handleLoadSample('osaka')}
              className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              大阪 (Cfa)
            </button>
            <button
              type="button"
              onClick={() => handleLoadSample('athens')}
              className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              アテネ (Csa)
            </button>
            <button
              type="button"
              onClick={() => handleLoadSample('nairobi')}
              className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              ナイロビ (H)
            </button>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">都市名 *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: 札幌"
                className="min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">国名 *</span>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="例: 日本"
                className="min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">緯度 (°)</span>
              <input
                type="number"
                step="0.01"
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                className="font-metric min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">経度 (°)</span>
              <input
                type="number"
                step="0.01"
                value={lngStr}
                onChange={(e) => setLngStr(e.target.value)}
                className="font-metric min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">標高 (m)</span>
              <input
                type="number"
                step="1"
                value={elevStr}
                onChange={(e) => setElevStr(e.target.value)}
                className="font-metric min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
          </div>

          {parsedInput && parsedInput.elevation >= 1500 && (
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-900">
              <input
                type="checkbox"
                checked={markAsHighland}
                onChange={(e) => setMarkAsHighland(e.target.checked)}
                className="h-4 w-4 accent-violet-700"
              />
              <Mountain className="h-4 w-4 shrink-0" />
              標高 1500m 以上につき、高山気候 (H) として登録する（数式値: {parsedInput.evalResult.code}）
            </label>
          )}

          {/* Monthly Temp & Precip Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700">月別データ（1月〜12月）</span>
              <span className="text-[11px] text-stone-500">上段: 気温(℃) / 下段: 降水量(mm)</span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {MONTH_NAMES.map((m, idx) => (
                <div key={m} className="rounded-md border border-stone-200 bg-[#F8F7F4] p-1.5">
                  <div className="text-[10px] font-bold text-stone-500">{m}</div>
                  <input
                    type="number"
                    step="0.1"
                    aria-label={`${m}の気温`}
                    value={temps[idx]}
                    onChange={(e) => {
                      const next = [...temps];
                      next[idx] = e.target.value;
                      setTemps(next);
                    }}
                    className="font-metric mt-1 w-full rounded border border-stone-300 bg-white px-1.5 py-1 text-xs text-stone-900 focus:border-stone-800 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="1"
                    min="0"
                    aria-label={`${m}の降水量`}
                    value={precips[idx]}
                    onChange={(e) => {
                      const next = [...precips];
                      next[idx] = e.target.value;
                      setPrecips(next);
                    }}
                    className="font-metric mt-1 w-full rounded border border-stone-300 bg-white px-1.5 py-1 text-xs text-blue-900 focus:border-stone-800 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Real-time Koppen Preview */}
          <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] p-3">
            <div className="text-[11px] font-semibold text-stone-500">自動判定プレビュー（koppen.ts）</div>
            {parsedInput ? (
              <div className="mt-1.5 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="font-metric rounded-md px-2.5 py-0.5 text-xs font-bold text-white"
                    style={{ backgroundColor: groupMeta.color }}
                  >
                    {effectiveCode}
                  </span>
                  <span className="text-sm font-bold text-stone-900">
                    {getKoppenJapaneseName(effectiveCode)}
                  </span>
                  <span className="font-metric text-xs text-stone-600">
                    最暖 {parsedInput.evalResult.tMax}℃ / 最寒 {parsedInput.evalResult.tMin}℃ / 年雨量{' '}
                    {parsedInput.evalResult.pAnnual}mm
                  </span>
                </div>
                <div className="text-[11px] leading-relaxed text-stone-600">
                  {parsedInput.evalResult.steps[parsedInput.evalResult.steps.length - 1]}
                </div>
              </div>
            ) : (
              <div className="mt-1 text-xs text-rose-700">有効な数値を入力すると判定が表示されます。</div>
            )}
          </div>

          {/* Tags & Memo */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">気候因子タグ（カンマ区切り）</span>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">メモ・解説（任意）</span>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="模試で間違えたポイントなど"
                className="min-h-[44px] w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-stone-800 focus:outline-none"
              />
            </label>
          </div>

          {errorMsg && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* Footer Submit */}
          <div className="flex items-center justify-end gap-2 border-t border-stone-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-md border border-stone-300 bg-white px-4 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-stone-900 px-5 text-xs font-semibold text-white transition hover:bg-stone-800"
            >
              <Plus className="h-4 w-4" />
              地図とクイズに追加
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
