import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratDateEntry,
  MuhuratEventCategoryId,
  buildMonthlyMuhuratSearchData,
  getMonthlyEmptyReasonHi,
  searchMonthlyMuhurats,
} from '../lib/vedicMuhuratCalendar';

interface MonthlyMuhuratSearchBarProps {
  /** Currently active Panchang date (determines the target month being searched) */
  selectedDate: Date;
  /** Real-world today date for 'आज' indicator */
  todayDate: Date;
  /** Active location for sunrise/Rahu Kaal/regional Panchang calculations */
  city: CityLocation;
  /** Select a matching auspicious date and inspect its full day Muhurats */
  onSelectDate: (date: Date) => void;
  /** Jump to the full 12-month Vedic Muhurat Calendar sub-tab */
  onOpenFullCalendar: () => void;
}

function getDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const MonthlyMuhuratSearchBar: React.FC<MonthlyMuhuratSearchBarProps> = ({
  selectedDate,
  todayDate,
  city,
  onSelectDate,
  onOpenFullCalendar,
}) => {
  const [query, setQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<
    MuhuratEventCategoryId | 'all'
  >('all');
  const [onlyAtiShubh, setOnlyAtiShubh] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const targetYear = selectedDate.getFullYear();
  const targetMonthIndex = selectedDate.getMonth();

  const monthData = useMemo(
    () => buildMonthlyMuhuratSearchData(targetYear, targetMonthIndex, city),
    [targetYear, targetMonthIndex, city]
  );

  const categoryMetaMap = useMemo(
    () => new Map(MUHURAT_EVENT_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const isSearchActive =
    query.trim().length > 0 || selectedCategory !== 'all' || onlyAtiShubh;

  const searchResult = useMemo(
    () =>
      searchMonthlyMuhurats(
        monthData,
        query,
        selectedCategory,
        onlyAtiShubh
      ),
    [monthData, query, selectedCategory, onlyAtiShubh]
  );

  const todayKey = getDateKey(todayDate);
  const selectedDateKey = getDateKey(selectedDate);

  const handleToggleCategory = (catId: MuhuratEventCategoryId) => {
    if (selectedCategory === catId) {
      setSelectedCategory('all');
    } else {
      setSelectedCategory(catId);
      // Clear conflicting free-text query if the user explicitly picks a category button
      if (query.trim().length > 0) {
        setQuery('');
      }
    }
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    // When typing a fresh free-text search, allow matching across all categories
    if (value.trim().length > 0 && selectedCategory !== 'all') {
      setSelectedCategory('all');
    }
  };

  const handleClearAll = () => {
    setQuery('');
    setSelectedCategory('all');
    setOnlyAtiShubh(false);
    inputRef.current?.focus();
  };

  const handleInspectDate = (date: Date) => {
    onSelectDate(date);
    window.requestAnimationFrame(() => {
      const dialEl = document.getElementById('surya-chakra');
      dialEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleCopyEntry = async (entry: MuhuratDateEntry) => {
    const cat = categoryMetaMap.get(entry.category);
    const text = [
      `${cat?.labelHi ?? 'शुभ मुहूर्त'} — ${city.nameHi} (${city.stateHi})`,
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

  // Compute contextual empty-state message when 0 results match
  const emptyExplanationHi = useMemo(() => {
    if (searchResult.entries.length > 0) return null;
    if (searchResult.matchedCategoryIds.length === 1) {
      return getMonthlyEmptyReasonHi(
        searchResult.matchedCategoryIds[0],
        targetMonthIndex,
        onlyAtiShubh
      );
    }
    if (onlyAtiShubh) {
      return `${monthData.monthLabelHi} में इस खोज हेतु "अति शुभ" श्रेणी की तिथि नहीं मिली — "केवल अति शुभ" फ़िल्टर हटाकर अन्य शुभ मुहूर्त देखें।`;
    }
    return `"${query.trim()}" से मेल खाने वाला कोई शुभ मुहूर्त ${monthData.monthLabelHi} में उपलब्ध नहीं है। कृपया "Vivah", "Griha Pravesh", "वाहन", "व्यापार", "भूमि पूजन" या नक्षत्र का नाम आज़माएँ।`;
  }, [
    searchResult.entries.length,
    searchResult.matchedCategoryIds,
    targetMonthIndex,
    onlyAtiShubh,
    monthData.monthLabelHi,
    query,
  ]);

  const activeCategoryMeta =
    selectedCategory !== 'all' ? categoryMetaMap.get(selectedCategory) ?? null : null;

  return (
    <section
      id="muhurat-month-search"
      aria-labelledby="muhurat-month-search-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Top Archival Header Band */}
      <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            मासिक शुभ मुहूर्त खोज · {monthData.monthLabelHi}
          </p>
          <h2
            id="muhurat-month-search-heading"
            className="font-display text-xl sm:text-2xl text-[#1C1814] mt-0.5"
          >
            विवाह, गृह प्रवेश एवं मांगलिक मुहूर्त खोजें
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#645B50]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1814]">
            <MapPin className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>{city.nameHi}</span>
            <span className="text-[#645B50] font-normal">· {monthData.tradition.labelHi}</span>
          </span>
          <button
            type="button"
            onClick={onOpenFullCalendar}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B83B1D] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            <span>१२ माह कैलेंडर</span>
          </button>
        </div>
      </div>

      {/* Search Input & Quick Category Selector */}
      <div className="p-5 space-y-4">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#645B50] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && isSearchActive) {
                handleClearAll();
              }
            }}
            aria-label="मासिक शुभ मुहूर्त खोजें"
            placeholder='मुहूर्त खोजें — जैसे "Vivah", "Griha Pravesh", "वाहन", "व्यापार", "Bhoomi Pujan" या नक्षत्र...'
            className="w-full pl-10 pr-10 py-2.5 min-h-[44px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-sm text-[#1C1814] placeholder:text-[#645B50]/80 focus:outline-none focus:border-[#B83B1D] focus:bg-[#FFFFFF] transition-colors"
          />
          {(query.length > 0 || selectedCategory !== 'all') && (
            <button
              type="button"
              onClick={handleClearAll}
              aria-label="खोज स्पष्ट करें"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#645B50] hover:text-[#1C1814] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Quick Event Type Selector Strip (Current Month Counts) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#645B50] mr-0.5">
            {monthData.monthLabelHi} के प्रमुख प्रकार:
          </span>
          {MUHURAT_EVENT_CATEGORIES.map((cat) => {
            const count = monthData.byCategory[cat.id]?.length ?? 0;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleToggleCategory(cat.id)}
                className={`px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#1C1814]'
                }`}
                title={`${cat.labelHi} (${cat.englishLabel})`}
              >
                <span>{cat.shortLabelHi}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    isSelected ? 'text-[#FAF8F4]/90' : 'text-[#645B50]'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Idle Compact Summary Strip */}
        {!isSearchActive && (
          <div className="pt-3 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#645B50]">
            <p>
              <strong className="font-semibold text-[#1C1814] font-mono tabular-nums">
                {monthData.allEntries.length}
              </strong>{' '}
              मासिक शुभ मुहूर्त ({monthData.monthLabelHi}) की गणना तैयार है — ऊपर नाम लिखें (जैसे{' '}
              <span className="text-[#1C1814] font-medium">Vivah</span>,{' '}
              <span className="text-[#1C1814] font-medium">Griha Pravesh</span>,{' '}
              <span className="text-[#1C1814] font-medium">पुष्य</span>) या कोई श्रेणी चुनें।
            </p>
            <button
              type="button"
              onClick={() => setOnlyAtiShubh(true)}
              className="text-xs font-medium text-[#1B6B46] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              इस माह के सभी अति शुभ दिन देखें
            </button>
          </div>
        )}

        {/* Active Search Results Panel */}
        {isSearchActive && (
          <div className="pt-4 border-t border-[#E4DDD1] space-y-4">
            {/* Result Status & Filter Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#1C1814]">
                  {activeCategoryMeta
                    ? `${activeCategoryMeta.labelHi} — ${monthData.monthLabelHi}`
                    : query.trim()
                    ? `"${query.trim()}" के लिए ${monthData.monthLabelHi} के मुहूर्त`
                    : `${monthData.monthLabelHi} के अति शुभ मुहूर्त`}
                </p>
                <p className="text-xs text-[#645B50] mt-0.5 font-mono tabular-nums">
                  {searchResult.entries.length > 0
                    ? `${searchResult.entries.length} शुभ तिथियाँ मिलीं · स्थानीय सूर्योदय व राहुकाल के अनुसार`
                    : '0 परिणाम मिले'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyAtiShubh((prev) => !prev)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    onlyAtiShubh
                      ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46]'
                      : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:border-[#1C1814] hover:text-[#1C1814]'
                  }`}
                >
                  केवल अति शुभ
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-3 py-1.5 min-h-[34px] text-xs font-medium text-[#645B50] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#1C1814] hover:text-[#1C1814] transition-colors cursor-pointer whitespace-nowrap"
                >
                  स्पष्ट करें
                </button>
              </div>
            </div>

            {activeCategoryMeta && (
              <p className="text-xs text-[#645B50] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 leading-relaxed">
                <strong className="font-medium text-[#1C1814]">शास्त्रीय आधार:</strong>{' '}
                {activeCategoryMeta.classicalBasisHi}
              </p>
            )}

            {/* Results List or Empty State */}
            {searchResult.entries.length === 0 ? (
              <div className="p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-center space-y-3">
                <p className="text-sm font-medium text-[#1C1814]">
                  {monthData.monthLabelHi} में इस खोज के लिए कोई शुभ मुहूर्त नहीं मिला।
                </p>
                {emptyExplanationHi && (
                  <p className="text-xs text-[#645B50] max-w-2xl mx-auto leading-relaxed">
                    {emptyExplanationHi}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {onlyAtiShubh && (
                    <button
                      type="button"
                      onClick={() => setOnlyAtiShubh(false)}
                      className="px-3.5 py-2 text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] transition-colors cursor-pointer"
                    >
                      सभी शुभ मुहूर्त दिखाएँ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenFullCalendar}
                    className="px-3.5 py-2 text-xs font-medium bg-[#B83B1D] text-[#FAF8F4] rounded-md hover:bg-[#932D15] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>आगामी १२ माह का मुहूर्त कैलेंडर देखें</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="border border-[#E4DDD1] rounded-md overflow-hidden divide-y divide-[#E4DDD1] max-h-[440px] overflow-y-auto">
                {searchResult.entries.map((entry) => {
                  const cat = categoryMetaMap.get(entry.category);
                  const isTodayEntry = entry.dateKey === todayKey;
                  const isSelectedDay = entry.dateKey === selectedDateKey;
                  const isCopied = copiedId === entry.id;

                  return (
                    <div
                      key={entry.id}
                      className={`p-4 transition-colors ${
                        isSelectedDay ? 'bg-[#FAF5EB]' : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        {/* Left: Date, Category & Panchang Metadata */}
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span className="font-display text-base font-semibold text-[#1C1814]">
                              {entry.dateStrHi}
                            </span>
                            <span className="text-xs font-medium text-[#645B50]">
                              · {entry.weekdayHi}
                            </span>
                            {isTodayEntry && (
                              <span className="text-[11px] font-semibold text-[#B83B1D] border border-[#B83B1D]/40 bg-[#FAF8F4] px-1.5 py-0.5 rounded-sm">
                                आज
                              </span>
                            )}
                            {isSelectedDay && !isTodayEntry && (
                              <span className="text-[11px] font-medium text-[#8A5A12] border border-[#8A5A12]/40 bg-[#FAF8F4] px-1.5 py-0.5 rounded-sm">
                                चयनित दिन
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-[#1C1814] bg-[#F3EFE7] border border-[#E4DDD1] px-2 py-0.5 rounded-sm">
                              {cat?.shortLabelHi ?? entry.category}
                            </span>
                            <span
                              className={`text-xs font-semibold font-mono tabular-nums ${
                                entry.quality === 'ati-shubh'
                                  ? 'text-[#1B6B46]'
                                  : 'text-[#8A5A12]'
                              }`}
                            >
                              {entry.qualityLabelHi} · {entry.score}%
                            </span>
                            {entry.specialYogaHi && (
                              <span className="text-[11px] font-semibold text-[#1B6B46] border border-[#1B6B46]/35 bg-[#F2F7F4] px-2 py-0.5 rounded-sm">
                                {entry.specialYogaHi}
                              </span>
                            )}
                          </div>

                          {/* Local Auspicious Time Window & Rahu Kaal */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                            <span className="inline-flex items-center gap-1.5 text-[#1C1814] font-medium">
                              <Clock
                                className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{entry.primaryWindowLabelHi}:</span>
                              <span className="font-mono tabular-nums font-semibold text-[#1B6B46]">
                                {entry.primaryWindowRangeHi}
                              </span>
                            </span>
                            {entry.secondaryWindowLabelHi && entry.secondaryWindowRangeHi && (
                              <span className="text-[#645B50]">
                                अतिरिक्त:{' '}
                                <span className="text-[#1C1814] font-medium">
                                  {entry.secondaryWindowLabelHi}
                                </span>{' '}
                                <span className="font-mono tabular-nums text-[#1C1814]">
                                  ({entry.secondaryWindowRangeHi})
                                </span>
                              </span>
                            )}
                            <span className="text-[#9F2B2B] font-mono tabular-nums">
                              राहुकाल वर्ज्य: {entry.rahuKaalRangeHi}
                            </span>
                          </div>

                          {/* Panchang Limb Summary */}
                          <p className="text-xs text-[#645B50]">
                            {entry.regionalMonthHi} {entry.pakshaHi} · {entry.tithiNameHi} ·{' '}
                            {entry.nakshatraNameHi} नक्षत्र · {entry.yogaNameHi} योग
                          </p>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopyEntry(entry)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#645B50] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md hover:border-[#1C1814] hover:text-[#1C1814] transition-colors cursor-pointer whitespace-nowrap"
                            title="मुहूर्त विवरण कॉपी करें"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                                <span className="text-[#1B6B46]">कॉपी हुआ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>कॉपी</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleInspectDate(entry.date)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>इस दिन का मुहूर्त देखें</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
