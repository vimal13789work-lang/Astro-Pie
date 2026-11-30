import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Layers,
  Orbit,
  Sparkles,
} from 'lucide-react';
import { AshtakootaMilanReport, MilanPersonInput } from '../lib/ashtakootaMilan';
import {
  DashaPlanetMeta,
  VIMSHOTTARI_PLANETS,
  VimshottariResult,
  calculateVimshottariDasha,
} from '../lib/vimshottariDasha';

interface DashaEventsCalendarCardProps {
  report: AshtakootaMilanReport;
  person1Input: MilanPersonInput;
  person2Input: MilanPersonInput;
  referenceDate: Date;
}

type DashaTier = 'mahadasha' | 'antardasha' | 'pratyantardasha';
type PartnerSlot = 'person1' | 'person2';

interface DashaTransitionEvent {
  id: string;
  partner: PartnerSlot;
  partnerName: string;
  tier: DashaTier;
  tierLabelHi: string;
  date: Date;
  dateKey: string; // YYYY-MM-DD
  timestamp: number;
  fromPlanet: DashaPlanetMeta;
  toPlanet: DashaPlanetMeta;
  parentContextHi: string;
  impactWeight: number; // 3 = Maha, 2 = Antar, 1 = Pratyantar
  sandhiRadiusDays: number; // overlap sensitivity window in days
}

interface ActiveDashaTriad {
  maha: DashaPlanetMeta;
  antar: DashaPlanetMeta;
  pratyantar: DashaPlanetMeta;
}

interface CalendarDayInfo {
  day: number;
  date: Date;
  dateKey: string;
  p1ExactEvents: DashaTransitionEvent[];
  p2ExactEvents: DashaTransitionEvent[];
  p1NearbyEvents: DashaTransitionEvent[];
  p2NearbyEvents: DashaTransitionEvent[];
  isOverlapHighImpact: boolean;
  isMajorShiftDay: boolean;
  p1Triad: ActiveDashaTriad;
  p2Triad: ActiveDashaTriad;
}

interface UpcomingJumpItem {
  id: string;
  year: number;
  month: number;
  day: number;
  labelHi: string;
  subLabelHi: string;
  isOverlap: boolean;
}

const WEEKDAY_HEADERS_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

const HINDI_MONTHS = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTierLabelHi(tier: DashaTier): string {
  if (tier === 'mahadasha') return 'महादशा परिवर्तन';
  if (tier === 'antardasha') return 'अन्तर्दशा परिवर्तन';
  return 'प्रत्यन्तर्दशा परिवर्तन';
}

/**
 * Extracts all Mahadasha, Antardasha, and Pratyantardasha transition events
 * falling inside [rangeStartMs, rangeEndMs] for a partner's VimshottariResult.
 */
function extractTransitionsInRange(
  dasha: VimshottariResult,
  partner: PartnerSlot,
  partnerName: string,
  rangeStartMs: number,
  rangeEndMs: number
): DashaTransitionEvent[] {
  const events: DashaTransitionEvent[] = [];
  const mahas = dasha.mahadashas;

  for (let i = 0; i < mahas.length; i++) {
    const maha = mahas[i];
    const mStart = maha.startDate.getTime();
    const mEnd = maha.endDate.getTime();

    if (mEnd < rangeStartMs || mStart > rangeEndMs) continue;

    // Mahadasha transition on startDate (except birth start)
    if (i > 0 && mStart >= rangeStartMs && mStart <= rangeEndMs) {
      const prevMaha = mahas[i - 1];
      events.push({
        id: `${partner}-maha-${maha.planet.key}-${mStart}`,
        partner,
        partnerName,
        tier: 'mahadasha',
        tierLabelHi: getTierLabelHi('mahadasha'),
        date: maha.startDate,
        dateKey: toDateKey(maha.startDate),
        timestamp: mStart,
        fromPlanet: prevMaha.planet,
        toPlanet: maha.planet,
        parentContextHi: 'मुख्य महादशा संधि (दीर्घकालिक जीवन अध्याय)',
        impactWeight: 3,
        sandhiRadiusDays: 7,
      });
    }

    // Antardasha transitions within this Mahadasha
    const antars = maha.antardashas;
    for (let j = 0; j < antars.length; j++) {
      const antar = antars[j];
      const aStart = antar.startDate.getTime();
      const aEnd = antar.endDate.getTime();

      if (aEnd < rangeStartMs || aStart > rangeEndMs) continue;

      if (j > 0 && aStart >= rangeStartMs && aStart <= rangeEndMs) {
        const prevAntar = antars[j - 1];
        events.push({
          id: `${partner}-antar-${maha.planet.key}-${antar.planet.key}-${aStart}`,
          partner,
          partnerName,
          tier: 'antardasha',
          tierLabelHi: getTierLabelHi('antardasha'),
          date: antar.startDate,
          dateKey: toDateKey(antar.startDate),
          timestamp: aStart,
          fromPlanet: prevAntar.planet,
          toPlanet: antar.planet,
          parentContextHi: `${maha.planet.nameHi} महादशा के अंतर्गत`,
          impactWeight: 2,
          sandhiRadiusDays: 4,
        });
      }

      // Compute exact 9 Pratyantardasha transitions inside this Antardasha
      const aSpan = Math.max(1, aEnd - aStart);
      const antarLordIdx = VIMSHOTTARI_PLANETS.findIndex(
        (p) => p.key === antar.planet.key
      );
      const baseIdx = antarLordIdx >= 0 ? antarLordIdx : 0;

      let pCursor = aStart;
      for (let k = 0; k < 9; k++) {
        const pPlanet = VIMSHOTTARI_PLANETS[(baseIdx + k) % 9];
        const pDur = (aSpan * pPlanet.years) / 120;
        const pStart = pCursor;
        pCursor += pDur;

        if (k > 0 && pStart >= rangeStartMs && pStart <= rangeEndMs) {
          const prevP = VIMSHOTTARI_PLANETS[(baseIdx + k - 1) % 9];
          const pDate = new Date(pStart);
          events.push({
            id: `${partner}-praty-${maha.planet.key}-${antar.planet.key}-${pPlanet.key}-${Math.round(
              pStart
            )}`,
            partner,
            partnerName,
            tier: 'pratyantardasha',
            tierLabelHi: getTierLabelHi('pratyantardasha'),
            date: pDate,
            dateKey: toDateKey(pDate),
            timestamp: pStart,
            fromPlanet: prevP,
            toPlanet: pPlanet,
            parentContextHi: `${maha.planet.nameHi} / ${antar.planet.nameHi} के अंतर्गत`,
            impactWeight: 1,
            sandhiRadiusDays: 2,
          });
        }
      }
    }
  }

  return events.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * Resolves the exact active Mahadasha / Antardasha / Pratyantardasha on a given date.
 */
function resolveDashaTriadOnDate(
  dasha: VimshottariResult,
  targetDate: Date
): ActiveDashaTriad {
  const targetMs = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
    12,
    0,
    0
  ).getTime();

  const maha =
    dasha.mahadashas.find(
      (m) => m.startDate.getTime() <= targetMs && m.endDate.getTime() >= targetMs
    ) ?? dasha.activeMahadasha;

  const antar =
    maha.antardashas.find(
      (a) => a.startDate.getTime() <= targetMs && a.endDate.getTime() >= targetMs
    ) ??
    maha.antardashas[0] ??
    dasha.activeAntardasha;

  const aStart = antar.startDate.getTime();
  const aSpan = Math.max(1, antar.endDate.getTime() - aStart);
  const antarIdx = Math.max(
    0,
    VIMSHOTTARI_PLANETS.findIndex((p) => p.key === antar.planet.key)
  );

  let pratyantar = antar.planet;
  let cursor = aStart;
  for (let k = 0; k < 9; k++) {
    const p = VIMSHOTTARI_PLANETS[(antarIdx + k) % 9];
    const dur = (aSpan * p.years) / 120;
    if (targetMs >= cursor && targetMs < cursor + dur) {
      pratyantar = p;
      break;
    }
    cursor += dur;
  }

  return {
    maha: maha.planet,
    antar: antar.planet,
    pratyantar,
  };
}

export const DashaEventsCalendarCard: React.FC<
  DashaEventsCalendarCardProps
> = ({ report, person1Input, person2Input, referenceDate }) => {
  const [viewYear, setViewYear] = useState<number>(() =>
    referenceDate.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    referenceDate.getMonth()
  );
  const [selectedDay, setSelectedDay] = useState<number>(() =>
    referenceDate.getDate()
  );
  const [majorOnlyFilter, setMajorOnlyFilter] = useState<boolean>(false);

  // Compute full Vimshottari Dashas for BOTH partners
  const { dasha1, dasha2 } = useMemo(() => {
    const d1 = calculateVimshottariDasha(
      {
        birthDateStr: person1Input.birthDateStr,
        birthTimeStr: person1Input.birthTimeStr,
        cityId: person1Input.city.id,
        cityNameHi: person1Input.city.nameHi,
        tzOffset: person1Input.city.tzOffset,
        isDefault: false,
      },
      referenceDate
    );
    const d2 = calculateVimshottariDasha(
      {
        birthDateStr: person2Input.birthDateStr,
        birthTimeStr: person2Input.birthTimeStr,
        cityId: person2Input.city.id,
        cityNameHi: person2Input.city.nameHi,
        tzOffset: person2Input.city.tzOffset,
        isDefault: false,
      },
      referenceDate
    );
    return { dasha1: d1, dasha2: d2 };
  }, [person1Input, person2Input, referenceDate]);

  // Scan the next 24 months for quick-jump chips to upcoming overlaps & major Antardasha/Mahadasha shifts
  const upcomingJumps = useMemo<UpcomingJumpItem[]>(() => {
    const scanStart = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      1
    ).getTime();
    const scanEnd = new Date(
      referenceDate.getFullYear() + 2,
      referenceDate.getMonth(),
      28
    ).getTime();

    const p1All = extractTransitionsInRange(
      dasha1,
      'person1',
      report.person1.name,
      scanStart,
      scanEnd
    );
    const p2All = extractTransitionsInRange(
      dasha2,
      'person2',
      report.person2.name,
      scanStart,
      scanEnd
    );

    const jumps: UpcomingJumpItem[] = [];
    const seenMonthKeys = new Set<string>();

    // Priority 1: Overlapping high-impact windows (P1 & P2 transitioning within 4 days)
    for (const e1 of p1All) {
      const match2 = p2All.find(
        (e2) => Math.abs(e2.timestamp - e1.timestamp) <= 4 * MS_PER_DAY
      );
      if (match2) {
        const dt = e1.date;
        const mk = `${dt.getFullYear()}-${dt.getMonth()}`;
        if (!seenMonthKeys.has(mk)) {
          seenMonthKeys.add(mk);
          jumps.push({
            id: `ov-${mk}`,
            year: dt.getFullYear(),
            month: dt.getMonth(),
            day: dt.getDate(),
            labelHi: `${dt.getDate()} ${HINDI_MONTHS[dt.getMonth()].slice(0, 3)} ${dt.getFullYear()}`,
            subLabelHi: 'संयुक्त संधि (Overlap)',
            isOverlap: true,
          });
        }
      }
      if (jumps.length >= 2) break;
    }

    // Priority 2: Upcoming Mahadasha / Antardasha shifts for either partner
    const majorEvents = [...p1All, ...p2All]
      .filter((e) => e.tier === 'mahadasha' || e.tier === 'antardasha')
      .sort((a, b) => a.timestamp - b.timestamp);

    for (const ev of majorEvents) {
      const dt = ev.date;
      const mk = `${dt.getFullYear()}-${dt.getMonth()}`;
      if (!seenMonthKeys.has(mk)) {
        seenMonthKeys.add(mk);
        jumps.push({
          id: `maj-${ev.id}`,
          year: dt.getFullYear(),
          month: dt.getMonth(),
          day: dt.getDate(),
          labelHi: `${dt.getDate()} ${HINDI_MONTHS[dt.getMonth()].slice(0, 3)} ${dt.getFullYear()}`,
          subLabelHi: `${ev.toPlanet.nameHi} ${
            ev.tier === 'mahadasha' ? 'महादशा' : 'अन्तर्दशा'
          }`,
          isOverlap: false,
        });
      }
      if (jumps.length >= 4) break;
    }

    return jumps.sort(
      (a, b) =>
        new Date(a.year, a.month, a.day).getTime() -
        new Date(b.year, b.month, b.day).getTime()
    );
  }, [dasha1, dasha2, referenceDate, report.person1.name, report.person2.name]);

  // Build the monthly calendar grid with exact transition & overlap detection
  const monthCalendar = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

    // Buffer +/- 8 days around month so Sandhi overlaps near month edges are detected accurately
    const rangeStartMs =
      new Date(viewYear, viewMonth, 1).getTime() - 8 * MS_PER_DAY;
    const rangeEndMs =
      new Date(viewYear, viewMonth, daysInMonth, 23, 59, 59).getTime() +
      8 * MS_PER_DAY;

    const rawP1 = extractTransitionsInRange(
      dasha1,
      'person1',
      report.person1.name,
      rangeStartMs,
      rangeEndMs
    );
    const rawP2 = extractTransitionsInRange(
      dasha2,
      'person2',
      report.person2.name,
      rangeStartMs,
      rangeEndMs
    );

    const p1Filtered = majorOnlyFilter
      ? rawP1.filter((e) => e.tier !== 'pratyantardasha')
      : rawP1;
    const p2Filtered = majorOnlyFilter
      ? rawP2.filter((e) => e.tier !== 'pratyantardasha')
      : rawP2;

    const days: CalendarDayInfo[] = [];
    let overlapDaysCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(viewYear, viewMonth, day, 12, 0, 0);
      const dKey = toDateKey(dt);
      const dtMs = dt.getTime();

      const p1ExactEvents = p1Filtered.filter((e) => e.dateKey === dKey);
      const p2ExactEvents = p2Filtered.filter((e) => e.dateKey === dKey);

      // Nearby transitions within each event's Sandhi overlap window
      const p1NearbyEvents = p1Filtered.filter(
        (e) => Math.abs(e.timestamp - dtMs) <= e.sandhiRadiusDays * MS_PER_DAY
      );
      const p2NearbyEvents = p2Filtered.filter(
        (e) => Math.abs(e.timestamp - dtMs) <= e.sandhiRadiusDays * MS_PER_DAY
      );

      // Overlap high-impact shift occurs when BOTH partners are inside active transition Sandhi windows on the same day!
      const isOverlapHighImpact =
        p1NearbyEvents.length > 0 && p2NearbyEvents.length > 0;
      if (isOverlapHighImpact) overlapDaysCount += 1;

      const isMajorShiftDay = [...p1ExactEvents, ...p2ExactEvents].some(
        (e) => e.tier === 'mahadasha' || e.tier === 'antardasha'
      );

      days.push({
        day,
        date: dt,
        dateKey: dKey,
        p1ExactEvents,
        p2ExactEvents,
        p1NearbyEvents,
        p2NearbyEvents,
        isOverlapHighImpact,
        isMajorShiftDay,
        p1Triad: resolveDashaTriadOnDate(dasha1, dt),
        p2Triad: resolveDashaTriadOnDate(dasha2, dt),
      });
    }

    const monthStartKey = toDateKey(new Date(viewYear, viewMonth, 1));
    const monthEndKey = toDateKey(new Date(viewYear, viewMonth, daysInMonth));
    const monthAgendaEvents = [...p1Filtered, ...p2Filtered]
      .filter((e) => e.dateKey >= monthStartKey && e.dateKey <= monthEndKey)
      .sort((a, b) => a.timestamp - b.timestamp);

    return {
      daysInMonth,
      firstWeekday,
      days,
      overlapDaysCount,
      monthAgendaEvents,
    };
  }, [
    viewYear,
    viewMonth,
    dasha1,
    dasha2,
    majorOnlyFilter,
    report.person1.name,
    report.person2.name,
  ]);

  const activeDayInfo = useMemo(() => {
    const clamped = Math.min(selectedDay, monthCalendar.daysInMonth);
    return (
      monthCalendar.days.find((d) => d.day === clamped) ?? monthCalendar.days[0]
    );
  }, [monthCalendar, selectedDay]);

  const isViewingCurrentMonth =
    viewYear === referenceDate.getFullYear() &&
    viewMonth === referenceDate.getMonth();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const handleJumpToDate = (year: number, month: number, day: number) => {
    setViewYear(year);
    setViewMonth(month);
    setSelectedDay(day);
  };

  const leadingBlanks = Array.from({ length: monthCalendar.firstWeekday });

  return (
    <section
      id="dasha-events-calendar"
      aria-labelledby="dasha-events-calendar-heading"
      className="mt-8 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg scroll-mt-24 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <Orbit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              दशा घटना कैलेंडर · Dasha Events Calendar (Both Partners)
            </span>
          </p>
          <h3
            id="dasha-events-calendar-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]"
          >
            संयुक्त विंशोत्तरी दशा परिवर्तन कैलेंडर ({HINDI_MONTHS[viewMonth]}{' '}
            {viewYear})
          </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            {report.person1.name} ↔ {report.person2.name} · एक ही मासिक कैलेंडर पर दोनों साथियों के महादशा, अन्तर्दशा व प्रत्यन्तर्दशा बदलाव और संयुक्त उच्च-प्रभाव संधि (Overlapping Shifts) देखें
          </p>
        </div>

        {/* Month Controls + Major-Only Filter */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center bg-[#FFFFFF] border border-[#E4DDD1] rounded-md overflow-hidden">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="पिछला महीना"
              className="p-2 min-h-[36px] text-[#645B50] hover:text-[#1C1814] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-3 text-xs font-semibold text-[#1C1814] whitespace-nowrap font-mono tabular-nums">
              {HINDI_MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="अगला महीना"
              className="p-2 min-h-[36px] text-[#645B50] hover:text-[#1C1814] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {!isViewingCurrentMonth && (
            <button
              type="button"
              onClick={() =>
                handleJumpToDate(
                  referenceDate.getFullYear(),
                  referenceDate.getMonth(),
                  referenceDate.getDate()
                )
              }
              className="px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              वर्तमान मास
            </button>
          )}

          <button
            type="button"
            onClick={() => setMajorOnlyFilter((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              majorOnlyFilter
                ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>केवल महा/अन्तर्दशा</span>
          </button>
        </div>
      </div>

      {/* Upcoming High-Impact & Overlap Quick-Jump Strip */}
      {upcomingJumps.length > 0 && (
        <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <p className="text-xs font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>आगामी प्रमुख दशा परिवर्तन व संयुक्त संधि (२४ माह स्कैन):</span>
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            {upcomingJumps.map((j) => {
              const isCurrentJump =
                viewYear === j.year && viewMonth === j.month;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => handleJumpToDate(j.year, j.month, j.day)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] text-[11px] rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrentJump
                      ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D] font-semibold'
                      : j.isOverlap
                      ? 'bg-[#FBF5E8] text-[#8A5A12] border-[#DEC18B] hover:border-[#B83B1D] font-semibold'
                      : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                  }`}
                >
                  <span className="font-mono tabular-nums">{j.labelHi}</span>
                  <span aria-hidden="true">·</span>
                  <span>{j.subLabelHi}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Split: 7-Column Calendar Grid (7 cols) + Active Date Dasha Inspector (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Columns: Single Unified Monthly Calendar Grid */}
        <div className="lg:col-span-7 p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {WEEKDAY_HEADERS_HI.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-semibold text-[#645B50] py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {leadingBlanks.map((_, i) => (
              <div
                key={`blank-${i}`}
                aria-hidden="true"
                className="min-h-[58px] sm:min-h-[68px] rounded bg-[#FAF8F4]/40 border border-transparent"
              />
            ))}

            {monthCalendar.days.map((info) => {
              const isSelected = activeDayInfo.day === info.day;
              const isToday =
                isViewingCurrentMonth && info.day === referenceDate.getDate();
              const hasP1 = info.p1ExactEvents.length > 0;
              const hasP2 = info.p2ExactEvents.length > 0;

              let cellBg = 'bg-[#FAF8F4]/60 border-[#E4DDD1] hover:border-[#B83B1D]/70';
              if (info.isOverlapHighImpact) {
                cellBg =
                  'bg-[#FBF5E8] border-[#B83B1D] hover:bg-[#F7EAD0]';
              } else if (info.isMajorShiftDay) {
                cellBg =
                  'bg-[#FCF1ED] border-[#D99B89] hover:border-[#B83B1D]';
              } else if (hasP1 || hasP2) {
                cellBg = 'bg-[#FFFFFF] border-[#CFC5B4] hover:border-[#B83B1D]';
              }

              return (
                <button
                  key={info.dateKey}
                  type="button"
                  onClick={() => setSelectedDay(info.day)}
                  aria-label={`${info.day} ${HINDI_MONTHS[viewMonth]} ${viewYear}${
                    info.isOverlapHighImpact ? ', संयुक्त उच्च-प्रभाव दशा संधि' : ''
                  }`}
                  aria-pressed={isSelected}
                  className={`relative min-h-[58px] sm:min-h-[68px] p-1 sm:p-1.5 rounded border flex flex-col justify-between text-left transition-all cursor-pointer ${cellBg} ${
                    isSelected
                      ? 'ring-2 ring-[#1C1814] ring-offset-1 ring-offset-[#FFFFFF] z-10'
                      : ''
                  }`}
                >
                  <div className="w-full flex items-center justify-between leading-none">
                    <span
                      className={`font-mono text-[11px] sm:text-xs font-semibold tabular-nums ${
                        isToday ? 'text-[#B83B1D]' : 'text-[#1C1814]'
                      }`}
                    >
                      {info.day}
                    </span>
                    {info.isOverlapHighImpact && (
                      <span
                        title="संयुक्त उच्च-प्रभाव दशा संधि (Overlapping Shift)"
                        className="w-2 h-2 rounded-full bg-[#B83B1D]"
                      />
                    )}
                  </div>

                  {/* Partner Transition Indicators */}
                  <div className="space-y-0.5 w-full overflow-hidden">
                    {info.p1ExactEvents.slice(0, 1).map((ev) => (
                      <div
                        key={ev.id}
                        className="px-1 py-0.5 rounded-xs bg-[#B83B1D] text-[#FAF8F4] text-[9px] font-semibold truncate leading-none"
                      >
                        {ev.toPlanet.symbol} {ev.toPlanet.nameHi}
                      </div>
                    ))}
                    {info.p2ExactEvents.slice(0, 1).map((ev) => (
                      <div
                        key={ev.id}
                        className="px-1 py-0.5 rounded-xs bg-[#1B6B46] text-[#FAF8F4] text-[9px] font-semibold truncate leading-none"
                      >
                        {ev.toPlanet.symbol} {ev.toPlanet.nameHi}
                      </div>
                    ))}
                    {!hasP1 && !hasP2 && info.isOverlapHighImpact && (
                      <div className="text-[9px] font-semibold text-[#8A5A12] truncate leading-none">
                        संयुक्त संधि
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend Strip */}
          <div className="mt-4 pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-xs bg-[#B83B1D]" />
                <span>{report.person1.name} दशा बदलाव</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-xs bg-[#1B6B46]" />
                <span>{report.person2.name} दशा बदलाव</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-xs bg-[#FBF5E8] border border-[#B83B1D]" />
                <span className="text-[#8A5A12] font-medium">
                  संयुक्त उच्च-प्रभाव संधि ({monthCalendar.overlapDaysCount} दिन)
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Selected Day Inspector + Active Dasha Triads + Month Agenda */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 sm:p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-3.5">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <div>
                <p className="text-[11px] font-medium text-[#645B50] inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>चयनित तिथि दशा स्थिति</span>
                </p>
                <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
                  {activeDayInfo.day} {HINDI_MONTHS[viewMonth]} {viewYear}
                </h4>
              </div>

              {activeDayInfo.isOverlapHighImpact && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B83B1D] bg-[#FBF5E8] border border-[#DEC18B] rounded px-2 py-1 whitespace-nowrap">
                  <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>उच्च-प्रभाव संयुक्त संधि</span>
                </span>
              )}
            </div>

            {/* Active 3-Level Vimshottari Triads on Selected Date */}
            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-[#FCF1ED]/60 border border-[#E9C4B9] rounded">
                <p className="font-semibold text-[#B83B1D]">
                  {report.person1.name} — सक्रिय विंशोत्तरी दशा
                </p>
                <p className="mt-1 text-[#1C1814] font-medium">
                  {activeDayInfo.p1Triad.maha.symbol}{' '}
                  {activeDayInfo.p1Triad.maha.nameHi} महादशा ·{' '}
                  {activeDayInfo.p1Triad.antar.nameHi} अन्तर्दशा ·{' '}
                  {activeDayInfo.p1Triad.pratyantar.nameHi} प्रत्यन्तर्दशा
                </p>
              </div>

              <div className="p-3 bg-[#EDF6F1]/70 border border-[#BBDAC9] rounded">
                <p className="font-semibold text-[#1B6B46]">
                  {report.person2.name} — सक्रिय विंशोत्तरी दशा
                </p>
                <p className="mt-1 text-[#1C1814] font-medium">
                  {activeDayInfo.p2Triad.maha.symbol}{' '}
                  {activeDayInfo.p2Triad.maha.nameHi} महादशा ·{' '}
                  {activeDayInfo.p2Triad.antar.nameHi} अन्तर्दशा ·{' '}
                  {activeDayInfo.p2Triad.pratyantar.nameHi} प्रत्यन्तर्दशा
                </p>
              </div>
            </div>

            {/* Overlap High-Impact Guidance Banner */}
            {activeDayInfo.isOverlapHighImpact && (
              <div className="p-3 bg-[#FBF5E8] border border-[#DEC18B] rounded text-xs space-y-1">
                <p className="font-semibold text-[#8A5A12]">
                  दोनों साथियों का संयुक्त दशा-संधि काल सक्रिय
                </p>
                <p className="text-[#1C1814] leading-relaxed">
                  इस अवधि में {report.person1.name} व {report.person2.name} दोनों की दशा-ऊर्जा एक साथ परिवर्तित हो रही है। यह बड़े संयुक्त निर्णयों, भूमिका-बदलाव और संबंध की नई दिशा तय करने के लिए उच्च-प्रभाव संधि काल है — अतः शांत संवाद और स्पष्ट योजना के साथ आगे बढ़ें।
                </p>
              </div>
            )}

            {/* Exact or Nearby Transition Events on Selected Date */}
            {activeDayInfo.p1NearbyEvents.length > 0 ||
            activeDayInfo.p2NearbyEvents.length > 0 ? (
              <div className="pt-2 border-t border-[#E4DDD1] space-y-2">
                <p className="text-[11px] font-semibold text-[#645B50]">
                  इस तिथि के आसपास सक्रिय दशा परिवर्तन
                </p>
                {[
                  ...activeDayInfo.p1NearbyEvents,
                  ...activeDayInfo.p2NearbyEvents,
                ].map((ev) => (
                  <div
                    key={`sel-${ev.id}`}
                    className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold ${
                          ev.partner === 'person1'
                            ? 'text-[#B83B1D]'
                            : 'text-[#1B6B46]'
                        }`}
                      >
                        {ev.partnerName} · {ev.tierLabelHi}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-[#645B50]">
                        {ev.date.getDate()} {HINDI_MONTHS[ev.date.getMonth()].slice(0, 3)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#1C1814] inline-flex items-center gap-1.5 font-medium">
                      <span>
                        {ev.fromPlanet.symbol} {ev.fromPlanet.nameHi}
                      </span>
                      <ArrowRight className="w-3 h-3 text-[#645B50]" aria-hidden="true" />
                      <span>
                        {ev.toPlanet.symbol} {ev.toPlanet.nameHi}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#645B50]">
                      {ev.parentContextHi} · {ev.toPlanet.antardashaNuanceHi}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#645B50]">
                इस तिथि पर कोई नया दशा परिवर्तन नहीं है — दोनों की वर्तमान दशा-धारा स्थिर गति से चल रही है।
              </p>
            )}
          </div>

          {/* Month's All Dasha Events Agenda List */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2.5">
            <p className="text-xs font-semibold text-[#1C1814]">
              {HINDI_MONTHS[viewMonth]} {viewYear} के सभी दशा बदलाव (
              {monthCalendar.monthAgendaEvents.length})
            </p>
            {monthCalendar.monthAgendaEvents.length > 0 ? (
              <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                {monthCalendar.monthAgendaEvents.map((ev) => (
                  <button
                    key={`ag-${ev.id}`}
                    type="button"
                    onClick={() => setSelectedDay(ev.date.getDate())}
                    className={`w-full text-left px-2.5 py-2 rounded border transition-colors cursor-pointer flex items-center justify-between gap-2 text-xs ${
                      activeDayInfo.day === ev.date.getDate()
                        ? 'bg-[#FAF8F4] border-[#B83B1D]'
                        : 'bg-[#FAF8F4]/50 border-[#E4DDD1] hover:border-[#B83B1D]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1C1814] truncate">
                        <span
                          className={
                            ev.partner === 'person1'
                              ? 'text-[#B83B1D]'
                              : 'text-[#1B6B46]'
                          }
                        >
                          {ev.partnerName}
                        </span>
                        : {ev.fromPlanet.nameHi} → {ev.toPlanet.nameHi}
                      </p>
                      <p className="text-[10px] text-[#645B50] truncate">
                        {ev.tierLabelHi} · {ev.parentContextHi}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-bold tabular-nums text-[#1C1814] shrink-0">
                      {ev.date.getDate()} {HINDI_MONTHS[viewMonth].slice(0, 3)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#645B50]">
                इस माह में चयनित फ़िल्टर के अंतर्गत कोई दशा बदलाव नहीं है — आगामी बदलाव देखने के लिए ऊपर के त्वरित बटन चुनें।
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
