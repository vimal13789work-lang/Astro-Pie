import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Play,
  Square,
  Sun,
  Wind,
} from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import { DailyRitualItem, RitualPeriod, buildDailyRitualsPlan } from '../lib/dailyRituals';

interface DailyRitualsSectionProps {
  panchang: PanchangData;
  isToday: boolean;
  liveMinute: number;
  onInspectOnDial: (minute: number) => void;
}

type PeriodFilter = 'all' | RitualPeriod;

const PERIOD_TABS: { id: PeriodFilter; labelHi: string }[] = [
  { id: 'all', labelHi: 'संपूर्ण दिनचर्या' },
  { id: 'morning', labelHi: 'प्रातः एवं सूर्योदय' },
  { id: 'midday', labelHi: 'मध्याह्न' },
  { id: 'evening', labelHi: 'संध्याकाल' },
];

const STORAGE_PREFIX = 'surya_daily_rituals_done_v1:';

function getDateStorageKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${STORAGE_PREFIX}${y}-${m}-${d}`;
}

function loadCompletedIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveCompletedIds(key: string, ids: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

type BreathPhase = 'inhale' | 'hold' | 'exhale';

export const DailyRitualsSection: React.FC<DailyRitualsSectionProps> = ({
  panchang,
  isToday,
  liveMinute,
  onInspectOnDial,
}) => {
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>('brahma-dhyana');

  const storageKey = getDateStorageKey(panchang.date);
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedIds(storageKey));

  // Interactive Guided Breathing Timer state
  const [breathRunning, setBreathRunning] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inhale');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(4);
  const [completedRounds, setCompletedRounds] = useState<number>(0);

  const plan = useMemo(() => buildDailyRitualsPlan(panchang), [panchang]);
  const { guide, rituals } = plan;
  const { breathPattern } = guide;

  // Sync checklist state when date changes
  useEffect(() => {
    setCompletedIds(loadCompletedIds(storageKey));
    setBreathRunning(false);
    setBreathPhase('inhale');
    setPhaseSecondsLeft(breathPattern.inhaleSec);
    setCompletedRounds(0);
  }, [storageKey, breathPattern.inhaleSec]);

  // Run guided breathing cadence timer
  useEffect(() => {
    if (!breathRunning) return;

    const timer = window.setInterval(() => {
      setPhaseSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (breathPhase === 'inhale') {
          if (breathPattern.holdSec > 0) {
            setBreathPhase('hold');
            return breathPattern.holdSec;
          }
          setBreathPhase('exhale');
          return breathPattern.exhaleSec;
        }
        if (breathPhase === 'hold') {
          setBreathPhase('exhale');
          return breathPattern.exhaleSec;
        }
        setBreathPhase('inhale');
        setCompletedRounds((r) => r + 1);
        return breathPattern.inhaleSec;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [breathRunning, breathPhase, breathPattern.inhaleSec, breathPattern.holdSec, breathPattern.exhaleSec]);

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveCompletedIds(storageKey, next);
      return next;
    });
  };

  const handleToggleBreathTimer = () => {
    if (breathRunning) {
      setBreathRunning(false);
      return;
    }
    setBreathPhase('inhale');
    setPhaseSecondsLeft(breathPattern.inhaleSec);
    setBreathRunning(true);
  };

  const filteredRituals =
    periodFilter === 'all' ? rituals : rituals.filter((item) => item.period === periodFilter);

  const doneCount = rituals.filter((r) => completedIds.includes(r.id)).length;
  const completionPct = Math.round((doneCount / rituals.length) * 100);

  const getRitualTimeStatus = (item: DailyRitualItem): 'active' | 'upcoming' | 'past' | null => {
    if (!isToday) return null;
    if (liveMinute >= item.startMinutes && liveMinute <= item.endMinutes) return 'active';
    if (liveMinute < item.startMinutes) return 'upcoming';
    return 'past';
  };

  const breathPhaseLabelHi =
    breathPhase === 'inhale'
      ? 'पूरक — धीरे-धीरे श्वास भीतर लें'
      : breathPhase === 'hold'
      ? 'कुंभक — सहज स्थिर ठहरें'
      : 'रेचक — धीरे-धीरे श्वास बाहर छोड़ें';

  return (
    <section
      id="dainik-sadhana"
      aria-labelledby="dainik-sadhana-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            07. तिथि एवं नक्षत्र आधारित दैनिक वैदिक दिनचर्या
          </p>
          <h2
            id="dainik-sadhana-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            दैनिक नित्यकर्म एवं साधना दर्शिका
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#645B50]">
          <span>
            तिथि: <strong className="text-[#1C1814] font-medium">{panchang.limbs[0].nameHi}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            नक्षत्र: <strong className="text-[#1C1814] font-medium">{panchang.limbs[2].nameHi}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#1B6B46] font-semibold">
            {doneCount}/{rituals.length} पूर्ण
          </span>
        </div>
      </div>

      {/* Main 12-Column Layout: Left 8 Ritual Timeline + Right 4 Spiritual Guide & Breath Pacer */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Filterable Daily Rituals Schedule */}
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
          {/* Period Filter & Progress Header */}
          <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="साधना का समय चुनें"
              className="flex flex-wrap items-center gap-1"
            >
              {PERIOD_TABS.map((tab) => {
                const isSelected = periodFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setPeriodFilter(tab.id)}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      isSelected
                        ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                        : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                    }`}
                  >
                    {tab.labelHi}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 min-w-[140px]">
              <div className="flex-1 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B6B46] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[#645B50] shrink-0">
                {completionPct}%
              </span>
            </div>
          </div>

          {/* Ritual Rows */}
          <div className="divide-y divide-[#E4DDD1]">
            {filteredRituals.map((ritual) => {
              const isDone = completedIds.includes(ritual.id);
              const isExpanded = expandedId === ritual.id;
              const timeStatus = getRitualTimeStatus(ritual);

              return (
                <article
                  key={ritual.id}
                  className={`p-5 sm:p-6 transition-colors ${
                    timeStatus === 'active'
                      ? 'bg-[#FAF8F4]'
                      : isDone
                      ? 'bg-[#FFFFFF]'
                      : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Completion Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleCompleted(ritual.id)}
                      aria-pressed={isDone}
                      aria-label={isDone ? `${ritual.titleHi} अपूर्ण चिह्नित करें` : `${ritual.titleHi} पूर्ण चिह्नित करें`}
                      className={`mt-0.5 w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-[#1B6B46] border-[#1B6B46] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#C9C0B1] hover:border-[#B83B1D] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {/* Ritual Core Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-semibold text-[#B83B1D]">
                            {ritual.periodLabelHi}
                          </span>
                          <span className="text-[#C9C0B1]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#645B50]">{ritual.basisLabelHi}</span>
                          {timeStatus === 'active' && (
                            <>
                              <span className="text-[#C9C0B1]" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-[#1B6B46]">उत्तम समय चल रहा है</span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#1C1814] font-medium shrink-0">
                          <Clock className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
                          <span>
                            {formatTimeShortHi(ritual.startMinutes)} — {formatTimeShortHi(ritual.endMinutes)}
                          </span>
                        </div>
                      </div>

                      <h3
                        className={`mt-1.5 font-display text-xl leading-snug ${
                          isDone ? 'text-[#645B50] line-through decoration-[#C9C0B1]' : 'text-[#1C1814]'
                        }`}
                      >
                        {ritual.titleHi}
                      </h3>

                      <p className="mt-1.5 text-sm leading-relaxed text-[#645B50] max-w-prose">
                        {ritual.summaryHi}
                      </p>

                      {/* Inline Action Row */}
                      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                        <span className="text-[#645B50]">
                          अवधि: <strong className="text-[#1C1814] font-medium">{ritual.durationHi}</strong>
                        </span>

                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : ritual.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer"
                        >
                          <span>{isExpanded ? 'विधि छिपाएँ' : 'सरल विधि व महत्व देखें'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <a
                          href="#surya-chakra"
                          onClick={() => onInspectOnDial(ritual.startMinutes)}
                          className="inline-flex items-center gap-1 text-[#645B50] hover:text-[#1C1814] underline underline-offset-4 decoration-[#E4DDD1] hover:decoration-[#B83B1D] transition-colors"
                        >
                          <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>सूर्य चक्र पर देखें</span>
                        </a>
                      </div>

                      {/* Expandable Step-by-Step Guide */}
                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-[#E4DDD1] space-y-3.5">
                          <div>
                            <p className="text-xs font-semibold text-[#1C1814]">
                              सरल अभ्यास क्रम
                            </p>
                            <ol className="mt-2 space-y-2 text-sm text-[#1C1814] leading-relaxed">
                              {ritual.stepsHi.map((step, idx) => (
                                <li key={idx} className="flex items-start gap-2.5">
                                  <span className="font-mono text-xs font-semibold text-[#B83B1D] mt-0.5 shrink-0">
                                    0{idx + 1}.
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                            <p className="text-xs font-semibold text-[#1B6B46]">
                              आध्यात्मिक महत्व
                            </p>
                            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#463F37]">
                              {ritual.spiritualSignificanceHi}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Right 4 Columns: Short Spiritual Guide & Interactive Breath Pacer */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Archival Spiritual Guide Panel */}
          <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#1C1814]">
                संक्षिप्त आध्यात्मिक मार्गदर्शिका
              </h3>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="font-display text-lg text-[#1C1814] leading-snug">
                  {guide.themeTitleHi}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#645B50]">
                  {guide.alignmentNoteHi}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E4DDD1] space-y-3 text-xs leading-relaxed">
                <div>
                  <p className="font-semibold text-[#1C1814]">तिथि संकेत</p>
                  <p className="mt-0.5 text-[#645B50]">{guide.tithiFocusHi}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#1C1814]">नक्षत्र संकेत</p>
                  <p className="mt-0.5 text-[#645B50]">{guide.nakshatraFocusHi}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#1B6B46]">सात्विक आहार सुझाव</p>
                  <p className="mt-0.5 text-[#645B50]">{guide.sattvicDietHi}</p>
                </div>
              </div>

              <blockquote className="pt-4 border-t border-[#E4DDD1] font-display italic text-base leading-relaxed text-[#1C1814]">
                {guide.mindsetSutraHi}
              </blockquote>
            </div>
          </div>

          {/* Interactive Pranayama / Deep Breathing Pacer */}
          <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wind className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#1C1814]">
                  दैनिक प्राणायाम अभ्यास
                </h3>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#645B50]">
                {breathPattern.inhaleSec}-{breathPattern.holdSec}-{breathPattern.exhaleSec} लय
              </span>
            </div>

            <div className="p-5">
              <p className="text-sm font-semibold text-[#1C1814]">{breathPattern.nameHi}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#645B50]">
                {breathPattern.benefitHi}
              </p>

              {/* Guided Cadence Display */}
              <div className="mt-4 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-center">
                <p className="text-xs font-medium text-[#B83B1D]">
                  {breathRunning ? breathPhaseLabelHi : 'शांत बैठकर श्वास लय प्रारंभ करें'}
                </p>
                <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#1C1814]">
                  {breathRunning ? `${phaseSecondsLeft} से.` : `${breathPattern.inhaleSec} : ${breathPattern.holdSec} : ${breathPattern.exhaleSec}`}
                </p>
                <p className="mt-1 text-[11px] text-[#645B50] font-mono tabular-nums">
                  {breathRunning
                    ? `पूर्ण चक्र: ${completedRounds}`
                    : `पूरक ${breathPattern.inhaleSec}से. · कुंभक ${breathPattern.holdSec}से. · रेचक ${breathPattern.exhaleSec}से.`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleToggleBreathTimer}
                className={`mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  breathRunning
                    ? 'bg-[#1C1814] text-[#FAF8F4] hover:bg-[#332C25]'
                    : 'bg-[#B83B1D] text-[#FAF8F4] hover:bg-[#932D15]'
                }`}
              >
                {breathRunning ? (
                  <>
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>अभ्यास रोकें</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>श्वास अभ्यास शुरू करें</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
