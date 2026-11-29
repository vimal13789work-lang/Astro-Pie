import React, { useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import {
  AshtakavargaPlanetKey,
  HouseSavSummary,
  HouseStrengthTier,
} from '../lib/ashtakavarga';

interface InteractiveAshtakavargaGridProps {
  selectedHouseNum?: number;
  onSelectHouse?: (houseNumber: number) => void;
  focusedPlanetKey?: AshtakavargaPlanetKey | null;
  onToggleFocusPlanet?: (key: AshtakavargaPlanetKey | null) => void;
}

interface HoveredCellState {
  kind: 'bav' | 'sav';
  planetKey?: AshtakavargaPlanetKey;
  planetNameHi?: string;
  planetSymbol?: string;
  house: HouseSavSummary;
  bindus: number;
  isNatalPlanetHere: boolean;
  anchorX: number;
  anchorTop: number;
  anchorBottom: number;
}

const PLANET_KARAKA_HI: Record<AshtakavargaPlanetKey, string> = {
  sun: 'आत्मबल, नेतृत्व, प्रशासन और सामाजिक मान-सम्मान',
  moon: 'मानसिक शांति, संवेदनशीलता, अंतर्ज्ञान और पारिवारिक सहजता',
  mars: 'साहस, पराक्रम, पहल शक्ति और कार्य-ऊर्जा',
  mercury: 'बुद्धि, वाणी, विश्लेषण, व्यापार और व्यावहारिक कौशल',
  jupiter: 'विवेक, भाग्य-वृद्धि, शिक्षा, मार्गदर्शन और शुभ विस्तार',
  venus: 'सौहार्द, कला, संबंध-मधुरता और भौतिक सुख-सुविधा',
  saturn: 'अनुशासन, दीर्घकालिक स्थिरता, धैर्य और कर्मनिष्ठा',
};

function getBavCellClasses(bindus: number): string {
  if (bindus >= 6) return 'bg-[#DFEFE5] text-[#145536] font-bold';
  if (bindus === 5) return 'bg-[#EDF6F0] text-[#1B6B46] font-semibold';
  if (bindus === 4) return 'bg-[#FAF8F4] text-[#1C1814] font-medium';
  if (bindus === 3) return 'bg-[#F8EFEA] text-[#8A5A12] font-medium';
  return 'bg-[#F6E4DF] text-[#9F2B2B] font-semibold';
}

function getSavTierClasses(tier: HouseStrengthTier): {
  cellBgClass: string;
  textClass: string;
} {
  if (tier === 'strong') {
    return {
      cellBgClass: 'bg-[#E5F2EA] text-[#145536]',
      textClass: 'text-[#1B6B46]',
    };
  }
  if (tier === 'balanced') {
    return {
      cellBgClass: 'bg-[#F3EFE7] text-[#1C1814]',
      textClass: 'text-[#8A5A12]',
    };
  }
  return {
    cellBgClass: 'bg-[#F7E7E2] text-[#9F2B2B]',
    textClass: 'text-[#9F2B2B]',
  };
}

function getBinduTierMeta(bindus: number): {
  labelHi: string;
  colorClass: string;
  barColor: string;
} {
  if (bindus >= 6) {
    return {
      labelHi: 'अति प्रबल शुभ फल (6–8)',
      colorClass: 'text-[#145536]',
      barColor: '#1B6B46',
    };
  }
  if (bindus === 5) {
    return {
      labelHi: 'सबल ग्रह-सहयोग (5)',
      colorClass: 'text-[#1B6B46]',
      barColor: '#1B6B46',
    };
  }
  if (bindus === 4) {
    return {
      labelHi: 'संतुलित व स्थिर फल (4)',
      colorClass: 'text-[#8A5A12]',
      barColor: '#B57B1B',
    };
  }
  if (bindus === 3) {
    return {
      labelHi: 'मध्यम · धैर्य अपेक्षित (3)',
      colorClass: 'text-[#8A5A12]',
      barColor: '#B85D19',
    };
  }
  return {
    labelHi: 'न्यून बल · सचेत प्रयास (0–2)',
    colorClass: 'text-[#9F2B2B]',
    barColor: '#9F2B2B',
  };
}

function buildPlacementSignificanceHi(
  planetKey: AshtakavargaPlanetKey,
  planetNameHi: string,
  house: HouseSavSummary,
  bindus: number,
  isNatalHere: boolean
): string {
  const karaka = PLANET_KARAKA_HI[planetKey];
  const natalPrefix = isNatalHere
    ? `जन्म कुंडली में ${planetNameHi} इसी ${house.houseNumber}वें भाव में स्थित है। `
    : '';

  if (bindus >= 6) {
    return `${natalPrefix}भाव ${house.houseNumber} (${house.domainHi}) में ${planetNameHi} को ${bindus}/8 उच्च बिंदु प्राप्त हैं। इस क्षेत्र में ${karaka} का अत्यंत शुभ और स्वाभाविक सहयोग मिलता है — विशेषकर जब ${planetNameHi} ${house.rashiNameHi} राशि में गोचर करे।`;
  }
  if (bindus === 5) {
    return `${natalPrefix}भाव ${house.houseNumber} (${house.domainHi}) में ${planetNameHi} के ${bindus}/8 शुभ बिंदु हैं। यह स्थिति ${karaka} के माध्यम से नियमित प्रगति, स्पष्टता और अनुकूल परिणाम प्रदान करती है।`;
  }
  if (bindus === 4) {
    return `${natalPrefix}भाव ${house.houseNumber} (${house.domainHi}) में ${planetNameHi} का बल संतुलित (${bindus}/8 बिंदु) है। अनुशासन और निरंतर प्रयास से ${karaka} से जुड़े कार्यों में स्थिर सफलता मिलती है।`;
  }
  if (bindus === 3) {
    return `${natalPrefix}भाव ${house.houseNumber} (${house.domainHi}) में ${planetNameHi} को ${bindus}/8 मध्यम बिंदु मिले हैं। ${house.rashiNameHi} में ${planetNameHi} के गोचर के समय जल्दबाज़ी से बचें और योजनाबद्ध ढंग से आगे बढ़ें।`;
  }
  return `${natalPrefix}भाव ${house.houseNumber} (${house.domainHi}) में ${planetNameHi} के केवल ${bindus}/8 बिंदु हैं। इस जीवन-क्षेत्र में ${karaka} के परिणाम अपेक्षाकृत धीमे रहते हैं — धैर्य, परामर्श और छोटे स्थिर कदम सर्वाधिक लाभकारी सिद्ध होते हैं।`;
}

export const InteractiveAshtakavargaGrid: React.FC<
  InteractiveAshtakavargaGridProps
> = ({
  selectedHouseNum,
  onSelectHouse,
  focusedPlanetKey,
  onToggleFocusPlanet,
}) => {
  const { kundali, ashtakavargaReport: report } = useUserProfile();

  const [internalHouse, setInternalHouse] = useState<number>(
    () => report.topThreeHouses[0]?.houseNumber ?? 1
  );
  const [internalFocusedPlanet, setInternalFocusedPlanet] =
    useState<AshtakavargaPlanetKey | null>(null);
  const [hoveredCell, setHoveredCell] = useState<HoveredCellState | null>(null);

  const activeHouseNum = selectedHouseNum ?? internalHouse;
  const activeFocusedPlanet =
    focusedPlanetKey !== undefined ? focusedPlanetKey : internalFocusedPlanet;

  const handleSelectHouse = (houseNum: number) => {
    if (onSelectHouse) {
      onSelectHouse(houseNum);
    } else {
      setInternalHouse(houseNum);
    }
  };

  const handleTogglePlanet = (key: AshtakavargaPlanetKey) => {
    const next = activeFocusedPlanet === key ? null : key;
    if (onToggleFocusPlanet) {
      onToggleFocusPlanet(next);
    } else {
      setInternalFocusedPlanet(next);
    }
  };

  // Map natal planet -> houseNumber so cells where the planet is natally seated can be subtly marked
  const natalHouseByPlanet = useMemo(() => {
    const map = new Map<AshtakavargaPlanetKey, number>();
    for (const p of kundali.planets) {
      if (
        p.key === 'sun' ||
        p.key === 'moon' ||
        p.key === 'mars' ||
        p.key === 'mercury' ||
        p.key === 'jupiter' ||
        p.key === 'venus' ||
        p.key === 'saturn'
      ) {
        map.set(p.key, p.house);
      }
    }
    return map;
  }, [kundali.planets]);

  const openBavPopup = (
    e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
    planetKey: AshtakavargaPlanetKey,
    planetNameHi: string,
    planetSymbol: string,
    house: HouseSavSummary,
    bindus: number
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredCell({
      kind: 'bav',
      planetKey,
      planetNameHi,
      planetSymbol,
      house,
      bindus,
      isNatalPlanetHere: natalHouseByPlanet.get(planetKey) === house.houseNumber,
      anchorX: rect.left + rect.width / 2,
      anchorTop: rect.top,
      anchorBottom: rect.bottom,
    });
  };

  const openSavPopup = (
    e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
    house: HouseSavSummary
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredCell({
      kind: 'sav',
      house,
      bindus: house.savBindus,
      isNatalPlanetHere: false,
      anchorX: rect.left + rect.width / 2,
      anchorTop: rect.top,
      anchorBottom: rect.bottom,
    });
  };

  // Compute viewport-safe floating popover position
  const popoverStyle = useMemo<React.CSSProperties | null>(() => {
    if (!hoveredCell || typeof window === 'undefined') return null;
    const popupWidth = 310;
    const margin = 12;
    const clampedLeft = Math.min(
      Math.max(hoveredCell.anchorX - popupWidth / 2, margin),
      window.innerWidth - popupWidth - margin
    );
    const placeAbove = hoveredCell.anchorTop > 220;
    if (placeAbove) {
      return {
        position: 'fixed',
        left: `${clampedLeft}px`,
        bottom: `${window.innerHeight - hoveredCell.anchorTop + 10}px`,
        width: `${popupWidth}px`,
        zIndex: 60,
      };
    }
    return {
      position: 'fixed',
      left: `${clampedLeft}px`,
      top: `${hoveredCell.anchorBottom + 10}px`,
      width: `${popupWidth}px`,
      zIndex: 60,
    };
  }, [hoveredCell]);

  return (
    <div className="relative">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
        <span>
          किसी भी ग्रह–भाव कोष्ठक पर माउस ले जाएँ (या क्लिक करें) — तुरंत बिंदु स्कोर व हिंदी फल देखें
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full bg-[#B83B1D]"
            aria-hidden="true"
          />
          <span>बिंदु चिह्न = जन्म-स्थित ग्रह</span>
        </span>
      </div>

      <div
        className="overflow-x-auto border border-[#E4DDD1] rounded-lg"
        onMouseLeave={() => setHoveredCell(null)}
      >
        <table className="w-full min-w-[780px] border-collapse text-center">
          <thead>
            <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1]">
              <th className="py-3 px-3 text-left text-xs font-semibold text-[#1C1814] sticky left-0 bg-[#F3EFE7] z-10 border-r border-[#E4DDD1] min-w-[126px]">
                ग्रह / भाव
              </th>
              {report.houses.map((house) => {
                const isSel = house.houseNumber === activeHouseNum;
                return (
                  <th
                    key={house.houseNumber}
                    className={`p-0 border-r border-[#E4DDD1] last:border-r-0 transition-colors ${
                      isSel ? 'bg-[#FCEEE9]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectHouse(house.houseNumber)}
                      aria-pressed={isSel}
                      className="w-full py-2.5 px-1 flex flex-col items-center justify-center cursor-pointer hover:bg-[#EAE3D7]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B83B1D]"
                    >
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isSel ? 'text-[#B83B1D]' : 'text-[#1C1814]'
                        }`}
                      >
                        भाव {house.houseNumber}
                      </span>
                      <span className="text-[10px] font-normal text-[#645B50] mt-0.5">
                        {house.rashiNameHi}
                      </span>
                    </button>
                  </th>
                );
              })}
              <th className="py-3 px-2.5 text-xs font-semibold text-[#1C1814] bg-[#F3EFE7] border-l border-[#E4DDD1] min-w-[54px]">
                कुल
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E4DDD1]">
            {report.planetRows.map((row) => {
              const isPlanetFocused = activeFocusedPlanet === row.key;
              const isDimmed =
                activeFocusedPlanet !== null && !isPlanetFocused;
              const natalHouse = natalHouseByPlanet.get(row.key);

              return (
                <tr
                  key={row.key}
                  className={`transition-opacity ${
                    isDimmed ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <th className="p-0 text-left sticky left-0 z-10 border-r border-[#E4DDD1] bg-[#FFFFFF]">
                    <button
                      type="button"
                      onClick={() => handleTogglePlanet(row.key)}
                      aria-pressed={isPlanetFocused}
                      title={`${row.nameHi} के बिंदु सभी १२ भावों में हाइलाइट करें`}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                        isPlanetFocused
                          ? 'bg-[#FCEEE9] text-[#B83B1D] font-semibold'
                          : 'hover:bg-[#FAF8F4] text-[#1C1814] font-medium'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span
                          className="font-mono text-sm text-[#645B50] w-4 text-center"
                          aria-hidden="true"
                        >
                          {row.symbol}
                        </span>
                        <span>{row.nameHi}</span>
                      </span>
                    </button>
                  </th>

                  {row.bindusByHouse.map((bindu, houseIdx) => {
                    const house = report.houses[houseIdx];
                    const houseNum = house.houseNumber;
                    const isSelCol = houseNum === activeHouseNum;
                    const isHovered =
                      hoveredCell?.kind === 'bav' &&
                      hoveredCell.planetKey === row.key &&
                      hoveredCell.house.houseNumber === houseNum;
                    const isNatalHere = natalHouse === houseNum;
                    const cellTone = getBavCellClasses(bindu);

                    return (
                      <td
                        key={houseNum}
                        className={`p-0 border-r border-[#E4DDD1] last:border-r-0 ${
                          isHovered
                            ? 'ring-2 ring-inset ring-[#1C1814] z-10 relative'
                            : isSelCol
                            ? 'ring-1 ring-inset ring-[#B83B1D]/60'
                            : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            handleSelectHouse(houseNum);
                            openBavPopup(
                              e,
                              row.key,
                              row.nameHi,
                              row.symbol,
                              house,
                              bindu
                            );
                          }}
                          onMouseEnter={(e) =>
                            openBavPopup(
                              e,
                              row.key,
                              row.nameHi,
                              row.symbol,
                              house,
                              bindu
                            )
                          }
                          onFocus={(e) =>
                            openBavPopup(
                              e,
                              row.key,
                              row.nameHi,
                              row.symbol,
                              house,
                              bindu
                            )
                          }
                          onBlur={() => setHoveredCell(null)}
                          aria-label={`${row.nameHi}, भाव ${houseNum} (${house.rashiNameHi}): ${bindu} बिंदु`}
                          className={`relative w-full h-10 font-mono text-sm tabular-nums transition-all cursor-pointer hover:brightness-95 focus-visible:outline-none ${cellTone}`}
                        >
                          {bindu}
                          {isNatalHere && (
                            <span
                              aria-label="जन्म-स्थित ग्रह"
                              className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#B83B1D]"
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}

                  <td className="py-2.5 px-2 font-mono text-xs font-semibold tabular-nums text-[#645B50] bg-[#FAF8F4] border-l border-[#E4DDD1]">
                    {row.totalBindus}
                  </td>
                </tr>
              );
            })}

            {/* Sarvashtakavarga (SAV) Total Row */}
            <tr className="border-t-2 border-[#D4CBB9] bg-[#F3EFE7]">
              <th className="py-3 px-3 text-left text-xs font-bold text-[#1C1814] sticky left-0 bg-[#F3EFE7] z-10 border-r border-[#E4DDD1]">
                सर्वाष्टकवर्ग (कुल)
              </th>
              {report.houses.map((house) => {
                const isSel = house.houseNumber === activeHouseNum;
                const tierStyle = getSavTierClasses(house.tier);
                return (
                  <td
                    key={house.houseNumber}
                    className={`p-0 border-r border-[#E4DDD1] last:border-r-0 ${
                      isSel ? 'ring-2 ring-inset ring-[#B83B1D]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        handleSelectHouse(house.houseNumber);
                        openSavPopup(e, house);
                      }}
                      onMouseEnter={(e) => openSavPopup(e, house)}
                      onFocus={(e) => openSavPopup(e, house)}
                      onBlur={() => setHoveredCell(null)}
                      aria-label={`सर्वाष्टकवर्ग भाव ${house.houseNumber}: ${house.savBindus} बिंदु`}
                      className={`w-full py-2.5 px-1 flex flex-col items-center justify-center cursor-pointer hover:brightness-95 ${tierStyle.cellBgClass}`}
                    >
                      <span className="font-mono text-sm font-bold tabular-nums">
                        {house.savBindus}
                      </span>
                    </button>
                  </td>
                );
              })}
              <td className="py-3 px-2 font-mono text-sm font-bold tabular-nums text-[#B83B1D] bg-[#F3EFE7] border-l border-[#E4DDD1]">
                {report.totalSavBindus}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Viewport-Safe Floating Hindi Significance Pop-up Card */}
      {hoveredCell && popoverStyle && (
        <div
          role="tooltip"
          style={popoverStyle}
          className="pointer-events-none bg-[#FFFFFF] border border-[#1C1814]/20 rounded-lg p-3.5 shadow-lg text-left"
        >
          {hoveredCell.kind === 'bav' && hoveredCell.planetKey ? (
            (() => {
              const tierMeta = getBinduTierMeta(hoveredCell.bindus);
              const pct = Math.round((hoveredCell.bindus / 8) * 100);
              const explanation = buildPlacementSignificanceHi(
                hoveredCell.planetKey,
                hoveredCell.planetNameHi ?? '',
                hoveredCell.house,
                hoveredCell.bindus,
                hoveredCell.isNatalPlanetHere
              );
              return (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1C1814] flex items-center gap-1.5">
                        <span className="font-mono text-sm text-[#B83B1D]">
                          {hoveredCell.planetSymbol}
                        </span>
                        <span>
                          {hoveredCell.planetNameHi} · भाव{' '}
                          {hoveredCell.house.houseNumber} (
                          {hoveredCell.house.rashiNameHi})
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
                        {hoveredCell.house.domainHi}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-base font-bold tabular-nums text-[#1C1814] leading-none">
                        {hoveredCell.bindus}
                        <span className="text-[11px] font-normal text-[#645B50]">
                          /8
                        </span>
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-[#645B50]">
                        बिंदु
                      </p>
                    </div>
                  </div>

                  {/* Strength Bar + Tier */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className={`font-semibold ${tierMeta.colorClass}`}>
                        {tierMeta.labelHi}
                      </span>
                      {hoveredCell.isNatalPlanetHere && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#B83B1D]">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>जन्म-स्थित ग्रह</span>
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: tierMeta.barColor,
                        }}
                      />
                    </div>
                  </div>

                  {/* Brief Hindi Significance Explanation */}
                  <p className="text-xs text-[#1C1814] leading-relaxed">
                    {explanation}
                  </p>
                </div>
              );
            })()
          ) : (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
                <div>
                  <p className="text-xs font-semibold text-[#1C1814]">
                    सर्वाष्टकवर्ग · भाव {hoveredCell.house.houseNumber} (
                    {hoveredCell.house.rashiNameHi})
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#645B50]">
                    {hoveredCell.house.domainHi}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-base font-bold tabular-nums text-[#B83B1D] leading-none">
                    {hoveredCell.bindus}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#645B50]">कुल बिंदु</p>
                </div>
              </div>
              <p
                className={`text-[11px] font-semibold ${
                  getSavTierClasses(hoveredCell.house.tier).textClass
                }`}
              >
                स्तर: {hoveredCell.house.tierLabelHi} (मानक औसत: 28 बिंदु)
              </p>
              <p className="text-xs text-[#1C1814] leading-relaxed">
                {hoveredCell.house.outcomeHi}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Mobile Tap Dismissal Hint (visible on small touchscreens when a cell is tapped) */}
      {hoveredCell && (
        <div className="sm:hidden mt-2 flex justify-end">
          <button
            type="button"
            onClick={() => setHoveredCell(null)}
            className="inline-flex items-center gap-1 text-[11px] text-[#645B50] hover:text-[#1C1814] cursor-pointer"
          >
            <X className="w-3 h-3" aria-hidden="true" />
            <span>पॉप-अप बंद करें</span>
          </button>
        </div>
      )}
    </div>
  );
};
