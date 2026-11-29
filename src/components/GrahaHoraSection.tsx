import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Clock, Moon, Sun } from 'lucide-react';
import {
  HORA_PLANET_FILTERS,
  PanchangData,
  QualityLevel,
  TimeWindow,
  formatDurationHi,
  formatTimeHi,
  formatTimeShortHi,
  resolveActiveHora,
} from '../lib/vedicPanchang';

type HoraPeriodFilter = 'all' | 'day' | 'night';
type PlanetFilterKey = (typeof HORA_PLANET_FILTERS)[number]['key'];

interface GrahaHoraSectionProps {
  panchang: PanchangData;
  isToday: boolean;
  liveMinute: number;
  onInspectOnDial: (minute: number) => void;
}

function qualityTextClass(q: QualityLevel): string {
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

export const GrahaHoraSection: React.FC<GrahaHoraSectionProps> = ({
  panchang,
  isToday,
  liveMinute,
  onInspectOnDial,
}) => {
  const [periodFilter, setPeriodFilter] = useState<HoraPeriodFilter>('all');
  const [planetFilter, setPlanetFilter] = useState<PlanetFilterKey>('all');
  const [selectedHoraId, setSelectedHoraId] = useState<string | null>(null);

  // Resolve the active Hora based on current clock time for the selected date
  const activeState = useMemo(
    () => resolveActiveHora(panchang, liveMinute),
    [panchang, liveMinute]
  );

  const allHoras = useMemo(
    () => [...panchang.dayHoras, ...panchang.nightHoras],
    [panchang]
  );

  // Filtered list for the 24-hour schedule grid
  const visibleHoras = useMemo(() => {
    let list: TimeWindow[];
    if (periodFilter === 'day') list = panchang.dayHoras;
    else if (periodFilter === 'night') list = panchang.nightHoras;
    else list = allHoras;

    if (planetFilter !== 'all') {
      list = list.filter((h) => h.planetKey === planetFilter);
    }
    return list;
  }, [allHoras, panchang.dayHoras, panchang.nightHoras, periodFilter, planetFilter]);

  const inspectedHora: TimeWindow = useMemo(() => {
    if (selectedHoraId) {
      const found = allHoras.find((h) => h.id === selectedHoraId);
      if (found) return found;
    }
    return activeState.activeHora;
  }, [allHoras, selectedHoraId, activeState.activeHora]);

  const isInspectedActive = inspectedHora.id === activeState.activeHora.id;

  const dayHoraDurationMin = Math.round(panchang.dayDurationMinutes / 12);
  const nightHoraDurationMin = Math.round(panchang.nightDurationMinutes / 12);

  return (
    <section
      id="graha-hora"
      aria-labelledby="graha-hora-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            02. दैनिक ग्रह होरा चक्र एवं वर्तमान सक्रिय होरा
          </p>
          <h2
            id="graha-hora-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            ग्रह होरा चक्र — {panchang.dateStrHi}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#645B50] font-mono tabular-nums">
          <span>दिन होरा: ~{dayHoraDurationMin} मि.</span>
          <span aria-hidden="true">·</span>
          <span>रात्रि होरा: ~{nightHoraDurationMin} मि.</span>
          <span aria-hidden="true">·</span>
          <span>{panchang.weekdayHi} आरंभ: {panchang.dayHoras[0]?.rulingPlanetHi}</span>
        </div>
      </div>

      {/* Active Hora Spotlight Panel (Based on Current Time) */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#645B50]">
            <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span className="font-semibold text-[#1C1814]">
              {isToday
                ? 'वर्तमान समय के अनुसार सक्रिय ग्रह होरा'
                : `वर्तमान समय (${formatTimeShortHi(liveMinute)}) के अनुरूप ${panchang.dateStrHi} की ग्रह होरा`}
            </span>
            {activeState.isPreSunriseCarryover && (
              <>
                <span aria-hidden="true">·</span>
                <span>सूर्योदय पूर्व (पूर्व वैदिक रात्रि चक्र)</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#645B50]">
            <span>वर्तमान समय: {formatTimeShortHi(liveMinute)}</span>
            {isInspectedActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#B83B1D] font-semibold">
                  शेष: {formatDurationHi(activeState.remainingMinutes)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Active / Selected Hora Focus */}
          <div className="lg:col-span-7">
            <div className="flex items-start gap-4">
              {/* Planetary Astronomical Symbol Medallion */}
              <div
                aria-hidden="true"
                className="w-14 h-14 rounded-full bg-[#FAF8F4] border border-[#B83B1D]/40 flex items-center justify-center font-serif text-2xl text-[#B83B1D] shrink-0"
              >
                {inspectedHora.planetSymbol ?? '☉'}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#645B50]">
                  <span>{inspectedHora.subtitleHi}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${qualityTextClass(inspectedHora.quality)}`}>
                    {inspectedHora.qualityLabelHi}
                  </span>
                  {isInspectedActive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#B83B1D]">
                        {isToday ? 'अभी सक्रिय' : 'चयनित समयानुसार सक्रिय'}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814]">
                  {inspectedHora.nameHi}
                </h3>

                <p className="mt-1 font-mono text-sm sm:text-base font-semibold tabular-nums text-[#1C1814]">
                  {formatTimeHi(inspectedHora.startMinutes)} — {formatTimeHi(inspectedHora.endMinutes)}
                </p>

                {inspectedHora.elementHi && (
                  <p className="mt-1 text-xs text-[#645B50]">{inspectedHora.elementHi}</p>
                )}
              </div>
            </div>

            {/* Live Progress Bar when viewing the active Hora */}
            {isInspectedActive && (
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs text-[#645B50] mb-1.5 font-mono tabular-nums">
                  <span>अवधि प्रगति ({activeState.progressPercent}%)</span>
                  <span>
                    समाप्ति में शेष: {formatDurationHi(activeState.remainingMinutes)}
                  </span>
                </div>
                <div
                  className="h-2 w-full bg-[#F3EFE7] border border-[#E4DDD1] rounded-full overflow-hidden"
                  role="progressbar"
                  aria-valuenow={activeState.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="वर्तमान ग्रह होरा प्रगति"
                >
                  <div
                    className="h-full bg-[#B83B1D] transition-all duration-300"
                    style={{ width: `${activeState.progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            <p className="mt-4 text-sm leading-relaxed text-[#1C1814] max-w-2xl">
              {inspectedHora.descriptionHi}
            </p>

            {/* Action links for selected Hora */}
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {!isInspectedActive && (
                <button
                  type="button"
                  onClick={() => setSelectedHoraId(null)}
                  className="text-xs font-medium text-[#B83B1D] hover:text-[#932D15] underline underline-offset-4 cursor-pointer"
                >
                  वर्तमान सक्रिय होरा पर लौटें
                </button>
              )}
              {inspectedHora.startMinutes >= panchang.sunriseMinutes - 105 && (
                <button
                  type="button"
                  onClick={() => {
                    onInspectOnDial(
                      Math.round((inspectedHora.startMinutes + inspectedHora.endMinutes) / 2)
                    );
                    const dialEl = document.getElementById('surya-chakra');
                    dialEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1814] hover:text-[#B83B1D] cursor-pointer"
                >
                  <span>सूर्य चक्र पर यह होरा देखें</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Guidance & Next Upcoming Hora */}
          <div className="lg:col-span-5 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#1B6B46]">इस होरा में श्रेष्ठ कार्य</p>
              <p className="mt-1 text-sm text-[#1C1814] leading-relaxed">
                {inspectedHora.suitableForHi.join(' · ')}
              </p>
            </div>

            {inspectedHora.avoidForHi && (
              <div className="pt-3 border-t border-[#E4DDD1]">
                <p className="text-xs font-semibold text-[#9F2B2B]">सावधानी / वर्ज्य</p>
                <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                  {inspectedHora.avoidForHi}
                </p>
              </div>
            )}

            {activeState.nextHora && (
              <div className="pt-3 border-t border-[#E4DDD1]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
                  <span>आगामी होरा</span>
                  <span className={`font-medium ${qualityTextClass(activeState.nextHora.quality)}`}>
                    {activeState.nextHora.qualityLabelHi}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="font-display text-lg text-[#1C1814]">
                    <span className="font-serif mr-1.5 text-[#B83B1D]" aria-hidden="true">
                      {activeState.nextHora.planetSymbol}
                    </span>
                    {activeState.nextHora.nameHi}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#645B50]">
                    {formatTimeShortHi(activeState.nextHora.startMinutes)} से
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar: Period Toggle (All/Day/Night) + Planet Quick Filter */}
      <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="होरा समय खंड"
          className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={periodFilter === 'all'}
            onClick={() => setPeriodFilter('all')}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              periodFilter === 'all'
                ? 'bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1]'
                : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
            }`}
          >
            सम्पूर्ण 24 होरा
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={periodFilter === 'day'}
            onClick={() => setPeriodFilter('day')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              periodFilter === 'day'
                ? 'bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1]'
                : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>दिन होरा (12)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={periodFilter === 'night'}
            onClick={() => setPeriodFilter('night')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              periodFilter === 'night'
                ? 'bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1]'
                : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
            <span>रात्रि होरा (12)</span>
          </button>
        </div>

        {/* Planet Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {HORA_PLANET_FILTERS.map((p) => {
            const isSelected = planetFilter === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPlanetFilter(p.key)}
                className={`px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                }`}
              >
                {p.symbol && (
                  <span className="font-serif mr-1" aria-hidden="true">
                    {p.symbol}
                  </span>
                )}
                <span>{p.labelHi}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 24-Hour Interactive Planetary Hora Matrix */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {visibleHoras.map((hora) => {
          const isCurrentActive = hora.id === activeState.activeHora.id;
          const isSelected = inspectedHora.id === hora.id;

          return (
            <button
              key={hora.id}
              type="button"
              onClick={() => setSelectedHoraId(hora.id)}
              className={`text-left p-4 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B83B1D] ${
                isCurrentActive
                  ? 'bg-[#FAF2E6] border-[#B83B1D]'
                  : isSelected
                  ? 'bg-[#F3EFE7] border-[#1C1814]'
                  : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D]/60 hover:bg-[#FAF8F4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#645B50]">
                <span>
                  {hora.isDayHora ? 'दिन' : 'रात्रि'} होरा {hora.horaNumber}
                </span>
                <span className={`font-semibold ${qualityTextClass(hora.quality)}`}>
                  {hora.qualityLabelHi}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="font-display text-lg text-[#1C1814] leading-tight">
                  <span className="font-serif text-[#B83B1D] mr-1.5" aria-hidden="true">
                    {hora.planetSymbol}
                  </span>
                  {hora.nameHi}
                </p>
                {isCurrentActive && (
                  <span className="text-[11px] font-semibold text-[#B83B1D] whitespace-nowrap">
                    सक्रिय
                  </span>
                )}
              </div>

              <p className="mt-2 pt-2 border-t border-[#E4DDD1]/80 font-mono text-xs tabular-nums text-[#645B50]">
                {formatTimeShortHi(hora.startMinutes)} — {formatTimeShortHi(hora.endMinutes)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
