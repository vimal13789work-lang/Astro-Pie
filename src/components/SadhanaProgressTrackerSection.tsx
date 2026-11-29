import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  Flame,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { HINDI_MONTHS_GREGORIAN, HINDI_WEEKDAYS, PanchangData } from '../lib/vedicPanchang';

interface SadhanaProgressTrackerSectionProps {
  panchang: PanchangData;
  todayDate: Date;
}

interface SadhanaPractice {
  id: string;
  nameHi: string;
  detailHi: string;
  isCustom?: boolean;
}

interface SadhanaTrackerStorage {
  practices: SadhanaPractice[];
  /** Map of YYYY-MM-DD -> array of completed practice IDs */
  logs: Record<string, string[]>;
}

const STORAGE_SADHANA_TRACKER_KEY = 'surya_panchang_sadhana_tracker_v1';

const DEFAULT_PRACTICES: SadhanaPractice[] = [
  {
    id: 'dhyana',
    nameHi: 'ध्यान साधना',
    detailHi: 'शांत मौन ध्यान या श्वास-सजगता (15 मिनट)',
  },
  {
    id: 'yoga',
    nameHi: 'योग एवं प्राणायाम',
    detailHi: 'सूर्य नमस्कार, आसन या अनुलोम-विलोम',
  },
  {
    id: 'japa',
    nameHi: 'मंत्र जप',
    detailHi: 'गायत्री या इष्ट देव मंत्र का शांत जप',
  },
  {
    id: 'surya-arghya',
    nameHi: 'सूर्य अर्घ्य व प्रातः वंदना',
    detailHi: 'सूर्योदय के समय जल अर्पण एवं नमन',
  },
  {
    id: 'swadhyaya',
    nameHi: 'स्वाध्याय पठन',
    detailHi: 'गीता, उपनिषद या प्रेरणादायी शास्त्र अध्ययन',
  },
  {
    id: 'sandhya-deep',
    nameHi: 'संध्या दीप व कृतज्ञता',
    detailHi: 'सायंकाल दीप प्रज्वलन एवं दिन का शांत चिंतन',
  },
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

function formatDateHi(date: Date): string {
  return `${date.getDate()} ${HINDI_MONTHS_GREGORIAN[date.getMonth()]} ${date.getFullYear()}`;
}

function loadTrackerState(): SadhanaTrackerStorage {
  try {
    const raw = localStorage.getItem(STORAGE_SADHANA_TRACKER_KEY);
    if (!raw) {
      return { practices: DEFAULT_PRACTICES, logs: {} };
    }
    const parsed = JSON.parse(raw) as Partial<SadhanaTrackerStorage>;
    const practices =
      Array.isArray(parsed.practices) && parsed.practices.length > 0
        ? parsed.practices.filter(
            (p): p is SadhanaPractice =>
              p && typeof p.id === 'string' && typeof p.nameHi === 'string'
          )
        : DEFAULT_PRACTICES;
    const logs: Record<string, string[]> = {};
    if (parsed.logs && typeof parsed.logs === 'object') {
      for (const [k, v] of Object.entries(parsed.logs)) {
        if (Array.isArray(v)) {
          logs[k] = v.filter((id): id is string => typeof id === 'string');
        }
      }
    }
    return { practices, logs };
  } catch {
    return { practices: DEFAULT_PRACTICES, logs: {} };
  }
}

function getIntensityLevel(completed: number, total: number): 0 | 1 | 2 | 3 | 4 {
  if (completed <= 0 || total <= 0) return 0;
  const ratio = completed / total;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.55) return 2;
  if (ratio <= 0.85) return 3;
  return 4;
}

const HEATMAP_TILE_STYLES: Record<
  0 | 1 | 2 | 3 | 4,
  { bgClass: string; borderClass: string; textClass: string; labelHi: string }
> = {
  0: {
    bgClass: 'bg-[#FAF8F4]',
    borderClass: 'border-[#E4DDD1]',
    textClass: 'text-[#645B50]',
    labelHi: 'कोई लॉग नहीं',
  },
  1: {
    bgClass: 'bg-[#E5F0E9]',
    borderClass: 'border-[#C3DEC9]',
    textClass: 'text-[#1B6B46]',
    labelHi: 'प्रारंभिक',
  },
  2: {
    bgClass: 'bg-[#B8DEC6]',
    borderClass: 'border-[#8FC4A3]',
    textClass: 'text-[#144D32]',
    labelHi: 'मध्यम',
  },
  3: {
    bgClass: 'bg-[#4E9A70]',
    borderClass: 'border-[#3A7D58]',
    textClass: 'text-[#FFFFFF]',
    labelHi: 'उत्तम',
  },
  4: {
    bgClass: 'bg-[#1B6B46]',
    borderClass: 'border-[#145235]',
    textClass: 'text-[#FFFFFF]',
    labelHi: 'पूर्ण साधना',
  },
};

export const SadhanaProgressTrackerSection: React.FC<
  SadhanaProgressTrackerSectionProps
> = ({ panchang, todayDate }) => {
  const [state, setState] = useState<SadhanaTrackerStorage>(() =>
    loadTrackerState()
  );

  // Anchor the 30-day window on the selected Panchang date (or today)
  const anchorDate = useMemo(
    () =>
      new Date(
        panchang.date.getFullYear(),
        panchang.date.getMonth(),
        panchang.date.getDate()
      ),
    [panchang.date]
  );

  const anchorKey = toDateKey(anchorDate);
  const todayKey = toDateKey(todayDate);

  const [activeLogKey, setActiveLogKey] = useState<string>(anchorKey);
  const [customName, setCustomName] = useState('');
  const [customDetail, setCustomDetail] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Keep activeLogKey aligned when user changes the global Panchang date
  useEffect(() => {
    setActiveLogKey(anchorKey);
  }, [anchorKey]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SADHANA_TRACKER_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const validPracticeIds = useMemo(
    () => new Set(state.practices.map((p) => p.id)),
    [state.practices]
  );

  const getCompletedForKey = (dateKey: string): string[] => {
    const raw = state.logs[dateKey] ?? [];
    return raw.filter((id) => validPracticeIds.has(id));
  };

  // Build exact trailing 30-day timeline ending on anchorDate
  const last30Days = useMemo(() => {
    const days: {
      date: Date;
      dateKey: string;
      dayNum: number;
      monthShortHi: string;
      weekdayHi: string;
      completedIds: string[];
      completedCount: number;
      totalCount: number;
      level: 0 | 1 | 2 | 3 | 4;
      isToday: boolean;
    }[] = [];

    const totalCount = state.practices.length;
    for (let offset = -29; offset <= 0; offset++) {
      const d = addDays(anchorDate, offset);
      const key = toDateKey(d);
      const completedIds = (state.logs[key] ?? []).filter((id) =>
        validPracticeIds.has(id)
      );
      const completedCount = completedIds.length;
      days.push({
        date: d,
        dateKey: key,
        dayNum: d.getDate(),
        monthShortHi: HINDI_MONTHS_GREGORIAN[d.getMonth()],
        weekdayHi: HINDI_WEEKDAYS[d.getDay()],
        completedIds,
        completedCount,
        totalCount,
        level: getIntensityLevel(completedCount, totalCount),
        isToday: key === todayKey,
      });
    }
    return days;
  }, [anchorDate, state.logs, state.practices.length, validPracticeIds, todayKey]);

  // Compute current streak (up to anchorDate, allowing anchorDate to be in progress if yesterday is logged)
  const metrics = useMemo(() => {
    const hasLog = (d: Date) => {
      const k = toDateKey(d);
      const arr = (state.logs[k] ?? []).filter((id) => validPracticeIds.has(id));
      return arr.length > 0;
    };

    // Current streak anchored at anchorDate
    let currentStreak = 0;
    let cursor = anchorDate;
    if (!hasLog(cursor)) {
      const yesterday = addDays(cursor, -1);
      if (hasLog(yesterday)) {
        cursor = yesterday;
      }
    }
    while (hasLog(cursor) && currentStreak < 3650) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }

    // Best streak across all logged dates
    const loggedKeys = Object.entries(state.logs)
      .filter(([, ids]) => ids.some((id) => validPracticeIds.has(id)))
      .map(([k]) => k)
      .sort();

    let bestStreak = 0;
    let run = 0;
    let prevDateMs: number | null = null;
    for (const k of loggedKeys) {
      const [y, m, d] = k.split('-').map(Number);
      const ms = Date.UTC(y, m - 1, d);
      if (prevDateMs !== null && ms - prevDateMs === 86400000) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDateMs = ms;
    }

    const activeDays30 = last30Days.filter((d) => d.completedCount > 0).length;
    const fullDays30 = last30Days.filter(
      (d) => d.totalCount > 0 && d.completedCount === d.totalCount
    ).length;
    const totalCheckins30 = last30Days.reduce(
      (sum, d) => sum + d.completedCount,
      0
    );
    const maxPossible30 = Math.max(1, 30 * state.practices.length);
    const consistencyPct30 = Math.round((totalCheckins30 / maxPossible30) * 100);

    // Per-practice 30-day counts
    const practiceCounts = state.practices.map((p) => {
      const count = last30Days.filter((d) =>
        d.completedIds.includes(p.id)
      ).length;
      return {
        practice: p,
        count,
        pct: Math.round((count / 30) * 100),
      };
    });

    return {
      currentStreak,
      bestStreak,
      activeDays30,
      fullDays30,
      totalCheckins30,
      consistencyPct30,
      practiceCounts,
    };
  }, [anchorDate, state.logs, state.practices, last30Days, validPracticeIds]);

  const activeDayObj =
    last30Days.find((d) => d.dateKey === activeLogKey) ??
    last30Days[last30Days.length - 1];

  const activeCompletedIds = getCompletedForKey(activeDayObj.dateKey);
  const activeCompletionPct =
    state.practices.length > 0
      ? Math.round((activeCompletedIds.length / state.practices.length) * 100)
      : 0;

  const togglePracticeForActiveDay = (practiceId: string) => {
    const key = activeDayObj.dateKey;
    setState((prev) => {
      const existing = prev.logs[key] ?? [];
      const exists = existing.includes(practiceId);
      const nextIds = exists
        ? existing.filter((id) => id !== practiceId)
        : [...existing, practiceId];
      const nextLogs = { ...prev.logs };
      if (nextIds.length === 0) {
        delete nextLogs[key];
      } else {
        nextLogs[key] = nextIds;
      }
      return { ...prev, logs: nextLogs };
    });
  };

  const markAllForActiveDay = () => {
    const key = activeDayObj.dateKey;
    const allIds = state.practices.map((p) => p.id);
    setState((prev) => ({
      ...prev,
      logs: { ...prev.logs, [key]: allIds },
    }));
  };

  const clearActiveDay = () => {
    const key = activeDayObj.dateKey;
    setState((prev) => {
      const nextLogs = { ...prev.logs };
      delete nextLogs[key];
      return { ...prev, logs: nextLogs };
    });
  };

  const handleAddCustomPractice = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const newPractice: SadhanaPractice = {
      id: `custom-${Date.now()}`,
      nameHi: trimmed,
      detailHi: customDetail.trim() || 'व्यक्तिगत दैनिक आध्यात्मिक अभ्यास',
      isCustom: true,
    };
    setState((prev) => ({
      ...prev,
      practices: [...prev.practices, newPractice],
    }));
    setCustomName('');
    setCustomDetail('');
    setShowAddForm(false);
  };

  const handleRemoveCustomPractice = (practiceId: string) => {
    setState((prev) => {
      const nextPractices = prev.practices.filter((p) => p.id !== practiceId);
      const nextLogs: Record<string, string[]> = {};
      for (const [k, ids] of Object.entries(prev.logs)) {
        const filtered = ids.filter((id) => id !== practiceId);
        if (filtered.length > 0) nextLogs[k] = filtered;
      }
      return { practices: nextPractices, logs: nextLogs };
    });
  };

  const firstDayLabel = formatDateHi(last30Days[0].date);
  const lastDayLabel = formatDateHi(last30Days[last30Days.length - 1].date);

  return (
    <section
      id="sadhana-pragati"
      aria-labelledby="sadhana-pragati-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            नित्य साधना अनुशासन · ३०-दिवसीय अभ्यास ताप-मानचित्र एवं निरंतरता
          </p>
          <h2
            id="sadhana-pragati-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            साधना प्रगति दर्शक (३०-दिवसीय हीट मैप)
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            ध्यान, योग, मंत्र जप और स्वाध्याय जैसे दैनिक आध्यात्मिक अभ्यासों को दर्ज करें और पिछले ३० दिनों की अपनी साधना निरंतरता (स्ट्रीक) व प्रगति को एक दृष्टि में देखें।
          </p>
        </div>

        <p className="text-xs text-[#645B50] font-mono tabular-nums md:text-right shrink-0">
          अवधि: {firstDayLabel} — {lastDayLabel}
        </p>
      </div>

      {/* 4-Column Archival Streak & Consistency Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
            <span>वर्तमान निरंतरता (स्ट्रीक)</span>
            <Flame className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#B83B1D]">
            {metrics.currentStreak}{' '}
            <span className="text-sm font-normal text-[#645B50]">दिन</span>
          </p>
          <p className="mt-1 text-[11px] text-[#645B50]">
            लगातार सक्रिय साधना दिवस
          </p>
        </div>

        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
            <span>सर्वश्रेष्ठ निरंतरता</span>
            <Award className="w-4 h-4 text-[#8A5A12] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1814]">
            {metrics.bestStreak}{' '}
            <span className="text-sm font-normal text-[#645B50]">दिन</span>
          </p>
          <p className="mt-1 text-[11px] text-[#645B50]">
            अब तक की सर्वाधिक लंबी शृंखला
          </p>
        </div>

        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
            <span>३० दिनों में सक्रिय दिन</span>
            <CalendarDays className="w-4 h-4 text-[#1B6B46] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1B6B46]">
            {metrics.activeDays30}
            <span className="text-sm font-normal text-[#645B50]"> / 30</span>
          </p>
          <p className="mt-1 text-[11px] text-[#645B50] font-mono tabular-nums">
            पूर्ण साधना दिवस: {metrics.fullDays30}
          </p>
        </div>

        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <p className="text-xs text-[#645B50]">३०-दिवसीय समग्र पूर्णता</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1814]">
            {metrics.consistencyPct30}%
          </p>
          <p className="mt-1 text-[11px] text-[#645B50] font-mono tabular-nums">
            कुल {metrics.totalCheckins30} अभ्यास पूर्ण
          </p>
        </div>
      </div>

      {/* Main 12-Column Split: Left = Daily Ritual Logger | Right = 30-Day Visual Heat Map */}
      <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Columns: Selected Day Ritual Logger */}
        <div className="lg:col-span-6 p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
            <div>
              <p className="text-xs font-medium text-[#B83B1D]">
                चयनित दिवस साधना लॉग
                {activeDayObj.isToday ? ' · आज' : ''}
              </p>
              <h3 className="mt-0.5 font-display text-xl text-[#1C1814]">
                {formatDateHi(activeDayObj.date)}, {activeDayObj.weekdayHi}
              </h3>
            </div>

            <div className="text-right">
              <p className="font-mono text-lg font-bold tabular-nums text-[#1B6B46] leading-none">
                {activeCompletedIds.length}/{state.practices.length}
              </p>
              <p className="mt-1 text-[11px] font-mono tabular-nums text-[#645B50]">
                {activeCompletionPct}% पूर्ण
              </p>
            </div>
          </div>

          {/* Daily Completion Progress Bar */}
          <div
            role="progressbar"
            aria-label="चयनित दिवस साधना पूर्णता"
            aria-valuenow={activeCompletionPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3.5 h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-[#1B6B46] rounded-full transition-[width] duration-200"
              style={{ width: `${activeCompletionPct}%` }}
            />
          </div>

          {/* Interactive Ritual Checklist */}
          <div className="mt-4 space-y-2">
            {state.practices.map((practice) => {
              const checked = activeCompletedIds.includes(practice.id);
              return (
                <div
                  key={practice.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-md border transition-colors ${
                    checked
                      ? 'bg-[#FFFFFF] border-[#1B6B46]/50'
                      : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#CBBBA0]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => togglePracticeForActiveDay(practice.id)}
                    aria-pressed={checked}
                    className="flex-1 flex items-start gap-3 text-left cursor-pointer min-h-[36px]"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                        checked
                          ? 'bg-[#1B6B46] border-[#1B6B46] text-[#FFFFFF]'
                          : 'bg-[#FAF8F4] border-[#CBBBA0] text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-medium ${
                          checked ? 'text-[#1B6B46]' : 'text-[#1C1814]'
                        }`}
                      >
                        {practice.nameHi}
                      </span>
                      <span className="block text-xs text-[#645B50] mt-0.5">
                        {practice.detailHi}
                      </span>
                    </span>
                  </button>

                  {practice.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomPractice(practice.id)}
                      aria-label={`${practice.nameHi} हटाएँ`}
                      title="यह कस्टम साधना हटाएँ"
                      className="p-2 text-[#645B50] hover:text-[#9F2B2B] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Day Controls + Custom Practice Toggle */}
          <div className="mt-4 pt-3.5 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={markAllForActiveDay}
                className="px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#1B6B46] hover:bg-[#145235] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                सभी पूर्ण चिह्नित करें
              </button>
              {activeCompletedIds.length > 0 && (
                <button
                  type="button"
                  onClick={clearActiveDay}
                  className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#9F2B2B] text-[#645B50] hover:text-[#9F2B2B] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>साफ़ करें</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>{showAddForm ? 'बंद करें' : 'नई साधना जोड़ें'}</span>
            </button>
          </div>

          {/* Inline Custom Practice Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddCustomPractice}
              className="mt-3 p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2.5"
            >
              <div>
                <label
                  htmlFor="custom-sadhana-name"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  साधना का नाम
                </label>
                <input
                  id="custom-sadhana-name"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="जैसे: हनुमान चालीसा पाठ, मौन सैर"
                  required
                  className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-[#FAF8F4] border border-[#E4DDD1] rounded focus:outline-none focus:border-[#B83B1D] text-[#1C1814]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-sadhana-detail"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  संक्षिप्त विवरण (वैकल्पिक)
                </label>
                <input
                  id="custom-sadhana-detail"
                  type="text"
                  value={customDetail}
                  onChange={(e) => setCustomDetail(e.target.value)}
                  placeholder="जैसे: प्रतिदिन प्रातः 10 मिनट"
                  className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-[#FAF8F4] border border-[#E4DDD1] rounded focus:outline-none focus:border-[#B83B1D] text-[#1C1814]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
              >
                साधना सूची में जोड़ें
              </button>
            </form>
          )}
        </div>

        {/* Right 6 Columns: 30-Day Visual Heat Map & Practice Consistency */}
        <div className="lg:col-span-6 space-y-5">
          {/* 30-Day Interactive Heat Map Panel */}
          <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-xl text-[#1C1814]">
                  पिछले ३० दिनों का साधना ताप-मानचित्र
                </h3>
                <p className="mt-0.5 text-xs text-[#645B50]">
                  किसी भी तिथि पर क्लिक कर उस दिन का साधना लॉग देखें या अपडेट करें
                </p>
              </div>
              {activeDayObj.dateKey !== anchorKey && (
                <button
                  type="button"
                  onClick={() => setActiveLogKey(anchorKey)}
                  className="text-xs font-medium text-[#B83B1D] hover:underline cursor-pointer whitespace-nowrap"
                >
                  वर्तमान तिथि पर लौटें
                </button>
              )}
            </div>

            {/* 30-Day Grid (6 columns x 5 rows on sm+, 5 x 6 on mobile) */}
            <div
              role="grid"
              aria-label="पिछले 30 दिनों का साधना ताप-मानचित्र"
              className="mt-4 grid grid-cols-5 sm:grid-cols-6 gap-2"
            >
              {last30Days.map((day) => {
                const tileStyle = HEATMAP_TILE_STYLES[day.level];
                const isSelected = day.dateKey === activeDayObj.dateKey;

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => setActiveLogKey(day.dateKey)}
                    aria-pressed={isSelected}
                    aria-label={`${formatDateHi(day.date)}, ${day.weekdayHi}: ${day.completedCount} में से ${day.totalCount} साधनाएँ पूर्ण (${tileStyle.labelHi})`}
                    title={`${formatDateHi(day.date)} · ${day.completedCount}/${day.totalCount} साधनाएँ पूर्ण`}
                    className={`relative p-2 min-h-[54px] rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B1D] ${tileStyle.bgClass} ${tileStyle.borderClass} ${tileStyle.textClass} ${
                      isSelected
                        ? 'ring-2 ring-[#B83B1D] ring-offset-1 ring-offset-[#FAF8F4]'
                        : 'hover:brightness-95'
                    }`}
                  >
                    <span className="font-mono text-sm font-semibold tabular-nums leading-none">
                      {day.dayNum}
                    </span>
                    <span className="mt-1 font-mono text-[10px] tabular-nums opacity-85 leading-none">
                      {day.completedCount}/{day.totalCount}
                    </span>
                    {day.isToday && (
                      <span
                        className={`mt-0.5 text-[9px] font-semibold leading-none ${
                          day.level >= 3 ? 'text-[#FAF8F4]' : 'text-[#B83B1D]'
                        }`}
                      >
                        आज
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 5-Level Intensity Legend */}
            <div className="mt-4 pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
              <span>कम अभ्यास</span>
              <div className="flex items-center gap-1.5">
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    title={HEATMAP_TILE_STYLES[lvl].labelHi}
                    className={`inline-block w-4 h-4 rounded-[3px] border ${HEATMAP_TILE_STYLES[lvl].bgClass} ${HEATMAP_TILE_STYLES[lvl].borderClass}`}
                  />
                ))}
              </div>
              <span>पूर्ण साधना (100%)</span>
            </div>
          </div>

          {/* Per-Practice 30-Day Consistency Breakdown */}
          <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <h4 className="text-xs font-semibold text-[#1C1814] mb-3">
              अभ्यास-वार ३०-दिवसीय नियमितता
            </h4>
            <div className="space-y-2.5">
              {metrics.practiceCounts.map(({ practice, count, pct }) => (
                <div
                  key={practice.id}
                  className="grid grid-cols-12 items-center gap-2 text-xs"
                >
                  <span className="col-span-5 text-[#1C1814] font-medium truncate">
                    {practice.nameHi}
                  </span>
                  <div className="col-span-5 h-2 bg-[#E4DDD1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1B6B46] rounded-full transition-[width] duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono tabular-nums text-[#645B50]">
                    {count}/30
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
