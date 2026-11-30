import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Columns2,
  Compass,
  Grid3X3,
  Info,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import { RASHI_NAMES_HI } from '../lib/vedicKundali';
import {
  ComputedVargaChart,
  VARGA_CHART_LIST,
  VargaChartId,
  VargaPlanetPlacement,
  computeVargaChart,
} from '../lib/vargaAndChalit';

// Authentic North Indian diamond geometry (400x400 viewBox)
const NORTH_HOUSE_POLYGONS: {
  house: number;
  points: string;
  rashiPos: [number, number];
  planetCenter: [number, number];
}[] = [
  { house: 1, points: '200,0 300,100 200,200 100,100', rashiPos: [200, 178], planetCenter: [200, 96] },
  { house: 2, points: '0,0 200,0 100,100', rashiPos: [100, 82], planetCenter: [100, 38] },
  { house: 3, points: '0,0 100,100 0,200', rashiPos: [78, 105], planetCenter: [36, 102] },
  { house: 4, points: '100,100 200,200 100,300 0,200', rashiPos: [176, 205], planetCenter: [96, 200] },
  { house: 5, points: '0,200 100,300 0,400', rashiPos: [78, 305], planetCenter: [36, 302] },
  { house: 6, points: '0,400 100,300 200,400', rashiPos: [100, 326], planetCenter: [100, 366] },
  { house: 7, points: '200,200 300,300 200,400 100,300', rashiPos: [200, 228], planetCenter: [200, 304] },
  { house: 8, points: '200,400 300,300 400,400', rashiPos: [300, 326], planetCenter: [300, 366] },
  { house: 9, points: '400,200 400,400 300,300', rashiPos: [322, 305], planetCenter: [364, 302] },
  { house: 10, points: '300,100 400,200 300,300 200,200', rashiPos: [224, 205], planetCenter: [304, 200] },
  { house: 11, points: '400,0 400,200 300,100', rashiPos: [322, 105], planetCenter: [364, 102] },
  { house: 12, points: '200,0 400,0 300,100', rashiPos: [300, 82], planetCenter: [300, 38] },
];

// South Indian fixed-sign grid coordinates (4x4 perimeter)
const SOUTH_SIGN_CELLS: { rashiIndex: number; col: number; row: number }[] = [
  { rashiIndex: 11, col: 0, row: 0 }, // Meena
  { rashiIndex: 0, col: 1, row: 0 },  // Mesha
  { rashiIndex: 1, col: 2, row: 0 },  // Vrishabha
  { rashiIndex: 2, col: 3, row: 0 },  // Mithuna
  { rashiIndex: 3, col: 3, row: 1 },  // Karka
  { rashiIndex: 4, col: 3, row: 2 },  // Simha
  { rashiIndex: 5, col: 3, row: 3 },  // Kanya
  { rashiIndex: 6, col: 2, row: 3 },  // Tula
  { rashiIndex: 7, col: 1, row: 3 },  // Vrishchika
  { rashiIndex: 8, col: 0, row: 3 },  // Dhanu
  { rashiIndex: 9, col: 0, row: 2 },  // Makara
  { rashiIndex: 10, col: 0, row: 1 }, // Kumbha
];

function formatVargaPlanetTag(pl: VargaPlanetPlacement): string {
  const retro =
    pl.planet.isRetrograde && pl.planet.key !== 'rahu' && pl.planet.key !== 'ketu'
      ? '(व)'
      : '';
  const dignityMark =
    pl.dignity === 'exalted' ? '↑' : pl.dignity === 'debilitated' ? '↓' : '';
  const shiftMark = pl.shiftedFromD1House !== null ? '*' : '';
  return `${pl.planet.shortHi}${retro}${dignityMark}${shiftMark}`;
}

function splitPlacementRows(placements: VargaPlanetPlacement[], perRow = 2): string[] {
  const tags = placements.map(formatVargaPlanetTag);
  const rows: string[] = [];
  for (let i = 0; i < tags.length; i += perRow) {
    rows.push(tags.slice(i, i + perRow).join(' '));
  }
  return rows;
}

function getDignityTextClass(dignity: VargaPlanetPlacement['dignity']): string {
  if (dignity === 'exalted' || dignity === 'own') {
    return 'text-[#1B6B46] font-semibold';
  }
  if (dignity === 'debilitated' || dignity === 'enemy') {
    return 'text-[#9F2B2B] font-medium';
  }
  return 'text-[#645B50]';
}

interface VargaChartCanvasProps {
  chart: ComputedVargaChart;
  chartStyle: 'north' | 'south';
  selectedHouse: number;
  onSelectHouse: (house: number) => void;
}

const VargaChartCanvas: React.FC<VargaChartCanvasProps> = ({
  chart,
  chartStyle,
  selectedHouse,
  onSelectHouse,
}) => {
  if (chartStyle === 'north') {
    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[360px] mx-auto aspect-square select-none"
        role="img"
        aria-label={`${chart.meta.titleHi} — उत्तर भारतीय चक्र`}
      >
        <rect
          x="1"
          y="1"
          width="398"
          height="398"
          fill="#FAF8F4"
          stroke="#B83B1D"
          strokeWidth="2"
        />

        {NORTH_HOUSE_POLYGONS.map((poly) => {
          const houseCell = chart.houses[poly.house - 1];
          const isSelected = selectedHouse === poly.house;
          const hasShifted = houseCell.planets.some((p) => p.shiftedFromD1House !== null);
          const rows = splitPlacementRows(houseCell.planets, 2);
          const startY =
            poly.planetCenter[1] - ((rows.length - 1) * 14) / 2;

          return (
            <g
              key={poly.house}
              onClick={() => onSelectHouse(poly.house)}
              className="cursor-pointer group"
            >
              <polygon
                points={poly.points}
                fill={
                  isSelected
                    ? '#F2E7D8'
                    : hasShifted
                    ? '#FDF5EC'
                    : '#FAF8F4'
                }
                stroke="#C9BFA9"
                strokeWidth="1.25"
                className="transition-colors group-hover:fill-[#F3EFE7]"
              />
              {/* Rashi number */}
              <text
                x={poly.rashiPos[0]}
                y={poly.rashiPos[1]}
                textAnchor="middle"
                fontSize="11"
                fontFamily="monospace"
                fill={isSelected ? '#B83B1D' : '#8A7E70'}
                fontWeight={isSelected ? '700' : '500'}
              >
                {houseCell.rashiNumber}
              </text>

              {/* Lagna marker in House 1 */}
              {poly.house === 1 && (
                <text
                  x={200}
                  y={36}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#B83B1D"
                  fontWeight="700"
                >
                  लग्न
                </text>
              )}

              {/* Planets */}
              {rows.map((rowText, rowIdx) => (
                <text
                  key={`${poly.house}-${rowIdx}`}
                  x={poly.planetCenter[0]}
                  y={startY + rowIdx * 15}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#1C1814"
                  fontWeight="600"
                >
                  {rowText}
                </text>
              ))}
            </g>
          );
        })}

        {/* Crisp outer frame & main diagonals */}
        <line x1="0" y1="0" x2="400" y2="400" stroke="#B83B1D" strokeWidth="1.4" strokeOpacity="0.65" pointerEvents="none" />
        <line x1="400" y1="0" x2="0" y2="400" stroke="#B83B1D" strokeWidth="1.4" strokeOpacity="0.65" pointerEvents="none" />
        <polygon
          points="200,0 400,200 200,400 0,200"
          fill="none"
          stroke="#B83B1D"
          strokeWidth="1.5"
          strokeOpacity="0.8"
          pointerEvents="none"
        />
      </svg>
    );
  }

  // South Indian Fixed-Sign Grid
  return (
    <div
      className="w-full max-w-[360px] mx-auto aspect-square grid grid-cols-4 grid-rows-4 border-2 border-[#B83B1D] bg-[#FAF8F4] select-none"
      role="grid"
      aria-label={`${chart.meta.titleHi} — दक्षिण भारतीय चक्र`}
    >
      {Array.from({ length: 16 }, (_, cellIdx) => {
        const col = cellIdx % 4;
        const row = Math.floor(cellIdx / 4);

        // Center 2x2 title block
        if ((col === 1 || col === 2) && (row === 1 || row === 2)) {
          if (col === 1 && row === 1) {
            return (
              <div
                key="south-center"
                className="col-span-2 row-span-2 border border-[#D8CFC0] bg-[#FFFFFF] flex flex-col items-center justify-center p-2 text-center"
              >
                <span className="text-[11px] font-semibold text-[#B83B1D]">
                  {chart.meta.shortLabelHi}
                </span>
                <span className="mt-1 font-display text-sm text-[#1C1814]">
                  {chart.lagnaRashiNameHi} लग्न
                </span>
                <span className="mt-0.5 text-[10px] text-[#645B50]">
                  {chart.meta.subtitleEn}
                </span>
              </div>
            );
          }
          return null;
        }

        const mapping = SOUTH_SIGN_CELLS.find((c) => c.col === col && c.row === row);
        if (!mapping) return null;

        const houseCell =
          chart.houses.find((h) => h.rashiIndex === mapping.rashiIndex) ??
          chart.houses[0];
        const isLagna = houseCell.houseNumber === 1;
        const isSelected = houseCell.houseNumber === selectedHouse;

        return (
          <button
            key={mapping.rashiIndex}
            type="button"
            onClick={() => onSelectHouse(houseCell.houseNumber)}
            className={`border border-[#D8CFC0] p-1.5 flex flex-col justify-between text-left transition-colors cursor-pointer ${
              isSelected
                ? 'bg-[#F2E7D8]'
                : isLagna
                ? 'bg-[#FDF5EC]'
                : 'bg-[#FAF8F4] hover:bg-[#F3EFE7]'
            }`}
          >
            <div className="flex items-center justify-between gap-1 w-full">
              <span className="text-[10px] text-[#8A7E70] truncate">
                {RASHI_NAMES_HI[mapping.rashiIndex]}
              </span>
              {isLagna ? (
                <span className="text-[10px] font-bold text-[#B83B1D]">ल</span>
              ) : (
                <span className="text-[10px] font-mono text-[#8A7E70]">
                  {houseCell.houseNumber}
                </span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-[#1C1814] leading-tight break-words">
              {houseCell.planets.length > 0
                ? houseCell.planets.map(formatVargaPlanetTag).join(' ')
                : '—'}
            </div>
          </button>
        );
      })}
    </div>
  );
};

const QUICK_COMPARE_PRESETS: {
  id: string;
  labelHi: string;
  left: VargaChartId;
  right: VargaChartId;
}[] = [
  { id: 'd1-d10', labelHi: 'लग्न (D1) बनाम दशमांश (D10 · करियर)', left: 'D1', right: 'D10' },
  { id: 'd1-d9', labelHi: 'लग्न (D1) बनाम नवांश (D9 · विवाह)', left: 'D1', right: 'D9' },
  { id: 'd1-d7', labelHi: 'लग्न (D1) बनाम सप्तांश (D7 · संतान)', left: 'D1', right: 'D7' },
  { id: 'd1-d2', labelHi: 'लग्न (D1) बनाम होरा (D2 · धन)', left: 'D1', right: 'D2' },
  { id: 'd1-chalit', labelHi: 'लग्न (D1) बनाम भाव चलित', left: 'D1', right: 'chalit' },
];

export const VargaAndChalitSection: React.FC = () => {
  const { kundali } = useUserProfile();
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [leftVarga, setLeftVarga] = useState<VargaChartId>('D1');
  const [rightVarga, setRightVarga] = useState<VargaChartId>('D10');
  const [selectedHouse, setSelectedHouse] = useState<number>(1);

  const allCharts = useMemo(() => {
    const map: Record<VargaChartId, ComputedVargaChart> = {
      D1: computeVargaChart(kundali, 'D1'),
      D2: computeVargaChart(kundali, 'D2'),
      D7: computeVargaChart(kundali, 'D7'),
      D9: computeVargaChart(kundali, 'D9'),
      D10: computeVargaChart(kundali, 'D10'),
      chalit: computeVargaChart(kundali, 'chalit'),
    };
    return map;
  }, [kundali]);

  const leftChart = allCharts[leftVarga];
  const rightChart = allCharts[rightVarga];
  const chalitChart = allCharts.chalit;
  const horaChart = allCharts.D2;
  const vargottamaPlanets = allCharts.D9.vargottamaPlanets;

  const handleSwapCharts = () => {
    setLeftVarga(rightVarga);
    setRightVarga(leftVarga);
  };

  return (
    <section
      id="varga-chalit-charts"
      aria-labelledby="varga-chalit-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8 space-y-6"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-semibold text-[#B83B1D] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>पाराशरी षोडशवर्ग तुलना · D1, D2 होरा, D7 सप्तांश, D9 नवांश, D10 दशमांश एवं भाव चलित</span>
          </p>
          <h2
            id="varga-chalit-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            वर्ग कुंडली एवं भाव चलित तुलनात्मक चक्र
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            किसी भी दो वर्ग कुंडलियों को आमने-सामने रखकर करियर (D10), विवाह व बल (D9), संतान (D7), धन (D2) और भाव संधि परिवर्तन (भाव चलित) का सटीक अध्ययन करें।
          </p>
        </div>

        {/* Chart Style & Swap Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="कुंडली शैली चुनें"
            className="inline-flex items-center p-1 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              onClick={() => setChartStyle('north')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                chartStyle === 'north'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              उत्तर भारतीय
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('south')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                chartStyle === 'south'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              दक्षिण भारतीय
            </button>
          </div>

          <button
            type="button"
            onClick={handleSwapCharts}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>दायाँ ↔ बायाँ बदलें</span>
          </button>
        </div>
      </div>

      {/* 1-Tap Comparison Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#645B50] inline-flex items-center gap-1 mr-1">
          <Columns2 className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
          <span>त्वरित तुलना:</span>
        </span>
        {QUICK_COMPARE_PRESETS.map((preset) => {
          const active = leftVarga === preset.left && rightVarga === preset.right;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setLeftVarga(preset.left);
                setRightVarga(preset.right);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              {preset.labelHi}
            </button>
          );
        })}
      </div>

      {/* SIDE-BY-SIDE TWO-CHART COMPARISON WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {[
          {
            side: 'left' as const,
            labelHi: 'बायाँ चक्र',
            value: leftVarga,
            onChange: setLeftVarga,
            chart: leftChart,
          },
          {
            side: 'right' as const,
            labelHi: 'दायाँ तुलनात्मक चक्र',
            value: rightVarga,
            onChange: setRightVarga,
            chart: rightChart,
          },
        ].map((panel) => {
          const activeHouseCell = panel.chart.houses[selectedHouse - 1];
          return (
            <div
              key={panel.side}
              className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col justify-between gap-4"
            >
              {/* Panel Header + Selector */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8A7E70]">
                    {panel.labelHi}
                  </span>
                  <select
                    aria-label={`${panel.labelHi} वर्ग चुनें`}
                    value={panel.value}
                    onChange={(e) => panel.onChange(e.target.value as VargaChartId)}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none cursor-pointer"
                  >
                    {VARGA_CHART_LIST.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.titleHi}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
                  <h3 className="font-display text-lg text-[#1C1814]">
                    {panel.chart.meta.titleHi}
                  </h3>
                  <span className="text-xs font-medium text-[#B83B1D]">
                    {panel.chart.lagnaRashiNameHi} लग्न
                  </span>
                </div>
              </div>

              {/* SVG / South Grid Canvas */}
              <VargaChartCanvas
                chart={panel.chart}
                chartStyle={chartStyle}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
              />

              {/* Selected House Synchronized Inspector */}
              <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1C1814]">
                    चयनित भाव {activeHouseCell.houseNumber} · {activeHouseCell.rashiNameHi} राशि
                  </span>
                  <span className="text-[#645B50]">
                    {activeHouseCell.planets.length} ग्रह
                  </span>
                </div>
                {activeHouseCell.planets.length > 0 ? (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {activeHouseCell.planets.map((pl) => (
                      <span key={pl.planet.key} className="text-[#1C1814]">
                        <strong>{pl.planet.nameHi}</strong>{' '}
                        <span className={getDignityTextClass(pl.dignity)}>
                          ({pl.dignityLabelHi.split(' ')[0]})
                        </span>
                        {pl.shiftedFromD1House !== null && (
                          <span className="text-[#B83B1D] font-medium">
                            {' '}
                            [भाव {pl.shiftedFromD1House}→{pl.house}]
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#645B50]">
                    इस भाव में कोई ग्रह स्थित नहीं है; भाव स्वामी की स्थिति से फल विचारणीय है।
                  </p>
                )}
              </div>

              {/* Domain Insight Note */}
              <div className="text-xs leading-relaxed text-[#645B50] border-t border-[#E4DDD1] pt-3">
                <p className="font-semibold text-[#1C1814]">
                  {panel.chart.insightHeadlineHi}
                </p>
                <p className="mt-1">{panel.chart.insightBodyHi}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* SPECIAL HIGHLIGHTS STRIP: BHAVA CHALIT SHIFTS · VARGOTTAMA · D2 HORA WEALTH BALANCE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Bhava Chalit Shifted Planets */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>भाव चलित ग्रह परिवर्तन</span>
          </div>
          {chalitChart.shiftedPlanets.length > 0 ? (
            <ul className="space-y-1.5 text-xs text-[#1C1814]">
              {chalitChart.shiftedPlanets.map((sh) => (
                <li
                  key={sh.planet.key}
                  className="flex items-center justify-between gap-2 pb-1 border-b border-[#E4DDD1] last:border-0 last:pb-0"
                >
                  <span className="font-semibold">{sh.planet.nameHi}</span>
                  <span className="font-mono tabular-nums text-[#B83B1D]">
                    भाव {sh.fromHouse} → भाव {sh.toHouse}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#645B50] leading-relaxed">
              सभी ९ ग्रह लग्न और भाव चलित में समान भाव में स्थिर हैं — फल प्रत्यक्ष रूप से घटित होंगे।
            </p>
          )}
        </div>

        {/* 2. Vargottama Planets (D1 == D9) */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B6B46]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>वर्गोत्तम ग्रह (D1 = D9 समान राशि)</span>
          </div>
          {vargottamaPlanets.length > 0 ? (
            <div className="space-y-1.5 text-xs">
              <p className="font-semibold text-[#1C1814]">
                {vargottamaPlanets.map((p) => `${p.nameHi} (${p.rashiNameHi})`).join(', ')}
              </p>
              <p className="text-[#645B50] leading-relaxed">
                वर्गोत्तम ग्रह उच्च तुल्य शुभ व स्थिर फल प्रदान करते हैं।
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#645B50] leading-relaxed">
              कोई ग्रह वर्गोत्तम नहीं है; नवांश में उच्च/स्वराशि ग्रहों से विशिष्ट बल प्राप्त होता है।
            </p>
          )}
        </div>

        {/* 3. D2 Hora Wealth Distribution */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8A5A12]">
            <Grid3X3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>D2 होरा धन संतुलन (सूर्य बनाम चन्द्र)</span>
          </div>
          {horaChart.horaBalance && (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                  <p className="text-[11px] text-[#645B50]">सूर्य होरा (सिंह)</p>
                  <p className="mt-0.5 font-semibold text-[#1C1814]">
                    {horaChart.horaBalance.sunHoraPlanets.length > 0
                      ? horaChart.horaBalance.sunHoraPlanets.map((p) => p.shortHi).join(' ')
                      : '—'}
                  </p>
                </div>
                <div className="p-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                  <p className="text-[11px] text-[#645B50]">चन्द्र होरा (कर्क)</p>
                  <p className="mt-0.5 font-semibold text-[#1C1814]">
                    {horaChart.horaBalance.moonHoraPlanets.length > 0
                      ? horaChart.horaBalance.moonHoraPlanets.map((p) => p.shortHi).join(' ')
                      : '—'}
                  </p>
                </div>
              </div>
              <p className="text-[#645B50] leading-relaxed">
                सूर्य होरा स्व-परिश्रम से व चन्द्र होरा परिवार-सहयोग से धन दर्शाती है।
              </p>
            </div>
          )}
        </div>
      </div>

      {/* MASTER MULTI-VARGA PLANET MATRIX TABLE */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg text-[#1C1814]">
            संपूर्ण षड्वर्ग एवं चलित ग्रह सारणी
          </h3>
          <span className="text-xs text-[#645B50] inline-flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>↑ उच्च · ↓ नीच · (व) वक्री · * चलित में भाव परिवर्तन</span>
          </span>
        </div>

        <div className="overflow-x-auto border border-[#E4DDD1] rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F4] border-b border-[#E4DDD1] text-[#645B50]">
                <th className="py-2.5 px-3 font-semibold">ग्रह (अंश)</th>
                <th className="py-2.5 px-3 font-semibold">D1 लग्न</th>
                <th className="py-2.5 px-3 font-semibold">भाव चलित</th>
                <th className="py-2.5 px-3 font-semibold">D2 होरा</th>
                <th className="py-2.5 px-3 font-semibold">D7 सप्तांश</th>
                <th className="py-2.5 px-3 font-semibold">D9 नवांश</th>
                <th className="py-2.5 px-3 font-semibold">D10 दशमांश</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD1] bg-[#FFFFFF]">
              {kundali.planets.map((planet, idx) => {
                const d1 = allCharts.D1.placements[idx];
                const ch = allCharts.chalit.placements[idx];
                const d2 = allCharts.D2.placements[idx];
                const d7 = allCharts.D7.placements[idx];
                const d9 = allCharts.D9.placements[idx];
                const d10 = allCharts.D10.placements[idx];

                return (
                  <tr
                    key={planet.key}
                    className="hover:bg-[#FAF8F4] transition-colors"
                  >
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-semibold text-[#1C1814]">
                        {planet.nameHi}
                      </span>{' '}
                      <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
                        {planet.degreeFormatted}
                      </span>
                      {d9.isVargottama && (
                        <span className="ml-1.5 text-[10px] font-semibold text-[#1B6B46]">
                          (वर्गोत्तम)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="text-[#1C1814]">{d1.rashiNameHi}</span>{' '}
                      <span className="font-mono text-[#645B50]">(भा.{d1.house})</span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums">
                      {ch.shiftedFromD1House !== null ? (
                        <span className="font-semibold text-[#B83B1D]">
                          भाव {ch.shiftedFromD1House} → {ch.house}
                        </span>
                      ) : (
                        <span className="text-[#645B50]">भाव {ch.house} (स्थिर)</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[#1C1814]">
                      {d2.rashiIndex === 4 ? 'सिंह (सूर्य)' : 'कर्क (चन्द्र)'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={getDignityTextClass(d7.dignity)}>
                        {d7.rashiNameHi}
                      </span>{' '}
                      <span className="font-mono text-[#645B50]">(भा.{d7.house})</span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={getDignityTextClass(d9.dignity)}>
                        {d9.rashiNameHi}
                      </span>{' '}
                      <span className="font-mono text-[#645B50]">(भा.{d9.house})</span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={getDignityTextClass(d10.dignity)}>
                        {d10.rashiNameHi}
                      </span>{' '}
                      <span className="font-mono text-[#645B50]">(भा.{d10.house})</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
