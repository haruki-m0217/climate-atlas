import { useCallback, useEffect, useState } from 'react';
import type { CityData, CityStudyStat, MasteryStatus, StudyStatsMap } from '../types/climate';

const STATS_STORAGE_KEY = 'climate_atlas_study_stats_v1';
const CUSTOM_CITIES_STORAGE_KEY = 'climate_atlas_custom_cities_v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function deriveMasteryStatus(stat: CityStudyStat | undefined): MasteryStatus {
  if (!stat || (stat.correctCount === 0 && stat.wrongCount === 0)) {
    return 'unattempted';
  }
  const total = stat.correctCount + stat.wrongCount;
  const accuracy = total > 0 ? stat.correctCount / total : 0;
  if ((stat.wrongCount === 0 && stat.correctCount >= 1) || (accuracy >= 0.7 && stat.correctCount >= 2)) {
    return 'mastered';
  }
  return 'review';
}

export function useStudyStats() {
  const [stats, setStats] = useState<StudyStatsMap>(() =>
    typeof window !== 'undefined' ? readJsonStorage<StudyStatsMap>(STATS_STORAGE_KEY, {}) : {},
  );
  const [customCities, setCustomCities] = useState<CityData[]>(() =>
    typeof window !== 'undefined' ? readJsonStorage<CityData[]>(CUSTOM_CITIES_STORAGE_KEY, []) : [],
  );

  useEffect(() => {
    writeJsonStorage(STATS_STORAGE_KEY, stats);
  }, [stats]);

  useEffect(() => {
    writeJsonStorage(CUSTOM_CITIES_STORAGE_KEY, customCities);
  }, [customCities]);

  const recordAnswer = useCallback((cityId: string, isCorrect: boolean) => {
    const now = Date.now();
    setStats((prev) => {
      const existing = prev[cityId] ?? {
        correctCount: 0,
        wrongCount: 0,
        lastWrongAt: null,
        lastAnsweredAt: null,
      };
      return {
        ...prev,
        [cityId]: {
          correctCount: existing.correctCount + (isCorrect ? 1 : 0),
          wrongCount: existing.wrongCount + (isCorrect ? 0 : 1),
          lastWrongAt: isCorrect ? existing.lastWrongAt : now,
          lastAnsweredAt: now,
        },
      };
    });
  }, []);

  const getMastery = useCallback(
    (cityId: string): MasteryStatus => deriveMasteryStatus(stats[cityId]),
    [stats],
  );

  const getWeaknessScore = useCallback(
    (cityId: string): number => {
      const stat = stats[cityId];
      if (!stat || (stat.correctCount === 0 && stat.wrongCount === 0)) {
        // Unattempted cities get moderate priority so learners explore new ones before mastered ones
        return 35;
      }
      const total = stat.correctCount + stat.wrongCount;
      const errorRate = total > 0 ? stat.wrongCount / total : 0;
      const recencyBonus = stat.lastWrongAt
        ? Math.max(0, 30 - (Date.now() - stat.lastWrongAt) / (1000 * 60 * 60 * 6))
        : 0;
      const status = deriveMasteryStatus(stat);
      const statusBase = status === 'review' ? 50 : 0;
      return statusBase + errorRate * 50 + Math.min(20, stat.wrongCount * 5) + recencyBonus;
    },
    [stats],
  );

  const addCustomCity = useCallback((city: CityData) => {
    setCustomCities((prev) => [...prev, { ...city, isCustom: true }]);
  }, []);

  const deleteCustomCity = useCallback((cityId: string) => {
    setCustomCities((prev) => prev.filter((c) => c.id !== cityId));
  }, []);

  const clearStudyStats = useCallback(() => {
    setStats({});
  }, []);

  return {
    stats,
    customCities,
    recordAnswer,
    getMastery,
    getWeaknessScore,
    addCustomCity,
    deleteCustomCity,
    clearStudyStats,
  };
}
