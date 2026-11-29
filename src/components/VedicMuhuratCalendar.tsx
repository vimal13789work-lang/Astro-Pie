import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Check,
  Clock,
  Copy,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { CityLocation, INDIAN_CITIES } from '../data/indianCities';
import { formatCoordsHi, formatDateFullHi } from '../lib/vedicPanchang';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratDateEntry,
  MuhuratEventCategoryId,
  buildTwelveMonthMuhuratCalendar,
  groupMuhuratsByMonth,
} from '../lib/vedicMuhuratCalendar';

const STORAGE_SAVED_MUHURATS_KEY = 'surya_panchang_saved_muhurats_v1';

function loadSavedMuhuratIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_MUHURATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveMuhuratIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_SAVED_MUHURATS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

interface VedicMuhuratCalendarProps {
  /** Base start date for the 12-month window (typically todayDate) */
  startDate: Date;
  /** User's currently selected city location */
  city: CityLocation;
  /** Sync city change back to app location */
  onSelectCity: (city: CityLocation) => void;
  /** Jump to full Panchang for any chosen auspicious date */
  onSelectDate: (date: Date) => void;
}

export const VedicMuhuratCalendar: React.FC<VedicMuhuratCalendarProps> = ({
  startDate,
  city,
  onSelectCity,
  onSelectDate,
}) => {
  const [activeCategory, setActiveCategory] =
    useState<MuhuratEventCategoryId>('vivah');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('all');
  const [onlyAtiShubh, setOnlyAtiShubh] = useState<boolean>(false);
  const [onlySaved, setOnlySaved] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    loadSavedMuhuratIds()
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveMuhuratIds(savedIds);
  }, [savedIds]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Compute full 12-month region-specific Muhurat calendar (memoized + cached per city)
  const calendar = useMemo(
    () => buildTwelveMonthMuhuratCalendar(startDate, city),
    [startDate, city]
  );

  const activeCategoryMeta = useMemo(
    () =>
      MUHURAT_EVENT_CATEGORIES.find((c) => c.id === activeCategory) ??
      MUHURAT_EVENT_CATEGORIES[0],
    [activeCategory]
  );

  const monthBuckets = useMemo(
    () => groupMuhuratsByMonth(calendar, activeCategory, onlyAtiShubh),
    [calendar, activeCategory, onlyAtiShubh]
  );

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const categoryAllEntries = useMemo(() => {
    const raw = calendar.byCategory[activeCategory] ?? [];
    return onlyAtiShubh ? raw.filter((e) => e.quality === 'ati-shubh') : raw;
  }, [calendar, activeCategory, onlyAtiShubh]);

  const categorySavedCount = useMemo(
    () => categoryAllEntries.filter((e) => savedSet.has(e.id)).length,
    [categoryAllEntries, savedSet]
  );

  const visibleBuckets = useMemo(() => {
    const base =
      selectedMonthKey === 'all'
        ? monthBuckets
        : monthBuckets.filter((b) => b.monthKey === selectedMonthKey);

    if (!onlySaved) return base;
    return base
      .map((b) => ({
        ...b,
        entries: b.entries.filter((e) => savedSet.has(e.id)),
      }))
      .filter((b) => b.entries.length > 0);
  }, [monthBuckets, selectedMonthKey, onlySaved, savedSet]);

  const totalVisibleEntries = useMemo(
    () => visibleBuckets.reduce((sum, b) => sum + b.entries.length, 0),
    [visibleBuckets]
  );

  const nextUpcomingEntry: MuhuratDateEntry | null =
    categoryAllEntries[0] ?? null;

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCopyEntry = async (entry: MuhuratDateEntry) => {
    const text = [
      `${activeCategoryMeta.labelHi} — ${city.nameHi} (${city.stateHi})`,
      `दिनांक: ${entry.dateStrHi}, ${entry.weekdayHi}`,
      `पंचांग: ${entry.regionalMonthHi} ${entry.pakshaHi} · ${entry.tithiNameHi} · ${entry.nakshatraNameHi} नक्षत्र · ${entry.yogaNameHi} योग`,
      `स्थानीय शुभ मुहूर्त: ${entry.primaryWindowLabelHi} (${entry.primaryWindowRangeHi})`,
      entry.secondaryWindowLabelHi && entry.secondaryWindowRangeHi
        ? `अतिरिक्त शुभ वेला: ${entry.secondaryWindowLabelHi} (${entry.secondaryWindowRangeHi})`
        : null,
      `वर्ज्य राहुकाल: ${entry.rahuKaalRangeHi} · सूर्योदय: ${entry.sunriseHi}`,
    ]
      .filter(Boolean)
      .join('\n');

    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopiedId(entry.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleOpenPanchang = (date: Date) => {
    onSelectDate(date);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      id="vedic-muhurat-calendar"
      aria-labelledby="vedic-muhurat-heading"
      className="scroll-mt-24 space-y-6"
    >
      {/* 1. Editorial Section Header & Region Location Selector */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#B83B1D]">
              वैदिक मुहूर्त कैलेंडर · आगामी १२ माह ({formatDateFullHi(calendar.startDate)} —{' '}
              {formatDateFullHi(calendar.endDate)})
            </p>
            <h2
              id="vedic-muhurat-heading"
              className="font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
            >
              विवाह, गृह प्रवेश एवं प्रमुख संस्कार मुहूर्त — {city.nameHi}
            </h2>
            <p className="text-xs sm:text-sm text-[#645B50] max-w-2xl leading-relaxed">
              {calendar.tradition.regionNoteHi} सभी शुभ मुहूर्त व राहुकाल समय आपके चयनित स्थान के वास्तविक सूर्योदय–सूर्यास्त के अनुसार स्वतः समायोजित हैं।
            </p>
          </div>

          {/* Inline Region / City Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 shrink-0">
            <div>
              <label
                htmlFor="muhurat-region-city"
                className="flex items-center gap-1.5 text-[11px] font-medium text-[#645B50] mb-1"
              >
                <MapPin className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>क्षेत्रीय शहर चुनें (स्थानीय समय हेतु)</span>
              </label>
              <select
                id="muhurat-region-city"
                value={city.id}
                onChange={(e) => {
                  const found = INDIAN_CITIES.find((c) => c.id === e.target.value);
                  if (found) onSelectCity(found);
                }}
                className="w-full sm:w-56 px-3 py-2 min-h-[40px] text-xs sm:text-sm bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none cursor-pointer"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameHi} ({c.stateHi})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quiet Unboxed Regional Metadata Bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-[#645B50]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-medium text-[#1C1814]">
              {calendar.tradition.labelHi}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatCoordsHi(city.lat, city.lon)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              चयनित श्रेणी में कुल{' '}
              <strong className="font-mono tabular-nums text-[#1C1814]">
                {categoryAllEntries.length}
              </strong>{' '}
              शुभ तिथियाँ
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="मुहूर्त गुणवत्ता फ़िल्टर"
              className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
            >
              <button
                type="button"
                onClick={() => setOnlyAtiShubh(false)}
                className={`px-2.5 py-1 min-h-[30px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  !onlyAtiShubh
                    ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                सभी शुभ
              </button>
              <button
                type="button"
                onClick={() => setOnlyAtiShubh(true)}
                className={`px-2.5 py-1 min-h-[30px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  onlyAtiShubh
                    ? 'bg-[#FFFFFF] text-[#1B6B46] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                केवल अति शुभ
              </button>
            </div>

            <button
              type="button"
              onClick={() => setOnlySaved((prev) => !prev)}
              aria-pressed={onlySaved}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                onlySaved
                  ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>सहेजे गए</span>
              <span className="font-mono tabular-nums">({categorySavedCount})</span>
            </button>
          </div>
        </div>

        {/* 2. 6 Major Event Category Tabs */}
        <div
          role="tablist"
          aria-label="प्रमुख मांगलिक एवं संस्कार श्रेणियाँ"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
        >
          {MUHURAT_EVENT_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            const totalInCat = calendar.byCategory[cat.id]?.length ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSelectedMonthKey('all');
                  setOnlySaved(false);
                }}
                className={`px-3 py-2.5 min-h-[44px] rounded-md border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                    : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold truncate">
                    {cat.shortLabelHi}
                  </span>
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      active ? 'text-[#E4DDD1]' : 'text-[#645B50]'
                    }`}
                  >
                    {totalInCat}
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-[10px] truncate ${
                    active ? 'text-[#D4CBB9]' : 'text-[#645B50]'
                  }`}
                >
                  {cat.labelHi}
                </p>
              </button>
            );
          })}
        </div>

        {/* Classical Basis Line for Selected Event */}
        <p className="text-xs text-[#645B50] leading-relaxed">
          <strong className="text-[#1C1814] font-medium">शास्त्रीय आधार:</strong>{' '}
          {activeCategoryMeta.classicalBasisHi}
        </p>

        {/* 3. Next Upcoming Auspicious Spotlight */}
        {nextUpcomingEntry && (
          <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-[#1B6B46]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>आगामी निकटतम {activeCategoryMeta.labelHi}</span>
                </span>
                <span aria-hidden="true" className="text-[#645B50]">·</span>
                <span className="font-medium text-[#B83B1D]">
                  {nextUpcomingEntry.qualityLabelHi}
                  {nextUpcomingEntry.specialYogaHi
                    ? ` · ${nextUpcomingEntry.specialYogaHi}`
                    : ''}
                </span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl text-[#1C1814] leading-snug">
                {nextUpcomingEntry.dateStrHi}, {nextUpcomingEntry.weekdayHi}
              </h3>

              <p className="text-xs text-[#645B50] leading-relaxed">
                {nextUpcomingEntry.regionalMonthHi} {nextUpcomingEntry.pakshaHi} ·{' '}
                <strong className="text-[#1C1814] font-medium">
                  {nextUpcomingEntry.tithiNameHi}
                </strong>{' '}
                · {nextUpcomingEntry.nakshatraNameHi} नक्षत्र · {nextUpcomingEntry.yogaNameHi} योग
              </p>

              <p className="text-xs text-[#1C1814] font-mono tabular-nums">
                स्थानीय शुभ समय ({city.nameHi}):{' '}
                <strong className="text-[#1B6B46]">
                  {nextUpcomingEntry.primaryWindowRangeHi}
                </strong>{' '}
                <span className="font-sans text-[#645B50]">
                  ({nextUpcomingEntry.primaryWindowLabelHi})
                </span>{' '}
                · वर्ज्य राहुकाल:{' '}
                <span className="text-[#9F2B2B]">
                  {nextUpcomingEntry.rahuKaalRangeHi}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenPanchang(nextUpcomingEntry.date)}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>इस दिन का पंचांग देखें</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. 12-Month Navigator Strip */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1814]">
            <CalendarDays className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>माह के अनुसार फ़िल्टर करें (आगामी १२ माह)</span>
          </span>
          <span className="font-mono tabular-nums text-[#645B50]">
            दिखाए जा रहे मुहूर्त: {totalVisibleEntries}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMonthKey('all')}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedMonthKey === 'all'
                ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
            }`}
          >
            सभी १२ माह ({categoryAllEntries.length})
          </button>

          {monthBuckets.map((bucket) => {
            const active = selectedMonthKey === bucket.monthKey;
            const hasDates = bucket.entries.length > 0;
            return (
              <button
                key={bucket.monthKey}
                type="button"
                onClick={() => setSelectedMonthKey(bucket.monthKey)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                    : hasDates
                    ? 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                    : 'bg-[#F3EFE7]/60 border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                <span>
                  {bucket.shortMonthHi} {String(bucket.year).slice(-2)}
                </span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active
                      ? 'text-[#FAF8F4]/90'
                      : hasDates
                      ? 'text-[#1B6B46]'
                      : 'text-[#645B50]'
                  }`}
                >
                  ({bucket.entries.length})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Monthly Grouped Auspicious Dates Listing */}
      {onlySaved && visibleBuckets.length === 0 ? (
        <div className="p-8 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg text-center space-y-2.5">
          <p className="font-display text-xl text-[#1C1814]">
            इस श्रेणी में अभी कोई सहेजा गया मुहूर्त नहीं है
          </p>
          <p className="text-xs sm:text-sm text-[#645B50] max-w-md mx-auto">
            किसी भी शुभ तिथि के आगे दिए गए "सहेजें" बटन पर क्लिक करके परिवार के साथ तुलना करने हेतु अपनी सूची बना सकते हैं।
          </p>
          <button
            type="button"
            onClick={() => setOnlySaved(false)}
            className="mt-2 px-4 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md cursor-pointer"
          >
            सभी शुभ तिथियाँ दिखाएँ
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleBuckets.map((bucket) => (
            <div
              key={bucket.monthKey}
              className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
            >
              {/* Month Group Header */}
              <div className="px-5 py-3.5 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1814]">
                    {bucket.monthLabelHi}
                  </h3>
                  <span className="text-xs text-[#645B50] font-mono tabular-nums">
                    {bucket.entries.length > 0
                      ? `${bucket.entries.length} शुभ तिथियाँ`
                      : '० मुहूर्त'}
                    {bucket.atiShubhCount > 0
                      ? ` · ${bucket.atiShubhCount} अति शुभ`
                      : ''}
                  </span>
                </div>

                <span className="text-[11px] text-[#645B50]">
                  {city.nameHi} स्थानीय समय (IST)
                </span>
              </div>

              {bucket.entries.length === 0 ? (
                <div className="px-5 py-4 text-xs text-[#645B50] leading-relaxed">
                  {bucket.emptyReasonHi}
                </div>
              ) : (
                <div className="divide-y divide-[#E4DDD1]">
                  {bucket.entries.map((entry) => {
                    const isSaved = savedSet.has(entry.id);
                    const isCopied = copiedId === entry.id;
                    const isAtiShubh = entry.quality === 'ati-shubh';

                    return (
                      <div
                        key={entry.id}
                        className="p-4 sm:px-5 sm:py-4 hover:bg-[#FAF8F4]/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                      >
                        {/* Left 4 Columns: Date, Weekday & Regional Panchang Identity */}
                        <div className="lg:col-span-4 flex items-start gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-md bg-[#F3EFE7] border border-[#E4DDD1] flex flex-col items-center justify-center shrink-0">
                            <span className="font-mono text-lg font-bold tabular-nums text-[#1C1814] leading-none">
                              {entry.dayNum}
                            </span>
                            <span className="mt-0.5 text-[10px] text-[#645B50] truncate max-w-[44px]">
                              {bucket.shortMonthHi.slice(0, 4)}
                            </span>
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <p className="text-sm font-semibold text-[#1C1814]">
                                {entry.dateStrHi}
                              </p>
                              <span className="text-xs text-[#645B50]">
                                {entry.weekdayHi}
                              </span>
                            </div>

                            <p className="text-xs text-[#645B50]">
                              {entry.regionalMonthHi} {entry.pakshaHi} ·{' '}
                              <strong className="text-[#1C1814] font-medium">
                                {entry.tithiNameHi}
                              </strong>
                            </p>

                            <p className="text-xs text-[#645B50]">
                              {entry.nakshatraNameHi} नक्षत्र · {entry.yogaNameHi} योग
                            </p>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-[11px]">
                              <span
                                className={`font-semibold ${
                                  isAtiShubh ? 'text-[#1B6B46]' : 'text-[#8A5A12]'
                                }`}
                              >
                                {entry.qualityLabelHi}
                              </span>
                              {entry.specialYogaHi && (
                                <>
                                  <span aria-hidden="true" className="text-[#645B50]">·</span>
                                  <span className="font-semibold text-[#B83B1D]">
                                    {entry.specialYogaHi}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Middle 5 Columns: Region-Specific Auspicious Window & Rahu Kaal */}
                        <div className="lg:col-span-5 space-y-1.5 text-xs">
                          <div className="flex items-start gap-2">
                            <Clock
                              className="w-3.5 h-3.5 text-[#1B6B46] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-mono font-semibold tabular-nums text-[#1B6B46]">
                                {entry.primaryWindowRangeHi}
                              </p>
                              <p className="text-[11px] text-[#645B50]">
                                {entry.primaryWindowLabelHi}
                                {entry.secondaryWindowLabelHi &&
                                entry.secondaryWindowRangeHi ? (
                                  <>
                                    {' '}· अतिरिक्त:{' '}
                                    <span className="font-mono tabular-nums text-[#1C1814]">
                                      {entry.secondaryWindowRangeHi}
                                    </span>{' '}
                                    ({entry.secondaryWindowLabelHi})
                                  </>
                                ) : null}
                              </p>
                            </div>
                          </div>

                          <p className="text-[11px] text-[#645B50] font-mono tabular-nums pl-5">
                            वर्ज्य राहुकाल:{' '}
                            <span className="text-[#9F2B2B]">
                              {entry.rahuKaalRangeHi}
                            </span>{' '}
                            · सूर्योदय: {entry.sunriseHi}
                          </p>
                        </div>

                        {/* Right 3 Columns: Practical Actions */}
                        <div className="lg:col-span-3 flex flex-wrap lg:justify-end items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleSave(entry.id)}
                            aria-pressed={isSaved}
                            aria-label={isSaved ? 'सहेजी सूची से हटाएँ' : 'मुहूर्त सहेजें'}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                              isSaved
                                ? 'bg-[#EDF6F0] border-[#1B6B46]/50 text-[#1B6B46]'
                                : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>{isSaved ? 'सहेजा गया' : 'सहेजें'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyEntry(entry)}
                            aria-label="मुहूर्त विवरण कॉपी करें"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
                            )}
                            <span>{isCopied ? 'कॉपी' : 'कॉपी'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenPanchang(entry.date)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#B83B1D] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            <span>पंचांग</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
