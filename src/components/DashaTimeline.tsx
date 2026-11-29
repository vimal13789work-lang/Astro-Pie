import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DashaPlanetKey,
  MahadashaPeriod,
} from '../lib/vimshottariDasha';

interface DashaTimelineProps {
  mahadashas: MahadashaPeriod[];
  activeMahadasha: MahadashaPeriod;
  inspectedMahadasha: MahadashaPeriod;
  selectedDate: Date;
  remainingMahaHi: string;
  referenceDateStrHi: string;
  onSelectMahadasha: (key: DashaPlanetKey) => void;
}

function formatYearsHi(years: number): string {
  const rounded = Math.round(years * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} वर्ष` : `${rounded.toFixed(1)} वर्ष`;
}

const PLANET_ACCENT_HEX: Record<DashaPlanetKey, string> = {
  ketu: '#7A5B47',
  venus: '#A64B63',
  sun: '#C45A1E',
  moon: '#3B6E8C',
  mars: '#B83B1D',
  rahu: '#4D5A68',
  jupiter: '#B57B1B',
  saturn: '#3D4856',
  mercury: '#1B6B46',
};

export const DashaTimeline: React.FC<DashaTimelineProps> = ({
  mahadashas,
  activeMahadasha,
  inspectedMahadasha,
  selectedDate,
  remainingMahaHi,
  referenceDateStrHi,
  onSelectMahadasha,
}) => {
  if (mahadashas.length === 0) return null;

  const timelineStartMs = mahadashas[0].startDate.getTime();
  const timelineEndMs = mahadashas[mahadashas.length - 1].endDate.getTime();
  const totalSpanMs = Math.max(1, timelineEndMs - timelineStartMs);

  const refMs = selectedDate.getTime();
  const clampedNowRatio = Math.min(
    1,
    Math.max(0, (refMs - timelineStartMs) / totalSpanMs)
  );
  const nowPercent = clampedNowRatio * 100;

  // Compute proportional geometry for every Mahadasha segment
  const segments = mahadashas.map((maha) => {
    const startMs = maha.startDate.getTime();
    const endMs = maha.endDate.getTime();
    const durMs = Math.max(1, endMs - startMs);
    const widthPct = (durMs / totalSpanMs) * 100;
    const leftPct = ((startMs - timelineStartMs) / totalSpanMs) * 100;

    const startAge = Math.max(
      0,
      Math.round((startMs - timelineStartMs) / (365.2425 * 24 * 60 * 60 * 1000))
    );
    const endAge = Math.max(
      startAge,
      Math.round((endMs - timelineStartMs) / (365.2425 * 24 * 60 * 60 * 1000))
    );

    const phaseState: 'past' | 'active' | 'future' = maha.isActive
      ? 'active'
      : endMs <= refMs
      ? 'past'
      : 'future';

    return {
      maha,
      widthPct,
      leftPct,
      startAge,
      endAge,
      phaseState,
    };
  });

  const inspectedSegment =
    segments.find((s) => s.maha.planet.key === inspectedMahadasha.planet.key) ??
    segments.find((s) => s.maha.isActive) ??
    segments[0];

  const isViewingDifferentFromActive =
    inspectedMahadasha.planet.key !== activeMahadasha.planet.key;

  const totalCycleYears = Math.round(
    totalSpanMs / (365.2425 * 24 * 60 * 60 * 1000)
  );

  const activeIdx = mahadashas.findIndex(
    (m) => m.planet.key === activeMahadasha.planet.key
  );
  const nextMahadasha =
    activeIdx >= 0 && activeIdx + 1 < mahadashas.length
      ? mahadashas[activeIdx + 1]
      : null;

  return (
    <div className="p-5 sm:px-7 sm:py-6 border-b border-[#E4DDD1] bg-[#FFFFFF]">
      {/* Header Row: Title, Active Duration Readout & Quiet Legend */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            महादशा समयरेखा · अनुपातिक जीवनकाल स्केल ({totalCycleYears} वर्ष)
          </p>
          <h3 className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814]">
            क्षैतिज महादशा क्रम एवं सक्रिय अवधि
          </h3>
        </div>

        {/* Clean Unboxed Legend (Zero Pills, Zero Pulsing Dots) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#645B50]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-2 rounded-[2px] bg-[#E4DDD1] border border-[#D4CBB9]"
              aria-hidden="true"
            />
            <span>व्यतीत</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B83B1D] font-medium">
            <span
              className="inline-block w-3 h-2 rounded-[2px] bg-[#B83B1D]"
              aria-hidden="true"
            />
            <span>वर्तमान सक्रिय ({activeMahadasha.planet.nameHi})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-2 rounded-[2px] bg-[#FAF8F4] border border-[#CBBBA0]"
              aria-hidden="true"
            />
            <span>आगामी</span>
          </span>
        </div>
      </div>

      {/* Scrollable Horizontal Scale Container (Full Width on Desktop, Smooth Scroll on Narrow Mobile) */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="min-w-[680px]">
          {/* Glowing "आज" (Today) Marker Callout Row positioned accurately above the 120-year bar */}
          <div className="relative h-8 mb-1.5" aria-hidden="true">
            <div
              className="absolute bottom-0 flex flex-col items-center"
              style={{
                left: `${Math.min(93, Math.max(7, nowPercent))}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#B83B1D] text-[#FAF8F4] text-[11px] font-semibold whitespace-nowrap font-mono tabular-nums shadow-[0_0_12px_rgba(184,59,29,0.55)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FAF8F4] shadow-[0_0_6px_#FFFFFF]" />
                <span>आज · {activeMahadasha.planet.nameHi}</span>
              </span>
            </div>
          </div>

          {/* Horizontal Proportional 120-Year Stacked Mahadasha Bar Track */}
          <div
            role="list"
            aria-label="विंशोत्तरी महादशा क्षैतिज समयरेखा"
            className="relative flex w-full h-16 rounded-md border border-[#D4CBB9] bg-[#FAF8F4] overflow-visible"
          >
            {segments.map((seg, idx) => {
              const { maha, widthPct, phaseState } = seg;
              const isInspected =
                maha.planet.key === inspectedMahadasha.planet.key;
              const isNarrow = widthPct < 7.2;
              const isFirst = idx === 0;
              const isLast = idx === segments.length - 1;

              let baseBgClass = 'bg-[#FAF8F4] hover:bg-[#F3EFE7] text-[#1C1814]';
              if (phaseState === 'past') {
                baseBgClass = 'bg-[#ECE6DA] hover:bg-[#E4DDD1] text-[#645B50]';
              } else if (phaseState === 'active') {
                baseBgClass = 'bg-[#FCEEE9] text-[#1C1814]';
              }

              return (
                <button
                  key={maha.planet.key}
                  type="button"
                  role="listitem"
                  onClick={() => onSelectMahadasha(maha.planet.key)}
                  aria-pressed={isInspected}
                  aria-label={`${maha.planet.nameHi} महादशा, अवधि ${formatYearsHi(maha.durationYears)}, ${maha.startDate.getFullYear()} से ${maha.endDate.getFullYear()}${maha.isActive ? ', वर्तमान सक्रिय चरण' : ''}`}
                  title={`${maha.planet.nameHi} महादशा (${formatYearsHi(maha.durationYears)}) · ${maha.startStrHi} — ${maha.endStrHi}`}
                  style={{ width: `${widthPct}%` }}
                  className={`relative h-full flex flex-col items-center justify-center px-1 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#B83B1D] ${baseBgClass} ${
                    !isLast ? 'border-r border-[#D4CBB9]' : ''
                  } ${isFirst ? 'rounded-l-[5px]' : ''} ${
                    isLast ? 'rounded-r-[5px]' : ''
                  } ${
                    phaseState === 'active'
                      ? 'z-10 ring-2 ring-inset ring-[#B83B1D]'
                      : isInspected
                      ? 'z-10 ring-2 ring-inset ring-[#1C1814]'
                      : ''
                  }`}
                >
                  {/* Elapsed Progress Fill inside Currently Active Mahadasha */}
                  {phaseState === 'active' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-[#B83B1D]/18 pointer-events-none"
                      style={{ width: `${maha.progressPct}%` }}
                    />
                  )}

                  {/* Top Color-Coded Planet Accent Strip across all 9 stacked segments */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 inset-x-0 pointer-events-none ${
                      phaseState === 'active' ? 'h-[4px]' : 'h-[3px]'
                    }`}
                    style={{
                      backgroundColor:
                        phaseState === 'active'
                          ? '#B83B1D'
                          : PLANET_ACCENT_HEX[maha.planet.key],
                      opacity: phaseState === 'past' ? 0.45 : 0.9,
                    }}
                  />

                  <span
                    className={`relative z-10 font-mono text-xs leading-none ${
                      phaseState === 'active'
                        ? 'text-[#B83B1D]'
                        : phaseState === 'past'
                        ? 'text-[#645B50]'
                        : 'text-[#1C1814]'
                    }`}
                    aria-hidden="true"
                  >
                    {maha.planet.symbol}
                  </span>

                  <span
                    className={`relative z-10 mt-0.5 text-[11px] leading-tight truncate max-w-full ${
                      phaseState === 'active'
                        ? 'font-bold text-[#932D15]'
                        : isInspected
                        ? 'font-semibold text-[#1C1814]'
                        : 'font-medium'
                    }`}
                  >
                    {isNarrow ? maha.planet.nameHi.slice(0, 3) : maha.planet.nameHi}
                  </span>

                  <span
                    className={`relative z-10 font-mono text-[10px] tabular-nums leading-none mt-0.5 ${
                      phaseState === 'active'
                        ? 'text-[#B83B1D] font-semibold'
                        : 'text-[#645B50]'
                    }`}
                  >
                    {maha.isBirthBalance
                      ? `${maha.durationYears.toFixed(1)}व`
                      : `${maha.planet.years}व`}
                  </span>
                </button>
              );
            })}

            {/* Glowing Vertical Chronological Pointer Needle for "आज" (Today) */}
            <div
              aria-hidden="true"
              className="absolute -top-2.5 -bottom-2.5 w-[2.5px] bg-[#B83B1D] z-20 pointer-events-none shadow-[0_0_10px_rgba(184,59,29,0.75)]"
              style={{ left: `${nowPercent}%` }}
            >
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#B83B1D] ring-2 ring-[#FAF8F4] shadow-[0_0_10px_rgba(184,59,29,0.85)]" />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#B83B1D]" />
            </div>
          </div>

          {/* Horizontal Year Tick Scale Ruler */}
          <div className="relative h-7 mt-2 text-[10px] font-mono tabular-nums text-[#645B50]">
            {segments.map((seg, idx) => {
              // Avoid overlapping labels if a birth-balance segment is very narrow (< 4.5%)
              const skipLabel = idx > 0 && seg.leftPct - segments[idx - 1].leftPct < 4.5;
              if (skipLabel) return null;
              return (
                <div
                  key={`${seg.maha.planet.key}-tick`}
                  className="absolute top-0 flex flex-col items-start"
                  style={{ left: `${seg.leftPct}%` }}
                >
                  <span className="w-px h-1.5 bg-[#CBBBA0]" aria-hidden="true" />
                  <span className="mt-0.5 whitespace-nowrap">
                    {seg.maha.startDate.getFullYear()}
                  </span>
                </div>
              );
            })}
            {/* Final End Year Tick */}
            <div
              className="absolute top-0 right-0 flex flex-col items-end"
            >
              <span className="w-px h-1.5 bg-[#CBBBA0]" aria-hidden="true" />
              <span className="mt-0.5 whitespace-nowrap">
                {mahadashas[mahadashas.length - 1].endDate.getFullYear()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Selected / Active Phase Duration & Context Summary Strip */}
      <div className="mt-4 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="font-mono text-sm text-[#B83B1D]" aria-hidden="true">
              {inspectedSegment.maha.planet.symbol}
            </span>
            <strong className="text-sm font-semibold text-[#1C1814]">
              {inspectedSegment.maha.planet.nameHi} महादशा
            </strong>
            <span className="text-[#645B50]" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-semibold ${
                inspectedSegment.phaseState === 'active'
                  ? 'text-[#B83B1D]'
                  : inspectedSegment.phaseState === 'past'
                  ? 'text-[#645B50]'
                  : 'text-[#1B6B46]'
              }`}
            >
              {inspectedSegment.phaseState === 'active'
                ? 'वर्तमान सक्रिय चरण'
                : inspectedSegment.phaseState === 'past'
                ? 'पूर्ण चरण'
                : 'आगामी चरण'}
            </span>
            <span className="text-[#645B50]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#1C1814]">
              अवधि: {formatYearsHi(inspectedSegment.maha.durationYears)}
              {inspectedSegment.maha.isBirthBalance ? ' (जन्म शेष)' : ''}
            </span>
            <span className="text-[#645B50]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#645B50]">
              {inspectedSegment.maha.startStrHi} — {inspectedSegment.maha.endStrHi}
            </span>
            <span className="text-[#645B50]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#645B50]">
              आयु {inspectedSegment.startAge}–{inspectedSegment.endAge} वर्ष
            </span>
          </div>

          <p className="text-xs text-[#645B50] leading-relaxed">
            मुख्य विषय: <span className="text-[#1C1814]">{inspectedSegment.maha.planet.mahadashaThemeHi}</span>
            {inspectedSegment.phaseState === 'active' && (
              <>
                {' '}
                ·{' '}
                <span className="font-mono tabular-nums text-[#B83B1D] font-medium">
                  {inspectedSegment.maha.progressPct}% पूर्ण · शेष {remainingMahaHi}
                </span>
              </>
            )}
          </p>
            {nextMahadasha && (
              <p className="text-xs text-[#645B50] leading-relaxed">
                आगामी महादशा:{' '}
                <strong className="text-[#1B6B46] font-semibold">
                  {nextMahadasha.planet.nameHi} ({nextMahadasha.planet.years} वर्ष)
                </strong>{' '}
                · प्रारंभ:{' '}
                <span className="font-mono tabular-nums text-[#1C1814]">
                  {nextMahadasha.startStrHi}
                </span>{' '}
                <span className="font-mono tabular-nums text-[#B83B1D]">
                  ({remainingMahaHi} पश्चात)
                </span>
              </p>
            )}
        </div>

        {isViewingDifferentFromActive && (
          <button
            type="button"
            onClick={() => onSelectMahadasha(activeMahadasha.planet.key)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer self-start md:self-center whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>सक्रिय दशा ({activeMahadasha.planet.nameHi}) देखें</span>
          </button>
        )}
      </div>
    </div>
  );
};
