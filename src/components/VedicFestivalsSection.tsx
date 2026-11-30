import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  CalendarPlus,
  Check,
  Download,
  Plus,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { formatDateFullHi } from '../lib/vedicPanchang';
import {
  FestivalCategory,
  UpcomingVedicEvent,
  getUpcomingVedicFestivals,
} from '../lib/vedicFestivals';
import {
  CustomVratRecurrence,
  CustomVratReminder,
  loadCustomVrats,
  saveCustomVrats,
} from '../lib/customVrats';
import {
  buildCustomVratsIcsContent,
  buildFestivalsIcsContent,
  downloadIcsFile,
} from '../lib/icsExporter';

interface VedicFestivalsSectionProps {
  selectedDate: Date;
  city: CityLocation;
  onSelectDate: (date: Date) => void;
  onOpenFestivalShareCard?: (event: UpcomingVedicEvent) => void;
}

type FilterMode = 'all' | FestivalCategory;

export const VedicFestivalsSection: React.FC<VedicFestivalsSectionProps> = ({
  selectedDate,
  city,
  onSelectDate,
  onOpenFestivalShareCard,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [rangeDays, setRangeDays] = useState<30 | 90>(30);
  const [exportedKey, setExportedKey] = useState<string | null>(null);
  const [customVrats, setCustomVrats] = useState<CustomVratReminder[]>(() =>
    loadCustomVrats()
  );
  const [isAddVratOpen, setIsAddVratOpen] = useState(false);
  const [vratTitle, setVratTitle] = useState('');
  const [vratDateStr, setVratDateStr] = useState(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [vratDeity, setVratDeity] = useState('');
  const [vratRecurrence, setVratRecurrence] =
    useState<CustomVratRecurrence>('monthly');
  const [vratReminderHours, setVratReminderHours] = useState<number>(6);
  const [vratNotes, setVratNotes] = useState('');

  const events = useMemo(
    () => getUpcomingVedicFestivals(selectedDate, city, rangeDays),
    [selectedDate, city, rangeDays]
  );

  const endDate = useMemo(
    () =>
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + (rangeDays - 1)
      ),
    [selectedDate, rangeDays]
  );

  const counts = useMemo(() => {
    let festival = 0;
    let vrata = 0;
    let sankranti = 0;
    for (const ev of events) {
      if (ev.category === 'festival') festival++;
      else if (ev.category === 'vrata') vrata++;
      else sankranti++;
    }
    return { all: events.length, festival, vrata, sankranti };
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (filter === 'all') return events;
    return events.filter((e) => e.category === filter);
  }, [events, filter]);

  const nextHighlight: UpcomingVedicEvent | null = events[0] ?? null;

  const filterTabs: { id: FilterMode; labelHi: string; count: number }[] = [
    { id: 'all', labelHi: 'सभी पर्व व व्रत', count: counts.all },
    { id: 'festival', labelHi: 'प्रमुख पर्व', count: counts.festival },
    { id: 'vrata', labelHi: 'व्रत एवं उपवास', count: counts.vrata },
    { id: 'sankranti', labelHi: 'सूर्य संक्रांति', count: counts.sankranti },
  ];

  const handleOpenDatePanchang = (date: Date) => {
    onSelectDate(date);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getCategoryAccentClass = (category: FestivalCategory): string => {
    if (category === 'festival') return 'text-[#B83B1D]';
    if (category === 'sankranti') return 'text-[#9A6314]';
    return 'text-[#1B6B46]';
  };

  const handleExportBulkIcs = () => {
    if (filteredEvents.length === 0) return;
    const ics = buildFestivalsIcsContent(filteredEvents, city.nameHi);
    downloadIcsFile(ics, `surya-panchang-festivals-${rangeDays}d.ics`);
    setExportedKey('bulk');
    window.setTimeout(() => setExportedKey(null), 2400);
  };

  const handleExportSingleIcs = (ev: UpcomingVedicEvent) => {
    const ics = buildFestivalsIcsContent([ev], city.nameHi);
    const safeSlug = ev.id.replace(/[^a-zA-Z0-9-_]/g, '-').slice(0, 48);
    downloadIcsFile(ics, `surya-panchang-${safeSlug}.ics`);
    setExportedKey(ev.id);
    window.setTimeout(() => setExportedKey(null), 2200);
  };

  const handleAddCustomVrat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = vratTitle.trim();
    if (!cleanTitle || !/^\d{4}-\d{2}-\d{2}$/.test(vratDateStr)) return;
    const entry: CustomVratReminder = {
      id: `vrat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      dateStr: vratDateStr,
      deityOrCategory: vratDeity.trim() || 'व्यक्तिगत व्रत',
      notes: vratNotes.trim(),
      recurrence: vratRecurrence,
      reminderHoursBefore: vratReminderHours,
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...customVrats].slice(0, 50);
    setCustomVrats(next);
    saveCustomVrats(next);
    setVratTitle('');
    setVratDeity('');
    setVratNotes('');
    setIsAddVratOpen(false);
  };

  const handleDeleteCustomVrat = (id: string) => {
    const next = customVrats.filter((v) => v.id !== id);
    setCustomVrats(next);
    saveCustomVrats(next);
  };

  const handleExportAllCustomVratsIcs = () => {
    if (customVrats.length === 0) return;
    const ics = buildCustomVratsIcsContent(customVrats, city.nameHi);
    downloadIcsFile(ics, 'surya-panchang-custom-vrats.ics');
    setExportedKey('custom-bulk');
    window.setTimeout(() => setExportedKey(null), 2400);
  };

  const handleExportSingleCustomVratIcs = (vrat: CustomVratReminder) => {
    const ics = buildCustomVratsIcsContent([vrat], city.nameHi);
    const safeSlug = vrat.id.replace(/[^a-zA-Z0-9-_]/g, '-').slice(0, 40);
    downloadIcsFile(ics, `surya-panchang-${safeSlug}.ics`);
    setExportedKey(vrat.id);
    window.setTimeout(() => setExportedKey(null), 2200);
  };

  const getRecurrenceLabelHi = (rec: CustomVratRecurrence): string => {
    if (rec === 'monthly') return 'मासिक पुनरावृत्ति';
    if (rec === 'yearly') return 'वार्षिक पुनरावृत्ति';
    return 'एक बार';
  };

  return (
    <section
      id="vaidik-parva"
      aria-labelledby="vaidik-parva-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            09. आगामी {rangeDays} दिनों के प्रमुख हिंदू पर्व, व्रत एवं संक्रांति
          </p>
          <h2
            id="vaidik-parva-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            वैदिक पर्व एवं व्रत सूची — {city.nameHi} पंचांग
          </h2>
          <p className="mt-1 text-xs text-[#645B50] font-mono tabular-nums">
            {formatDateFullHi(selectedDate)} — {formatDateFullHi(endDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="पर्व अवधि चुनें"
            className="inline-flex items-center border border-[#E4DDD1] bg-[#FFFFFF] rounded-md overflow-hidden"
          >
            {([30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                aria-pressed={rangeDays === days}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  rangeDays === days
                    ? 'bg-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:text-[#14110E]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {days} दिन
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={filteredEvents.length === 0}
            onClick={handleExportBulkIcs}
            title="सभी पर्व व व्रतों को Google / Apple / Outlook कैलेंडर (.ics) में जोड़ें"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] disabled:opacity-45 text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportedKey === 'bulk' ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>कैलेंडर डाउनलोड हुआ</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>कैलेंडर में जोड़ें (.ics)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Next Upcoming Highlight Strip */}
      {nextHighlight && (
        <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#B83B1D]">
                {nextHighlight.daysAhead === 0 ? 'आज का प्रमुख पर्व / व्रत' : 'अगला आगामी पर्व / व्रत'}
              </span>
              <span className="text-[#C9C0B1]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums font-medium text-[#1C1814]">
                {nextHighlight.relativeLabelHi}
              </span>
              <span className="text-[#C9C0B1]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#645B50]">
                {nextHighlight.dateStrHi} ({nextHighlight.weekdayHi})
              </span>
            </div>

            <h3 className="mt-1.5 font-display text-2xl text-[#1C1814] leading-snug">
              {nextHighlight.titleHi}
            </h3>

            <p className="mt-1.5 text-sm leading-relaxed text-[#645B50] max-w-2xl">
              {nextHighlight.descriptionHi}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-4 lg:pt-0 border-[#E4DDD1]">
            <div className="text-xs text-[#645B50] lg:text-right">
              <p className="font-medium text-[#1C1814]">{nextHighlight.tithiFullHi}</p>
              <p className="mt-0.5 font-mono tabular-nums">
                सूर्योदय: {nextHighlight.sunriseHi}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenFestivalShareCard && (
                <button
                  type="button"
                  onClick={() => onOpenFestivalShareCard(nextHighlight)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] hover:border-[#B83B1D] text-[#1C1814] border border-[#E4DDD1] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>शुभकामना कार्ड</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleOpenDatePanchang(nextHighlight.date)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C25] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>इस दिन का पंचांग देखें</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Broadsheet List Card */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        {/* Category Filter Bar */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="पर्व व व्रत श्रेणी चुनें"
            className="flex flex-wrap items-center gap-1"
          >
            {filterTabs.map((tab) => {
              const isSelected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    isSelected
                      ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                      : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                  }`}
                >
                  <span>{tab.labelHi}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isSelected ? 'text-[#E4DDD1]' : 'text-[#645B50]'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#645B50]">
            <CalendarDays className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>उदया तिथि सिद्धांत · {city.nameHi}</span>
          </div>
        </div>

        {/* Chronological Event Rows */}
        {filteredEvents.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[#1C1814]">
              आगामी {rangeDays} दिनों में इस श्रेणी का कोई विशेष पर्व उपलब्ध नहीं है।
            </p>
            <p className="mt-1 text-xs text-[#645B50]">
              कृपया अन्य श्रेणी चुनें या ऊपर से आगे की तिथि का चयन करें।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD1]">
            {filteredEvents.map((ev) => (
              <article
                key={ev.id}
                className={`p-5 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-start gap-4 md:gap-6 transition-colors ${
                  ev.daysAhead === 0 ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]/60'
                }`}
              >
                {/* Left Archival Date Column */}
                <div className="md:w-36 shrink-0 flex md:flex-col items-baseline md:items-start justify-between gap-2 md:gap-0.5 md:border-r md:border-[#E4DDD1] md:pr-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#1C1814]">
                      {String(ev.dayNum).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-[#1C1814]">{ev.monthShortHi}</span>
                  </div>
                  <p className="text-xs text-[#645B50]">{ev.weekdayHi}</p>
                  <p
                    className={`text-xs font-mono tabular-nums font-medium md:mt-1 ${
                      ev.daysAhead === 0 ? 'text-[#B83B1D]' : 'text-[#645B50]'
                    }`}
                  >
                    {ev.relativeLabelHi}
                  </p>
                </div>

                {/* Center Event Editorial Body */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className={`font-semibold ${getCategoryAccentClass(ev.category)}`}>
                      {ev.categoryLabelHi}
                    </span>
                    <span className="text-[#C9C0B1]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#1C1814] font-medium">{ev.tithiFullHi}</span>
                    <span className="text-[#C9C0B1]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#645B50]">आराध्य: {ev.deityHi}</span>
                  </div>

                  <h3 className="mt-1 font-display text-xl text-[#1C1814] leading-snug">
                    {ev.titleHi}
                  </h3>

                  <p className="mt-1.5 text-sm leading-relaxed text-[#463F37] max-w-prose">
                    {ev.descriptionHi}
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-[#645B50]">
                    <span className="font-semibold text-[#1C1814]">विधि संकेत:</span>{' '}
                    {ev.observanceNoteHi}
                  </p>
                </div>

                {/* Right Timing & Jump Action */}
                <div className="md:w-44 shrink-0 flex flex-row md:flex-col items-center md:items-end justify-between gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-[#E4DDD1]">
                  <div className="text-xs text-[#645B50] md:text-right font-mono tabular-nums">
                    <p>सूर्योदय: {ev.sunriseHi}</p>
                    {ev.tithiEndHi && <p className="mt-0.5">तिथि अंत: {ev.tithiEndHi}</p>}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {onOpenFestivalShareCard && (
                      <button
                        type="button"
                        onClick={() => onOpenFestivalShareCard(ev)}
                        title={`${ev.titleHi} का WhatsApp / Instagram शुभकामना कार्ड बनाएँ`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Share2 className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                        <span>कार्ड</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleExportSingleIcs(ev)}
                      title={`${ev.titleHi} को कैलेंडर (.ics) में सहेजें`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] text-[#645B50] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {exportedKey === ev.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                          <span className="text-[#1B6B46]">सहेजा</span>
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                          <span>.ics</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenDatePanchang(ev.date)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>पंचांग खोलें</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Custom User Vrats & Personal Sankalp Calendar Sync (.ics) */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#B83B1D]">
              व्यक्तिगत व्रत एवं संकल्प स्मरण · Calendar Sync (.ics)
            </p>
            <h3 className="font-display text-lg sm:text-xl text-[#1C1814] mt-0.5">
              मेरे कस्टम व्रत ({customVrats.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAddVratOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] hover:border-[#B83B1D] text-[#1C1814] border border-[#E4DDD1] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>{isAddVratOpen ? 'फ़ॉर्म बंद करें' : 'नया व्रत जोड़ें'}</span>
            </button>

            <button
              type="button"
              disabled={customVrats.length === 0}
              onClick={handleExportAllCustomVratsIcs}
              title="सभी कस्टम व्रतों को Google / Apple / Outlook कैलेंडर (.ics) में निर्यात करें"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C25] disabled:opacity-45 text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {exportedKey === 'custom-bulk' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>कस्टम व्रत .ics डाउनलोड हुआ</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>कस्टम व्रत (.ics)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isAddVratOpen && (
          <form
            onSubmit={handleAddCustomVrat}
            className="p-5 sm:px-6 bg-[#FAF8F4] border-b border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            <div>
              <label
                htmlFor="custom-vrat-title"
                className="block text-xs font-medium text-[#645B50] mb-1"
              >
                व्रत / पूजन का नाम *
              </label>
              <input
                id="custom-vrat-title"
                type="text"
                required
                maxLength={80}
                value={vratTitle}
                onChange={(e) => setVratTitle(e.target.value)}
                placeholder="उदा. संकष्टी संकल्प, कुलदेवी पूजन"
                className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-vrat-date"
                className="block text-xs font-medium text-[#645B50] mb-1"
              >
                तिथि / दिनांक *
              </label>
              <input
                id="custom-vrat-date"
                type="date"
                required
                value={vratDateStr}
                onChange={(e) => setVratDateStr(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-vrat-deity"
                className="block text-xs font-medium text-[#645B50] mb-1"
              >
                आराध्य / श्रेणी
              </label>
              <input
                id="custom-vrat-deity"
                type="text"
                maxLength={60}
                value={vratDeity}
                onChange={(e) => setVratDeity(e.target.value)}
                placeholder="उदा. भगवान शिव, हनुमान जी"
                className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-vrat-recurrence"
                className="block text-xs font-medium text-[#645B50] mb-1"
              >
                आवृत्ति (Recurrence)
              </label>
              <select
                id="custom-vrat-recurrence"
                value={vratRecurrence}
                onChange={(e) =>
                  setVratRecurrence(e.target.value as CustomVratRecurrence)
                }
                className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
              >
                <option value="once">एक बार</option>
                <option value="monthly">मासिक (१२ माह तक)</option>
                <option value="yearly">वार्षिक (५ वर्ष तक)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-vrat-reminder"
                className="block text-xs font-medium text-[#645B50] mb-1"
              >
                पूर्व-स्मरण अलार्म
              </label>
              <select
                id="custom-vrat-reminder"
                value={vratReminderHours}
                onChange={(e) => setVratReminderHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
              >
                <option value={2}>2 घंटे पूर्व</option>
                <option value={6}>6 घंटे पूर्व</option>
                <option value={12}>12 घंटे पूर्व</option>
                <option value={24}>24 घंटे पूर्व</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-vrat-notes"
                className="block text-xs font-medium text-[#645B50] mb-1"
              >
                संकल्प व टिप्पणी
              </label>
              <input
                id="custom-vrat-notes"
                type="text"
                maxLength={140}
                value={vratNotes}
                onChange={(e) => setVratNotes(e.target.value)}
                placeholder="उदा. फलाहार, दीपदान व संध्या आरती"
                className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAddVratOpen(false)}
                className="px-3.5 py-2 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#645B50] border border-[#E4DDD1] rounded-md hover:text-[#1C1814] cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                className="px-4 py-2 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
              >
                व्रत सहेजें
              </button>
            </div>
          </form>
        )}

        {customVrats.length === 0 ? (
          <div className="p-5 sm:px-6 text-xs text-[#645B50] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="leading-relaxed">
              अपने पारिवारिक पूजन, कुलदेवता दिवस, संकष्टी या निजी व्रत संकल्प यहाँ जोड़ें और सीधे Google / Apple / Outlook कैलेंडर (.ics) में सिंक करें।
            </p>
            {!isAddVratOpen && (
              <button
                type="button"
                onClick={() => setIsAddVratOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-[#B83B1D] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>पहला कस्टम व्रत जोड़ें</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD1]">
            {customVrats.map((vrat) => (
              <div
                key={vrat.id}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4]/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-mono font-semibold text-[#B83B1D] tabular-nums">
                      {vrat.dateStr}
                    </span>
                    <span className="text-[#C9C0B1]" aria-hidden="true">·</span>
                    <span className="font-medium text-[#1C1814]">{vrat.deityOrCategory}</span>
                    <span className="text-[#C9C0B1]" aria-hidden="true">·</span>
                    <span className="text-[#645B50]">{getRecurrenceLabelHi(vrat.recurrence)}</span>
                    <span className="text-[#C9C0B1]" aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] text-[#645B50]">
                      अलार्म: -{vrat.reminderHoursBefore}h
                    </span>
                  </div>
                  <p className="mt-1 font-display text-lg text-[#1C1814] leading-snug">
                    {vrat.title}
                  </p>
                  {vrat.notes && (
                    <p className="mt-0.5 text-xs text-[#645B50] leading-relaxed">
                      {vrat.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportSingleCustomVratIcs(vrat)}
                    title={`${vrat.title} को कैलेंडर (.ics) में सहेजें`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {exportedKey === vrat.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                        <span className="text-[#1B6B46]">सहेजा</span>
                      </>
                    ) : (
                      <>
                        <CalendarPlus className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                        <span>.ics</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomVrat(vrat.id)}
                    aria-label={`${vrat.title} हटाएँ`}
                    title="हटाएँ"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#E4DDD1] bg-[#FFFFFF] text-[#645B50] hover:border-[#9F2B2B] hover:text-[#9F2B2B] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
