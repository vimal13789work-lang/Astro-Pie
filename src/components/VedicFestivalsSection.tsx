import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, Sparkles } from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { formatDateFullHi } from '../lib/vedicPanchang';
import {
  FestivalCategory,
  UpcomingVedicEvent,
  getUpcomingVedicFestivals,
} from '../lib/vedicFestivals';

interface VedicFestivalsSectionProps {
  selectedDate: Date;
  city: CityLocation;
  onSelectDate: (date: Date) => void;
}

type FilterMode = 'all' | FestivalCategory;

export const VedicFestivalsSection: React.FC<VedicFestivalsSectionProps> = ({
  selectedDate,
  city,
  onSelectDate,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');

  const events = useMemo(
    () => getUpcomingVedicFestivals(selectedDate, city, 30),
    [selectedDate, city]
  );

  const endDate = useMemo(
    () =>
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + 29
      ),
    [selectedDate]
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

  return (
    <section
      id="vaidik-parva"
      aria-labelledby="vaidik-parva-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            09. आगामी 30 दिनों के प्रमुख हिंदू पर्व, व्रत एवं संक्रांति
          </p>
          <h2
            id="vaidik-parva-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            वैदिक पर्व एवं व्रत सूची — {city.nameHi} पंचांग
          </h2>
        </div>

        <p className="text-xs text-[#645B50] font-mono tabular-nums">
          {formatDateFullHi(selectedDate)} — {formatDateFullHi(endDate)}
        </p>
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
              आगामी 30 दिनों में इस श्रेणी का कोई विशेष पर्व उपलब्ध नहीं है।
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

                  <button
                    type="button"
                    onClick={() => handleOpenDatePanchang(ev.date)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>पंचांग खोलें</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
