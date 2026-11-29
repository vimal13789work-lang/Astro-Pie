import React, { useEffect, useMemo, useState } from 'react';
import { Clock, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import { AntardashaPeriod, DashaPlanetKey } from '../lib/vimshottariDasha';

interface SegmentItem {
  period: AntardashaPeriod;
  widthPct: number;
  status: 'past' | 'active' | 'future';
}

function buildProportionalSegments(
  periods: AntardashaPeriod[],
  parentStartMs: number,
  parentEndMs: number,
  refMs: number
): SegmentItem[] {
  const totalSpan = Math.max(1, parentEndMs - parentStartMs);
  return periods.map((period) => {
    const startMs = Math.max(parentStartMs, period.startDate.getTime());
    const endMs = Math.min(parentEndMs, period.endDate.getTime());
    const widthPct = Math.max(0.8, ((Math.max(0, endMs - startMs)) / totalSpan) * 100);
    const status: 'past' | 'active' | 'future' = period.isActive
      ? 'active'
      : endMs <= refMs
      ? 'past'
      : 'future';
    return { period, widthPct, status };
  });
}

function getStatusLabelHi(status: 'past' | 'active' | 'future'): string {
  if (status === 'active') return 'सक्रिय';
  if (status === 'past') return 'पूर्ण';
  return 'आगामी';
}

export const VimshottariDashaProgress: React.FC = () => {
  const { dasha, selectedDate, profile, birthCity, setIsProfileEditorOpen } =
    useUserProfile();
  const {
    birthMoon,
    mahadashas,
    activeMahadasha,
    activeAntardasha,
    activePratyantardasha,
    activePratyantardashas,
    mahaElapsed,
    antarElapsed,
    pratyantarElapsed,
  } = dasha;

  // Interactive sub-period inspection on the Mahadasha & Antardasha bars
  const [inspectedAntarKey, setInspectedAntarKey] = useState<DashaPlanetKey>(
    activeAntardasha.planet.key
  );
  const [inspectedPratKey, setInspectedPratKey] = useState<DashaPlanetKey>(
    activePratyantardasha.planet.key
  );

  useEffect(() => {
    setInspectedAntarKey(activeAntardasha.planet.key);
  }, [activeAntardasha.planet.key, activeMahadasha.planet.key, profile.birthDateStr, profile.birthTimeStr]);

  useEffect(() => {
    setInspectedPratKey(activePratyantardasha.planet.key);
  }, [activePratyantardasha.planet.key, activeAntardasha.planet.key, profile.birthDateStr, profile.birthTimeStr]);

  // GPU-composited scaleX progression (0..1) respecting prefers-reduced-motion
  const [mahaScale, setMahaScale] = useState(0);
  const [antarScale, setAntarScale] = useState(0);
  const [pratScale, setPratScale] = useState(0);

  useEffect(() => {
    const targetMaha = Math.min(1, Math.max(0, mahaElapsed.elapsedPctExact / 100));
    const targetAntar = Math.min(1, Math.max(0, antarElapsed.elapsedPctExact / 100));
    const targetPrat = Math.min(1, Math.max(0, pratyantarElapsed.elapsedPctExact / 100));

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setMahaScale(targetMaha);
      setAntarScale(targetAntar);
      setPratScale(targetPrat);
      return;
    }

    setMahaScale(0);
    setAntarScale(0);
    setPratScale(0);

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setMahaScale(targetMaha);
        setAntarScale(targetAntar);
        setPratScale(targetPrat);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [
    mahaElapsed.elapsedPctExact,
    antarElapsed.elapsedPctExact,
    pratyantarElapsed.elapsedPctExact,
    profile.birthDateStr,
    profile.birthTimeStr,
    profile.cityId,
  ]);

  const refMs = selectedDate.getTime();

  const antarSegments = useMemo(
    () =>
      buildProportionalSegments(
        activeMahadasha.antardashas,
        activeMahadasha.startDate.getTime(),
        activeMahadasha.endDate.getTime(),
        refMs
      ),
    [activeMahadasha, refMs]
  );

  const pratSegments = useMemo(
    () =>
      buildProportionalSegments(
        activePratyantardashas,
        activeAntardasha.startDate.getTime(),
        activeAntardasha.endDate.getTime(),
        refMs
      ),
    [activePratyantardashas, activeAntardasha, refMs]
  );

  const inspectedAntarSegment =
    antarSegments.find((s) => s.period.planet.key === inspectedAntarKey) ??
    antarSegments.find((s) => s.period.isActive) ??
    antarSegments[0];

  const inspectedPratSegment =
    pratSegments.find((s) => s.period.planet.key === inspectedPratKey) ??
    pratSegments.find((s) => s.period.isActive) ??
    pratSegments[0];

  // Next Mahadasha & next Antardasha milestones for clear upcoming transition context
  const activeMahaIdx = mahadashas.findIndex((m) => m.isActive);
  const nextMahadasha =
    activeMahaIdx >= 0 && activeMahaIdx + 1 < mahadashas.length
      ? mahadashas[activeMahaIdx + 1]
      : null;

  const activeAntarIdx = activeMahadasha.antardashas.findIndex((a) => a.isActive);
  const nextAntardasha =
    activeAntarIdx >= 0 && activeAntarIdx + 1 < activeMahadasha.antardashas.length
      ? activeMahadasha.antardashas[activeAntarIdx + 1]
      : nextMahadasha?.antardashas[0] ?? null;
  const nextAntarParentNameHi =
    activeAntarIdx >= 0 && activeAntarIdx + 1 < activeMahadasha.antardashas.length
      ? activeMahadasha.planet.nameHi
      : nextMahadasha?.planet.nameHi ?? activeMahadasha.planet.nameHi;

  const mahaRemainingDays = Math.max(0, mahaElapsed.totalDays - mahaElapsed.elapsedDays);
  const antarRemainingDays = Math.max(0, antarElapsed.totalDays - antarElapsed.elapsedDays);
  const birthNakshatraElapsedPct = Math.round(birthMoon.elapsedFractionInNakshatra * 1000) / 10;

  const handleEditBirthProfile = () => {
    setIsProfileEditorOpen(true);
    const hub = document.getElementById('kundali-dashboard-hub');
    hub?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      aria-label="विंशोत्तरी दशा समय-प्रगति संकेतक"
      className="space-y-5"
    >
      {/* Header & Birth-Data Derivation Metadata Strip */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <Clock className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>सक्रिय महादशा एवं अन्तर्दशा व्यतीत-प्रगति</span>
          </h4>
          <button
            type="button"
            onClick={handleEditBirthProfile}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B83B1D] hover:text-[#932D15] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>जन्म विवरण बदलें</span>
          </button>
        </div>

        <p className="text-[11px] text-[#645B50] leading-relaxed">
          <span>
            जन्म आधार:{' '}
            <strong className="text-[#1C1814] font-medium">
              {profile.name.trim() || 'जातक'}
            </strong>
          </span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#1C1814]">
            {profile.birthDateStr} ({profile.birthTimeStr})
          </span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{birthCity.nameHi}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>
            {birthMoon.nakshatraNameHi} नक्षत्र (पाद {birthMoon.nakshatraPada},{' '}
            <span className="font-mono tabular-nums">{birthNakshatraElapsedPct}%</span> भोग्य)
          </span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">संदर्भ: {dasha.referenceDateStrHi}</span>
        </p>
      </div>

      {/* 1. Active Mahadasha Visual Progress Bar + Proportional Antardasha Sub-Period Map */}
      <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#B83B1D]">
              सक्रिय महादशा · कुल अवधि {mahaElapsed.totalDurationHi}
              {activeMahadasha.isBirthBalance ? ' (जन्म शेष)' : ''}
            </p>
            <p className="mt-0.5 font-display text-xl text-[#1C1814] flex items-center gap-2">
              <span className="font-mono text-base text-[#B83B1D]" aria-hidden="true">
                {activeMahadasha.planet.symbol}
              </span>
              <span>{activeMahadasha.planet.nameHi} महादशा</span>
            </p>
          </div>

          <div className="text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#B83B1D] leading-none">
              {mahaElapsed.elapsedPctExact.toFixed(1)}%
            </p>
            <p className="mt-1 text-[11px] font-mono tabular-nums text-[#645B50]">
              व्यतीत · शेष {mahaElapsed.remainingPctExact.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Visual Bar Track + Coupled Proportional Antardasha Strip */}
        <div>
          {/* Top Marker Ruler: Start — Today Needle Label — End */}
          <div className="relative h-5 mb-1 text-[10px] font-mono tabular-nums text-[#645B50]">
            <span className="absolute left-0 bottom-0">0%</span>
            <span
              className="absolute bottom-0 font-semibold text-[#B83B1D] whitespace-nowrap -translate-x-1/2"
              style={{
                left: `${Math.min(88, Math.max(12, mahaElapsed.elapsedPctExact))}%`,
              }}
            >
              आज ({mahaElapsed.elapsedPctExact.toFixed(1)}%)
            </span>
            <span className="absolute right-0 bottom-0">100%</span>
          </div>

          {/* Primary GPU-Animated Elapsed Progress Bar */}
          <div className="relative">
            <div
              role="progressbar"
              aria-label={`${activeMahadasha.planet.nameHi} महादशा व्यतीत समय प्रगति`}
              aria-valuenow={mahaElapsed.elapsedPctExact}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${mahaElapsed.elapsedPctExact.toFixed(1)} प्रतिशत व्यतीत, शेष ${mahaElapsed.remainingDurationHi}`}
              className="relative h-3.5 w-full bg-[#E6DFD3] rounded-t-[4px] overflow-hidden"
            >
              <div
                className="h-full w-full origin-left bg-[#B83B1D] transition-transform duration-700 ease-out"
                style={{ transform: `scaleX(${mahaScale})` }}
              />
              {/* 25%, 50%, 75% Reference Hairlines */}
              <span aria-hidden="true" className="absolute inset-y-0 left-1/4 w-px bg-[#FAF8F4]/55 pointer-events-none" />
              <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-[#FAF8F4]/70 pointer-events-none" />
              <span aria-hidden="true" className="absolute inset-y-0 left-3/4 w-px bg-[#FAF8F4]/55 pointer-events-none" />
            </div>

            {/* Proportional 9-Antardasha Sub-Period Strip directly coupled under the Mahadasha bar */}
            <div
              role="list"
              aria-label={`${activeMahadasha.planet.nameHi} महादशा के भीतर अन्तर्दशा विभाजन`}
              className="flex w-full h-6 border-x border-b border-[#D8CFC0] rounded-b-[4px] overflow-hidden bg-[#FFFFFF]"
            >
              {antarSegments.map((seg, idx) => {
                const isSelected = inspectedAntarSegment?.period.planet.key === seg.period.planet.key;
                const isNarrow = seg.widthPct < 9.5;
                let bgClass = 'bg-[#FFFFFF] text-[#645B50] hover:bg-[#F3EFE7]';
                if (seg.status === 'active') {
                  bgClass = 'bg-[#E6F2EC] text-[#1B6B46] font-semibold';
                } else if (seg.status === 'past') {
                  bgClass = 'bg-[#EDE7DC] text-[#645B50] hover:bg-[#E4DDD1]';
                }
                return (
                  <button
                    key={seg.period.planet.key}
                    type="button"
                    role="listitem"
                    onClick={() => setInspectedAntarKey(seg.period.planet.key)}
                    title={`${activeMahadasha.planet.nameHi}–${seg.period.planet.nameHi} अन्तर्दशा (${seg.period.startStrHi} — ${seg.period.endStrHi})`}
                    style={{ width: `${seg.widthPct}%` }}
                    className={`relative h-full flex items-center justify-center px-0.5 text-[10px] leading-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#1C1814] ${bgClass} ${
                      idx < antarSegments.length - 1 ? 'border-r border-[#D8CFC0]' : ''
                    } ${isSelected ? 'ring-1 ring-inset ring-[#1C1814]/50' : ''}`}
                  >
                    {seg.status === 'active' && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 inset-x-0 h-[2px] bg-[#1B6B46]"
                      />
                    )}
                    <span className="truncate">
                      {isNarrow ? seg.period.planet.symbol : seg.period.planet.nameHi.slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Crisp Archival Today Pointer Needle spanning both tracks */}
            <div
              aria-hidden="true"
              className="absolute -top-0.5 -bottom-0.5 w-[2px] bg-[#1C1814] pointer-events-none z-10"
              style={{ left: `${Math.min(99.5, Math.max(0.5, mahaElapsed.elapsedPctExact))}%` }}
            />
          </div>

          {/* Start & End Date Axis */}
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#645B50]">
            <span>प्रारंभ: {activeMahadasha.startStrHi}</span>
            <span>समाप्ति: {activeMahadasha.endStrHi}</span>
          </div>

          {/* Inspected Antardasha Segment Readout (inline archival caption) */}
          {inspectedAntarSegment && (
            <div className="mt-2.5 px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded text-[11px] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#645B50]">
                <span className="font-semibold text-[#1C1814]">
                  {inspectedAntarSegment.period.planet.symbol}{' '}
                  {activeMahadasha.planet.nameHi}–{inspectedAntarSegment.period.planet.nameHi} अन्तर्दशा
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    inspectedAntarSegment.status === 'active'
                      ? 'font-semibold text-[#1B6B46]'
                      : 'text-[#645B50]'
                  }
                >
                  {getStatusLabelHi(inspectedAntarSegment.status)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {inspectedAntarSegment.period.startStrHi} — {inspectedAntarSegment.period.endStrHi}
                </span>
              </div>
              {inspectedAntarSegment.period.planet.key !== activeAntardasha.planet.key && (
                <button
                  type="button"
                  onClick={() => setInspectedAntarKey(activeAntardasha.planet.key)}
                  className="inline-flex items-center gap-1 text-[#B83B1D] hover:text-[#932D15] font-medium cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>सक्रिय पर लौटें</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3-Column Quantitative Elapsed / Remaining / Next Transition Grid */}
        <div className="pt-3 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-[11px] text-[#645B50]">व्यतीत अवधि</p>
            <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#1C1814]">
              {mahaElapsed.elapsedDurationHi}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              {mahaElapsed.elapsedDays.toLocaleString('en-IN')} /{' '}
              {mahaElapsed.totalDays.toLocaleString('en-IN')} दिन
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#645B50]">शेष अवधि</p>
            <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#B83B1D]">
              {mahaElapsed.remainingDurationHi}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              {mahaRemainingDays.toLocaleString('en-IN')} दिन शेष
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#645B50]">आगामी महादशा संधि</p>
            <p className="mt-0.5 font-semibold text-[#1C1814]">
              {nextMahadasha
                ? `${nextMahadasha.planet.symbol} ${nextMahadasha.planet.nameHi} (${nextMahadasha.planet.years} वर्ष)`
                : '120-वर्ष चक्र पूर्ण'}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              {activeMahadasha.endStrHi}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Active Antardasha Visual Progress Bar + Proportional Pratyantardasha Sub-Period Map */}
      <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#1B6B46]">
              सक्रिय अन्तर्दशा · कुल अवधि {antarElapsed.totalDurationHi}
            </p>
            <p className="mt-0.5 font-display text-xl text-[#1C1814] flex items-center gap-2">
              <span className="font-mono text-base text-[#1B6B46]" aria-hidden="true">
                {activeAntardasha.planet.symbol}
              </span>
              <span>
                {activeMahadasha.planet.nameHi} – {activeAntardasha.planet.nameHi} अन्तर्दशा
              </span>
            </p>
          </div>

          <div className="text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#1B6B46] leading-none">
              {antarElapsed.elapsedPctExact.toFixed(1)}%
            </p>
            <p className="mt-1 text-[11px] font-mono tabular-nums text-[#645B50]">
              व्यतीत · शेष {antarElapsed.remainingPctExact.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Visual Bar Track + Coupled Proportional Pratyantardasha Strip */}
        <div>
          <div className="relative h-5 mb-1 text-[10px] font-mono tabular-nums text-[#645B50]">
            <span className="absolute left-0 bottom-0">0%</span>
            <span
              className="absolute bottom-0 font-semibold text-[#1B6B46] whitespace-nowrap -translate-x-1/2"
              style={{
                left: `${Math.min(88, Math.max(12, antarElapsed.elapsedPctExact))}%`,
              }}
            >
              आज ({antarElapsed.elapsedPctExact.toFixed(1)}%)
            </span>
            <span className="absolute right-0 bottom-0">100%</span>
          </div>

          <div className="relative">
            <div
              role="progressbar"
              aria-label={`${activeAntardasha.planet.nameHi} अन्तर्दशा व्यतीत समय प्रगति`}
              aria-valuenow={antarElapsed.elapsedPctExact}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${antarElapsed.elapsedPctExact.toFixed(1)} प्रतिशत व्यतीत, शेष ${antarElapsed.remainingDurationHi}`}
              className="relative h-3.5 w-full bg-[#E6DFD3] rounded-t-[4px] overflow-hidden"
            >
              <div
                className="h-full w-full origin-left bg-[#1B6B46] transition-transform duration-700 ease-out delay-75"
                style={{ transform: `scaleX(${antarScale})` }}
              />
              <span aria-hidden="true" className="absolute inset-y-0 left-1/4 w-px bg-[#FAF8F4]/55 pointer-events-none" />
              <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-[#FAF8F4]/70 pointer-events-none" />
              <span aria-hidden="true" className="absolute inset-y-0 left-3/4 w-px bg-[#FAF8F4]/55 pointer-events-none" />
            </div>

            {/* Proportional 9-Pratyantardasha Sub-Period Strip */}
            <div
              role="list"
              aria-label={`${activeAntardasha.planet.nameHi} अन्तर्दशा के भीतर प्रत्यन्तर्दशा विभाजन`}
              className="flex w-full h-6 border-x border-b border-[#D8CFC0] rounded-b-[4px] overflow-hidden bg-[#FFFFFF]"
            >
              {pratSegments.map((seg, idx) => {
                const isSelected = inspectedPratSegment?.period.planet.key === seg.period.planet.key;
                const isNarrow = seg.widthPct < 9.5;
                let bgClass = 'bg-[#FFFFFF] text-[#645B50] hover:bg-[#F3EFE7]';
                if (seg.status === 'active') {
                  bgClass = 'bg-[#F8EFE0] text-[#8A5A12] font-semibold';
                } else if (seg.status === 'past') {
                  bgClass = 'bg-[#EDE7DC] text-[#645B50] hover:bg-[#E4DDD1]';
                }
                return (
                  <button
                    key={seg.period.planet.key}
                    type="button"
                    role="listitem"
                    onClick={() => setInspectedPratKey(seg.period.planet.key)}
                    title={`${seg.period.planet.nameHi} प्रत्यन्तर्दशा (${seg.period.startStrHi} — ${seg.period.endStrHi})`}
                    style={{ width: `${seg.widthPct}%` }}
                    className={`relative h-full flex items-center justify-center px-0.5 text-[10px] leading-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#1C1814] ${bgClass} ${
                      idx < pratSegments.length - 1 ? 'border-r border-[#D8CFC0]' : ''
                    } ${isSelected ? 'ring-1 ring-inset ring-[#1C1814]/50' : ''}`}
                  >
                    {seg.status === 'active' && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 inset-x-0 h-[2px] bg-[#8A5A12]"
                      />
                    )}
                    <span className="truncate">
                      {isNarrow ? seg.period.planet.symbol : seg.period.planet.nameHi.slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Crisp Archival Today Pointer Needle */}
            <div
              aria-hidden="true"
              className="absolute -top-0.5 -bottom-0.5 w-[2px] bg-[#1C1814] pointer-events-none z-10"
              style={{ left: `${Math.min(99.5, Math.max(0.5, antarElapsed.elapsedPctExact))}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#645B50]">
            <span>प्रारंभ: {activeAntardasha.startStrHi}</span>
            <span>समाप्ति: {activeAntardasha.endStrHi}</span>
          </div>

          {/* Inspected Pratyantardasha Segment Readout */}
          {inspectedPratSegment && (
            <div className="mt-2.5 px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded text-[11px] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#645B50]">
                <span className="font-semibold text-[#1C1814]">
                  {inspectedPratSegment.period.planet.symbol}{' '}
                  {inspectedPratSegment.period.planet.nameHi} प्रत्यन्तर्दशा
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    inspectedPratSegment.status === 'active'
                      ? 'font-semibold text-[#8A5A12]'
                      : 'text-[#645B50]'
                  }
                >
                  {getStatusLabelHi(inspectedPratSegment.status)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {inspectedPratSegment.period.startStrHi} — {inspectedPratSegment.period.endStrHi}
                </span>
              </div>
              {inspectedPratSegment.period.planet.key !== activePratyantardasha.planet.key && (
                <button
                  type="button"
                  onClick={() => setInspectedPratKey(activePratyantardasha.planet.key)}
                  className="inline-flex items-center gap-1 text-[#1B6B46] hover:text-[#14532D] font-medium cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>सक्रिय पर लौटें</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3-Column Quantitative Elapsed / Remaining / Next Antardasha Grid */}
        <div className="pt-3 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-[11px] text-[#645B50]">व्यतीत अवधि</p>
            <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#1C1814]">
              {antarElapsed.elapsedDurationHi}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              {antarElapsed.elapsedDays.toLocaleString('en-IN')} /{' '}
              {antarElapsed.totalDays.toLocaleString('en-IN')} दिन
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#645B50]">शेष अवधि</p>
            <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#1B6B46]">
              {antarElapsed.remainingDurationHi}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              {antarRemainingDays.toLocaleString('en-IN')} दिन शेष
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#645B50]">आगामी अन्तर्दशा संधि</p>
            <p className="mt-0.5 font-semibold text-[#1C1814]">
              {nextAntardasha
                ? `${nextAntardasha.planet.symbol} ${nextAntarParentNameHi}–${nextAntardasha.planet.nameHi}`
                : 'अंतिम चरण'}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              {activeAntardasha.endStrHi}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Compact Active Pratyantardasha Micro-Progress Bar */}
      <div className="px-4 py-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#645B50]">
            सक्रिय प्रत्यन्तर्दशा:{' '}
            <strong className="text-[#1C1814] font-semibold">
              {activePratyantardasha.planet.symbol} {activePratyantardasha.planet.nameHi}
            </strong>{' '}
            <span className="font-mono text-[11px] tabular-nums">
              ({activePratyantardasha.startStrHi} — {activePratyantardasha.endStrHi})
            </span>
          </span>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#8A5A12]">
            {pratyantarElapsed.elapsedPctExact.toFixed(1)}% व्यतीत · शेष {pratyantarElapsed.remainingDurationHi}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`${activePratyantardasha.planet.nameHi} प्रत्यन्तर्दशा प्रगति`}
          aria-valuenow={pratyantarElapsed.elapsedPctExact}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2 h-1.5 w-full bg-[#E6DFD3] rounded-full overflow-hidden"
        >
          <div
            className="h-full w-full origin-left bg-[#8A5A12] transition-transform duration-700 ease-out delay-150"
            style={{ transform: `scaleX(${pratScale})` }}
          />
        </div>
      </div>
    </div>
  );
};
