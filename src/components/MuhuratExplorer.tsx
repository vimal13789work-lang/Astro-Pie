import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Filter } from 'lucide-react';
import {
  ACTIVITY_FILTERS,
  ActivityCategory,
  PanchangData,
  QualityLevel,
  TimeWindow,
  formatDurationHi,
  formatTimeHi,
} from '../lib/vedicPanchang';

type ExplorerTab = 'shubh' | 'day-chog' | 'night-chog' | 'ashubh' | 'hora';

interface MuhuratExplorerProps {
  panchang: PanchangData;
  isToday: boolean;
  liveMinute: number;
  onInspectOnDial: (minute: number) => void;
}

function getQualityTextClass(q: QualityLevel): string {
  switch (q) {
    case 'ati-shubh':
    case 'shubh':
      return 'text-[#1B6B46]';
    case 'samanya':
      return 'text-[#9A6314]';
    case 'ashubh':
      return 'text-[#9F2B2B]';
  }
}

export const MuhuratExplorer: React.FC<MuhuratExplorerProps> = ({
  panchang,
  isToday,
  liveMinute,
  onInspectOnDial,
}) => {
  const [activeTab, setActiveTab] = useState<ExplorerTab>('shubh');
  const [activityFilter, setActivityFilter] = useState<ActivityCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>('abhijit');

  const tabs: { id: ExplorerTab; labelHi: string; count: number }[] = [
    { id: 'shubh', labelHi: 'शुभ मुहूर्त', count: panchang.shubhMuhurats.length },
    { id: 'day-chog', labelHi: 'दिन चौघड़िया', count: panchang.dayChoghadiya.length },
    { id: 'night-chog', labelHi: 'रात्रि चौघड़िया', count: panchang.nightChoghadiya.length },
    { id: 'ashubh', labelHi: 'अशुभ काल', count: panchang.ashubhKaals.length },
    { id: 'hora', labelHi: 'ग्रह होरा (24 घंटे)', count: panchang.dayHoras.length + panchang.nightHoras.length },
  ];

  const baseWindows: TimeWindow[] = useMemo(() => {
    switch (activeTab) {
      case 'shubh':
        return panchang.shubhMuhurats;
      case 'day-chog':
        return panchang.dayChoghadiya;
      case 'night-chog':
        return panchang.nightChoghadiya;
      case 'ashubh':
        return panchang.ashubhKaals;
      case 'hora':
        return [...panchang.dayHoras, ...panchang.nightHoras];
    }
  }, [activeTab, panchang]);

  const displayedWindows = useMemo(() => {
    if (activeTab === 'ashubh' || activityFilter === 'all') {
      return baseWindows;
    }
    return baseWindows.filter((w) => w.categories.includes(activityFilter));
  }, [activeTab, activityFilter, baseWindows]);

  const handleTabChange = (nextTab: ExplorerTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'ashubh') {
      setActivityFilter('all');
    }
    setExpandedId(null);
  };

  return (
    <section
      id="shubh-muhurat"
      aria-labelledby="shubh-muhurat-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            03. सम्पूर्ण दिवस मुहूर्त, चौघड़िया एवं अशुभ काल
          </p>
          <h2
            id="shubh-muhurat-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            सम्पूर्ण दिन के शुभ मुहूर्त व अशुभ काल
          </h2>
        </div>

        <p className="text-xs text-[#645B50] font-mono tabular-nums">
          सूर्योदय से अगले सूर्योदय तक (24 घंटे)
        </p>
      </div>

      {/* Primary Interactive Segmented Tab Controls */}
      <div className="mt-6 flex flex-col gap-4">
        <div
          role="tablist"
          aria-label="मुहूर्त श्रेणियाँ"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTabChange(tab.id)}
                className={`px-3.5 py-2 min-h-[40px] text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B83B1D] ${
                  isSelected
                    ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs border border-[#E4DDD1]'
                    : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
                }`}
              >
                <span>{tab.labelHi}</span>
                <span className="ml-1.5 text-xs font-mono tabular-nums text-[#645B50]">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Activity Filter Bar (hidden on Ashubh tab) */}
        {activeTab !== 'ashubh' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645B50] mr-1">
              <Filter className="w-3.5 h-3.5" aria-hidden="true" />
              <span>कार्य अनुसार छांटें:</span>
            </span>
            {ACTIVITY_FILTERS.map((f) => {
              const isSelected = activityFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActivityFilter(f.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                      : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#1C1814] hover:text-[#1C1814]'
                  }`}
                >
                  {f.labelHi}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Archival Tabular Muhurat Schedule */}
      <div className="mt-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        {/* Table Header Row (Desktop) */}
        <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#F3EFE7] border-b border-[#E4DDD1] text-xs font-medium text-[#645B50]">
          <div className="col-span-4">मुहूर्त / अवधि</div>
          <div className="col-span-4">समय सीमा (आरंभ – समाप्ति)</div>
          <div className="col-span-2">फल / प्रकृति</div>
          <div className="col-span-2 text-right">विवरण व चक्र</div>
        </div>

        {displayedWindows.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[#1C1814]">
              चयनित कार्य के लिए इस खंड में कोई विशेष मुहूर्त उपलब्ध नहीं है।
            </p>
            <p className="text-xs text-[#645B50] mt-1">
              कृपया अन्य खंड (जैसे दिन चौघड़िया या ग्रह होरा) देखें अथवा सभी मुहूर्त प्रदर्शित करें।
            </p>
            <button
              type="button"
              onClick={() => setActivityFilter('all')}
              className="mt-4 px-4 py-2 text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] transition-colors cursor-pointer"
            >
              सभी मुहूर्त दिखाएं
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD1]">
            {displayedWindows.map((win) => {
              const isLiveActive =
                isToday && liveMinute >= win.startMinutes && liveMinute < win.endMinutes;
              const isExpanded = expandedId === win.id;
              const durationMin = Math.max(1, win.endMinutes - win.startMinutes);

              return (
                <div
                  key={win.id}
                  className={`transition-colors ${
                    isLiveActive ? 'bg-[#FAF5EB]' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-5 py-4 items-center">
                    {/* Col 1: Muhurat Name & Subtitle */}
                    <div className="md:col-span-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-[#1C1814]">
                          {win.nameHi}
                        </h3>
                        {isLiveActive && (
                          <span className="text-xs font-semibold text-[#B83B1D]">
                            · अभी सक्रिय
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#645B50] mt-0.5">{win.subtitleHi}</p>
                    </div>

                    {/* Col 2: Exact Tabular Time Range */}
                    <div className="md:col-span-4">
                      <p className="font-mono text-sm font-medium tabular-nums text-[#1C1814]">
                        {formatTimeHi(win.startMinutes)} — {formatTimeHi(win.endMinutes)}
                      </p>
                      <p className="text-xs text-[#645B50] mt-0.5 font-mono tabular-nums">
                        अवधि: {formatDurationHi(durationMin)}
                      </p>
                    </div>

                    {/* Col 3: Quality (Explicit Text + Restrained Semantic Ink) */}
                    <div className="md:col-span-2">
                      <p className={`text-sm font-semibold ${getQualityTextClass(win.quality)}`}>
                        {win.qualityLabelHi}
                      </p>
                    </div>

                    {/* Col 4: Interactive Actions */}
                    <div className="md:col-span-2 flex items-center md:justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : win.id)}
                        className="text-xs font-medium text-[#1C1814] hover:text-[#B83B1D] underline underline-offset-4 cursor-pointer py-1 whitespace-nowrap"
                      >
                        {isExpanded ? 'संक्षिप्त करें' : 'विवरण'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onInspectOnDial(
                            Math.round((win.startMinutes + win.endMinutes) / 2)
                          );
                          const dialEl = document.getElementById('surya-chakra');
                          dialEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer py-1 whitespace-nowrap"
                        title="सूर्य चक्र पर यह समय देखें"
                      >
                        <span>चक्र पर</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Guidance Panel */}
                  {isExpanded && (
                    <div className="px-5 pb-4 pt-1 bg-[#FAF8F4] border-t border-[#E4DDD1]/70">
                      <p className="text-sm text-[#1C1814] leading-relaxed max-w-3xl">
                        {win.descriptionHi}
                      </p>
                      <p className="mt-2 text-xs text-[#645B50]">
                        <strong className="font-medium text-[#1C1814]">प्रमुख अनुशंसित कार्य:</strong>{' '}
                        {win.suitableForHi.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
