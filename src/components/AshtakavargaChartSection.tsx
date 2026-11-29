import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Grid3X3,
  Info,
  Radar,
  TrendingUp,
} from 'lucide-react';
import {
  AshtakavargaPlanetKey,
  HouseStrengthTier,
} from '../lib/ashtakavarga';
import { useUserProfile } from '../context/UserProfileContext';
import { AshtakavargaRecommendation } from './AshtakavargaRecommendation';
import { InteractiveAshtakavargaGrid } from './InteractiveAshtakavargaGrid';
import { AshtakavargaStrengthTrends } from './AshtakavargaStrengthTrends';
import { AshtakavargaPerformanceAnalysis } from './AshtakavargaPerformanceAnalysis';
import { AshtakavargaDetailedReport } from './AshtakavargaDetailedReport';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

type AshtakavargaViewMode = 'grid' | 'radar' | 'trends' | 'bars';

function getSavTierClasses(tier: HouseStrengthTier): {
  textClass: string;
  barHex: string;
  cellBgClass: string;
} {
  if (tier === 'strong') {
    return {
      textClass: 'text-[#1B6B46]',
      barHex: '#1B6B46',
      cellBgClass: 'bg-[#E5F2EA] text-[#145536]',
    };
  }
  if (tier === 'balanced') {
    return {
      textClass: 'text-[#8A5A12]',
      barHex: '#B57B1B',
      cellBgClass: 'bg-[#F3EFE7] text-[#1C1814]',
    };
  }
  return {
    textClass: 'text-[#9F2B2B]',
    barHex: '#B83B1D',
    cellBgClass: 'bg-[#F7E7E2] text-[#9F2B2B]',
  };
}

export const AshtakavargaChartSection: React.FC = () => {
  const {
    kundali,
    ashtakavargaReport: report,
    astrologyPrefs,
  } = useUserProfile();

  // Default selected house is the strongest house in the user's chart
  const defaultTopHouse = report.topThreeHouses[0]?.houseNumber ?? 1;
  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(defaultTopHouse);
  const [focusedPlanetKey, setFocusedPlanetKey] =
    useState<AshtakavargaPlanetKey | null>(null);
  const [viewMode, setViewMode] = useState<AshtakavargaViewMode>('grid');

  const selectedHouse =
    report.houses.find((h) => h.houseNumber === selectedHouseNum) ??
    report.houses[0];

  const focusedPlanetRow = focusedPlanetKey
    ? report.planetRows.find((p) => p.key === focusedPlanetKey) ?? null
    : null;

  const selectedHouseStyle = getSavTierClasses(selectedHouse.tier);
  const maxSavInChart = Math.max(
    40,
    ...report.houses.map((h) => h.savBindus)
  );

  return (
    <section
      id="ashtakavarga-chakra"
      aria-labelledby="ashtakavarga-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            04. बृहत्पाराशर अष्टकवर्ग प्रणाली · भिन्नाष्टकवर्ग एवं सर्वाष्टकवर्ग (३३७ बिंदु)
          </p>
          <h2
            id="ashtakavarga-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            अष्टकवर्ग चक्र — १२ भावों का ग्रह-बल मानचित्र
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            प्रत्येक ग्रह द्वारा सभी १२ भावों में प्राप्त शुभ बिंदुओं (०–८) और कुल सर्वाष्टकवर्ग बल का ग्रिड विश्लेषण — ताकि आप जान सकें कि किन जीवन-क्षेत्रों में आपको स्वाभाविक ग्रह-सहयोग सर्वाधिक प्राप्त है।
          </p>
        </div>

        {/* Active Birth Profile Reference Context */}
        <div className="text-xs text-[#645B50] md:text-right shrink-0">
          <p className="font-medium text-[#1C1814]">
            {kundali.name ? `${kundali.name} · ` : ''}
            {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि
          </p>
          <p className="mt-0.5 font-mono tabular-nums">
            कुल सर्वाष्टकवर्ग: {report.totalSavBindus} बिंदु · औसत: 28.1 / भाव
          </p>
        </div>
      </div>

      {/* Personalized Highest vs Lowest Bindu Recommendation for Weakest House */}
      <AshtakavargaRecommendation
        variant="full"
        onSelectHouse={(houseNum) => setSelectedHouseNum(houseNum)}
      />

      {/* Archival 3-Column Summary Strip */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top 3 Strongest Houses */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <p className="text-xs font-semibold text-[#1B6B46]">
            सर्वाधिक सबल ३ जीवन-भाव (चुनें)
          </p>
          <div className="mt-2.5 space-y-1.5">
            {report.topThreeHouses.map((h, i) => {
              const isSelected = h.houseNumber === selectedHouse.houseNumber;
              return (
                <button
                  key={h.houseNumber}
                  type="button"
                  onClick={() => setSelectedHouseNum(h.houseNumber)}
                  className={`w-full px-2.5 py-1.5 rounded text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFFFFF] border border-[#B83B1D] text-[#1C1814]'
                      : 'hover:bg-[#F3EFE7] text-[#1C1814] border border-transparent'
                  }`}
                >
                  <span className="truncate">
                    <span className="font-mono text-[#645B50] mr-1.5">
                      0{i + 1}.
                    </span>
                    <strong className="font-medium">भाव {h.houseNumber}</strong>{' '}
                    <span className="text-[#645B50]">({h.rashiNameHi})</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#1B6B46] shrink-0">
                    {h.savBindus} बिंदु
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Strength Distribution & Kendra/Trikona Averages */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#1C1814]">
              भाव शक्ति वितरण (१२ भाव)
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
              <div className="py-2 px-1 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <p className="font-mono text-lg font-bold tabular-nums text-[#1B6B46]">
                  {report.strongHouses.length}
                </p>
                <p className="text-[11px] text-[#645B50]">अति सबल (≥30)</p>
              </div>
              <div className="py-2 px-1 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <p className="font-mono text-lg font-bold tabular-nums text-[#8A5A12]">
                  {report.balancedHouses.length}
                </p>
                <p className="text-[11px] text-[#645B50]">संतुलित (25–29)</p>
              </div>
              <div className="py-2 px-1 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <p className="font-mono text-lg font-bold tabular-nums text-[#9F2B2B]">
                  {report.effortHouses.length}
                </p>
                <p className="text-[11px] text-[#645B50]">श्रमसाध्य (≤24)</p>
              </div>
            </div>
          </div>
          <p className="mt-3 pt-2.5 border-t border-[#E4DDD1] text-xs text-[#645B50] font-mono tabular-nums">
            केंद्र औसत (1,4,7,10): <strong className="text-[#1C1814]">{report.kendraAvg}</strong> · त्रिकोण औसत (1,5,9):{' '}
            <strong className="text-[#1C1814]">{report.trikonaAvg}</strong>
          </p>
        </div>

        {/* Classical 11th vs 12th Wealth Indicator */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
              <TrendingUp className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>आर्थिक प्रवाह संकेत (लाभ बनाम व्यय भाव)</span>
            </div>
            <p className="mt-2 text-xs text-[#645B50] leading-relaxed">
              {report.incomeVsExpenseHi}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#E4DDD1] flex items-center justify-between text-xs font-mono tabular-nums text-[#645B50]">
            <span>
              भाव 11 (लाभ):{' '}
              <strong className="text-[#1B6B46]">{report.houses[10].savBindus}</strong>
            </span>
            <span>
              भाव 12 (व्यय):{' '}
              <strong className="text-[#1C1814]">{report.houses[11].savBindus}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* View Switcher & Planet Focus Bar */}
      <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="अष्टकवर्ग प्रदर्शन प्रकार"
          className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>भिन्नाष्टकवर्ग ग्रिड (7 × 12)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'radar'}
            onClick={() => setViewMode('radar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'radar'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Radar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>रडार तुलना (आदर्श बनाम कुंडली)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'trends'}
            onClick={() => setViewMode('trends')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'trends'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>शक्ति प्रवृत्ति रेखा</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'bars'}
            onClick={() => setViewMode('bars')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'bars'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>स्तंभ ग्राफ</span>
          </button>
        </div>

        {/* Quiet Legend */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[#645B50]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-[2px] bg-[#DFEFE5] border border-[#1B6B46]/30" aria-hidden="true" />
            <span>5–8 प्रबल शुभ</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-[2px] bg-[#FAF8F4] border border-[#D4CBB9]" aria-hidden="true" />
            <span>4 संतुलित</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-[2px] bg-[#F6E4DF] border border-[#9F2B2B]/30" aria-hidden="true" />
            <span>0–3 न्यून बल</span>
          </span>
        </div>
      </div>

      {/* VIEW 1: INTERACTIVE 7-PLANET x 12-HOUSE BINDU GRID WITH HOVER SIGNIFICANCE POP-UP */}
      {viewMode === 'grid' && (
        <div className="mt-4">
          <InteractiveAshtakavargaGrid
            selectedHouseNum={selectedHouse.houseNumber}
            onSelectHouse={(houseNum) => setSelectedHouseNum(houseNum)}
            focusedPlanetKey={focusedPlanetKey}
            onToggleFocusPlanet={(key) => setFocusedPlanetKey(key)}
          />
        </div>
      )}

      {/* Focused Planet Context Line (when user clicks a planet row in Grid View) */}
      {viewMode === 'grid' && focusedPlanetRow && (
        <div className="mt-3 px-4 py-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
          <span>
            <strong className="text-[#1C1814] font-semibold">
              {focusedPlanetRow.symbol} {focusedPlanetRow.nameHi} भिन्नाष्टकवर्ग:
            </strong>{' '}
            कुल <span className="font-mono tabular-nums text-[#1C1814]">{focusedPlanetRow.totalBindus}</span> बिंदु · सर्वाधिक शुभ गोचर/बल भाव:{' '}
            <strong className="text-[#1B6B46] font-mono tabular-nums">
              {focusedPlanetRow.strongestHouses.map((h) => `भाव ${h}`).join(', ')}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setFocusedPlanetKey(null)}
            className="text-[#B83B1D] font-medium hover:underline cursor-pointer whitespace-nowrap"
          >
            सभी ग्रह दिखाएँ
          </button>
        </div>
      )}

      {/* VIEW 2: 12-HOUSE ASHTAKAVARGA RADAR PERFORMANCE ANALYSIS (USER VS IDEAL) */}
      {viewMode === 'radar' && (
        <div className="mt-4">
          <AshtakavargaPerformanceAnalysis
            variant="embedded"
            selectedHouseNum={selectedHouse.houseNumber}
            onSelectHouse={(houseNum) => setSelectedHouseNum(houseNum)}
          />
        </div>
      )}

      {/* VIEW 3: ASHTAKAVARGA STRENGTH TRENDS (RECHARTS LINE CHART) */}
      {viewMode === 'trends' && (
        <div className="mt-4">
          <AshtakavargaStrengthTrends
            variant="embedded"
            selectedHouseNum={selectedHouse.houseNumber}
            onSelectHouse={(houseNum) => setSelectedHouseNum(houseNum)}
          />
        </div>
      )}

      {/* VIEW 3: 12-HOUSE SARVASHTAKAVARGA BAR CHART */}
      {viewMode === 'bars' && (
        <div className="mt-4 p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg overflow-x-auto">
          <div className="min-w-[660px]">
            <div className="flex items-center justify-between text-xs text-[#645B50] mb-4">
              <span>प्रत्येक भाव का कुल सर्वाष्टकवर्ग स्कोर (विस्तार देखने हेतु किसी भी स्तंभ पर क्लिक करें)</span>
              <span className="font-mono tabular-nums">मानक औसत रेखा: 28 बिंदु</span>
            </div>

            <div className="relative h-56 pt-6 pb-2 flex items-end justify-between gap-2 border-b border-[#D4CBB9]">
              {/* Horizontal Reference Line at 28 Bindus */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 border-t border-dashed border-[#645B50]/60 pointer-events-none flex justify-end"
                style={{ bottom: `${(28 / maxSavInChart) * 100}%` }}
              >
                <span className="-mt-4 pr-1 text-[10px] font-mono tabular-nums text-[#645B50] bg-[#FAF8F4]">
                  28 औसत
                </span>
              </div>

              {report.houses.map((house) => {
                const heightPct = Math.max(
                  10,
                  Math.round((house.savBindus / maxSavInChart) * 100)
                );
                const tierStyle = getSavTierClasses(house.tier);
                const isSel = house.houseNumber === selectedHouse.houseNumber;

                return (
                  <button
                    key={house.houseNumber}
                    type="button"
                    onClick={() => setSelectedHouseNum(house.houseNumber)}
                    aria-pressed={isSel}
                    className="flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus-visible:outline-none"
                  >
                    <span
                      className={`mb-1 font-mono text-xs font-bold tabular-nums ${
                        isSel ? 'text-[#B83B1D]' : tierStyle.textClass
                      }`}
                    >
                      {house.savBindus}
                    </span>
                    <div
                      className={`w-full max-w-[42px] rounded-t transition-opacity ${
                        isSel
                          ? 'ring-2 ring-[#1C1814] ring-offset-1'
                          : 'group-hover:opacity-85'
                      }`}
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: tierStyle.barHex,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* X-Axis House Labels */}
            <div className="mt-2 flex items-start justify-between gap-2 text-center">
              {report.houses.map((house) => {
                const isSel = house.houseNumber === selectedHouse.houseNumber;
                return (
                  <button
                    key={house.houseNumber}
                    type="button"
                    onClick={() => setSelectedHouseNum(house.houseNumber)}
                    className="flex-1 cursor-pointer"
                  >
                    <p
                      className={`font-mono text-xs tabular-nums ${
                        isSel
                          ? 'font-bold text-[#B83B1D]'
                          : 'font-medium text-[#1C1814]'
                      }`}
                    >
                      भाव {house.houseNumber}
                    </p>
                    <p className="text-[10px] text-[#645B50] truncate">
                      {house.rashiNameHi}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Selected House Detailed Strength & Planetary Support Inspector */}
      <div className="mt-6 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Columns: House Outcome Analysis */}
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <div>
                <p className="text-xs text-[#645B50]">
                  चयनित भाव विश्लेषण · {selectedHouse.rashiNameHi} राशि
                </p>
                <h3 className="mt-0.5 font-display text-xl text-[#1C1814]">
                  {selectedHouse.titleHi}
                </h3>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl font-bold tabular-nums text-[#1C1814] leading-none">
                  {selectedHouse.savBindus}
                  <span className="text-xs font-normal text-[#645B50]">
                    {' '}
                    बिंदु
                  </span>
                </p>
                <p
                  className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${selectedHouseStyle.textClass}`}
                >
                  {selectedHouse.tier === 'strong' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{selectedHouse.tierLabelHi}</span>
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs font-medium text-[#B83B1D]">
              जीवन क्षेत्र: {selectedHouse.domainHi}
            </p>
            <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
              {selectedHouse.outcomeHi}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E4DDD1] text-xs text-[#645B50] space-y-1">
            {selectedHouse.strongPlanetsHi.length > 0 && (
              <p>
                प्रबल सहायक ग्रह (5+ बिंदु):{' '}
                <strong className="text-[#1B6B46] font-medium">
                  {selectedHouse.strongPlanetsHi.join(' · ')}
                </strong>
              </p>
            )}
            {selectedHouse.weakPlanetsHi.length > 0 && (
              <p>
                अल्प समर्थन ग्रह (0–2 बिंदु):{' '}
                <strong className="text-[#9F2B2B] font-medium">
                  {selectedHouse.weakPlanetsHi.join(' · ')}
                </strong>
              </p>
            )}
          </div>
        </div>

        {/* Right 6 Columns: 7-Planet Support Breakdown for Selected House */}
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold text-[#1C1814] mb-3">
            भाव {selectedHouse.houseNumber} में सप्तग्रह बिंदु योगदान (अधिकतम 8 / ग्रह)
          </p>
          <div className="space-y-2.5">
            {selectedHouse.planetScores.map((ps) => {
              const barPct = Math.round((ps.bindus / 8) * 100);
              const barColor =
                ps.bindus >= 5
                  ? '#1B6B46'
                  : ps.bindus === 4
                  ? '#B57B1B'
                  : '#B83B1D';
              const labelClass =
                ps.bindus >= 5
                  ? 'text-[#1B6B46]'
                  : ps.bindus === 4
                  ? 'text-[#8A5A12]'
                  : 'text-[#9F2B2B]';

              return (
                <div
                  key={ps.key}
                  className="grid grid-cols-12 items-center gap-2 text-xs"
                >
                  <div className="col-span-3 flex items-center gap-1.5 text-[#1C1814] font-medium whitespace-nowrap">
                    <span
                      className="font-mono text-[#645B50] w-4 text-center"
                      aria-hidden="true"
                    >
                      {ps.symbol}
                    </span>
                    <span>{ps.nameHi}</span>
                  </div>
                  <div className="col-span-5 h-2 bg-[#E4DDD1] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${barPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono font-semibold tabular-nums text-[#1C1814]">
                    {ps.bindus}/8
                  </div>
                  <div
                    className={`col-span-2 text-right font-medium whitespace-nowrap ${labelClass}`}
                  >
                    {ps.supportLabelHi}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full 12-House Ashtakavarga Detailed Report (Baseline Comparison & Prose Analysis) */}
      {astrologyPrefs.showAshtakavargaDetailedReport && (
        <div className="mt-6">
          <AshtakavargaDetailedReport
            variant="embedded"
            onSelectHouse={(houseNum) => setSelectedHouseNum(houseNum)}
          />
        </div>
      )}

      <VedicSectionDeepAnalysis sectionId="ashtakavarga" variant="embedded" />
    </section>
  );
};
