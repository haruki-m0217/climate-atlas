import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  Keyboard,
  Layers,
  MapPin,
  RotateCcw,
  ScanEye,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { CityData, MasteryStatus } from '../types/climate';
import { CLIMATE_GROUP_META, getKoppenJapaneseName } from '../utils/climateMeta';
import { evaluateKoppen } from '../utils/koppen';
import { ClimateChart, computeSharedScale, type ChartMode } from './ClimateChart';
import { ClimateIllustration } from './ClimateIllustration';
import { MasteryBadge } from './MasteryBadge';
import { MatchingQuizView } from './MatchingQuizView';
import { MiniMap } from './MiniMap';

export type QuizMode = 'city' | 'koppen' | 'southern' | 'weakness' | 'matching';

interface QuizQuestion {
  target: CityData;
  options: string[];
  correctValue: string;
}

interface AnswerRecord {
  target: CityData;
  selectedValue: string;
  correctValue: string;
  isCorrect: boolean;
}

interface QuizViewProps {
  cities: CityData[];
  getMastery: (cityId: string) => MasteryStatus;
  getWeaknessScore: (cityId: string) => number;
  onRecordAnswer: (cityId: string, isCorrect: boolean) => void;
  onInspectInAtlas: (cityId: string) => void;
  isModalOpen?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(
  cities: CityData[],
  mode: Exclude<QuizMode, 'matching'>,
  count: number,
  getWeaknessScore: (id: string) => number,
): QuizQuestion[] {
  let pool: CityData[] = [];

  if (mode === 'weakness') {
    // Sort descending by weakness score with slight tie-breaking shuffle
    pool = [...shuffle(cities)].sort((a, b) => getWeaknessScore(b.id) - getWeaknessScore(a.id));
  } else if (mode === 'southern') {
    const southCities = cities.filter((c) => c.hemisphere === 'S');
    const northTraps = shuffle(
      cities.filter(
        (c) => c.hemisphere === 'N' && ['rome', 'tokyo', 'cairo', 'london', 'newyork'].includes(c.id),
      ),
    );
    pool = shuffle([...southCities, ...northTraps.slice(0, Math.max(0, count - southCities.length))]);
    if (pool.length < count) {
      const rest = shuffle(cities.filter((c) => !pool.some((p) => p.id === c.id)));
      pool = [...pool, ...rest];
    }
  } else {
    pool = shuffle(cities);
  }

  const selectedTargets = pool.slice(0, Math.min(count, pool.length));

  return selectedTargets.map((target) => {
    if (mode === 'koppen') {
      const uniqueCodes = Array.from(new Set(cities.map((c) => c.koppen)));
      const distractors = shuffle(uniqueCodes.filter((code) => code !== target.koppen)).sort(
        (a, b) => (a[0] === target.koppen[0] ? 0 : 1) - (b[0] === target.koppen[0] ? 0 : 1),
      );
      const options = shuffle([target.koppen, ...distractors.slice(0, 3)]);
      return {
        target,
        options,
        correctValue: target.koppen,
      };
    }

    const others = shuffle(cities.filter((c) => c.id !== target.id)).sort((a, b) => {
      if (mode === 'southern') {
        const aScore = (a.koppen[0] === target.koppen[0] ? 0 : 1) + (a.hemisphere === target.hemisphere ? 0 : 0.2);
        const bScore = (b.koppen[0] === target.koppen[0] ? 0 : 1) + (b.hemisphere === target.hemisphere ? 0 : 0.2);
        return aScore - bScore;
      }
      return (a.group === target.group ? 0 : 1) - (b.group === target.group ? 0 : 1);
    });

    const optionIds = shuffle([target.id, ...others.slice(0, 3).map((c) => c.id)]);
    return {
      target,
      options: optionIds,
      correctValue: target.id,
    };
  });
}

const MODE_CARDS: {
  id: QuizMode;
  title: string;
  subtitle: string;
  badge: string;
  accentBorder: string;
}[] = [
  {
    id: 'matching',
    title: '4地点マッチング（本番形式）',
    subtitle: '地図の A〜D と4つのグラフ ①〜④ を結んで一括採点。消去法の比較ポイントを解説。',
    badge: '共通テスト本番',
    accentBorder: 'border-l-4 border-l-teal-700',
  },
  {
    id: 'city',
    title: '都市名当てクイズ',
    subtitle: '雨温図・ハイサーグラフの形状から、世界の代表都市を4択で特定する基本演習。',
    badge: '基本トレーニング',
    accentBorder: 'border-l-4 border-l-stone-800',
  },
  {
    id: 'koppen',
    title: 'ケッペン気候区分当て',
    subtitle: '最寒月18℃・-3℃、乾燥限界、夏冬降水比を見抜いてケッペン記号を判定。',
    badge: '判定ロジック強化',
    accentBorder: 'border-l-4 border-l-lime-700',
  },
  {
    id: 'southern',
    title: '南半球トラップ特化',
    subtitle: '7月が冬で気温カーブが下に凸になる南半球都市と北半球の紛らわしい都市を集中出題。',
    badge: 'ひっかけ対策',
    accentBorder: 'border-l-4 border-l-amber-700',
  },
  {
    id: 'weakness',
    title: '苦手克服モード',
    subtitle: '誤答回数や直近の間違いをもとに、正答率の低い都市・未習得都市を優先出題。',
    badge: '弱点優先SRS',
    accentBorder: 'border-l-4 border-l-rose-700',
  },
];

export const QuizView: React.FC<QuizViewProps> = ({
  cities,
  getMastery,
  getWeaknessScore,
  onRecordAnswer,
  onInspectInAtlas,
  isModalOpen = false,
}) => {
  const [phase, setPhase] = useState<'setup' | 'playing' | 'finished'>('setup');
  const [mode, setMode] = useState<QuizMode>('city');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [chartType, setChartType] = useState<ChartMode>('climograph');
  const [showThresholdsHint, setShowThresholdsHint] = useState<boolean>(false);
  const [showSilhouetteGuide, setShowSilhouetteGuide] = useState<boolean>(true);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [phase, currentIdx]);

  const cityMap = useMemo(() => {
    const map = new Map<string, CityData>();
    for (const c of cities) map.set(c.id, c);
    return map;
  }, [cities]);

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

  const startQuiz = useCallback(
    (selectedMode: QuizMode = mode) => {
      setMode(selectedMode);
      if (selectedMode === 'matching') {
        setPhase('playing');
        return;
      }
      const actualCount =
        selectedMode === 'southern' ? Math.min(questionCount, 10) : Math.min(questionCount, cities.length);
      const qs = buildQuestions(cities, selectedMode, actualCount, getWeaknessScore);
      setQuestions(qs);
      setCurrentIdx(0);
      setSelectedAnswer(null);
      setRecords([]);
      setStreak(0);
      setBestStreak(0);
      setPhase('playing');
    },
    [cities, getWeaknessScore, mode, questionCount],
  );

  const currentQuestion = questions[currentIdx];

  const handleSelectOption = useCallback(
    (value: string) => {
      if (!currentQuestion || selectedAnswer !== null) return;
      setSelectedAnswer(value);
      const isCorrect = value === currentQuestion.correctValue;
      onRecordAnswer(currentQuestion.target.id, isCorrect);
      const nextStreak = isCorrect ? streak + 1 : 0;
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setRecords((prev) => [
        ...prev,
        {
          target: currentQuestion.target,
          selectedValue: value,
          correctValue: currentQuestion.correctValue,
          isCorrect,
        },
      ]);
    },
    [currentQuestion, onRecordAnswer, selectedAnswer, streak],
  );

  const handleNextQuestion = useCallback(() => {
    if (currentIdx + 1 >= questions.length) {
      setPhase('finished');
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedAnswer(null);
    }
  }, [currentIdx, questions.length]);

  // PC Keyboard Shortcuts: 1-4 to pick option, Enter to advance
  useEffect(() => {
    if (phase === 'setup' || mode === 'matching' || isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }

      if (phase === 'playing' && currentQuestion) {
        if (selectedAnswer === null && ['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const opt = currentQuestion.options[idx];
          if (opt) {
            e.preventDefault();
            handleSelectOption(opt);
          }
        } else if (selectedAnswer !== null && e.key === 'Enter') {
          e.preventDefault();
          handleNextQuestion();
        }
      } else if (phase === 'finished' && e.key === 'Enter') {
        e.preventDefault();
        startQuiz(mode);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    phase,
    mode,
    isModalOpen,
    currentQuestion,
    selectedAnswer,
    handleSelectOption,
    handleNextQuestion,
    startQuiz,
  ]);

  const comparisonCity = useMemo(() => {
    if (!currentQuestion || selectedAnswer === null) return null;
    if (selectedAnswer === currentQuestion.correctValue) return null;
    if (mode === 'koppen') {
      return cities.find((c) => c.koppen === selectedAnswer) ?? null;
    }
    return cityMap.get(selectedAnswer) ?? null;
  }, [currentQuestion, selectedAnswer, mode, cities, cityMap]);

  const sharedCompareScale = useMemo(() => {
    if (!currentQuestion || !comparisonCity) return null;
    return computeSharedScale([currentQuestion.target, comparisonCity]);
  }, [currentQuestion, comparisonCity]);

  const targetEval = useMemo(
    () => (currentQuestion ? evaluateKoppen(currentQuestion.target) : null),
    [currentQuestion],
  );
  const compareEval = useMemo(
    () => (comparisonCity ? evaluateKoppen(comparisonCity) : null),
    [comparisonCity],
  );

  // MATCHING MODE
  if (phase === 'playing' && mode === 'matching') {
    return (
      <MatchingQuizView
        cities={cities}
        onRecordAnswer={onRecordAnswer}
        onInspectInAtlas={onInspectInAtlas}
        onExit={() => setPhase('setup')}
      />
    );
  }

  // SETUP SCREEN
  if (phase === 'setup') {
    return (
      <div
        ref={scrollContainerRef}
        className="custom-scrollbar h-full overflow-y-auto bg-[#F8F7F4] px-4 pb-24 pt-5 sm:px-6 lg:pb-10"
      >
        <div className="mx-auto max-w-5xl space-y-5">
          {/* Clean Header + SRS Progress Summary */}
          <div className="rounded-lg border border-stone-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  共通テスト 地理総合・地理探究 実践演習
                </div>
                <h1 className="mt-1 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
                  雨温図・ハイサーグラフ 演習モード
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 sm:text-sm">
                  収録 {cities.length} 都市の気候グラフを読み解き、位置と判定ロジックを定着させます。
                </p>
              </div>

              {/* SRS Status Pills */}
              <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-[#F8F7F4] px-3 py-2">
                <div className="text-center px-2">
                  <div className="text-[10px] font-semibold text-teal-800">習得済み</div>
                  <div className="font-metric text-sm font-bold text-teal-900">
                    {masterySummary.mastered}
                  </div>
                </div>
                <div className="h-6 w-px bg-stone-200" />
                <div className="text-center px-2">
                  <div className="text-[10px] font-semibold text-amber-800">要復習</div>
                  <div className="font-metric text-sm font-bold text-amber-900">
                    {masterySummary.review}
                  </div>
                </div>
                <div className="h-6 w-px bg-stone-200" />
                <div className="text-center px-2">
                  <div className="text-[10px] font-semibold text-stone-500">未挑戦</div>
                  <div className="font-metric text-sm font-bold text-stone-800">
                    {masterySummary.unattempted}
                  </div>
                </div>
              </div>
            </div>

            {/* Settings Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-md border border-stone-200 bg-[#F8F7F4] p-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-600">問題数</span>
                <div className="inline-flex rounded-md border border-stone-200 bg-white p-0.5">
                  {[5, 10, cities.length].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      className={`font-metric min-h-[36px] rounded px-3 text-xs font-bold transition ${
                        questionCount === num
                          ? 'bg-stone-900 text-white'
                          : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      {num === cities.length ? `全${cities.length}問` : `${num}問`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-600">初期グラフ</span>
                <div className="inline-flex rounded-md border border-stone-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setChartType('climograph')}
                    className={`min-h-[36px] rounded px-3 text-xs font-semibold transition ${
                      chartType === 'climograph'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    雨温図
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('hythergraph')}
                    className={`min-h-[36px] rounded px-3 text-xs font-semibold transition ${
                      chartType === 'hythergraph'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    ハイサーグラフ
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 5 Mode Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MODE_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => startQuiz(card.id)}
                className={`group flex min-h-[156px] flex-col justify-between rounded-lg border border-stone-200 bg-white p-4 text-left transition hover:border-stone-400 ${card.accentBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-stone-200 bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                      {card.badge}
                    </span>
                    <ArrowRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-stone-900" />
                  </div>
                  <h2 className="mt-2.5 text-base font-bold text-stone-900">{card.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">{card.subtitle}</p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-xs font-semibold text-teal-800">
                  <span>
                    {card.id === 'weakness' && masterySummary.review > 0
                      ? `要復習 ${masterySummary.review}都市を優先`
                      : '演習を開始'}
                  </span>
                  <span>スタート</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // FINISHED SUMMARY SCREEN
  if (phase === 'finished') {
    const correctCount = records.filter((r) => r.isCorrect).length;
    const accuracy = records.length > 0 ? Math.round((correctCount / records.length) * 100) : 0;

    return (
      <div
        ref={scrollContainerRef}
        className="custom-scrollbar h-full overflow-y-auto bg-[#F8F7F4] px-4 pb-24 pt-5 sm:px-6 lg:pb-10"
      >
        <div className="mx-auto max-w-3xl space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="rounded-lg border border-stone-200 bg-white p-6 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-800">
              <Trophy className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-xl font-bold text-stone-900">演習完了</h2>
            <p className="mt-1 text-xs font-medium text-stone-500">
              {MODE_CARDS.find((m) => m.id === mode)?.title}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-md border border-stone-200 bg-[#F8F7F4] p-3">
                <div className="text-[11px] font-medium text-stone-500">スコア</div>
                <div className="font-metric mt-1 text-xl font-bold text-stone-900">
                  {correctCount} / {records.length}
                </div>
              </div>
              <div className="rounded-md border border-stone-200 bg-[#F8F7F4] p-3">
                <div className="text-[11px] font-medium text-stone-500">正答率</div>
                <div className="font-metric mt-1 text-xl font-bold text-teal-800">{accuracy}%</div>
              </div>
              <div className="rounded-md border border-stone-200 bg-[#F8F7F4] p-3">
                <div className="text-[11px] font-medium text-stone-500">最大連続正解</div>
                <div className="font-metric mt-1 text-xl font-bold text-amber-800">{bestStreak}</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => startQuiz(mode)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-stone-900 px-5 text-xs font-bold text-white transition hover:bg-stone-800"
              >
                <RotateCcw className="h-4 w-4" />
                もう一度挑戦
                <span className="font-metric hidden text-[10px] text-stone-300 lg:inline">(Enter)</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-stone-300 bg-white px-5 text-xs font-bold text-stone-700 transition hover:bg-stone-50"
              >
                モード選択へ
              </button>
            </div>
          </motion.div>

          {/* Review List */}
          <div className="rounded-lg border border-stone-200 bg-white p-5">
            <h3 className="text-sm font-bold text-stone-900">解答のふりかえり</h3>
            <div className="mt-3 divide-y divide-stone-100">
              {records.map((rec, i) => {
                const meta = CLIMATE_GROUP_META[rec.target.group];
                return (
                  <div key={`${rec.target.id}-${i}`} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {rec.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-700" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-700" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-stone-900">
                            {rec.target.name}
                          </span>
                          <span
                            className="font-metric rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: meta.color }}
                          >
                            {rec.target.koppen}
                          </span>
                          <MasteryBadge status={getMastery(rec.target.id)} compact />
                        </div>
                        <div className="text-xs text-stone-500">
                          {rec.target.country} · {getKoppenJapaneseName(rec.target.koppen)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectInAtlas(rec.target.id)}
                      className="min-h-[40px] shrink-0 rounded-md border border-stone-200 px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                    >
                      地図で見る
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // PLAYING SCREEN (4-Choice)
  if (!currentQuestion) return null;
  const isAnswered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === currentQuestion.correctValue;
  const targetMeta = CLIMATE_GROUP_META[currentQuestion.target.group];
  const score = records.filter((r) => r.isCorrect).length;

  return (
    <div
      ref={scrollContainerRef}
      className="custom-scrollbar h-full overflow-y-auto bg-[#F8F7F4] px-3 pb-24 pt-4 sm:px-6 lg:pb-10"
    >
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Progress & Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="min-h-[36px] rounded-md border border-stone-200 bg-[#F8F7F4] px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              中断
            </button>
            <span className="font-metric text-xs font-bold text-stone-900">
              Q{currentIdx + 1} / {questions.length}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="hidden items-center gap-1 text-[11px] font-medium text-stone-500 lg:inline-flex">
              <Keyboard className="h-3.5 w-3.5" />
              <span className="font-metric">1-4</span> で解答 / <span className="font-metric">Enter</span> で次へ
            </span>
            <span className="font-metric inline-flex items-center gap-1 text-amber-800">
              <Flame className="h-4 w-4" />
              連続 {streak}
            </span>
            <span className="font-metric inline-flex items-center gap-1 text-teal-800">
              <Award className="h-4 w-4" />
              正解 {score}
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-stone-900 transition-all duration-200 ease-out"
              style={{ width: `${((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* 2-Pane on Tablet Landscape & PC: Left Chart, Right 4 Choices */}
        <div className="tablet-split-row flex flex-col gap-4 lg:flex-row lg:items-start">
          {/* Mystery Chart Card */}
          <div className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  {mode === 'koppen'
                    ? 'この気候グラフのケッペン気候区分は？'
                    : mode === 'southern'
                      ? '南半球トラップに注意：この都市は？'
                      : mode === 'weakness'
                        ? '苦手克服：この都市は？'
                        : 'この雨温図・ハイサーグラフの都市は？'}
                </span>
                {!isAnswered && (
                  <div className="mt-0.5 text-xs text-stone-500">
                    気温のピーク月・最寒月気温・降水パターンに注目
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-md border border-stone-200 bg-[#F8F7F4] p-0.5">
                  <button
                    type="button"
                    onClick={() => setChartType('climograph')}
                    className={`min-h-[36px] rounded px-2.5 text-xs font-semibold transition ${
                      chartType === 'climograph' ? 'bg-white text-stone-900 shadow-subtle' : 'text-stone-600'
                    }`}
                  >
                    雨温図
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('hythergraph')}
                    className={`min-h-[36px] rounded px-2.5 text-xs font-semibold transition ${
                      chartType === 'hythergraph' ? 'bg-white text-stone-900 shadow-subtle' : 'text-stone-600'
                    }`}
                  >
                    ハイサー
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowThresholdsHint((v) => !v)}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-md border px-2.5 text-xs font-semibold transition ${
                    showThresholdsHint || isAnswered
                      ? 'border-teal-300 bg-teal-50 text-teal-900'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  基準線
                </button>

                {isAnswered && chartType === 'hythergraph' && (
                  <button
                    type="button"
                    onClick={() => setShowSilhouetteGuide((v) => !v)}
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-md border px-2.5 text-xs font-semibold transition ${
                      showSilhouetteGuide
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <ScanEye className="h-3.5 w-3.5" />
                    シルエット
                  </button>
                )}
              </div>
            </div>

            <ClimateChart
              city={currentQuestion.target}
              chartType={chartType}
              showThresholds={isAnswered || showThresholdsHint}
              showSilhouetteGuide={isAnswered && showSilhouetteGuide}
            />
          </div>

          {/* 4 Choices Column */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-[340px] lg:shrink-0 lg:grid-cols-1">
            {currentQuestion.options.map((opt, idx) => {
              const isChoiceCorrect = opt === currentQuestion.correctValue;
              const isChoiceSelected = opt === selectedAnswer;

              let cardStyle =
                'border-stone-200 bg-white text-stone-900 hover:border-stone-400 hover:bg-[#F8F7F4]';
              if (isAnswered) {
                if (isChoiceCorrect) {
                  cardStyle = 'border-teal-600 bg-teal-50 text-teal-950';
                } else if (isChoiceSelected) {
                  cardStyle = 'border-rose-500 bg-rose-50 text-rose-950';
                } else {
                  cardStyle = 'border-stone-200 bg-stone-50 text-stone-400 opacity-75';
                }
              }

              const optionCity = mode === 'koppen' ? null : cityMap.get(opt);

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt)}
                  className={`flex min-h-[56px] items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition ${cardStyle}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-metric flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-stone-200 bg-[#F8F7F4] text-xs font-bold text-stone-700">
                      <span className="lg:hidden">{String.fromCharCode(65 + idx)}</span>
                      <span className="hidden lg:inline">{idx + 1}</span>
                    </span>

                    {mode === 'koppen' ? (
                      <div>
                        <div className="font-metric text-sm font-bold">{opt}</div>
                        <div className="text-xs text-stone-500">{getKoppenJapaneseName(opt)}</div>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{optionCity?.name ?? opt}</div>
                        <div className="truncate text-xs text-stone-500">{optionCity?.country}</div>
                      </div>
                    )}
                  </div>

                  {isAnswered && isChoiceCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-700" />
                  )}
                  {isAnswered && isChoiceSelected && !isChoiceCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Post-Answer Interactive Explanation */}
        {isAnswered && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 sm:p-5"
          >
            {/* Result Banner */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-md border p-3.5 ${
                isCorrect
                  ? 'border-teal-200 bg-teal-50 text-teal-950'
                  : 'border-rose-200 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {isCorrect ? (
                  <CheckCircle2 className="h-6 w-6 text-teal-700" />
                ) : (
                  <XCircle className="h-6 w-6 text-rose-700" />
                )}
                <div>
                  <div className="text-sm font-bold">
                    {isCorrect ? '正解' : '不正解'} — {currentQuestion.target.name}（
                    {currentQuestion.target.country}）
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span
                      className="font-metric rounded px-2 py-0.5 font-bold text-white"
                      style={{ backgroundColor: targetMeta.color }}
                    >
                      {currentQuestion.target.koppen}
                    </span>
                    <span className="font-medium">
                      {getKoppenJapaneseName(currentQuestion.target.koppen)}
                    </span>
                    <MasteryBadge status={getMastery(currentQuestion.target.id)} compact />
                    {currentQuestion.target.hemisphere === 'S' && (
                      <span className="rounded border border-stone-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-rose-800">
                        南半球
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-stone-900 px-4 text-xs font-bold text-white transition hover:bg-stone-800"
              >
                {currentIdx + 1 >= questions.length ? '結果を見る' : '次の問題へ'}
                <span className="font-metric hidden text-[10px] text-stone-300 lg:inline">(Enter)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* MiniMap + Illustration */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1 text-xs font-bold text-stone-600">
                  <MapPin className="h-3.5 w-3.5 text-stone-400" />
                  正解都市の位置（ミニマップ）
                </div>
                <MiniMap city={currentQuestion.target} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1 text-xs font-bold text-stone-600">
                  <Compass className="h-3.5 w-3.5 text-stone-400" />
                  気候帯の植生・動物・住居モチーフ
                </div>
                <ClimateIllustration
                  type={currentQuestion.target.illustrationType}
                  motifs={currentQuestion.target.motifs}
                  compact
                />
              </div>
            </div>

            {/* Mechanism & Koppen Steps */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-md border border-stone-200 bg-[#F8F7F4] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                  <BookOpen className="h-4 w-4 text-amber-700" />
                  気候の「なぜ？」
                </div>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  {currentQuestion.target.funFact}
                </p>
              </div>

              {targetEval && (
                <div className="rounded-md border border-stone-200 bg-[#F8F7F4] p-3.5">
                  <div className="text-xs font-bold text-stone-900">
                    なぜ <span className="font-metric">{currentQuestion.target.koppen}</span> になるか（算出:{' '}
                    <span className="font-metric">{targetEval.code}</span>）
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-stone-600">
                    {targetEval.steps.slice(0, 3).map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Side-by-side / Stacked Comparison on Wrong Answer */}
            {!isCorrect && comparisonCity && sharedCompareScale && targetEval && compareEval && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/30 p-4">
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-rose-950">
                    誤答比較：選んだパターン vs 正解（共通スケール）
                  </h3>
                  <p className="text-xs text-rose-900/80">
                    縦軸の目盛りを揃えて比較すると、気温カーブの向きや降水量差が明確になります。
                  </p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-md border border-teal-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-teal-900">
                        正解：{currentQuestion.target.name}（
                        <span className="font-metric">{currentQuestion.target.koppen}</span>）
                      </span>
                      <span className="font-metric text-[11px] font-semibold text-stone-500">
                        最寒 {targetEval.tMin.toFixed(1)}℃ / {Math.round(targetEval.pAnnual)}mm
                      </span>
                    </div>
                    <ClimateChart
                      city={currentQuestion.target}
                      chartType="climograph"
                      showThresholds
                      compact
                      tempBounds={sharedCompareScale.tempBounds}
                      precipMax={sharedCompareScale.precipMax}
                    />
                  </div>

                  <div className="rounded-md border border-rose-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-rose-900">
                        {mode === 'koppen'
                          ? `選んだ区分 ${selectedAnswer} の代表：${comparisonCity.name}`
                          : `選んだ都市：${comparisonCity.name}（${comparisonCity.koppen}）`}
                      </span>
                      <span className="font-metric text-[11px] font-semibold text-stone-500">
                        最寒 {compareEval.tMin.toFixed(1)}℃ / {Math.round(compareEval.pAnnual)}mm
                      </span>
                    </div>
                    <ClimateChart
                      city={comparisonCity}
                      chartType="climograph"
                      showThresholds
                      compact
                      tempBounds={sharedCompareScale.tempBounds}
                      precipMax={sharedCompareScale.precipMax}
                    />
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};
