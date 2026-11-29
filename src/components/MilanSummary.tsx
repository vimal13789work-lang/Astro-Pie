import React, { useMemo } from 'react';
import { ArrowDownRight, Award, CheckCircle2 } from 'lucide-react';
import {
  AshtakootaItem,
  AshtakootaMilanReport,
  MilanVerdictLevel,
} from '../lib/ashtakootaMilan';

interface MilanSummaryProps {
  report: AshtakootaMilanReport;
  onSelectKoota?: (kootaId: AshtakootaItem['id']) => void;
}

interface RankedGuna {
  item: AshtakootaItem;
  rank: 1 | 2 | 3;
  pct: number;
}

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function getScorePalette(level: MilanVerdictLevel): {
  strokeHex: string;
  barClass: string;
  textClass: string;
  bandHi: string;
} {
  if (level === 'ati-uttam') {
    return {
      strokeHex: '#1B6B46',
      barClass: 'bg-[#1B6B46]',
      textClass: 'text-[#1B6B46]',
      bandHi: 'अति उत्तम अनुकूलता',
    };
  }
  if (level === 'uttam') {
    return {
      strokeHex: '#1B6B46',
      barClass: 'bg-[#1B6B46]',
      textClass: 'text-[#1B6B46]',
      bandHi: 'उत्तम अनुकूलता',
    };
  }
  if (level === 'madhyam') {
    return {
      strokeHex: '#B57B1B',
      barClass: 'bg-[#B57B1B]',
      textClass: 'text-[#8A5A12]',
      bandHi: 'मध्यम अनुकूलता',
    };
  }
  return {
    strokeHex: '#9F2B2B',
    barClass: 'bg-[#9F2B2B]',
    textClass: 'text-[#9F2B2B]',
    bandHi: 'विशेष विचारणीय',
  };
}

export const MilanSummary: React.FC<MilanSummaryProps> = ({
  report,
  onSelectKoota,
}) => {
  const palette = getScorePalette(report.verdictLevel);

  // Rank gunas by highest compatibility percentage, breaking ties by highest obtained points
  const topThreeGunas: RankedGuna[] = useMemo(() => {
    const scored = report.kootas.map((item) => ({
      item,
      pct: item.maxPoints > 0 ? Math.round((item.obtained / item.maxPoints) * 100) : 0,
    }));

    scored.sort((a, b) => {
      if (b.pct !== a.pct) return b.pct - a.pct;
      if (b.item.obtained !== a.item.obtained) return b.item.obtained - a.item.obtained;
      return b.item.maxPoints - a.item.maxPoints;
    });

    return scored.slice(0, 3).map((entry, idx) => ({
      item: entry.item,
      rank: (idx + 1) as 1 | 2 | 3,
      pct: entry.pct,
    }));
  }, [report.kootas]);

  // Circular percentage gauge geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(100, Math.max(0, report.percentage));
  const strokeDashoffset = circumference * (1 - clampedPct / 100);

  return (
    <section
      id="milan-summary"
      aria-labelledby="milan-summary-heading"
      className="mt-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-4 sm:p-5 space-y-4 scroll-mt-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left 4 Columns: Total Guna Milan Percentage Ring & Linear Progress Indicator */}
        <div className="lg:col-span-4 space-y-3.5 lg:pr-5 lg:border-r lg:border-[#E4DDD1]">
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 shrink-0">
              <svg
                viewBox="0 0 108 108"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={`कुल गुण मिलान अनुकूलता ${clampedPct}% (${formatScore(report.totalObtained)} में से 36 गुण)`}
              >
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke="#E4DDD1"
                  strokeWidth="8.5"
                />
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke={palette.strokeHex}
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-2xl font-bold tabular-nums text-[#1C1814] leading-none">
                  {clampedPct}%
                </span>
                <span className="mt-1 text-[10px] font-mono tabular-nums text-[#645B50]">
                  {formatScore(report.totalObtained)}/36
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-medium text-[#B83B1D]">
                अनुकूलता सारांश · Compatibility Summary
              </p>
              <h3
                id="milan-summary-heading"
                className={`font-display text-lg sm:text-xl leading-snug ${palette.textClass}`}
              >
                {report.verdictTitleHi}
              </h3>
              <p className="text-xs text-[#1C1814] font-medium truncate">
                {report.person1.name}{' '}
                <span className="text-[#B83B1D]" aria-hidden="true">
                  ↔
                </span>{' '}
                {report.person2.name}
              </p>
              <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                {palette.bandHi}
              </p>
            </div>
          </div>

          {/* Horizontal Progress Indicator with 50% (18-Guna) Threshold Marker */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="font-sans text-[#645B50]">कुल गुण मिलान प्रगति</span>
              <span className={`font-semibold ${palette.textClass}`}>
                {clampedPct}% ({formatScore(report.totalObtained)}/36 गुण)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={clampedPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="कुल अष्टकूट गुण मिलान प्रतिशत"
              className="relative h-2.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${palette.barClass}`}
                style={{ width: `${clampedPct}%` }}
              />
              {/* 50% (18/36 Guna) Classical Threshold Reference Marker */}
              <div
                aria-hidden="true"
                title="न्यूनतम मानक: 18 गुण (50%)"
                className="absolute top-0 bottom-0 left-1/2 w-[1.5px] bg-[#1C1814]/55"
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#645B50]">
              <span>0%</span>
              <span>मानक 50% (18 गुण)</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        {/* Right 8 Columns: Top 3 Compatible Gunas Highlight with Progress Indicators */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>शीर्ष ३ सर्वाधिक अनुकूल गुण (Top 3 Compatible Gunas)</span>
            </h4>
            <span className="text-[11px] text-[#645B50]">
              विवरण देखने हेतु किसी भी गुण पर क्लिक करें
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topThreeGunas.map(({ item, rank, pct }) => {
              const barColor =
                pct >= 75 ? '#1B6B46' : pct >= 50 ? '#B57B1B' : '#9F2B2B';
              const pctColor =
                pct >= 75
                  ? 'text-[#1B6B46]'
                  : pct >= 50
                  ? 'text-[#8A5A12]'
                  : 'text-[#9F2B2B]';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectKoota?.(item.id)}
                  className="text-left p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer group flex flex-col justify-between space-y-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold tabular-nums text-[#645B50] inline-flex items-center gap-1">
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
                          aria-hidden="true"
                        />
                        <span>#{rank} शीर्ष</span>
                      </span>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${pctColor}`}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-[#1C1814] group-hover:text-[#B83B1D] transition-colors leading-snug">
                        {item.nameHi}
                      </p>
                      <p className="text-[11px] text-[#645B50] line-clamp-1">
                        {item.domainHi}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.nameHi} अनुकूलता ${pct}%`}
                      className="h-2 w-full bg-[#F3EFE7] rounded-full overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#645B50] truncate">
                        {item.person1ValueHi} ↔ {item.person2ValueHi}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums text-[#1C1814] shrink-0">
                        <span>
                          {formatScore(item.obtained)}/{item.maxPoints}
                        </span>
                        <ArrowDownRight
                          className="w-3 h-3 text-[#645B50] group-hover:text-[#B83B1D] transition-colors"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
