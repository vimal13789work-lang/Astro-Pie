import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useUserProfile } from '../context/UserProfileContext';
import { HouseSavSummary } from '../lib/ashtakavarga';

interface AshtakavargaPerformanceScorecardProps {
  onOpenFullAshtakavarga: () => void;
}

type ScorecardChartMode = 'benchmark' | 'compare';

const IDEAL_HOUSE_BINDUS = 28;

interface HouseBarDatum {
  houseNumber: number;
  labelHi: string;
  titleHi: string;
  rashiNameHi: string;
  domainHi: string;
  savBindus: number;
  idealBindus: number;
  deltaFromIdeal: number;
  tier: HouseSavSummary['tier'];
  tierLabelHi: string;
  outcomeHi: string;
  fill: string;
}

interface ScorecardTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: HouseBarDatum }>;
}

const ScorecardTooltip: React.FC<ScorecardTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const deltaPositive = d.deltaFromIdeal >= 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 shadow-md max-w-[240px]">
      <p className="text-xs font-semibold text-[#1C1814]">
        भाव {d.houseNumber} · {d.titleHi} ({d.rashiNameHi})
      </p>
      <p className="mt-0.5 text-[11px] text-[#645B50]">{d.domainHi}</p>

      <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-xs font-mono tabular-nums">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#645B50]">प्राप्त बल:</span>
          <strong className="text-[#1C1814]">{d.savBindus} बिंदु</strong>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#645B50]">आदर्श मानक:</span>
          <span className="text-[#645B50]">{d.idealBindus} बिंदु</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#645B50]">अंतर:</span>
          <strong className={deltaPositive ? 'text-[#1B6B46]' : 'text-[#9F2B2B]'}>
            {deltaPositive ? `+${d.deltaFromIdeal}` : d.deltaFromIdeal} बिंदु
          </strong>
        </div>
      </div>

      <p className="mt-1.5 text-[11px] font-medium" style={{ color: d.fill }}>
        स्थिति: {d.tierLabelHi}
      </p>
    </div>
  );
};

export const AshtakavargaPerformanceScorecard: React.FC<
  AshtakavargaPerformanceScorecardProps
> = ({ onOpenFullAshtakavarga }) => {
  const { ashtakavargaReport, kundali } = useUserProfile();
  const [chartMode, setChartMode] = useState<ScorecardChartMode>('benchmark');
  const [selectedHouseNum, setSelectedHouseNum] = useState<number | null>(null);

  const { chartData, maxVal, aboveIdealCount, performanceGradeHi, performanceScorePct } =
    useMemo(() => {
      const data: HouseBarDatum[] = ashtakavargaReport.houses.map((h) => {
        const fill =
          h.tier === 'strong'
            ? '#1B6B46'
            : h.tier === 'balanced'
            ? '#B57B1B'
            : '#B83B1D';
        return {
          houseNumber: h.houseNumber,
          labelHi: `भा.${h.houseNumber}`,
          titleHi: h.titleHi,
          rashiNameHi: h.rashiNameHi,
          domainHi: h.domainHi,
          savBindus: h.savBindus,
          idealBindus: IDEAL_HOUSE_BINDUS,
          deltaFromIdeal: h.savBindus - IDEAL_HOUSE_BINDUS,
          tier: h.tier,
          tierLabelHi: h.tierLabelHi,
          outcomeHi: h.outcomeHi,
          fill,
        };
      });

      const maxBindu = Math.max(40, ...data.map((d) => d.savBindus + 4));
      const aboveIdeal = data.filter((d) => d.savBindus >= IDEAL_HOUSE_BINDUS).length;

      // Natal chart potential index based on houses >= 28 + Kendra/Trikona pillar average
      const pillarAvg =
        (ashtakavargaReport.kendraAvg + ashtakavargaReport.trikonaAvg) / 2;
      const rawPct = Math.round(
        (aboveIdeal / 12) * 55 + Math.min(1, pillarAvg / 31) * 45
      );
      const clampedPct = Math.min(98, Math.max(42, rawPct));

      const grade =
        clampedPct >= 78
          ? 'उत्कृष्ट क्षमता'
          : clampedPct >= 62
          ? 'संतुलित व सुदृढ़'
          : 'विकासशील संभावना';

      return {
        chartData: data,
        maxVal: maxBindu,
        aboveIdealCount: aboveIdeal,
        performanceGradeHi: grade,
        performanceScorePct: clampedPct,
      };
    }, [ashtakavargaReport]);

  const activeHouse = useMemo(() => {
    if (selectedHouseNum === null) return null;
    return chartData.find((d) => d.houseNumber === selectedHouseNum) ?? null;
  }, [chartData, selectedHouseNum]);

  return (
    <article
      aria-labelledby="av-scorecard-heading"
      className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg space-y-4 flex flex-col justify-between"
    >
      {/* Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
              <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>अष्टकवर्ग प्रदर्शन स्कोरकार्ड · १२-भाव बनाम आदर्श बल (२८ बिंदु)</span>
            </p>
            <h3
              id="av-scorecard-heading"
              className="mt-1 font-display text-xl text-[#1C1814]"
            >
              जन्म कुंडली क्षमता एवं भाव-बल तुलना
            </h3>
          </div>

          <div
            role="group"
            aria-label="चार्ट तुलना शैली चुनें"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start"
          >
            <button
              type="button"
              onClick={() => setChartMode('benchmark')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'benchmark'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              मानक रेखा (28)
            </button>
            <button
              type="button"
              onClick={() => setChartMode('compare')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'compare'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              प्राप्त बनाम आदर्श
            </button>
          </div>
        </div>

        {/* 4-Column Quick Performance KPI Snapshot */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">समग्र क्षमता</p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#1B6B46]">
              {performanceScorePct}%
            </p>
            <p className="text-[10px] text-[#1C1814] truncate">{performanceGradeHi}</p>
          </div>

          <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">आदर्श से ऊपर (≥28)</p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#1C1814]">
              {aboveIdealCount} / 12
            </p>
            <p className="text-[10px] text-[#645B50]">
              अति सबल (30+): {ashtakavargaReport.strongHouses.length}
            </p>
          </div>

          <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">केंद्र / त्रिकोण औसत</p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#1C1814]">
              {ashtakavargaReport.kendraAvg} / {ashtakavargaReport.trikonaAvg}
            </p>
            <p className="text-[10px] text-[#645B50]">{kundali.lagnaRashiNameHi} लग्न</p>
          </div>

          <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">शीर्ष भाव स्कोर</p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#B83B1D]">
              {ashtakavargaReport.topThreeHouses[0]?.savBindus ?? 0} बिंदु
            </p>
            <p className="text-[10px] text-[#645B50] truncate">
              भाव {ashtakavargaReport.topThreeHouses[0]?.houseNumber ?? 1} (
              {ashtakavargaReport.topThreeHouses[0]?.rashiNameHi ?? ''})
            </p>
          </div>
        </div>

        {/* Recharts 12-House Bar Chart */}
        <div className="w-full h-[225px] pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 8, left: -18, bottom: 2 }}
              barGap={2}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E4DDD1"
              />
              <XAxis
                dataKey="labelHi"
                tick={{ fill: '#645B50', fontSize: 11 }}
                axisLine={{ stroke: '#D4CBB9' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, maxVal]}
                tick={{ fill: '#645B50', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<ScorecardTooltip />}
                cursor={{ fill: '#F3EFE7', opacity: 0.65 }}
              />
              <ReferenceLine
                y={IDEAL_HOUSE_BINDUS}
                stroke="#1C1814"
                strokeDasharray="4 3"
                strokeOpacity={0.55}
                label={{
                  value: 'आदर्श 28',
                  position: 'insideTopRight',
                  fill: '#645B50',
                  fontSize: 10,
                }}
              />
              {chartMode === 'compare' && (
                <Bar
                  dataKey="idealBindus"
                  name="आदर्श मानक (28)"
                  fill="#D8CFC0"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={14}
                />
              )}
              <Bar
                dataKey="savBindus"
                name="प्राप्त बिंदु"
                radius={[4, 4, 0, 0]}
                maxBarSize={chartMode === 'compare' ? 16 : 26}
                onClick={(entry) => {
                  const num = (entry as unknown as HouseBarDatum)?.houseNumber;
                  if (typeof num === 'number') {
                    setSelectedHouseNum((prev) => (prev === num ? null : num));
                  }
                }}
              >
                {chartData.map((item) => {
                  const isSelected =
                    selectedHouseNum === null || selectedHouseNum === item.houseNumber;
                  return (
                    <Cell
                      key={item.houseNumber}
                      fill={item.fill}
                      fillOpacity={isSelected ? 1 : 0.4}
                      className="cursor-pointer transition-opacity"
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quiet Color Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1B6B46]" aria-hidden="true" />
              <span>अति सबल (30+)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#B57B1B]" aria-hidden="true" />
              <span>संतुलित (25–29)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#B83B1D]" aria-hidden="true" />
              <span>सचेत (≤24)</span>
            </span>
            {chartMode === 'compare' && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D8CFC0]" aria-hidden="true" />
                <span>आदर्श (28)</span>
              </span>
            )}
          </div>
          <span>विस्तार हेतु किसी स्तंभ पर क्लिक करें</span>
        </div>
      </div>

      {/* Selected House Insight OR Footer CTA */}
      <div className="pt-3 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {activeHouse ? (
          <div className="text-xs leading-relaxed min-w-0">
            <p className="font-semibold text-[#1C1814]">
              भाव {activeHouse.houseNumber} ({activeHouse.titleHi} · {activeHouse.rashiNameHi}):{' '}
              <span className="font-mono tabular-nums" style={{ color: activeHouse.fill }}>
                {activeHouse.savBindus} बिंदु (
                {activeHouse.deltaFromIdeal >= 0
                  ? `+${activeHouse.deltaFromIdeal}`
                  : activeHouse.deltaFromIdeal}{' '}
                आदर्श से)
              </span>
            </p>
            <p className="mt-0.5 text-[#645B50] line-clamp-2">{activeHouse.outcomeHi}</p>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#645B50]">
            <Award className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
            <span>
              कुल <strong className="font-mono tabular-nums text-[#1C1814]">{ashtakavargaReport.totalSavBindus}</strong>{' '}
              बिंदु · २८+ मानक से ऊपर{' '}
              <strong className="font-mono tabular-nums text-[#1B6B46]">{aboveIdealCount}</strong>{' '}
              सबल भाव
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenFullAshtakavarga}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <span>पूर्ण अष्टकवर्ग ग्रिड देखें</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
