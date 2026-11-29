import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useUserProfile } from '../context/UserProfileContext';
import {
  AshtakavargaPlanetKey,
  HouseSavSummary,
} from '../lib/ashtakavarga';

type TrendChartMode = 'sav' | 'planets';

const IDEAL_SAV_LINE = 28;
const IDEAL_BAV_LINE = 4;

const PLANET_LINE_STYLES: Record<
  AshtakavargaPlanetKey,
  { color: string; nameHi: string; symbol: string }
> = {
  jupiter: { color: '#1B6B46', nameHi: 'बृहस्पति', symbol: '♃' },
  saturn: { color: '#2F4F6F', nameHi: 'शनि', symbol: '♄' },
  venus: { color: '#9D4E7A', nameHi: 'शुक्र', symbol: '♀' },
  sun: { color: '#B83B1D', nameHi: 'सूर्य', symbol: '☉' },
  moon: { color: '#4E6B8A', nameHi: 'चन्द्र', symbol: '☽' },
  mars: { color: '#B55B1B', nameHi: 'मंगल', symbol: '♂' },
  mercury: { color: '#6E7F2F', nameHi: 'बुध', symbol: '☿' },
};

const PLANET_ORDER: AshtakavargaPlanetKey[] = [
  'jupiter',
  'saturn',
  'venus',
  'sun',
  'moon',
  'mars',
  'mercury',
];

const LIFE_QUADRANTS = [
  {
    id: 'q1',
    labelHi: 'प्रारंभ व आधार (भाव 1–3)',
    themeHi: 'व्यक्तित्व, धन व कौशल',
    houses: [1, 2, 3],
  },
  {
    id: 'q2',
    labelHi: 'गृह व सृजन (भाव 4–6)',
    themeHi: 'मानसिक सुख, बुद्धि व सेवा',
    houses: [4, 5, 6],
  },
  {
    id: 'q3',
    labelHi: 'संबंध व भाग्य (भाव 7–9)',
    themeHi: 'साझेदारी, विवेक व धर्म',
    houses: [7, 8, 9],
  },
  {
    id: 'q4',
    labelHi: 'कर्म व सिद्धि (भाव 10–12)',
    themeHi: 'करियर, लाभ व साधना',
    houses: [10, 11, 12],
  },
] as const;

interface TrendDatum {
  houseNumber: number;
  shortLabelHi: string;
  titleHi: string;
  rashiNameHi: string;
  domainHi: string;
  savBindus: number;
  quadrantAvg: number;
  deltaFromIdeal: number;
  tier: HouseSavSummary['tier'];
  tierLabelHi: string;
  outcomeHi: string;
  isPeak: boolean;
  isLow: boolean;
  topPlanetHi: string;
  // Individual planet BAV scores (0..8)
  sun: number;
  moon: number;
  mars: number;
  mercury: number;
  jupiter: number;
  venus: number;
  saturn: number;
}

interface CustomTrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TrendDatum; dataKey?: string; color?: string }>;
  mode: TrendChartMode;
  selectedPlanets: AshtakavargaPlanetKey[];
}

const CustomTrendTooltip: React.FC<CustomTrendTooltipProps> = ({
  active,
  payload,
  mode,
  selectedPlanets,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const deltaPositive = d.deltaFromIdeal >= 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 shadow-md max-w-[260px]">
      <p className="text-xs font-semibold text-[#1C1814]">
        भाव {d.houseNumber} · {d.titleHi} ({d.rashiNameHi})
      </p>
      <p className="mt-0.5 text-[11px] text-[#645B50]">{d.domainHi}</p>

      {mode === 'sav' ? (
        <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-xs font-mono tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#645B50]">सर्वाष्टक बल:</span>
            <strong
              className={
                d.isPeak
                  ? 'text-[#1B6B46]'
                  : d.isLow
                  ? 'text-[#9F2B2B]'
                  : 'text-[#1C1814]'
              }
            >
              {d.savBindus} बिंदु
            </strong>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#645B50]">आदर्श २८ से अंतर:</span>
            <strong className={deltaPositive ? 'text-[#1B6B46]' : 'text-[#9F2B2B]'}>
              {deltaPositive ? `+${d.deltaFromIdeal}` : d.deltaFromIdeal} बिंदु
            </strong>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#645B50]">चरण औसत:</span>
            <span className="text-[#1C1814]">{d.quadrantAvg} बिंदु</span>
          </div>
          <p className="pt-1 text-[11px] font-sans text-[#645B50]">
            स्थिति: <strong className="text-[#1C1814] font-medium">{d.tierLabelHi}</strong>
            {d.isPeak ? ' · शिखर भाव' : d.isLow ? ' · न्यूनतम भाव' : ''}
          </p>
          {d.topPlanetHi && (
            <p className="text-[11px] font-sans text-[#1B6B46]">
              शीर्ष सहायक ग्रह: {d.topPlanetHi}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-xs font-mono tabular-nums">
          {selectedPlanets.map((key) => {
            const meta = PLANET_LINE_STYLES[key];
            const val = d[key];
            return (
              <div key={key} className="flex items-center justify-between gap-3">
                <span className="font-sans text-[#1C1814] inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {meta.symbol} {meta.nameHi}
                  </span>
                </span>
                <strong
                  className={
                    val >= 5
                      ? 'text-[#1B6B46]'
                      : val === 4
                      ? 'text-[#8A5A12]'
                      : 'text-[#9F2B2B]'
                  }
                >
                  {val}/8 बिंदु
                </strong>
              </div>
            );
          })}
          <div className="pt-1 border-t border-[#E4DDD1] flex items-center justify-between text-[11px] text-[#645B50]">
            <span className="font-sans">कुल भाव स्कोर:</span>
            <span className="text-[#1C1814] font-semibold">{d.savBindus} बिंदु</span>
          </div>
        </div>
      )}
    </div>
  );
};

interface AshtakavargaStrengthTrendsProps {
  /** 'dashboard' renders standalone white card on Kundali Overview; 'embedded' renders parchment panel inside AshtakavargaChartSection */
  variant?: 'dashboard' | 'embedded';
  selectedHouseNum?: number;
  onSelectHouse?: (houseNumber: number) => void;
  onOpenFullAshtakavarga?: () => void;
}

export const AshtakavargaStrengthTrends: React.FC<
  AshtakavargaStrengthTrendsProps
> = ({
  variant = 'dashboard',
  selectedHouseNum,
  onSelectHouse,
  onOpenFullAshtakavarga,
}) => {
  const { profile, ashtakavargaReport, kundali } = useUserProfile();
  const [mode, setMode] = useState<TrendChartMode>('sav');
  const [showQuadrantBaseline, setShowQuadrantBaseline] = useState<boolean>(true);
  const [selectedPlanets, setSelectedPlanets] = useState<AshtakavargaPlanetKey[]>([
    'jupiter',
    'saturn',
    'venus',
  ]);
  const [localSelectedHouse, setLocalSelectedHouse] = useState<number | null>(null);

  const activeHouseNum = selectedHouseNum ?? localSelectedHouse;

  const {
    trendData,
    peakHouse,
    lowHouse,
    spread,
    yMin,
    yMax,
    quadrantStats,
    strongestQuadrant,
    trajectoryProfileHi,
  } = useMemo(() => {
    const houses = ashtakavargaReport.houses;
    const maxSav = Math.max(...houses.map((h) => h.savBindus));
    const minSav = Math.min(...houses.map((h) => h.savBindus));

    const qStats = LIFE_QUADRANTS.map((q) => {
      const qHouses = houses.filter((h) =>
        (q.houses as readonly number[]).includes(h.houseNumber)
      );
      const avg =
        Math.round(
          (qHouses.reduce((acc, h) => acc + h.savBindus, 0) /
            Math.max(1, qHouses.length)) *
            10
        ) / 10;
      return { ...q, avg };
    });

    const quadrantAvgByHouse = new Map<number, number>();
    for (const q of qStats) {
      for (const hn of q.houses) {
        quadrantAvgByHouse.set(hn, q.avg);
      }
    }

    const data: TrendDatum[] = houses.map((h) => {
      const scoreByPlanet: Record<AshtakavargaPlanetKey, number> = {
        sun: 0,
        moon: 0,
        mars: 0,
        mercury: 0,
        jupiter: 0,
        venus: 0,
        saturn: 0,
      };
      for (const ps of h.planetScores) {
        scoreByPlanet[ps.key] = ps.bindus;
      }
      const bestPlanet = [...h.planetScores].sort((a, b) => b.bindus - a.bindus)[0];

      return {
        houseNumber: h.houseNumber,
        shortLabelHi: `भा.${h.houseNumber}`,
        titleHi: h.titleHi,
        rashiNameHi: h.rashiNameHi,
        domainHi: h.domainHi,
        savBindus: h.savBindus,
        quadrantAvg: quadrantAvgByHouse.get(h.houseNumber) ?? 28,
        deltaFromIdeal: h.savBindus - IDEAL_SAV_LINE,
        tier: h.tier,
        tierLabelHi: h.tierLabelHi,
        outcomeHi: h.outcomeHi,
        isPeak: h.savBindus === maxSav,
        isLow: h.savBindus === minSav,
        topPlanetHi: bestPlanet
          ? `${bestPlanet.symbol} ${bestPlanet.nameHi} (${bestPlanet.bindus}/8)`
          : '',
        ...scoreByPlanet,
      };
    });

    const sortedDesc = [...data].sort(
      (a, b) => b.savBindus - a.savBindus || a.houseNumber - b.houseNumber
    );
    const peak = sortedDesc[0] ?? data[0];
    const low = sortedDesc[sortedDesc.length - 1] ?? data[0];
    const range = peak.savBindus - low.savBindus;

    const topQuad = [...qStats].sort((a, b) => b.avg - a.avg)[0] ?? qStats[0];

    const trajProfile =
      range <= 10
        ? 'समरस व संतुलित जीवन-प्रवाह'
        : range <= 16
        ? 'स्पष्ट शिखर व क्रमिक संतुलन'
        : 'तीव्र शिखर–न्यूनतम केंद्रित प्रवाह';

    return {
      trendData: data,
      peakHouse: peak,
      lowHouse: low,
      spread: range,
      yMin: Math.max(10, Math.floor((minSav - 4) / 2) * 2),
      yMax: Math.min(48, Math.ceil((maxSav + 4) / 2) * 2),
      quadrantStats: qStats,
      strongestQuadrant: topQuad,
      trajectoryProfileHi: trajProfile,
    };
  }, [ashtakavargaReport.houses]);

  const inspectedDatum = useMemo(() => {
    if (activeHouseNum === null) return peakHouse;
    return trendData.find((d) => d.houseNumber === activeHouseNum) ?? peakHouse;
  }, [activeHouseNum, trendData, peakHouse]);

  const handleSelectHouse = (houseNum: number) => {
    if (onSelectHouse) {
      onSelectHouse(houseNum);
    } else {
      setLocalSelectedHouse((prev) => (prev === houseNum ? null : houseNum));
    }
  };

  const handleTogglePlanet = (key: AshtakavargaPlanetKey) => {
    setSelectedPlanets((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev; // Keep at least 1 planet plotted
        return prev.filter((k) => k !== key);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), key];
      }
      return [...prev, key];
    });
  };

  const isDashboard = variant === 'dashboard';
  const ownerPrefix = profile.name.trim() ? `${profile.name.trim()} · ` : '';

  return (
    <article
      id={isDashboard ? 'ashtakavarga-strength-trends' : 'ashtakavarga-trend-panel'}
      aria-labelledby={
        isDashboard ? 'av-trends-dashboard-heading' : 'av-trends-embedded-heading'
      }
      className={
        isDashboard
          ? 'p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg space-y-5 scroll-mt-24'
          : 'p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-5'
      }
    >
      {/* Header Row & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              अष्टकवर्ग शक्ति प्रवृत्ति · १२-भाव जीवन संभावना रेखा-ग्राफ़
            </span>
          </p>
          <h3
            id={
              isDashboard
                ? 'av-trends-dashboard-heading'
                : 'av-trends-embedded-heading'
            }
            className="font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            १२ भावों में ग्रह-सहयोग का शिखर व उतार–चढ़ाव प्रवाह
          </h3>
          <p className="text-xs text-[#645B50] font-mono tabular-nums">
            {ownerPrefix}
            {kundali.lagnaRashiNameHi} लग्न · कुल {ashtakavargaReport.totalSavBindus} बिंदु ·{' '}
            {trajectoryProfileHi}
          </p>
        </div>

        {/* Interactive Mode Switcher + Optional Full Ashtakavarga Link */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-end shrink-0">
          <div
            role="tablist"
            aria-label="शक्ति प्रवृत्ति रेखा प्रकार"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'sav'}
              onClick={() => setMode('sav')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'sav'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              सर्वाष्टक प्रवाह (12 भाव)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'planets'}
              onClick={() => setMode('planets')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'planets'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              ग्रह-वार रेखा (0–8)
            </button>
          </div>

          {isDashboard && onOpenFullAshtakavarga && (
            <button
              type="button"
              onClick={onOpenFullAshtakavarga}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>पूर्ण अष्टकवर्ग</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Trajectory KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => handleSelectHouse(peakHouse.houseNumber)}
          className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
            isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
          } ${
            activeHouseNum === peakHouse.houseNumber
              ? 'border-[#1B6B46]'
              : 'border-[#E4DDD1] hover:border-[#1B6B46]'
          }`}
        >
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B6B46]">
            <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>शिखर सहयोग (Peak)</span>
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1B6B46]">
            {peakHouse.savBindus} बिंदु
          </p>
          <p className="text-[11px] text-[#645B50] truncate">
            भाव {peakHouse.houseNumber} · {peakHouse.titleHi}
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleSelectHouse(lowHouse.houseNumber)}
          className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
            isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
          } ${
            activeHouseNum === lowHouse.houseNumber
              ? 'border-[#9F2B2B]'
              : 'border-[#E4DDD1] hover:border-[#9F2B2B]'
          }`}
        >
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9F2B2B]">
            <TrendingDown className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>न्यूनतम बिंदु (Low)</span>
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#9F2B2B]">
            {lowHouse.savBindus} बिंदु
          </p>
          <p className="text-[11px] text-[#645B50] truncate">
            भाव {lowHouse.houseNumber} · {lowHouse.titleHi}
          </p>
        </button>

        <div
          className={`p-3 rounded-md border border-[#E4DDD1] ${
            isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
          }`}
        >
          <p className="text-[11px] text-[#645B50]">प्रबल जीवन-चरण</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1C1814]">
            {strongestQuadrant.avg} औसत
          </p>
          <p className="text-[11px] text-[#645B50] truncate">
            {strongestQuadrant.labelHi}
          </p>
        </div>

        <div
          className={`p-3 rounded-md border border-[#E4DDD1] ${
            isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
          }`}
        >
          <p className="text-[11px] text-[#645B50]">शिखर–न्यूनतम विस्तार</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#B83B1D]">
            {spread} बिंदु
          </p>
          <p className="text-[11px] text-[#645B50] truncate">
            सबल (≥30): {ashtakavargaReport.strongHouses.length} · सचेत (≤24):{' '}
            {ashtakavargaReport.effortHouses.length}
          </p>
        </div>
      </div>

      {/* Mode-Specific Controls */}
      {mode === 'sav' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#B83B1D]" aria-hidden="true" />
              <span>सर्वाष्टकवर्ग प्रवाह रेखा</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1B6B46]" aria-hidden="true" />
              <span>शिखर (≥30 क्षेत्र)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#9F2B2B]" aria-hidden="true" />
              <span>न्यूनतम (≤24 क्षेत्र)</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowQuadrantBaseline((prev) => !prev)}
            aria-pressed={showQuadrantBaseline}
            className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showQuadrantBaseline
                ? 'bg-[#F3EFE7] border-[#B83B1D]/50 text-[#1C1814]'
                : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            {showQuadrantBaseline ? 'चरण औसत रेखा: चालू' : 'चरण औसत रेखा: बंद'}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#645B50]">
            तुलना हेतु अधिकतम ३ ग्रह चुनें (प्रत्येक भाव में ०–८ बिंदु):
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {PLANET_ORDER.map((key) => {
              const meta = PLANET_LINE_STYLES[key];
              const active = selectedPlanets.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTogglePlanet(key)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FFFFFF] text-[#1C1814]'
                      : 'bg-[#F3EFE7]/60 border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                  }`}
                  style={active ? { borderColor: meta.color } : undefined}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: active ? meta.color : '#C8BCA8',
                    }}
                    aria-hidden="true"
                  />
                  <span>
                    {meta.symbol} {meta.nameHi}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Recharts Line Chart Container */}
      <div
        className={`w-full h-[270px] sm:h-[290px] pt-2 px-1 sm:px-2 rounded-md border border-[#E4DDD1] ${
          isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
        }`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={trendData}
            margin={{ top: 16, right: 18, left: -14, bottom: 6 }}
            onClick={(state) => {
              const idx =
                typeof state?.activeTooltipIndex === 'number'
                  ? state.activeTooltipIndex
                  : -1;
              if (idx >= 0 && trendData[idx]) {
                handleSelectHouse(trendData[idx].houseNumber);
              }
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#E4DDD1"
            />

            {mode === 'sav' && (
              <>
                <ReferenceArea
                  y1={30}
                  y2={yMax}
                  fill="#1B6B46"
                  fillOpacity={0.07}
                />
                <ReferenceArea
                  y1={yMin}
                  y2={24}
                  fill="#9F2B2B"
                  fillOpacity={0.06}
                />
              </>
            )}

            <XAxis
              dataKey="shortLabelHi"
              tick={{ fill: '#645B50', fontSize: 11 }}
              axisLine={{ stroke: '#D4CBB9' }}
              tickLine={false}
              dy={4}
            />
            <YAxis
              domain={mode === 'sav' ? [yMin, yMax] : [0, 8]}
              ticks={mode === 'sav' ? undefined : [0, 2, 4, 6, 8]}
              tick={{ fill: '#645B50', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              content={
                <CustomTrendTooltip
                  mode={mode}
                  selectedPlanets={selectedPlanets}
                />
              }
              cursor={{ stroke: '#B83B1D', strokeDasharray: '3 3', strokeOpacity: 0.5 }}
            />

            {mode === 'sav' ? (
              <>
                <ReferenceLine
                  y={IDEAL_SAV_LINE}
                  stroke="#1C1814"
                  strokeDasharray="4 4"
                  strokeOpacity={0.55}
                  label={{
                    value: 'आदर्श औसत 28',
                    position: 'insideTopRight',
                    fill: '#645B50',
                    fontSize: 10,
                  }}
                />

                {showQuadrantBaseline && (
                  <Line
                    type="step"
                    dataKey="quadrantAvg"
                    name="चरण औसत"
                    stroke="#8A7D6B"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    dot={false}
                    activeDot={false}
                    isAnimationActive={true}
                    animationDuration={450}
                  />
                )}

                <Line
                  type="monotone"
                  dataKey="savBindus"
                  name="सर्वाष्टक बल"
                  stroke="#B83B1D"
                  strokeWidth={2.5}
                  isAnimationActive={true}
                  animationDuration={550}
                  dot={(dotProps) => {
                    const { cx, cy, payload } = dotProps as {
                      cx?: number;
                      cy?: number;
                      payload?: TrendDatum;
                    };
                    if (
                      typeof cx !== 'number' ||
                      typeof cy !== 'number' ||
                      !payload
                    ) {
                      return <g key="empty" />;
                    }
                    const isSelected = activeHouseNum === payload.houseNumber;
                    const fill = payload.isPeak
                      ? '#1B6B46'
                      : payload.isLow
                      ? '#9F2B2B'
                      : payload.tier === 'strong'
                      ? '#1B6B46'
                      : payload.tier === 'balanced'
                      ? '#B57B1B'
                      : '#B83B1D';
                    const radius =
                      payload.isPeak || payload.isLow || isSelected ? 6 : 4;

                    return (
                      <g
                        key={`dot-${payload.houseNumber}`}
                        className="cursor-pointer"
                        onClick={() => handleSelectHouse(payload.houseNumber)}
                      >
                        {(payload.isPeak || payload.isLow || isSelected) && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={radius + 3.5}
                            fill="none"
                            stroke={isSelected ? '#1C1814' : fill}
                            strokeWidth={isSelected ? 1.8 : 1.2}
                            strokeOpacity={0.65}
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={radius}
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeWidth={1.5}
                        />
                      </g>
                    );
                  }}
                  activeDot={{
                    r: 7,
                    fill: '#1C1814',
                    stroke: '#FFFFFF',
                    strokeWidth: 2,
                  }}
                />
              </>
            ) : (
              <>
                <ReferenceLine
                  y={IDEAL_BAV_LINE}
                  stroke="#1C1814"
                  strokeDasharray="4 4"
                  strokeOpacity={0.5}
                  label={{
                    value: '4 संतुलित',
                    position: 'insideTopRight',
                    fill: '#645B50',
                    fontSize: 10,
                  }}
                />
                {selectedPlanets.map((key) => {
                  const meta = PLANET_LINE_STYLES[key];
                  return (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      name={meta.nameHi}
                      stroke={meta.color}
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: meta.color, stroke: '#FFFFFF', strokeWidth: 1.2 }}
                      activeDot={{ r: 6, fill: meta.color, stroke: '#FFFFFF', strokeWidth: 2 }}
                      isAnimationActive={true}
                      animationDuration={450}
                    />
                  );
                })}
              </>
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 4 Life-Phase Trajectory Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        {quadrantStats.map((q) => {
          const isTop = q.id === strongestQuadrant.id;
          return (
            <div
              key={q.id}
              className={`px-3 py-2.5 rounded-md border ${
                isTop
                  ? 'bg-[#EDF6F0]/60 border-[#1B6B46]/40'
                  : isDashboard
                  ? 'bg-[#FAF8F4] border-[#E4DDD1]'
                  : 'bg-[#FFFFFF] border-[#E4DDD1]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#1C1814] truncate">
                  {q.labelHi}
                </span>
                <span
                  className={`font-mono font-bold tabular-nums shrink-0 ${
                    q.avg >= 28 ? 'text-[#1B6B46]' : 'text-[#9F2B2B]'
                  }`}
                >
                  {q.avg}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
                {q.themeHi}
              </p>
            </div>
          );
        })}
      </div>

      {/* Focused House Trajectory Insight Footer */}
      {inspectedDatum && (
        <div className="pt-3.5 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs leading-relaxed">
          <div className="flex items-start gap-2.5 min-w-0">
            <Compass
              className="w-4 h-4 text-[#B83B1D] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-semibold text-[#1C1814]">
                चयनित बिंदु · भाव {inspectedDatum.houseNumber} ({inspectedDatum.titleHi} ·{' '}
                {inspectedDatum.rashiNameHi}) —{' '}
                <span
                  className={`font-mono tabular-nums ${
                    inspectedDatum.savBindus >= 30
                      ? 'text-[#1B6B46]'
                      : inspectedDatum.savBindus <= 24
                      ? 'text-[#9F2B2B]'
                      : 'text-[#8A5A12]'
                  }`}
                >
                  {inspectedDatum.savBindus} बिंदु ({inspectedDatum.tierLabelHi})
                </span>
              </p>
              <p className="mt-0.5 text-[#645B50]">{inspectedDatum.outcomeHi}</p>
            </div>
          </div>

          <p className="text-[11px] text-[#645B50] shrink-0 whitespace-nowrap">
            विवरण देखने हेतु किसी भी बिंदु पर क्लिक करें
          </p>
        </div>
      )}
    </article>
  );
};
