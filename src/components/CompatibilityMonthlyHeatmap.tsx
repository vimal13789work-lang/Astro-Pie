import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Info,
  Sparkles,
  Sun,
} from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { AshtakootaMilanReport } from '../lib/ashtakootaMilan';
import {
  PanchangCompatibilityResult,
  calculatePanchangCompatibility,
} from '../lib/panchangCompatibility';
import {
  calculateVedicPanchang,
  formatTimeShortHi,
} from '../lib/vedicPanchang';

interface CompatibilityMonthlyHeatmapProps {
  report: AshtakootaMilanReport;
  person1BirthDate: string;
  person2BirthDate: string;
  referenceCity: CityLocation;
  referenceDate: Date;
}

interface HeatmapDayCell {
  day: number;
  date: Date;
  dateKey: string;
  weekdayIdx: number; // 0=Sun..6=Sat
  dailyScore: number; // 0..100
  panchangScore: number;
  tier: 'peak' | 'high' | 'moderate' | 'caution';
  tithiShortHi: string;
  nakshatraHi: string;
  chandraRashiHi: string;
  compatibility: PanchangCompatibilityResult;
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

function getHeatmapTier(score: number): HeatmapDayCell['tier'] {
  if (score >= 80) return 'peak';
  if (score >= 68) return 'high';
  if (score >= 55) return 'moderate';
  return 'caution';
}

function getCellColorClasses(
  tier: HeatmapDayCell['tier'],
  isSelected: boolean,
  isDimmed: boolean
): string {
  const opacityClass = isDimmed ? 'opacity-30' : 'opacity-100';
  const ringClass = isSelected
    ? 'ring-2 ring-[#1C1814] ring-offset-1 ring-offset-[#FFFFFF] z-10'
    : '';

  if (tier === 'peak') {
    return `bg-[#1B6B46] text-[#FAF8F4] border-[#155537] hover:bg-[#155537] ${opacityClass} ${ringClass}`;
  }
  if (tier === 'high') {
    return `bg-[#D6ECE0] text-[#124D32] border-[#9ECAB2] hover:bg-[#C3E3D1] ${opacityClass} ${ringClass}`;
  }
  if (tier === 'moderate') {
    return `bg-[#F7ECD6] text-[#69430A] border-[#DEC18B] hover:bg-[#F0DFBD] ${opacityClass} ${ringClass}`;
  }
  return `bg-[#F9E6E2] text-[#8E2810] border-[#E4B8AE] hover:bg-[#F3D5CE] ${opacityClass} ${ringClass}`;
}

function getTierBadgeText(tier: HeatmapDayCell['tier']): {
  labelHi: string;
  colorClass: string;
} {
  if (tier === 'peak') {
    return { labelHi: 'अति उच्च अनुकूलता', colorClass: 'text-[#1B6B46]' };
  }
  if (tier === 'high') {
    return { labelHi: 'शुभ अनुकूल तिथि', colorClass: 'text-[#1B6B46]' };
  }
  if (tier === 'moderate') {
    return { labelHi: 'संतुलित मध्यम', colorClass: 'text-[#8A5A12]' };
  }
  return { labelHi: 'संयम व संवाद अपेक्षित', colorClass: 'text-[#9F2B2B]' };
}

export const CompatibilityMonthlyHeatmap: React.FC<
  CompatibilityMonthlyHeatmapProps
> = ({
  report,
  person1BirthDate,
  person2BirthDate,
  referenceCity,
  referenceDate,
}) => {
  const [viewYear, setViewYear] = useState<number>(() =>
    referenceDate.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    referenceDate.getMonth()
  );
  const [highlightHighOnly, setHighlightHighOnly] = useState<boolean>(false);
  const [selectedDayNum, setSelectedDayNum] = useState<number>(() =>
    referenceDate.getDate()
  );

  // Compute genuine daily Panchang + Tarabala + Chandrabala compatibility for every day in the viewed month
  const monthGrid = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat

    const cells: HeatmapDayCell[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      // Noon local date avoids any DST edge cases
      const dt = new Date(viewYear, viewMonth, day, 12, 0, 0);
      const panchang = calculateVedicPanchang(dt, referenceCity);
      const compat = calculatePanchangCompatibility(
        person1BirthDate,
        person2BirthDate,
        'couple',
        panchang
      );

      // Blend daily transit compatibility (80%) with the couple's natal Guna Milan score (20%)
      const dailyScore = Math.max(
        20,
        Math.min(99, Math.round(compat.mutualScore * 0.8 + report.percentage * 0.2))
      );

      const tithiFull = panchang.limbs[0]?.nameHi ?? '';
      const tithiShortHi = tithiFull.split(' ')[0] || tithiFull;

      cells.push({
        day,
        date: dt,
        dateKey: `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
          day
        ).padStart(2, '0')}`,
        weekdayIdx: dt.getDay(),
        dailyScore,
        panchangScore: compat.mutualScore,
        tier: getHeatmapTier(dailyScore),
        tithiShortHi,
        nakshatraHi: compat.todayNakshatraHi,
        chandraRashiHi: compat.todayChandraRashiHi,
        compatibility: compat,
      });
    }

    const topDates = [...cells]
      .sort((a, b) => b.dailyScore - a.dailyScore || a.day - b.day)
      .slice(0, 4);

    const highCount = cells.filter((c) => c.dailyScore >= 75).length;
    const avgScore = Math.round(
      cells.reduce((sum, c) => sum + c.dailyScore, 0) / Math.max(1, cells.length)
    );

    return {
      daysInMonth,
      firstWeekday,
      cells,
      topDates,
      highCount,
      avgScore,
    };
  }, [
    viewYear,
    viewMonth,
    referenceCity,
    person1BirthDate,
    person2BirthDate,
    report.percentage,
  ]);

  const activeCell = useMemo(() => {
    const clampedDay = Math.min(selectedDayNum, monthGrid.daysInMonth);
    return (
      monthGrid.cells.find((c) => c.day === clampedDay) ??
      monthGrid.topDates[0] ??
      monthGrid.cells[0]
    );
  }, [monthGrid, selectedDayNum]);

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
    setSelectedDayNum(1);
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDayNum(1);
  };

  const handleResetToCurrentMonth = () => {
    setViewYear(referenceDate.getFullYear());
    setViewMonth(referenceDate.getMonth());
    setSelectedDayNum(referenceDate.getDate());
  };

  const activeTierMeta = getTierBadgeText(activeCell.tier);
  const leadingBlanks = Array.from({ length: monthGrid.firstWeekday });

  return (
    <section
      id="compatibility-heatmap"
      aria-labelledby="compatibility-heatmap-heading"
      className="mt-8 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg scroll-mt-24"
    >
      {/* Header Row with Month Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>मासिक अनुकूलता हीटमैप · Compatibility Heatmap</span>
          </p>
          <h3
            id="compatibility-heatmap-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]"
          >
            मासिक दैनिक अनुकूलता कैलेंडर ({HINDI_MONTHS[viewMonth]} {viewYear})
          </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            {report.person1.name} ↔ {report.person2.name} · प्रत्येक तिथि के दैनिक चन्द्रबल, ताराबल, तिथि व अष्टकूट आधार पर उच्च-अनुकूलता दिवस पहचानें
          </p>
        </div>

        {/* Month Navigation + High-Compatibility Focus Toggle */}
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
              onClick={handleResetToCurrentMonth}
              className="px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              वर्तमान मास
            </button>
          )}

          <button
            type="button"
            onClick={() => setHighlightHighOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              highlightHighOnly
                ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46]'
                : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#1B6B46]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>उच्च तिथियाँ ही उभारें (≥75%)</span>
          </button>
        </div>
      </div>

      {/* Top High-Compatibility Dates Quick Strip */}
      <div className="mt-4 p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="text-xs">
          <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              इस माह की सर्वोच्च अनुकूल तिथियाँ ({monthGrid.highCount} दिन ≥ 75% · मासिक औसत{' '}
              <span className="font-mono tabular-nums">{monthGrid.avgScore}%</span>)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {monthGrid.topDates.map((d) => {
            const isPicked = activeCell.day === d.day;
            return (
              <button
                key={d.dateKey}
                type="button"
                onClick={() => setSelectedDayNum(d.day)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  isPicked
                    ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46] font-semibold'
                    : 'bg-[#F2F7F4] text-[#124D32] border-[#BBDAC9] hover:border-[#1B6B46]'
                }`}
              >
                <span className="font-mono tabular-nums font-semibold">
                  {d.day} {HINDI_MONTHS[viewMonth].slice(0, 3)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-bold">
                  {d.dailyScore}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: 7-Column Monthly Heatmap Grid (7 cols) + Selected Date Inspector (5 cols) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Heatmap Grid */}
        <div className="lg:col-span-7 p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          {/* Weekday Headers */}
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

          {/* Calendar Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {leadingBlanks.map((_, i) => (
              <div
                key={`blank-${i}`}
                aria-hidden="true"
                className="aspect-square rounded bg-[#FAF8F4]/50 border border-transparent"
              />
            ))}

            {monthGrid.cells.map((cell) => {
              const isSelected = activeCell.day === cell.day;
              const isToday =
                isViewingCurrentMonth && cell.day === referenceDate.getDate();
              const isDimmed = highlightHighOnly && cell.dailyScore < 75;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDayNum(cell.day)}
                  title={`${cell.day} ${HINDI_MONTHS[viewMonth]} · अनुकूलता ${cell.dailyScore}% · ${cell.nakshatraHi}`}
                  aria-label={`${cell.day} ${HINDI_MONTHS[viewMonth]} ${viewYear}, दैनिक अनुकूलता ${cell.dailyScore} प्रतिशत`}
                  aria-pressed={isSelected}
                  className={`relative aspect-square min-h-[48px] sm:min-h-[58px] p-1 sm:p-1.5 rounded border flex flex-col items-center justify-between transition-all cursor-pointer ${getCellColorClasses(
                    cell.tier,
                    isSelected,
                    isDimmed
                  )}`}
                >
                  <div className="w-full flex items-center justify-between leading-none">
                    <span className="font-mono text-[11px] sm:text-xs font-semibold tabular-nums">
                      {cell.day}
                    </span>
                    {isToday && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          cell.tier === 'peak' ? 'bg-[#FAF8F4]' : 'bg-[#B83B1D]'
                        }`}
                        title="आज की तिथि"
                      />
                    )}
                  </div>

                  <span className="font-mono text-xs sm:text-sm font-bold tabular-nums leading-none">
                    {cell.dailyScore}%
                  </span>

                  <span className="hidden sm:block text-[9px] truncate max-w-full opacity-85 leading-none">
                    {cell.nakshatraHi}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Heatmap Intensity Legend */}
          <div className="mt-4 pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
            <span className="font-medium">तीव्रता मानचित्र (दैनिक स्कोर):</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#F9E6E2] border border-[#E4B8AE]" />
                <span>&lt;55% संयम</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#F7ECD6] border border-[#DEC18B]" />
                <span>55–67% मध्यम</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#D6ECE0] border border-[#9ECAB2]" />
                <span>68–79% शुभ</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#1B6B46] border border-[#155537]" />
                <span>80%+ अति शुभ</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Selected Day Deep Inspector */}
        <div className="lg:col-span-5 p-4 sm:p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E4DDD1]">
            <div>
              <p className="text-[11px] font-medium text-[#645B50]">
                चयनित तिथि विश्लेषण · {WEEKDAY_HEADERS_HI[activeCell.weekdayIdx]}वार
              </p>
              <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
                {activeCell.day} {HINDI_MONTHS[viewMonth]} {viewYear}
              </h4>
              <p className="mt-0.5 text-xs text-[#645B50]">
                {activeCell.compatibility.todayTithiHi} · {activeCell.nakshatraHi} नक्षत्र ·{' '}
                {activeCell.chandraRashiHi} चन्द्र
              </p>
            </div>

            <div className="text-right shrink-0">
              <p
                className={`font-mono text-2xl font-bold tabular-nums leading-none ${activeTierMeta.colorClass}`}
              >
                {activeCell.dailyScore}%
              </p>
              <p
                className={`mt-1 text-[11px] font-semibold ${activeTierMeta.colorClass}`}
              >
                {activeTierMeta.labelHi}
              </p>
            </div>
          </div>

          {/* Partner 1 & Partner 2 Daily Transit Alignment */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
              <p className="text-[11px] font-semibold text-[#1C1814] truncate">
                {report.person1.name}
              </p>
              <p className="mt-1 text-[11px] text-[#645B50]">
                ताराबल:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {activeCell.compatibility.personA.tarabala.nameHi}
                </strong>
              </p>
              <p className="mt-0.5 text-[11px] text-[#645B50]">
                चन्द्रबल:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {activeCell.compatibility.personA.chandrabala.labelHi}
                </strong>
              </p>
              <p className="mt-1 font-mono text-[11px] font-bold tabular-nums text-[#B83B1D]">
                दैनिक बल: {activeCell.compatibility.personA.personalScore}%
              </p>
            </div>

            <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
              <p className="text-[11px] font-semibold text-[#1C1814] truncate">
                {report.person2.name}
              </p>
              <p className="mt-1 text-[11px] text-[#645B50]">
                ताराबल:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {activeCell.compatibility.personB.tarabala.nameHi}
                </strong>
              </p>
              <p className="mt-0.5 text-[11px] text-[#645B50]">
                चन्द्रबल:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {activeCell.compatibility.personB.chandrabala.labelHi}
                </strong>
              </p>
              <p className="mt-1 font-mono text-[11px] font-bold tabular-nums text-[#1B6B46]">
                दैनिक बल: {activeCell.compatibility.personB.personalScore}%
              </p>
            </div>
          </div>

          {/* Recommended Activity & Muhurat Window */}
          <div className="space-y-2.5 text-xs">
            {activeCell.compatibility.suggestedActivities[0] && (
              <div className="p-3 bg-[#F2F7F4]/70 border border-[#C6DFD1] rounded">
                <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    सर्वोत्तम संयुक्त कार्य:{' '}
                    {activeCell.compatibility.suggestedActivities[0].titleHi}
                  </span>
                </p>
                <p className="mt-1 text-[#1C1814] leading-relaxed">
                  {activeCell.compatibility.suggestedActivities[0].reasonHi}
                </p>
              </div>
            )}

            {/* Shubh Muhurat & Rahu Kaal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {activeCell.compatibility.recommendedWindow && (
                <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
                  <p className="text-[#645B50] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
                    <span>शुभ मुहूर्त ({activeCell.compatibility.recommendedWindow.nameHi})</span>
                  </p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1B6B46]">
                    {formatTimeShortHi(
                      activeCell.compatibility.recommendedWindow.startMinutes
                    )}{' '}
                    –{' '}
                    {formatTimeShortHi(
                      activeCell.compatibility.recommendedWindow.endMinutes
                    )}
                  </p>
                </div>
              )}

              {activeCell.compatibility.rahuKaalWindow && (
                <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
                  <p className="text-[#645B50] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#9F2B2B]" aria-hidden="true" />
                    <span>राहुकाल (विराम अवधि)</span>
                  </p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#9F2B2B]">
                    {formatTimeShortHi(
                      activeCell.compatibility.rahuKaalWindow.startMinutes
                    )}{' '}
                    –{' '}
                    {formatTimeShortHi(
                      activeCell.compatibility.rahuKaalWindow.endMinutes
                    )}
                  </p>
                </div>
              )}
            </div>

            <p className="pt-2 border-t border-[#E4DDD1] text-[11px] text-[#645B50] flex items-start gap-1.5 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-[#8A5A12] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{activeCell.compatibility.cautionNoteHi}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
