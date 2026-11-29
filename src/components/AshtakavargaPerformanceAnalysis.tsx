import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Radar as RadarIcon,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useUserProfile } from '../context/UserProfileContext';
import { HouseSavSummary } from '../lib/ashtakavarga';

type RadarViewMode = 'compare' | 'user-only';

const IDEAL_AVERAGE_BINDUS = 28;

const HOUSE_AXIS_SHORT_HI: Record<number, string> = {
  1: 'भा.1 लग्न',
  2: 'भा.2 धन',
  3: 'भा.3 पराक्रम',
  4: 'भा.4 सुख',
  5: 'भा.5 बुद्धि',
  6: 'भा.6 सेवा',
  7: 'भा.7 दांपत्य',
  8: 'भा.8 आयु',
  9: 'भा.9 भाग्य',
  10: 'भा.10 कर्म',
  11: 'भा.11 लाभ',
  12: 'भा.12 व्यय',
};

interface HouseRadarDatum {
  houseNumber: number;
  axisLabelHi: string;
  titleHi: string;
  rashiNameHi: string;
  domainHi: string;
  userBindus: number;
  idealBindus: number;
  delta: number;
  tier: HouseSavSummary['tier'];
  tierLabelHi: string;
  outcomeHi: string;
  strongPlanetsHi: string[];
  weakPlanetsHi: string[];
  topPlanetHi: string;
}

interface RadarTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: HouseRadarDatum }>;
  viewMode: RadarViewMode;
}

const RadarPerformanceTooltip: React.FC<RadarTooltipProps> = ({
  active,
  payload,
  viewMode,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const isPositive = d.delta >= 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 shadow-md max-w-[250px]">
      <p className="text-xs font-semibold text-[#1C1814]">
        भाव {d.houseNumber} · {d.titleHi} ({d.rashiNameHi})
      </p>
      <p className="mt-0.5 text-[11px] text-[#645B50]">{d.domainHi}</p>

      <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-xs font-mono tabular-nums">
        <div className="flex items-center justify-between gap-3">
          <span className="font-sans text-[#645B50]">आपकी कुंडली:</span>
          <strong className="text-[#B83B1D]">{d.userBindus} बिंदु</strong>
        </div>

        {viewMode === 'compare' && (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="font-sans text-[#645B50]">आदर्श औसत:</span>
              <span className="text-[#1B6B46] font-medium">
                {d.idealBindus} बिंदु
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-sans text-[#645B50]">आदर्श से अंतर:</span>
              <strong className={isPositive ? 'text-[#1B6B46]' : 'text-[#9F2B2B]'}>
                {isPositive ? `+${d.delta}` : d.delta} बिंदु
              </strong>
            </div>
          </>
        )}
      </div>

      <p className="mt-1.5 text-[11px] text-[#645B50]">
        स्थिति:{' '}
        <strong
          className={
            d.tier === 'strong'
              ? 'text-[#1B6B46]'
              : d.tier === 'balanced'
              ? 'text-[#8A5A12]'
              : 'text-[#9F2B2B]'
          }
        >
          {d.tierLabelHi}
        </strong>
        {d.topPlanetHi ? ` · शीर्ष ग्रह: ${d.topPlanetHi}` : ''}
      </p>
    </div>
  );
};

interface AshtakavargaPerformanceAnalysisProps {
  /** 'dashboard' renders standalone white archival card; 'embedded' renders parchment panel inside AshtakavargaChartSection */
  variant?: 'dashboard' | 'embedded';
  selectedHouseNum?: number;
  onSelectHouse?: (houseNumber: number) => void;
  onOpenFullAshtakavarga?: () => void;
}

export const AshtakavargaPerformanceAnalysis: React.FC<
  AshtakavargaPerformanceAnalysisProps
> = ({
  variant = 'dashboard',
  selectedHouseNum,
  onSelectHouse,
  onOpenFullAshtakavarga,
}) => {
  const { profile, ashtakavargaReport, kundali } = useUserProfile();
  const [viewMode, setViewMode] = useState<RadarViewMode>('compare');
  const [localSelectedHouse, setLocalSelectedHouse] = useState<number>(
    () => ashtakavargaReport.topThreeHouses[0]?.houseNumber ?? 1
  );

  const activeHouseNum = selectedHouseNum ?? localSelectedHouse;

  const {
    radarData,
    maxDomain,
    aboveIdealCount,
    peakHouse,
    lowHouse,
  } = useMemo(() => {
    const data: HouseRadarDatum[] = ashtakavargaReport.houses.map((h) => {
      const topPlanet = [...h.planetScores].sort((a, b) => b.bindus - a.bindus)[0];
      return {
        houseNumber: h.houseNumber,
        axisLabelHi: HOUSE_AXIS_SHORT_HI[h.houseNumber] ?? `भा.${h.houseNumber}`,
        titleHi: h.titleHi,
        rashiNameHi: h.rashiNameHi,
        domainHi: h.domainHi,
        userBindus: h.savBindus,
        idealBindus: IDEAL_AVERAGE_BINDUS,
        delta: h.savBindus - IDEAL_AVERAGE_BINDUS,
        tier: h.tier,
        tierLabelHi: h.tierLabelHi,
        outcomeHi: h.outcomeHi,
        strongPlanetsHi: h.strongPlanetsHi,
        weakPlanetsHi: h.weakPlanetsHi,
        topPlanetHi: topPlanet
          ? `${topPlanet.symbol} ${topPlanet.nameHi} (${topPlanet.bindus}/8)`
          : '',
      };
    });

    const maxScore = Math.max(36, ...data.map((d) => d.userBindus));
    const domainTop = Math.ceil((maxScore + 4) / 4) * 4;
    const aboveIdeal = data.filter((d) => d.userBindus >= IDEAL_AVERAGE_BINDUS).length;
    const sortedDesc = [...data].sort(
      (a, b) => b.userBindus - a.userBindus || a.houseNumber - b.houseNumber
    );

    return {
      radarData: data,
      maxDomain: domainTop,
      aboveIdealCount: aboveIdeal,
      peakHouse: sortedDesc[0] ?? data[0],
      lowHouse: sortedDesc[sortedDesc.length - 1] ?? data[0],
    };
  }, [ashtakavargaReport.houses]);

  const activeHouse = useMemo(
    () =>
      radarData.find((d) => d.houseNumber === activeHouseNum) ??
      radarData[0],
    [radarData, activeHouseNum]
  );

  const handleSelectHouse = (houseNum: number) => {
    if (onSelectHouse) {
      onSelectHouse(houseNum);
    } else {
      setLocalSelectedHouse(houseNum);
    }
  };

  const isDashboard = variant === 'dashboard';
  const ownerPrefix = profile.name.trim() ? `${profile.name.trim()} · ` : '';

  return (
    <article
      id={
        isDashboard
          ? 'ashtakavarga-performance-radar'
          : 'ashtakavarga-radar-panel'
      }
      aria-labelledby={
        isDashboard
          ? 'av-radar-dashboard-heading'
          : 'av-radar-embedded-heading'
      }
      className={
        isDashboard
          ? 'p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg space-y-5 scroll-mt-24'
          : 'p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-5'
      }
    >
      {/* Header Row & Toggle View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <RadarIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              अष्टकवर्ग प्रदर्शन विश्लेषण · १२-भाव रडार चक्र बनाम आदर्श औसत (२८ बिंदु)
            </span>
          </p>
          <h3
            id={
              isDashboard
                ? 'av-radar-dashboard-heading'
                : 'av-radar-embedded-heading'
            }
            className="font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            १२ भावों का बिंदु वितरण एवं आदर्श संतुलन रडार
          </h3>
          <p className="text-xs text-[#645B50] font-mono tabular-nums">
            {ownerPrefix}
            {kundali.lagnaRashiNameHi} लग्न · कुल {ashtakavargaReport.totalSavBindus} बिंदु · आदर्श से ऊपर{' '}
            <strong className="text-[#1B6B46] font-semibold">{aboveIdealCount}/12</strong> भाव
          </p>
        </div>

        {/* Toggle View Control: Compare with Ideal vs User Chart Only */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-end shrink-0">
          <div
            role="tablist"
            aria-label="अष्टकवर्ग रडार दृश्य बदलें"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'compare'}
              onClick={() => setViewMode('compare')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'compare'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              आदर्श औसत से तुलना (28)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'user-only'}
              onClick={() => setViewMode('user-only')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'user-only'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              केवल मेरी कुंडली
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

      {/* Main 12-Column Split: Left 7 Cols (12-Axis Radar Chart) + Right 5 Cols (Interactive House Delta Inspector) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 7 Columns: Recharts 12-House Radar Chart */}
        <div
          className={`lg:col-span-7 p-4 rounded-md border border-[#E4DDD1] flex flex-col justify-between ${
            isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
          }`}
        >
          {/* Quiet Inline Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50] mb-1">
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-2 rounded-xs bg-[#B83B1D]/30 border border-[#B83B1D]"
                  aria-hidden="true"
                />
                <span className="text-[#1C1814] font-medium">आपकी कुंडली (प्राप्त बिंदु)</span>
              </span>
              {viewMode === 'compare' && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-2 rounded-xs bg-[#1B6B46]/15 border border-dashed border-[#1B6B46]"
                    aria-hidden="true"
                  />
                  <span className="text-[#1B6B46] font-medium">आदर्श औसत (28 बिंदु / भाव)</span>
                </span>
              )}
            </div>
            <span className="font-mono tabular-nums">अधिकतम स्केल: {maxDomain}</span>
          </div>

          {/* 12-Axis Polar Radar Chart */}
          <div className="w-full h-[310px] sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="74%"
                data={radarData}
              >
                <PolarGrid stroke="#D8CFC0" strokeDasharray="3 3" />
                <PolarAngleAxis
                  dataKey="axisLabelHi"
                  tick={{ fill: '#1C1814', fontSize: 11, fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, maxDomain]}
                  tickCount={5}
                  tick={{ fill: '#645B50', fontSize: 10 }}
                  axisLine={false}
                />
                <Tooltip
                  content={<RadarPerformanceTooltip viewMode={viewMode} />}
                />
                {viewMode === 'compare' && (
                  <Radar
                    name="आदर्श औसत (28)"
                    dataKey="idealBindus"
                    stroke="#1B6B46"
                    strokeWidth={1.75}
                    strokeDasharray="5 3"
                    fill="#1B6B46"
                    fillOpacity={0.09}
                    dot={false}
                    isAnimationActive={true}
                    animationDuration={400}
                  />
                )}
                <Radar
                  name="आपकी कुंडली"
                  dataKey="userBindus"
                  stroke="#B83B1D"
                  strokeWidth={2.25}
                  fill="#B83B1D"
                  fillOpacity={0.22}
                  dot={{ r: 3.5, fill: '#B83B1D', stroke: '#FFFFFF', strokeWidth: 1.2 }}
                  activeDot={{ r: 6, fill: '#1C1814', stroke: '#FFFFFF', strokeWidth: 2 }}
                  isAnimationActive={true}
                  animationDuration={500}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Compact Reading Guide below Radar */}
          <p className="mt-1 pt-2.5 border-t border-[#E4DDD1] text-[11px] text-[#645B50] leading-relaxed">
            {viewMode === 'compare'
              ? 'जहाँ सिंदूरी रेखा हरे आदर्श वृत्त (28) से बाहर निकलती है, वहाँ आपको स्वाभाविक ग्रह-सहयोग अधिक प्राप्त है; भीतर की ओर झुकाव वाले भावों में सचेत प्रयास लाभदायक रहता है।'
              : 'यह एकल रडार आकृति आपके १२ भावों के वास्तविक अष्टकवर्ग बल का संतुलन दिखाती है। आदर्श २८-बिंदु मानक से तुलना करने हेतु ऊपर "आदर्श औसत से तुलना" चुनें।'}
          </p>
        </div>

        {/* Right 5 Columns: Quick Peak/Low KPIs + 12-House Interactive Selector + Detail Card */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          {/* Top Peak vs Low Comparison Strip */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSelectHouse(peakHouse.houseNumber)}
              className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                isDashboard ? 'bg-[#FAF8F4]' : 'bg-[#FFFFFF]'
              } ${
                activeHouse.houseNumber === peakHouse.houseNumber
                  ? 'border-[#1B6B46]'
                  : 'border-[#E4DDD1] hover:border-[#1B6B46]'
              }`}
            >
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B6B46]">
                <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>सर्वाधिक अधिशेष</span>
              </p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1B6B46]">
                {peakHouse.userBindus} बिंदु
                <span className="ml-1.5 text-xs font-medium">
                  ({peakHouse.delta >= 0 ? `+${peakHouse.delta}` : peakHouse.delta})
                </span>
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
                activeHouse.houseNumber === lowHouse.houseNumber
                  ? 'border-[#9F2B2B]'
                  : 'border-[#E4DDD1] hover:border-[#9F2B2B]'
              }`}
            >
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9F2B2B]">
                <TrendingDown className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>सर्वाधिक न्यून भाव</span>
              </p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#9F2B2B]">
                {lowHouse.userBindus} बिंदु
                <span className="ml-1.5 text-xs font-medium">
                  ({lowHouse.delta >= 0 ? `+${lowHouse.delta}` : lowHouse.delta})
                </span>
              </p>
              <p className="text-[11px] text-[#645B50] truncate">
                भाव {lowHouse.houseNumber} · {lowHouse.titleHi}
              </p>
            </button>
          </div>

          {/* 12-House Interactive Selector Grid (with live delta vs 28) */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#645B50]">
              किसी भी भाव पर क्लिक कर तुलनात्मक विश्लेषण देखें:
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-1.5">
              {radarData.map((d) => {
                const isSel = activeHouse.houseNumber === d.houseNumber;
                const isAbove = d.delta >= 0;
                return (
                  <button
                    key={d.houseNumber}
                    type="button"
                    onClick={() => handleSelectHouse(d.houseNumber)}
                    aria-pressed={isSel}
                    className={`px-2 py-1.5 min-h-[42px] rounded border text-left transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                        : isDashboard
                        ? 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                      <span className="font-semibold">भा.{d.houseNumber}</span>
                      <span className="font-bold">{d.userBindus}</span>
                    </div>
                    <p
                      className={`text-[10px] font-mono tabular-nums ${
                        isSel
                          ? 'text-[#E4DDD1]'
                          : isAbove
                          ? 'text-[#1B6B46]'
                          : 'text-[#9F2B2B]'
                      }`}
                    >
                      {isAbove ? `+${d.delta}` : d.delta} बनाम 28
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected House Comparative Insight Box */}
          <div
            className={`p-4 rounded-md border border-[#E4DDD1] space-y-2.5 ${
              isDashboard ? 'bg-[#F3EFE7]' : 'bg-[#FFFFFF]'
            }`}
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
              <div className="min-w-0">
                <p className="text-[11px] text-[#645B50]">
                  चयनित भाव तुलना · {activeHouse.rashiNameHi} राशि
                </p>
                <p className="mt-0.5 font-display text-lg text-[#1C1814] leading-snug">
                  भाव {activeHouse.houseNumber} · {activeHouse.titleHi}
                </p>
              </div>
              <div className="text-right shrink-0 font-mono tabular-nums">
                <p className="text-base font-bold text-[#1C1814]">
                  {activeHouse.userBindus} / 28
                </p>
                <p
                  className={`text-[11px] font-semibold ${
                    activeHouse.delta >= 0 ? 'text-[#1B6B46]' : 'text-[#9F2B2B]'
                  }`}
                >
                  {activeHouse.delta >= 0
                    ? `+${activeHouse.delta} आदर्श से ऊपर`
                    : `${activeHouse.delta} आदर्श से कम`}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#1C1814] leading-relaxed">
              {activeHouse.outcomeHi}
            </p>

            <div className="pt-2 border-t border-[#E4DDD1] flex items-start gap-2 text-[11px] text-[#645B50]">
              <Compass
                className="w-3.5 h-3.5 text-[#B83B1D] mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                {activeHouse.strongPlanetsHi.length > 0 ? (
                  <>
                    प्रबल ग्रह:{' '}
                    <strong className="text-[#1B6B46] font-medium">
                      {activeHouse.strongPlanetsHi.join(', ')}
                    </strong>
                  </>
                ) : (
                  <>जीवन क्षेत्र: {activeHouse.domainHi}</>
                )}
                {activeHouse.weakPlanetsHi.length > 0 && (
                  <>
                    {' '}· अल्प सहयोग:{' '}
                    <strong className="text-[#9F2B2B] font-medium">
                      {activeHouse.weakPlanetsHi.join(', ')}
                    </strong>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
