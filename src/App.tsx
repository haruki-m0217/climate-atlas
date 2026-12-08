import React, { useMemo, useState } from 'react';
import { Compass, GraduationCap, Map as MapIcon, Plus } from 'lucide-react';
import rawCities from './data/cities.json';
import type { CityData } from './types/climate';
import { AddCityModal } from './components/AddCityModal';
import { ExploreView } from './components/ExploreView';
import { QuizView } from './components/QuizView';
import { useStudyStats } from './hooks/useStudyStats';

const baseCities = rawCities as CityData[];

type AppTab = 'explore' | 'quiz';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('explore');
  const [selectedCityId, setSelectedCityId] = useState<string | null>('singapore');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  const {
    customCities,
    recordAnswer,
    getMastery,
    getWeaknessScore,
    addCustomCity,
    deleteCustomCity,
  } = useStudyStats();

  const allCities = useMemo(() => [...baseCities, ...customCities], [customCities]);

  const handleInspectInAtlas = (cityId: string) => {
    setSelectedCityId(cityId);
    setActiveTab('explore');
  };

  const handleAddCity = (city: CityData) => {
    addCustomCity(city);
    setSelectedCityId(city.id);
    setActiveTab('explore');
  };

  const handleDeleteCustomCity = (cityId: string) => {
    deleteCustomCity(cityId);
    if (selectedCityId === cityId) {
      setSelectedCityId(baseCities[0]?.id ?? null);
    }
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F8F7F4] text-[#1C1917]">
      {/* Top Header */}
      <header className="z-[1000] flex h-14 shrink-0 items-center justify-between border-b border-stone-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 bg-[#F8F7F4] text-teal-800">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-stone-900 sm:text-base">
              Climate Atlas &amp; Quiz
            </div>
            <div className="hidden text-[11px] font-medium text-stone-500 sm:block">
              共通テスト 地理総合・地理探究 気候アトラス
            </div>
          </div>
        </div>

        {/* Desktop & Tablet Mode Switcher */}
        <nav className="hidden items-center gap-1 rounded-md border border-stone-200 bg-[#F8F7F4] p-0.5 sm:flex">
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-4 text-xs font-semibold transition ${
              activeTab === 'explore'
                ? 'bg-white text-stone-900 shadow-subtle'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <MapIcon className="h-4 w-4" />
            Explore 地図
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('quiz')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-4 text-xs font-semibold transition ${
              activeTab === 'quiz'
                ? 'bg-white text-stone-900 shadow-subtle'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            Quiz クイズ
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">都市を追加</span>
            <span className="sm:hidden">追加</span>
          </button>
          <span className="font-metric rounded-md border border-stone-200 bg-[#F8F7F4] px-2.5 py-1 text-[11px] font-semibold text-stone-700">
            {allCities.length}都市
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative min-h-0 flex-1">
        {activeTab === 'explore' ? (
          <ExploreView
            cities={allCities}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
            getMastery={getMastery}
            onOpenAddCity={() => setIsAddModalOpen(true)}
            onDeleteCustomCity={handleDeleteCustomCity}
          />
        ) : (
          <QuizView
            cities={allCities}
            getMastery={getMastery}
            getWeaknessScore={getWeaknessScore}
            onRecordAnswer={recordAnswer}
            onInspectInAtlas={handleInspectInAtlas}
            isModalOpen={isAddModalOpen}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="pb-safe z-[1200] flex shrink-0 items-center justify-around border-t border-stone-200 bg-white pt-1 sm:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('explore')}
          className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            activeTab === 'explore' ? 'text-teal-800' : 'text-stone-500'
          }`}
        >
          <MapIcon className="h-4 w-4" />
          Explore 地図
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('quiz')}
          className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            activeTab === 'quiz' ? 'text-teal-800' : 'text-stone-500'
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          Quiz クイズ
        </button>
      </nav>

      {/* Add Custom City Modal */}
      <AddCityModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddCity={handleAddCity}
      />
    </div>
  );
};

export default App;
