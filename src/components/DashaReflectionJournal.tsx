import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';

const STORAGE_DASHA_JOURNAL_KEY = 'surya_panchang_dasha_journal_v1';

type MoodId = 'calm' | 'inspired' | 'reflective' | 'challenged' | 'grateful';
type LifeAreaId = 'career' | 'family' | 'health' | 'finance' | 'growth';

interface DashaJournalEntry {
  id: string;
  createdAtIso: string;
  entryDateStr: string; // YYYY-MM-DD
  mahaKey: string;
  mahaNameHi: string;
  antarKey: string;
  antarNameHi: string;
  pratyantarNameHi: string;
  mood: MoodId;
  lifeArea: LifeAreaId;
  titleHi: string;
  reflectionHi: string;
  lessonHi: string;
}

const MOOD_OPTIONS: { id: MoodId; labelHi: string; colorClass: string }[] = [
  { id: 'calm', labelHi: 'शांत व संतुलित', colorClass: 'text-[#1B6B46]' },
  { id: 'inspired', labelHi: 'प्रेरित व उत्साही', colorClass: 'text-[#B83B1D]' },
  { id: 'reflective', labelHi: 'चिंतनशील', colorClass: 'text-[#645B50]' },
  { id: 'challenged', labelHi: 'व्यस्त / परीक्षा काल', colorClass: 'text-[#9F2B2B]' },
  { id: 'grateful', labelHi: 'कृतज्ञ व संतुष्ट', colorClass: 'text-[#8A5A12]' },
];

const LIFE_AREA_OPTIONS: { id: LifeAreaId; labelHi: string }[] = [
  { id: 'growth', labelHi: 'आत्म-विकास व साधना' },
  { id: 'career', labelHi: 'करियर व कर्मक्षेत्र' },
  { id: 'family', labelHi: 'परिवार व संबंध' },
  { id: 'finance', labelHi: 'धन व महत्वपूर्ण निर्णय' },
  { id: 'health', labelHi: 'स्वास्थ्य व मनःस्थिति' },
];

function getTodayDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadEntries(): DashaJournalEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_DASHA_JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DashaJournalEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.reflectionHi === 'string' &&
        typeof item.mahaNameHi === 'string'
    );
  } catch {
    return [];
  }
}

function saveEntries(entries: DashaJournalEntry[]): void {
  try {
    localStorage.setItem(STORAGE_DASHA_JOURNAL_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

function getMoodMeta(id: MoodId) {
  return MOOD_OPTIONS.find((m) => m.id === id) ?? MOOD_OPTIONS[0];
}

function getLifeAreaLabel(id: LifeAreaId): string {
  return LIFE_AREA_OPTIONS.find((a) => a.id === id)?.labelHi ?? 'आत्म-विकास';
}

export const DashaReflectionJournal: React.FC = () => {
  const { dasha, profile } = useUserProfile();
  const { activeMahadasha, activeAntardasha, activePratyantardasha } = dasha;

  const [entries, setEntries] = useState<DashaJournalEntry[]>(() => loadEntries());
  const [isComposerOpen, setIsComposerOpen] = useState<boolean>(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [entryDateStr, setEntryDateStr] = useState<string>(() => getTodayDateInput());
  const [mood, setMood] = useState<MoodId>('calm');
  const [lifeArea, setLifeArea] = useState<LifeAreaId>('growth');
  const [titleHi, setTitleHi] = useState<string>('');
  const [reflectionHi, setReflectionHi] = useState<string>('');
  const [lessonHi, setLessonHi] = useState<string>('');

  // Filters
  const [scopeFilter, setScopeFilter] = useState<'all' | 'current-maha' | 'current-antar'>('all');
  const [moodFilter, setMoodFilter] = useState<'all' | MoodId>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  const resetForm = () => {
    setEditingId(null);
    setEntryDateStr(getTodayDateInput());
    setMood('calm');
    setLifeArea('growth');
    setTitleHi('');
    setReflectionHi('');
    setLessonHi('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReflection = reflectionHi.trim();
    if (!cleanReflection) return;

    const cleanTitle =
      titleHi.trim() ||
      `${activeMahadasha.planet.nameHi}–${activeAntardasha.planet.nameHi} अनुभव प्रविष्टि`;

    if (editingId) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                entryDateStr,
                mood,
                lifeArea,
                titleHi: cleanTitle,
                reflectionHi: cleanReflection,
                lessonHi: lessonHi.trim(),
              }
            : item
        )
      );
      resetForm();
      return;
    }

    const nextEntry: DashaJournalEntry = {
      id: `dasha-log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAtIso: new Date().toISOString(),
      entryDateStr,
      mahaKey: activeMahadasha.planet.key,
      mahaNameHi: activeMahadasha.planet.nameHi,
      antarKey: activeAntardasha.planet.key,
      antarNameHi: activeAntardasha.planet.nameHi,
      pratyantarNameHi: activePratyantardasha.planet.nameHi,
      mood,
      lifeArea,
      titleHi: cleanTitle,
      reflectionHi: cleanReflection,
      lessonHi: lessonHi.trim(),
    };

    setEntries((prev) => [nextEntry, ...prev]);
    resetForm();
  };

  const handleStartEdit = (entry: DashaJournalEntry) => {
    setEditingId(entry.id);
    setEntryDateStr(entry.entryDateStr);
    setMood(entry.mood);
    setLifeArea(entry.lifeArea);
    setTitleHi(entry.titleHi);
    setReflectionHi(entry.reflectionHi);
    setLessonHi(entry.lessonHi);
    setIsComposerOpen(true);
  };

  const handleDelete = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      resetForm();
    }
  };

  const handleExportJournalTxt = () => {
    if (entries.length === 0) return;
    const headerLines = [
      'सूर्य पंचांग — विंशोत्तरी दशा चिंतन एवं अनुभव दैनंदिनी',
      profile.name.trim() ? `साधक: ${profile.name.trim()}` : 'व्यक्तिगत दशा डायरी',
      `कुल प्रविष्टियाँ: ${entries.length}`,
      '='.repeat(54),
      '',
    ];

    const bodyLines = entries.flatMap((entry, idx) => [
      `${idx + 1}. [${entry.entryDateStr}] ${entry.titleHi}`,
      `   दशा चरण: ${entry.mahaNameHi} महादशा · ${entry.antarNameHi} अन्तर्दशा · ${entry.pratyantarNameHi} प्रत्यन्तर्दशा`,
      `   मनोभाव: ${getMoodMeta(entry.mood).labelHi} | जीवन क्षेत्र: ${getLifeAreaLabel(entry.lifeArea)}`,
      `   अनुभव: ${entry.reflectionHi}`,
      ...(entry.lessonHi ? [`   मुख्य सीख / संकल्प: ${entry.lessonHi}`] : []),
      '',
    ]);

    const blob = new Blob([headerLines.concat(bodyLines).join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dasha-reflection-journal-${getTodayDateInput()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (scopeFilter === 'current-maha' && entry.mahaKey !== activeMahadasha.planet.key) {
        return false;
      }
      if (
        scopeFilter === 'current-antar' &&
        (entry.mahaKey !== activeMahadasha.planet.key ||
          entry.antarKey !== activeAntardasha.planet.key)
      ) {
        return false;
      }
      if (moodFilter !== 'all' && entry.mood !== moodFilter) {
        return false;
      }
      if (q) {
        const hay = `${entry.titleHi} ${entry.reflectionHi} ${entry.lessonHi} ${entry.mahaNameHi} ${entry.antarNameHi}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [
    entries,
    scopeFilter,
    moodFilter,
    searchQuery,
    activeMahadasha.planet.key,
    activeAntardasha.planet.key,
  ]);

  const stats = useMemo(() => {
    const inCurrentMaha = entries.filter(
      (e) => e.mahaKey === activeMahadasha.planet.key
    ).length;
    const moodCounts = new Map<MoodId, number>();
    for (const e of entries) {
      moodCounts.set(e.mood, (moodCounts.get(e.mood) ?? 0) + 1);
    }
    let topMood: MoodId | null = null;
    let topCount = 0;
    for (const [m, c] of moodCounts.entries()) {
      if (c > topCount) {
        topMood = m;
        topCount = c;
      }
    }
    return {
      total: entries.length,
      inCurrentMaha,
      topMoodLabelHi: topMood ? getMoodMeta(topMood).labelHi : 'अभी कोई प्रविष्टि नहीं',
    };
  }, [entries, activeMahadasha.planet.key]);

  return (
    <article
      id="dasha-reflection-journal"
      aria-labelledby="dasha-journal-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Archival Header */}
      <div className="px-5 sm:px-7 py-5 border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>दशा चिंतन एवं अनुभव दैनंदिनी · समय के साथ आत्म-विकास का अभिलेख</span>
          </p>
          <h3
            id="dasha-journal-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            विंशोत्तरी दशा अनुभव डायरी (Dasha Reflection Journal)
          </h3>
          <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
            सक्रिय टैग:{' '}
            <strong className="text-[#1C1814] font-medium">
              {activeMahadasha.planet.nameHi} महादशा · {activeAntardasha.planet.nameHi} अन्तर्दशा ·{' '}
              {activePratyantardasha.planet.nameHi} प्रत्यन्तर्दशा
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleExportJournalTxt}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
              <span>डायरी निर्यात (.txt)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (editingId) resetForm();
              setIsComposerOpen((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {isComposerOpen ? (
              <>
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>लेखन बॉक्स छिपाएँ</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>नया अनुभव लिखें</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quiet 3-Metric Personal Development Strip */}
      <div className="px-5 sm:px-7 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="text-[#645B50]">कुल सहेजे गए अनुभव</span>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#1C1814]">
            {stats.total} प्रविष्टियाँ
          </p>
        </div>
        <div>
          <span className="text-[#645B50]">
            वर्तमान {activeMahadasha.planet.nameHi} महादशा में
          </span>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#B83B1D]">
            {stats.inCurrentMaha} अनुभव
          </p>
        </div>
        <div>
          <span className="text-[#645B50]">प्रमुख मनोभाव प्रवृत्ति</span>
          <p className="mt-0.5 text-sm font-semibold text-[#1B6B46]">
            {stats.topMoodLabelHi}
          </p>
        </div>
      </div>

      {/* Reflection Composer Form */}
      {isComposerOpen && (
        <form
          onSubmit={handleSubmit}
          className="px-5 sm:px-7 py-5 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#1C1814]">
              {editingId ? 'सहेजी गई प्रविष्टि संपादित करें' : 'नया दशा अनुभव या जीवन-घटना दर्ज करें'}
            </p>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#645B50]">
              <Calendar className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>दिनांक:</span>
              <input
                type="date"
                value={entryDateStr}
                onChange={(e) => setEntryDateStr(e.target.value || getTodayDateInput())}
                className="px-2 py-1 text-xs font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none"
              />
            </label>
          </div>

          {/* Mood & Life Area Pickers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#645B50]">वर्तमान मनोभाव (Mood)</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {MOOD_OPTIONS.map((m) => {
                  const active = mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMood(m.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                      }`}
                    >
                      {m.labelHi}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#645B50]">संबद्ध जीवन क्षेत्र</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {LIFE_AREA_OPTIONS.map((a) => {
                  const active = lifeArea === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setLifeArea(a.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                      }`}
                    >
                      {a.labelHi}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="dasha-journal-title"
                className="block text-[11px] font-medium text-[#645B50] mb-1"
              >
                संक्षिप्त शीर्षक (वैकल्पिक)
              </label>
              <input
                id="dasha-journal-title"
                type="text"
                maxLength={100}
                value={titleHi}
                onChange={(e) => setTitleHi(e.target.value)}
                placeholder="जैसे: कार्यक्षेत्र में नई ज़िम्मेदारी या शांत ध्यान अनुभव..."
                className="w-full px-3 py-2 min-h-[38px] text-sm bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] placeholder:text-[#645B50]/75 outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="dasha-journal-lesson"
                className="block text-[11px] font-medium text-[#645B50] mb-1"
              >
                इस चरण की मुख्य सीख या संकल्प (वैकल्पिक)
              </label>
              <input
                id="dasha-journal-lesson"
                type="text"
                maxLength={160}
                value={lessonHi}
                onChange={(e) => setLessonHi(e.target.value)}
                placeholder="जैसे: धैर्य और नियमित संवाद से समाधान सरल हुआ..."
                className="w-full px-3 py-2 min-h-[38px] text-sm bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] placeholder:text-[#645B50]/75 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="dasha-journal-body"
              className="block text-[11px] font-medium text-[#645B50] mb-1"
            >
              व्यक्तिगत अनुभव, मनोदशा या जीवन घटना *
            </label>
            <textarea
              id="dasha-journal-body"
              rows={3}
              required
              maxLength={1500}
              value={reflectionHi}
              onChange={(e) => setReflectionHi(e.target.value)}
              placeholder={`${activeMahadasha.planet.nameHi} महादशा और ${activeAntardasha.planet.nameHi} अन्तर्दशा के दौरान आप अपने विचारों, अवसरों, चुनौतियों या आंतरिक बदलावों में क्या अनुभव कर रहे हैं?`}
              className="w-full px-3 py-2.5 text-sm leading-relaxed bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] placeholder:text-[#645B50]/75 outline-none resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[#645B50]">
              सभी प्रविष्टियाँ केवल आपके ब्राउज़र में निजी रूप से सहेजी जाती हैं।
            </p>
            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] rounded-md cursor-pointer"
                >
                  रद्द करें
                </button>
              )}
              <button
                type="submit"
                disabled={!reflectionHi.trim()}
                className="px-4 py-2 min-h-[38px] text-xs font-medium bg-[#1B6B46] hover:bg-[#145536] disabled:opacity-50 text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {editingId ? 'परिवर्तन सहेजें' : 'दशा अनुभव सहेजें'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & Timeline Archive */}
      <div className="p-5 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', labelHi: 'सभी दशाएँ' },
                { id: 'current-maha', labelHi: `केवल ${activeMahadasha.planet.nameHi} महादशा` },
                {
                  id: 'current-antar',
                  labelHi: `${activeMahadasha.planet.nameHi}–${activeAntardasha.planet.nameHi}`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setScopeFilter(f.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  scopeFilter === f.id
                    ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                    : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D]'
                }`}
              >
                {f.labelHi}
              </button>
            ))}

            <select
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value as 'all' | MoodId)}
              aria-label="मनोभाव अनुसार फ़िल्टर"
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#E4DDD1] rounded text-[#1C1814] outline-none cursor-pointer"
            >
              <option value="all">सभी मनोभाव</option>
              {MOOD_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.labelHi}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-3.5 h-3.5 text-[#645B50] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="अनुभव या सीख खोजें..."
              aria-label="दशा डायरी में खोजें"
              className="w-full pl-8 pr-3 py-1.5 min-h-[34px] text-xs bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] placeholder:text-[#645B50] outline-none"
            />
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-center space-y-1.5">
            <p className="text-sm font-medium text-[#1C1814]">
              {entries.length === 0
                ? 'अभी कोई दशा अनुभव दर्ज नहीं किया गया है'
                : 'चुने गए फ़िल्टर में कोई प्रविष्टि नहीं मिली'}
            </p>
            <p className="text-xs text-[#645B50]">
              {entries.length === 0
                ? `ऊपर अपने वर्तमान ${activeMahadasha.planet.nameHi}–${activeAntardasha.planet.nameHi} काल का पहला अनुभव लिखकर आत्म-अवलोकन आरंभ करें।`
                : 'अन्य दशा चरण या मनोभाव फ़िल्टर चुनें।'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD1] border border-[#E4DDD1] rounded-md overflow-hidden">
            {filteredEntries.map((entry) => {
              const moodMeta = getMoodMeta(entry.mood);
              return (
                <div key={entry.id} className="p-4 sm:p-5 bg-[#FFFFFF] space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#645B50]">
                        <span className="font-mono tabular-nums font-medium text-[#1C1814]">
                          {entry.entryDateStr}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B83B1D]">
                          {entry.mahaNameHi} महादशा – {entry.antarNameHi} अन्तर्दशा
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${moodMeta.colorClass}`}>
                          {moodMeta.labelHi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getLifeAreaLabel(entry.lifeArea)}</span>
                      </p>
                      <h4 className="font-display text-lg text-[#1C1814] leading-snug">
                        {entry.titleHi}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(entry)}
                        title="संपादित करें"
                        aria-label="प्रविष्टि संपादित करें"
                        className="p-1.5 text-[#645B50] hover:text-[#1C1814] hover:bg-[#FAF8F4] rounded cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        title="हटाएँ"
                        aria-label="प्रविष्टि हटाएँ"
                        className="p-1.5 text-[#645B50] hover:text-[#9F2B2B] hover:bg-[#FCEEE9] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm leading-[1.75] text-[#352F29] whitespace-pre-line">
                    {entry.reflectionHi}
                  </p>

                  {entry.lessonHi && (
                    <p className="pt-2 border-t border-[#E4DDD1]/70 text-xs text-[#1B6B46]">
                      <strong className="font-semibold">मुख्य सीख / संकल्प:</strong> {entry.lessonHi}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
};
