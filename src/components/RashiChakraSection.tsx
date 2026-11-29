import React, { useCallback, useMemo, useState } from 'react';
import { ArrowRight, Compass, Grid2X2 } from 'lucide-react';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
  calculatePlanetaryAspects,
} from '../lib/vedicKundali';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface RashiChakraSectionProps {
  kundali: KundaliData;
}

interface SouthCellSpec {
  rashiIndex: number; // 0=Mesha..11=Meena
  gridCol: number; // 1..4 (CSS Grid 1-indexed)
  gridRow: number; // 1..4
}

// Classical South Indian fixed-sign clockwise square layout
const SOUTH_INDIAN_CELLS: SouthCellSpec[] = [
  { rashiIndex: 11, gridCol: 1, gridRow: 1 }, // मीन (12)
  { rashiIndex: 0, gridCol: 2, gridRow: 1 },  // मेष (1)
  { rashiIndex: 1, gridCol: 3, gridRow: 1 },  // वृषभ (2)
  { rashiIndex: 2, gridCol: 4, gridRow: 1 },  // मिथुन (3)
  { rashiIndex: 3, gridCol: 4, gridRow: 2 },  // कर्क (4)
  { rashiIndex: 4, gridCol: 4, gridRow: 3 },  // सिंह (5)
  { rashiIndex: 5, gridCol: 4, gridRow: 4 },  // कन्या (6)
  { rashiIndex: 6, gridCol: 3, gridRow: 4 },  // तुला (7)
  { rashiIndex: 7, gridCol: 2, gridRow: 4 },  // वृश्चिक (8)
  { rashiIndex: 8, gridCol: 1, gridRow: 4 },  // धनु (9)
  { rashiIndex: 9, gridCol: 1, gridRow: 3 },  // मकर (10)
  { rashiIndex: 10, gridCol: 1, gridRow: 2 }, // कुम्भ (11)
];

const RASHI_EXTRA_META: {
  lordKey: PlanetKey;
  lordHi: string;
  tattvaHi: string;
  svabhavHi: string;
}[] = [
  { lordKey: 'mars', lordHi: 'मंगल', tattvaHi: 'अग्नि तत्व', svabhavHi: 'चर राशि' },
  { lordKey: 'venus', lordHi: 'शुक्र', tattvaHi: 'पृथ्वी तत्व', svabhavHi: 'स्थिर राशि' },
  { lordKey: 'mercury', lordHi: 'बुध', tattvaHi: 'वायु तत्व', svabhavHi: 'द्विस्वभाव राशि' },
  { lordKey: 'moon', lordHi: 'चन्द्र', tattvaHi: 'जल तत्व', svabhavHi: 'चर राशि' },
  { lordKey: 'sun', lordHi: 'सूर्य', tattvaHi: 'अग्नि तत्व', svabhavHi: 'स्थिर राशि' },
  { lordKey: 'mercury', lordHi: 'बुध', tattvaHi: 'पृथ्वी तत्व', svabhavHi: 'द्विस्वभाव राशि' },
  { lordKey: 'venus', lordHi: 'शुक्र', tattvaHi: 'वायु तत्व', svabhavHi: 'चर राशि' },
  { lordKey: 'mars', lordHi: 'मंगल', tattvaHi: 'जल तत्व', svabhavHi: 'स्थिर राशि' },
  { lordKey: 'jupiter', lordHi: 'बृहस्पति', tattvaHi: 'अग्नि तत्व', svabhavHi: 'द्विस्वभाव राशि' },
  { lordKey: 'saturn', lordHi: 'शनि', tattvaHi: 'पृथ्वी तत्व', svabhavHi: 'चर राशि' },
  { lordKey: 'saturn', lordHi: 'शनि', tattvaHi: 'वायु तत्व', svabhavHi: 'स्थिर राशि' },
  { lordKey: 'jupiter', lordHi: 'बृहस्पति', tattvaHi: 'जल तत्व', svabhavHi: 'द्विस्वभाव राशि' },
];

function getDignityTextClass(dignity: KundaliPlanetPosition['dignity']): string {
  if (dignity === 'exalted' || dignity === 'own') return 'text-[#1B6B46] font-medium';
  if (dignity === 'debilitated' || dignity === 'enemy') return 'text-[#9F2B2B]';
  return 'text-[#645B50]';
}

interface HoveredRashiTooltipState {
  houseNumber: number;
  rashiIndex: number;
  focusedPlanetKey: PlanetKey | null;
  x: number;
  y: number;
}

const TOOLTIP_WIDTH = 312;
const TOOLTIP_EST_HEIGHT = 270;

function clampTooltipPosition(clientX: number, clientY: number): { x: number; y: number } {
  if (typeof window === 'undefined') {
    return { x: clientX + 14, y: clientY + 14 };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 12;

  let x = clientX + 16;
  if (x + TOOLTIP_WIDTH + pad > vw) {
    x = Math.max(pad, clientX - TOOLTIP_WIDTH - 16);
  }

  let y = clientY + 14;
  if (y + TOOLTIP_EST_HEIGHT + pad > vh) {
    y = Math.max(pad, clientY - TOOLTIP_EST_HEIGHT - 12);
  }

  return { x, y };
}

export const RashiChakraSection: React.FC<RashiChakraSectionProps> = ({ kundali }) => {
  const [division, setDivision] = useState<'D1' | 'D9'>('D1');
  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(1);
  const [hoveredTooltip, setHoveredTooltip] = useState<HoveredRashiTooltipState | null>(null);

  const aspectAnalysis = useMemo(() => calculatePlanetaryAspects(kundali), [kundali]);

  const handleCellPointerEnter = useCallback(
    (
      e: React.MouseEvent<HTMLElement>,
      houseNumber: number,
      rashiIndex: number,
      focusedPlanetKey: PlanetKey | null = null
    ) => {
      const pos = clampTooltipPosition(e.clientX, e.clientY);
      setHoveredTooltip({
        houseNumber,
        rashiIndex,
        focusedPlanetKey,
        x: pos.x,
        y: pos.y,
      });
    },
    []
  );

  const handleCellPointerMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const pos = clampTooltipPosition(e.clientX, e.clientY);
      setHoveredTooltip((prev) =>
        prev ? { ...prev, x: pos.x, y: pos.y } : prev
      );
    },
    []
  );

  const handleCellFocus = useCallback(
    (
      e: React.FocusEvent<HTMLElement>,
      houseNumber: number,
      rashiIndex: number
    ) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const pos = clampTooltipPosition(rect.right, rect.top + rect.height / 2);
      setHoveredTooltip({
        houseNumber,
        rashiIndex,
        focusedPlanetKey: null,
        x: pos.x,
        y: pos.y,
      });
    },
    []
  );

  const handleCellPointerLeave = useCallback(() => {
    setHoveredTooltip(null);
  }, []);

  // Unified 12-house array for active division (D1 Rashi or D9 Navamsha)
  const activeHouses = useMemo(() => {
    if (division === 'D1') {
      return kundali.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        rashiNameHi: h.rashiNameHi,
        titleHi: h.titleHi,
        domainHi: h.domainHi,
        beginnerDescHi: h.beginnerDescHi,
        houseSummaryHi: h.houseSummaryHi,
        planets: h.planets,
      }));
    }
    return kundali.navamshaHouses.map((nh, idx) => {
      const baseMeta = kundali.houses[idx];
      return {
        houseNumber: nh.houseNumber,
        rashiIndex: nh.rashiIndex,
        rashiNameHi: nh.rashiNameHi,
        titleHi: baseMeta.titleHi,
        domainHi: baseMeta.domainHi,
        beginnerDescHi: baseMeta.beginnerDescHi,
        houseSummaryHi:
          nh.planets.length > 0
            ? `नवांश चक्र के ${nh.houseNumber}वें भाव (${nh.rashiNameHi}) में ${nh.planets
                .map((p) => p.nameHi)
                .join(', ')} स्थित हैं, जो ग्रहों के आंतरिक बल और दीर्घकालिक फल को दर्शाते हैं।`
            : `नवांश के ${nh.houseNumber}वें भाव (${nh.rashiNameHi}) में कोई ग्रह नहीं है; इसका फल नवांश भावेश की स्थिति से देखा जाता है।`,
        planets: nh.planets,
      };
    });
  }, [kundali, division]);

  const selectedHouse = activeHouses[selectedHouseNum - 1] ?? activeHouses[0];
  const selectedRashiMeta = RASHI_EXTRA_META[selectedHouse.rashiIndex];

  // Find where the Lord of the selected house is placed in this division
  const houseLordPlacement = useMemo(() => {
    const lordPlanet = kundali.planets.find((p) => p.key === selectedRashiMeta.lordKey);
    if (!lordPlanet) return null;
    const lordHouseNum = division === 'D1' ? lordPlanet.house : lordPlanet.navamshaHouse;
    const lordRashiHi =
      division === 'D1' ? lordPlanet.rashiNameHi : lordPlanet.navamshaRashiNameHi;
    return {
      planet: lordPlanet,
      houseNumber: lordHouseNum,
      rashiNameHi: lordRashiHi,
    };
  }, [kundali.planets, selectedRashiMeta.lordKey, division]);

  // Houses aspected by planets sitting inside the selected house (D1 Parashari Drishti)
  const aspectedHousesFromSelected = useMemo(() => {
    if (division !== 'D1') return new Set<number>();
    const set = new Set<number>();
    for (const p of selectedHouse.planets) {
      const prof = aspectAnalysis.profiles[p.key];
      if (prof) {
        prof.aspectedHouseNumbers.forEach((h) => set.add(h));
      }
    }
    return set;
  }, [division, selectedHouse.planets, aspectAnalysis]);

  // Derived data for the currently hovered/focused Rashi square tooltip
  const hoveredTooltipDetails = useMemo(() => {
    if (!hoveredTooltip) return null;
    const houseObj = activeHouses[hoveredTooltip.houseNumber - 1];
    if (!houseObj) return null;
    const rashiMeta = RASHI_EXTRA_META[houseObj.rashiIndex];
    const lordPlanet = kundali.planets.find((p) => p.key === rashiMeta.lordKey) ?? null;
    const lordHouseNum = lordPlanet
      ? division === 'D1'
        ? lordPlanet.house
        : lordPlanet.navamshaHouse
      : null;
    const lordRashiHi = lordPlanet
      ? division === 'D1'
        ? lordPlanet.rashiNameHi
        : lordPlanet.navamshaRashiNameHi
      : null;

    return {
      houseObj,
      rashiMeta,
      lordPlanet,
      lordHouseNum,
      lordRashiHi,
      focusedPlanetKey: hoveredTooltip.focusedPlanetKey,
      x: hoveredTooltip.x,
      y: hoveredTooltip.y,
    };
  }, [hoveredTooltip, activeHouses, kundali.planets, division]);

  return (
    <section
      id="rashi-chakra"
      aria-labelledby="rashi-chakra-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            02. पारंपरिक दक्षिण भारतीय वर्गाकार चक्र · स्थिर राशि पद्धति
          </p>
          <h2
            id="rashi-chakra-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            राशि चक्र (दक्षिण भारतीय वर्गाकार कुंडली)
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            पारंपरिक वर्गाकार राशि चक्र में सभी बारह राशियाँ अपने निश्चित स्थान पर दक्षिणावर्त (घड़ी की दिशा में) स्थित रहती हैं। किसी भी राशि वर्ग या ग्रह पर कर्सर ले जाकर ग्रह-स्थिति, अंश (डिग्री) व भाव विवरण तुरंत देखें, अथवा क्लिक कर स्थायी विस्तार पढ़ें।
          </p>
        </div>

        {/* D1 / D9 Division Toggle */}
        <div
          role="tablist"
          aria-label="राशि चक्र प्रकार"
          className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] rounded-md self-start md:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={division === 'D1'}
            onClick={() => setDivision('D1')}
            className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              division === 'D1'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            राशि चक्र (D1)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={division === 'D9'}
            onClick={() => setDivision('D9')}
            className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              division === 'D9'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            नवांश चक्र (D9)
          </button>
        </div>
      </div>

      {/* Main 2-Column Split: Traditional 4x4 Square Grid + Clickable House Inspector */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: Authentic 4x4 South Indian Square Rashi Chakra */}
        <div className="lg:col-span-7">
          <div className="bg-[#FAF8F4] border-2 border-[#B8A992] rounded-md overflow-hidden">
            <div className="grid grid-cols-4 grid-rows-4 aspect-square w-full">
              {/* 12 Fixed-Sign Perimeter Square Cells */}
              {SOUTH_INDIAN_CELLS.map((cell) => {
                const houseObj = activeHouses.find((h) => h.rashiIndex === cell.rashiIndex)!;
                const isSelected = selectedHouseNum === houseObj.houseNumber;
                const isHovered = hoveredTooltip?.houseNumber === houseObj.houseNumber;
                const isLagna = houseObj.houseNumber === 1;
                const isAspected = !isSelected && aspectedHousesFromSelected.has(houseObj.houseNumber);

                return (
                  <button
                    key={cell.rashiIndex}
                    type="button"
                    onClick={() => setSelectedHouseNum(houseObj.houseNumber)}
                    onMouseEnter={(e) =>
                      handleCellPointerEnter(e, houseObj.houseNumber, cell.rashiIndex, null)
                    }
                    onMouseMove={handleCellPointerMove}
                    onMouseLeave={handleCellPointerLeave}
                    onFocus={(e) =>
                      handleCellFocus(e, houseObj.houseNumber, cell.rashiIndex)
                    }
                    onBlur={handleCellPointerLeave}
                    style={{
                      gridColumn: cell.gridCol,
                      gridRow: cell.gridRow,
                    }}
                    aria-pressed={isSelected}
                    aria-label={`${RASHI_NAMES_HI[cell.rashiIndex]} राशि — भाव ${houseObj.houseNumber} (${houseObj.planets.length} ग्रह)`}
                    className={`relative p-2 sm:p-2.5 border border-[#D4C9B6] flex flex-col justify-between text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#B83B1D] ${
                      isSelected
                        ? 'bg-[#F3E5DC] ring-2 ring-inset ring-[#B83B1D] z-10'
                        : isHovered
                        ? 'bg-[#F3EFE7] ring-1 ring-inset ring-[#B83B1D]/65 z-10'
                        : isAspected
                        ? 'bg-[#EEF5F0] hover:bg-[#E4EFE8]'
                        : 'bg-[#FAF8F4] hover:bg-[#F3EFE7]'
                    }`}
                  >
                    {/* Authentic South Indian Lagna Double Diagonal Corner Slash */}
                    {isLagna && (
                      <svg
                        viewBox="0 0 28 28"
                        aria-hidden="true"
                        className="absolute top-0 left-0 w-6 h-6 sm:w-7 sm:h-7 pointer-events-none"
                      >
                        <line x1="0" y1="16" x2="16" y2="0" stroke="#B83B1D" strokeWidth="1.6" />
                        <line x1="0" y1="24" x2="24" y2="0" stroke="#B83B1D" strokeWidth="1.2" />
                      </svg>
                    )}

                    {/* Top Row: Rashi Name + Clickable House Indicator Number */}
                    <div className="flex items-start justify-between gap-1 w-full">
                      <span
                        className={`text-[10px] sm:text-xs font-semibold leading-tight ${
                          isLagna ? 'text-[#B83B1D] pl-2.5 sm:pl-3' : 'text-[#645B50]'
                        }`}
                      >
                        {RASHI_NAMES_HI[cell.rashiIndex]}
                      </span>
                      <span
                        className={`font-mono text-[10px] sm:text-[11px] font-semibold tabular-nums leading-none px-1 py-0.5 rounded-[3px] ${
                          isSelected
                            ? 'bg-[#B83B1D] text-[#FAF8F4]'
                            : isLagna
                            ? 'text-[#B83B1D]'
                            : 'text-[#7A6F62]'
                        }`}
                      >
                        भा.{houseObj.houseNumber}
                      </span>
                    </div>

                    {/* Center / Main: Planetary Placements inside this Square */}
                    <div className="my-auto py-0.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                      {houseObj.planets.length === 0 ? (
                        <span className="text-[10px] text-[#B8A992] select-none">—</span>
                      ) : (
                        houseObj.planets.map((p) => {
                          const isPlanetFocused =
                            isHovered && hoveredTooltip?.focusedPlanetKey === p.key;
                          return (
                            <span
                              key={p.key}
                              onMouseEnter={(e) => {
                                e.stopPropagation();
                                handleCellPointerEnter(
                                  e,
                                  houseObj.houseNumber,
                                  cell.rashiIndex,
                                  p.key
                                );
                              }}
                              className={`text-[11px] sm:text-xs font-semibold whitespace-nowrap px-0.5 rounded transition-colors ${
                                isPlanetFocused
                                  ? 'text-[#B83B1D] underline decoration-[#B83B1D]/60 underline-offset-2'
                                  : 'text-[#1C1814]'
                              }`}
                            >
                              {p.shortHi}
                              {p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? (
                                <span className="text-[9px] text-[#B83B1D]">(व)</span>
                              ) : null}
                              {p.dignity === 'exalted' ? (
                                <span className="text-[9px] text-[#1B6B46]">↑</span>
                              ) : p.dignity === 'debilitated' ? (
                                <span className="text-[9px] text-[#9F2B2B]">↓</span>
                              ) : null}
                            </span>
                          );
                        })
                      )}
                    </div>

                    {/* Bottom Micro-Meta: Lagna / Drishti indicator */}
                    <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-[#7A6F62] w-full">
                      <span>{isLagna ? 'लग्न' : isAspected ? 'दृष्टि प्राप्त' : ''}</span>
                      <span className="font-mono tabular-nums">{cell.rashiIndex + 1}</span>
                    </div>
                  </button>
                );
              })}

              {/* Center 2x2 Sanctum / Birth Identity Panel */}
              <div
                style={{ gridColumn: '2 / span 2', gridRow: '2 / span 2' }}
                className="bg-[#F3EFE7] border border-[#D4C9B6] p-3 sm:p-5 flex flex-col items-center justify-center text-center"
              >
                <Grid2X2 className="w-5 h-5 text-[#B83B1D] hidden sm:block mb-1.5" aria-hidden="true" />
                <p className="text-[11px] sm:text-xs font-semibold text-[#B83B1D]">
                  {division === 'D1' ? 'राशि चक्र (D1)' : 'नवांश चक्र (D9)'}
                </p>
                <p className="mt-1 font-display text-base sm:text-xl text-[#1C1814] leading-tight">
                  {kundali.name || 'जन्म कुंडली'}
                </p>
                <div className="mt-2 pt-2 border-t border-[#DFD7C8] w-full max-w-[200px] space-y-0.5 text-[10px] sm:text-xs text-[#645B50]">
                  <p>
                    लग्न:{' '}
                    <strong className="text-[#1C1814] font-medium">
                      {division === 'D1'
                        ? kundali.lagnaRashiNameHi
                        : kundali.navamshaLagnaRashiNameHi}
                    </strong>
                  </p>
                  <p>
                    चन्द्र राशि:{' '}
                    <strong className="text-[#1C1814] font-medium">
                      {kundali.avakahada.janmaRashiHi}
                    </strong>
                  </p>
                  <p className="hidden sm:block font-mono tabular-nums text-[11px]">
                    {kundali.birthDateStr} · {kundali.birthTimeStr}
                  </p>
                  <p className="hidden sm:block text-[11px]">{kundali.city.nameHi}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Clickable 12-House Indicator Strip directly below Square Chart */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-xs font-medium text-[#645B50]">
                भाव संकेतक चुनें (भाव 1 से 12 — कोष्ठक में ग्रह संख्या):
              </p>
              <div className="flex items-center gap-3 text-[11px] text-[#645B50]">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block w-2.5 h-2.5 bg-[#F3E5DC] border border-[#B83B1D] rounded-[2px]" />
                  <span>चयनित भाव</span>
                </span>
                {division === 'D1' && (
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-2.5 h-2.5 bg-[#EEF5F0] border border-[#1B6B46] rounded-[2px]" />
                    <span>दृष्टि प्राप्त भाव</span>
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {activeHouses.map((h) => {
                const isSel = selectedHouseNum === h.houseNumber;
                const count = h.planets.length;
                return (
                  <button
                    key={h.houseNumber}
                    type="button"
                    onClick={() => setSelectedHouseNum(h.houseNumber)}
                    className={`px-2 py-2 min-h-[38px] text-xs rounded border transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                      isSel
                        ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D] font-semibold'
                        : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                    }`}
                  >
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      भाव {h.houseNumber}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isSel
                          ? 'text-[#FAF8F4]/90'
                          : count > 0
                          ? 'text-[#B83B1D] font-semibold'
                          : 'text-[#9C9082]'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Selected House & Planetary Placements Detail Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-5">
            {/* House & Sign Metadata Kicker */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
              <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                भाव {selectedHouse.houseNumber} / 12
              </span>
              <span>
                {selectedHouse.rashiNameHi} राशि · {selectedRashiMeta.tattvaHi} · {selectedRashiMeta.svabhavHi}
              </span>
            </div>

            <h3 className="mt-2 font-display text-xl text-[#1C1814]">
              {selectedHouse.titleHi}
            </h3>
            <p className="mt-1 text-xs font-medium text-[#B83B1D]">
              जीवन क्षेत्र: {selectedHouse.domainHi}
            </p>
            <p className="mt-2.5 text-sm text-[#645B50] leading-relaxed">
              {selectedHouse.beginnerDescHi}
            </p>

            {/* Planetary Placements Inside Selected House */}
            <div className="mt-5 pt-4 border-t border-[#E4DDD1]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h4 className="text-xs font-semibold text-[#1C1814]">
                  इस भाव में स्थित ग्रह ({selectedHouse.planets.length})
                </h4>
                <span className="text-xs text-[#645B50]">
                  राशि स्वामी: <strong className="text-[#1C1814] font-medium">{selectedRashiMeta.lordHi}</strong>
                </span>
              </div>

              {selectedHouse.planets.length > 0 ? (
                <div className="space-y-2.5">
                  {selectedHouse.planets.map((p) => {
                    const prof = aspectAnalysis.profiles[p.key];
                    return (
                      <div
                        key={p.key}
                        className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#1C1814]">
                            <span className="text-[#B83B1D] mr-1.5" aria-hidden="true">
                              {p.symbol}
                            </span>
                            {p.nameHi}
                            {p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' && (
                              <span className="ml-1.5 text-xs text-[#B83B1D]">(वक्री)</span>
                            )}
                            {p.isCombust && (
                              <span className="ml-1.5 text-xs text-[#9F2B2B]">(अस्त)</span>
                            )}
                          </span>
                          <span className={`text-xs ${getDignityTextClass(p.dignity)}`}>
                            {p.dignityLabelHi}
                          </span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#645B50]">
                          <span className="font-mono tabular-nums text-[#1C1814]">
                            अंश {p.degreeFormatted}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {p.nakshatraNameHi} नक्षत्र (चरण {p.nakshatraPada})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>नवांश: {p.navamshaRashiNameHi}</span>
                        </div>

                        {division === 'D1' && prof && (
                          <p className="mt-1.5 text-[11px] text-[#645B50]">
                            दृष्टि प्राप्त भाव:{' '}
                            <span className="font-mono tabular-nums text-[#1B6B46] font-medium">
                              {prof.aspectedHouseNumbers.map((h) => `भाव ${h}`).join(', ')}
                            </span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-xs text-[#645B50] space-y-2.5">
                  <p className="text-[#1C1814] leading-relaxed">
                    {selectedHouse.houseSummaryHi}
                  </p>
                  {houseLordPlacement && (
                    <div className="pt-2.5 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        भावेश <strong className="text-[#1C1814]">{houseLordPlacement.planet.nameHi}</strong> अभी{' '}
                        <strong className="text-[#B83B1D]">
                          भाव {houseLordPlacement.houseNumber} ({houseLordPlacement.rashiNameHi})
                        </strong>{' '}
                        में स्थित हैं।
                      </span>
                      {houseLordPlacement.houseNumber !== selectedHouse.houseNumber && (
                        <button
                          type="button"
                          onClick={() => setSelectedHouseNum(houseLordPlacement.houseNumber)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer whitespace-nowrap"
                        >
                          <span>भावेश का भाव देखें</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quick Educational Tip on Reading South Indian Square Format */}
          <div className="p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg flex items-start gap-3 text-xs text-[#645B50]">
            <Compass className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-[#1C1814] font-medium">दक्षिण भारतीय चक्र पढ़ने का सरल नियम:</strong>{' '}
              ऊपरी पंक्ति का दूसरा वर्ग सदैव <strong>मेष राशि</strong> होता है और राशियाँ घड़ी की दिशा में आगे बढ़ती हैं। जिस वर्ग के कोने में दो लाल तिरछी रेखाएँ हैं, वहीं आपका <strong>लग्न (भाव 1)</strong> है।
            </p>
          </div>
        </div>
      </div>
      {/* Viewport-Safe Floating Interactive Hover Tooltip (Hindi Planetary Positions, Degrees & House Details) */}
      {hoveredTooltipDetails && (
        <div
          role="tooltip"
          style={{
            left: hoveredTooltipDetails.x,
            top: hoveredTooltipDetails.y,
            width: TOOLTIP_WIDTH,
          }}
          className="fixed z-50 pointer-events-none bg-[#FFFFFF] border border-[#C8BCA8] rounded-md shadow-lg p-3.5 text-left space-y-2.5"
        >
          {/* Tooltip Header: House Number, Title & Rashi Metadata */}
          <div className="pb-2 border-b border-[#E4DDD1]">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                भाव {hoveredTooltipDetails.houseObj.houseNumber} ·{' '}
                {division === 'D1' ? 'राशि चक्र (D1)' : 'नवांश (D9)'}
              </span>
              <span className="text-[#645B50] font-mono tabular-nums">
                राशि {hoveredTooltipDetails.houseObj.rashiIndex + 1}
              </span>
            </div>
            <p className="mt-0.5 font-display text-base text-[#1C1814] leading-snug">
              {hoveredTooltipDetails.houseObj.titleHi} —{' '}
              {hoveredTooltipDetails.houseObj.rashiNameHi} राशि
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50]">
              {hoveredTooltipDetails.rashiMeta.tattvaHi} ·{' '}
              {hoveredTooltipDetails.rashiMeta.svabhavHi} · स्वामी:{' '}
              <strong className="text-[#1C1814] font-medium">
                {hoveredTooltipDetails.rashiMeta.lordHi}
              </strong>
              {division === 'D1' &&
                hoveredTooltipDetails.houseObj.houseNumber === 1 && (
                  <>
                    {' '}· लग्न अंश:{' '}
                    <span className="font-mono tabular-nums text-[#B83B1D] font-semibold">
                      {kundali.avakahada.lagnaDegreeFormatted}
                    </span>
                  </>
                )}
            </p>
          </div>

          {/* House-Specific Life Domain & Significance */}
          <div className="space-y-1 text-[11px] leading-relaxed">
            <p className="font-medium text-[#1B6B46]">
              जीवन क्षेत्र: {hoveredTooltipDetails.houseObj.domainHi}
            </p>
            <p className="text-[#645B50] line-clamp-2">
              {hoveredTooltipDetails.houseObj.beginnerDescHi}
            </p>
          </div>

          {/* Planetary Positions & Degree Counts */}
          <div className="pt-2 border-t border-[#E4DDD1] space-y-1.5">
            <p className="text-[11px] font-semibold text-[#1C1814]">
              स्थित ग्रह एवं अंश ({hoveredTooltipDetails.houseObj.planets.length})
            </p>

            {hoveredTooltipDetails.houseObj.planets.length > 0 ? (
              <div className="space-y-1.5">
                {hoveredTooltipDetails.houseObj.planets.map((p) => {
                  const isFocused = hoveredTooltipDetails.focusedPlanetKey === p.key;
                  const prof = division === 'D1' ? aspectAnalysis.profiles[p.key] : null;
                  return (
                    <div
                      key={p.key}
                      className={`px-2 py-1.5 rounded border text-[11px] ${
                        isFocused
                          ? 'bg-[#F3E5DC] border-[#B83B1D]/50'
                          : 'bg-[#FAF8F4] border-[#E4DDD1]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1C1814]">
                          <span className="text-[#B83B1D] mr-1" aria-hidden="true">
                            {p.symbol}
                          </span>
                          {p.nameHi}
                          {p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' && (
                            <span className="ml-1 text-[10px] text-[#B83B1D]">(वक्री)</span>
                          )}
                          {p.isCombust && (
                            <span className="ml-1 text-[10px] text-[#9F2B2B]">(अस्त)</span>
                          )}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#1C1814]">
                          {p.degreeFormatted}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#645B50]">
                        <span className="truncate">
                          {p.nakshatraNameHi} (पाद {p.nakshatraPada})
                        </span>
                        <span className={`shrink-0 ${getDignityTextClass(p.dignity)}`}>
                          {p.dignityLabelHi}
                        </span>
                      </div>

                      {isFocused && prof && (
                        <p className="mt-1 pt-1 border-t border-[#E4DDD1]/80 text-[10px] text-[#1B6B46] font-mono tabular-nums">
                          दृष्टि: {prof.aspectedHouseNumbers.map((h) => `भाव ${h}`).join(', ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-2.5 py-2 rounded bg-[#FAF8F4] border border-[#E4DDD1] text-[11px] text-[#645B50] space-y-1">
                <p>इस भाव में कोई ग्रह स्थित नहीं है।</p>
                {hoveredTooltipDetails.lordPlanet &&
                  hoveredTooltipDetails.lordHouseNum && (
                    <p className="text-[#1C1814]">
                      भावेश{' '}
                      <strong>
                        {hoveredTooltipDetails.lordPlanet.symbol}{' '}
                        {hoveredTooltipDetails.lordPlanet.nameHi}
                      </strong>{' '}
                      → भाव {hoveredTooltipDetails.lordHouseNum} (
                      {hoveredTooltipDetails.lordRashiHi}) ·{' '}
                      <span className="font-mono tabular-nums text-[#B83B1D]">
                        अंश {hoveredTooltipDetails.lordPlanet.degreeFormatted}
                      </span>
                    </p>
                  )}
              </div>
            )}
          </div>

          <p className="pt-1.5 border-t border-[#E4DDD1] text-[10px] text-[#645B50]">
            स्थायी विवरण व दृष्टि विश्लेषण हेतु क्लिक करें
          </p>
        </div>
      )}

      <VedicSectionDeepAnalysis sectionId="rashi-chakra" variant="embedded" />
    </section>
  );
};
