import React, { useMemo, useState } from 'react';
import { CalendarRange, Sparkles } from 'lucide-react';
import {
  KundaliPlanetPosition,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from '../lib/vedicKundali';
import { HINDI_MONTHS_GREGORIAN } from '../lib/vedicPanchang';
import { CityLocation } from '../data/indianCities';

type HeatmapPlanetKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn';

type TransitFavorability = 'uttam' | 'madhyam' | 'sanyam';

const PLANET_ROWS: { key: HeatmapPlanetKey; nameHi: string; symbol: string }[] = [
  { key: 'saturn', nameHi: 'शनि', symbol: '♄' },
  { key: 'jupiter', nameHi: 'गुरु', symbol: '♃' },
  { key: 'mars', nameHi: 'मंगल', symbol: '♂' },
  { key: 'venus', nameHi: 'शुक्र', symbol: '♀' },
  { key: 'mercury', nameHi: 'बुध', symbol: '☿' },
  { key: 'sun', nameHi: 'सूर्य', symbol: '☉' },
  { key: 'moon', nameHi: 'चन्द्र', symbol: '☽' },
];

const FAVORABLE_HOUSES: Record<HeatmapPlanetKey, number[]> = {
  sun: [3, 6, 10, 11],
  moon: [1, 3, 6, 7, 10, 11],
  mars: [3, 6, 11],
  mercury: [2, 4, 6, 8, 10, 11],
  jupiter: [2, 5, 7, 9, 11],
  venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  saturn: [3, 6, 11],
};

const CHALLENGING_HOUSES: Record<HeatmapPlanetKey, number[]> = {
  sun: [4, 8, 12],
  moon: [4, 8, 12],
  mars: [1, 4, 7, 8, 12],
  mercury: [3, 9, 12],
  jupiter: [3, 6, 8, 12],
  venus: [6, 7, 10],
  saturn: [1, 2, 4, 8, 12],
};

interface HeatmapCell {
  monthIndex: number;
  monthShortHi: string;
  monthFullHi: string;
  year: number;
  planetKey: HeatmapPlanetKey;
  planetNameHi: string;
  planetSymbol: string;
  rashiIndex: number;
  rashiNameHi: string;
  houseFromRef: number;
  favorability: TransitFavorability;
  isSignShift: boolean;
  prevRashiNameHi: string | null;
}

interface GocharYearlyHeatmapProps {
  baseRashiIdx: number;
  refLabelHi: string;
  selectedDate: Date;
  city: CityLocation;
}

function toIsoDate(year: number, monthZeroIdx: number, day: number): string {
  const mm = String(monthZeroIdx + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function getShortHindiMonth(monthIdx: number): string {
  const full = HINDI_MONTHS_GREGORIAN[monthIdx] ?? '';
  return full.length > 4 ? full.slice(0, 4) : full;
}

export const GocharYearlyHeatmap: React.FC<GocharYearlyHeatmapProps> = ({
  baseRashiIdx,
  refLabelHi,
  selectedDate,
  city,
}) => {
  const { months, matrixByPlanet, majorShifts } = useMemo(() => {
    const startYear = selectedDate.getFullYear();
    const startMonth = selectedDate.getMonth();

    const monthHeaders: {
      index: number;
      monthShortHi: string;
      monthFullHi: string;
      year: number;
      planets: Record<HeatmapPlanetKey, KundaliPlanetPosition>;
    }[] = [];

    for (let offset = 0; offset < 12; offset++) {
      const targetDate = new Date(startYear, startMonth + offset, 15);
      const y = targetDate.getFullYear();
      const m = targetDate.getMonth();
      const chart = calculateVedicKundali({
        name: 'गोचर',
        birthDateStr: toIsoDate(y, m, 15),
        birthTimeStr: '12:00',
        city,
        referenceDate: targetDate,
      });

      const map = {} as Record<HeatmapPlanetKey, KundaliPlanetPosition>;
      for (const row of PLANET_ROWS) {
        const found = chart.planets.find((p) => p.key === row.key);
        if (found) map[row.key] = found;
      }

      monthHeaders.push({
        index: offset,
        monthShortHi: getShortHindiMonth(m),
        monthFullHi: `${HINDI_MONTHS_GREGORIAN[m]} ${y}`,
        year: y,
        planets: map,
      });
    }

    const byPlanet = {} as Record<HeatmapPlanetKey, HeatmapCell[]>;
    const shifts: HeatmapCell[] = [];

    for (const row of PLANET_ROWS) {
      const cells: HeatmapCell[] = [];
      let prevRashi: number | null = null;

      for (const mh of monthHeaders) {
        const p = mh.planets[row.key];
        const rashiIdx = p.rashiIndex;
        const houseFromRef = ((rashiIdx - baseRashiIdx + 12) % 12) + 1;

        let favorability: TransitFavorability = 'madhyam';
        if (FAVORABLE_HOUSES[row.key].includes(houseFromRef)) {
          favorability = 'uttam';
        } else if (CHALLENGING_HOUSES[row.key].includes(houseFromRef)) {
          favorability = 'sanyam';
        }

        const isSignShift = prevRashi !== null && prevRashi !== rashiIdx;
        const cell: HeatmapCell = {
          monthIndex: mh.index,
          monthShortHi: mh.monthShortHi,
          monthFullHi: mh.monthFullHi,
          year: mh.year,
          planetKey: row.key,
          planetNameHi: row.nameHi,
          planetSymbol: row.symbol,
          rashiIndex: rashiIdx,
          rashiNameHi: RASHI_NAMES_HI[rashiIdx],
          houseFromRef,
          favorability,
          isSignShift,
          prevRashiNameHi: prevRashi !== null ? RASHI_NAMES_HI[prevRashi] : null,
        };
        cells.push(cell);

        // Highlight major slow-to-medium planet shifts (Saturn, Jupiter, Mars)
        if (
          isSignShift &&
          (row.key === 'saturn' || row.key === 'jupiter' || row.key === 'mars')
        ) {
          shifts.push(cell);
        }

        prevRashi = rashiIdx;
      }
      byPlanet[row.key] = cells;
    }

    return {
      months: monthHeaders,
      matrixByPlanet: byPlanet,
      majorShifts: shifts.slice(0, 6),
    };
  }, [baseRashiIdx, city, selectedDate]);

  const [selectedCellPos, setSelectedCellPos] = useState<{
    planetKey: HeatmapPlanetKey;
    monthIndex: number;
  }>({ planetKey: 'jupiter', monthIndex: 0 });

  const activeCell =
    matrixByPlanet[selectedCellPos.planetKey]?.[selectedCellPos.monthIndex] ??
    matrixByPlanet.jupiter[0];

  const getCellStyle = (fav: TransitFavorability, isSelected: boolean): string => {
    const ring = isSelected ? 'ring-2 ring-[#1C1814] z-10' : '';
    if (fav === 'uttam') {
      return `bg-[#1B6B46] text-[#FAF8F4] hover:bg-[#145536] ${ring}`;
    }
    if (fav === 'madhyam') {
      return `bg-[#DFC086] text-[#1C1814] hover:bg-[#CEAA67] ${ring}`;
    }
    return `bg-[#C44B2D] text-[#FAF8F4] hover:bg-[#A63A1F] ${ring}`;
  };

  return (
    <div className="mt-7 pt-6 border-t border-[#E4DDD1]">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <CalendarRange className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>१२-मासीय वार्षिक गोचर योजनाकार (७ ग्रह × १२ माह)</span>
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
            आगामी १२ महीनों का गोचर प्रभाव हीटमैप ({refLabelHi} से)
          </h3>
        </div>

        {/* Clean Color Key */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#645B50]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#1B6B46]" aria-hidden="true" />
            <span>शुभ अवसर</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#DFC086]" aria-hidden="true" />
            <span>संतुलित</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#C44B2D]" aria-hidden="true" />
            <span>संयम काल</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#1C1814]" aria-hidden="true" />
            <span>राशि परिवर्तन</span>
          </span>
        </div>
      </div>

      {/* Scrollable 7x12 Heatmap Matrix */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="min-w-[680px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-3 sm:p-4">
          {/* Month Column Headers */}
          <div className="grid grid-cols-[90px_repeat(12,minmax(0,1fr))] gap-1.5 items-center pb-2 border-b border-[#E4DDD1]">
            <span className="text-[11px] font-semibold text-[#645B50] pl-1">
              ग्रह / माह
            </span>
            {months.map((m) => (
              <div key={m.index} className="text-center">
                <span className="block text-[11px] font-semibold text-[#1C1814]">
                  {m.monthShortHi}
                </span>
                <span className="block font-mono text-[9px] tabular-nums text-[#645B50]">
                  {String(m.year).slice(-2)}
                </span>
              </div>
            ))}
          </div>

          {/* 7 Planet Rows */}
          <div className="mt-2 space-y-1.5">
            {PLANET_ROWS.map((row) => {
              const cells = matrixByPlanet[row.key];
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-[90px_repeat(12,minmax(0,1fr))] gap-1.5 items-center"
                >
                  <div className="flex items-center gap-1.5 pl-1 text-xs font-semibold text-[#1C1814]">
                    <span className="font-mono text-sm text-[#B83B1D]" aria-hidden="true">
                      {row.symbol}
                    </span>
                    <span>{row.nameHi}</span>
                  </div>

                  {cells.map((cell) => {
                    const isSelected =
                      selectedCellPos.planetKey === cell.planetKey &&
                      selectedCellPos.monthIndex === cell.monthIndex;

                    return (
                      <button
                        key={`${cell.planetKey}-${cell.monthIndex}`}
                        type="button"
                        onClick={() =>
                          setSelectedCellPos({
                            planetKey: cell.planetKey,
                            monthIndex: cell.monthIndex,
                          })
                        }
                        title={`${cell.planetNameHi} · ${cell.monthFullHi}: ${cell.rashiNameHi} (भाव ${cell.houseFromRef})${cell.isSignShift ? ' — राशि परिवर्तन!' : ''}`}
                        className={`relative h-9 rounded text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center transition-colors cursor-pointer ${getCellStyle(
                          cell.favorability,
                          isSelected
                        )}`}
                      >
                        <span>भा.{cell.houseFromRef}</span>
                        {cell.isSignShift && (
                          <span
                            aria-label="राशि परिवर्तन"
                            className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#FFFFFF] ring-1 ring-[#1C1814]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Cell Inspector + Major Upcoming Shifts Strip */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col justify-between gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1C1814]">
              {activeCell.planetSymbol} {activeCell.planetNameHi} · {activeCell.monthFullHi}
            </span>
            <span
              className={`font-semibold ${
                activeCell.favorability === 'uttam'
                  ? 'text-[#1B6B46]'
                  : activeCell.favorability === 'madhyam'
                  ? 'text-[#8A5A12]'
                  : 'text-[#9F2B2B]'
              }`}
            >
              {activeCell.favorability === 'uttam'
                ? 'अति शुभ गोचर अवधि'
                : activeCell.favorability === 'madhyam'
                ? 'संतुलित गोचर अवधि'
                : 'संयम एवं धैर्य अपेक्षित'}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
            {activeCell.monthFullHi} में <strong>{activeCell.planetNameHi}</strong> आपकी {refLabelHi} से{' '}
            <strong className="font-mono tabular-nums">भाव {activeCell.houseFromRef}</strong> ({activeCell.rashiNameHi} राशि) में गोचर करेंगे।
            {activeCell.isSignShift && activeCell.prevRashiNameHi && (
              <span className="text-[#B83B1D] font-medium">
                {' '}
                इस माह {activeCell.prevRashiNameHi} से {activeCell.rashiNameHi} में राशि परिवर्तन हो रहा है।
              </span>
            )}
          </p>
        </div>

        <div className="lg:col-span-5 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <Sparkles className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>प्रमुख आगामी राशि परिवर्तन (शनि, गुरु व मंगल)</span>
          </p>
          {majorShifts.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-xs text-[#645B50]">
              {majorShifts.slice(0, 3).map((shift) => (
                <li
                  key={`${shift.planetKey}-${shift.monthIndex}`}
                  className="flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCellPos({
                        planetKey: shift.planetKey,
                        monthIndex: shift.monthIndex,
                      })
                    }
                    className="text-left text-[#1C1814] hover:text-[#B83B1D] transition-colors cursor-pointer truncate"
                  >
                    <strong>{shift.planetNameHi}</strong> → {shift.rashiNameHi} (भाव{' '}
                    {shift.houseFromRef})
                  </button>
                  <span className="font-mono text-[11px] tabular-nums shrink-0">
                    {shift.monthFullHi}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-[#645B50]">
              आगामी १२ महीनों में शनि व गुरु अपनी वर्तमान राशि में स्थिर संचरण करेंगे।
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
