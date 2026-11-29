import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Droplets, Flame, Mountain, Wind } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';

type ElementId = 'agni' | 'prithvi' | 'vayu' | 'jal';

interface PlanetPlacement {
  planetHi: string;
  rashiHi: string;
  house: number;
}

interface ElementBucket {
  id: ElementId;
  index: 0 | 1 | 2 | 3;
  nameHi: string;
  shortNameHi: string;
  signsHi: string;
  color: string;
  count: number;
  pct: number;
  planetsHi: string[];
  placements: PlanetPlacement[];
  traitHi: string;
  balanceTipHi: string;
  lowElementTipHi: string;
}

const ELEMENT_META: Record<
  0 | 1 | 2 | 3,
  {
    id: ElementId;
    nameHi: string;
    shortNameHi: string;
    signsHi: string;
    color: string;
    traitHi: string;
    balanceTipHi: string;
    lowElementTipHi: string;
  }
> = {
  0: {
    id: 'agni',
    nameHi: 'अग्नि तत्व',
    shortNameHi: 'अग्नि',
    signsHi: 'मेष · सिंह · धनु',
    color: '#B83B1D',
    traitHi: 'उत्साह, आत्मविश्वास, नेतृत्व, साहस और त्वरित पहल की प्रबल ऊर्जा।',
    balanceTipHi: 'शीतल जल, संयम और शांत प्राणायाम से अपनी प्रबल ऊर्जा को रचनात्मक दिशा दें।',
    lowElementTipHi: 'प्रातः सूर्य दर्शन, नियमित व्यायाम और छोटे निर्णयों में पहल कर अग्नि तत्व को जाग्रत करें।',
  },
  1: {
    id: 'prithvi',
    nameHi: 'पृथ्वी तत्व',
    shortNameHi: 'पृथ्वी',
    signsHi: 'वृषभ · कन्या · मकर',
    color: '#8A5A12',
    traitHi: 'स्थिरता, व्यावहारिक दृष्टिकोण, धैर्य, अनुशासन और ठोस कार्य-निर्माण की क्षमता।',
    balanceTipHi: 'नियमित गतिशीलता और नए विचारों के प्रति सहज लचीलापन बनाए रखें।',
    lowElementTipHi: 'नियत दिनचर्या, लिखित योजना और प्रकृति के संपर्क से जीवन में स्थिरता बढ़ाएँ।',
  },
  2: {
    id: 'vayu',
    nameHi: 'वायु तत्व',
    shortNameHi: 'वायु',
    signsHi: 'मिथुन · तुला · कुम्भ',
    color: '#2B6E8A',
    traitHi: 'बौद्धिक जिज्ञासा, प्रभावी संवाद, सामाजिक सामंजस्य और नवीन दृष्टिकोण।',
    balanceTipHi: 'एकाग्रता के लिए एक समय पर एक लक्ष्य चुनें और शांत ध्यान का अभ्यास करें।',
    lowElementTipHi: 'स्वाध्याय, खुले संवाद और नए विषयों के अध्ययन से वैचारिक प्रवाह सशक्त करें।',
  },
  3: {
    id: 'jal',
    nameHi: 'जल तत्व',
    shortNameHi: 'जल',
    signsHi: 'कर्क · वृश्चिक · मीन',
    color: '#1B6B46',
    traitHi: 'गहरी संवेदनशीलता, अंतर्ज्ञान, करुणा, कल्पनाशीलता और संबंधों के प्रति निष्ठा।',
    balanceTipHi: 'भावनात्मक सीमाएँ स्पष्ट रखें और प्रातः सूर्य प्रकाश में समय बिताएँ।',
    lowElementTipHi: 'ध्यान, संगीत और अपनों के साथ आत्मीय संवाद से भावनात्मक सहजता पोषित करें।',
  },
};

function renderElementIcon(id: ElementId, color: string) {
  const props = {
    className: 'w-3.5 h-3.5 shrink-0',
    style: { color },
    'aria-hidden': true as const,
  };
  if (id === 'agni') return <Flame {...props} />;
  if (id === 'prithvi') return <Mountain {...props} />;
  if (id === 'vayu') return <Wind {...props} />;
  return <Droplets {...props} />;
}

interface ElementTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ElementBucket }>;
}

const ElementPieTooltip: React.FC<ElementTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 shadow-sm max-w-[240px]">
      <div className="flex items-center gap-2">
        <span
          className="w-2.5 h-2.5 rounded-xs shrink-0"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <p className="text-xs font-semibold text-[#1C1814]">{item.nameHi}</p>
      </div>
      <p className="mt-0.5 text-[11px] text-[#645B50]">{item.signsHi}</p>
      <p className="mt-1 font-mono text-xs tabular-nums text-[#1C1814]">
        {item.count} / 9 नवग्रह ({item.pct}%)
      </p>
      <p className="mt-1 text-[11px] text-[#645B50] leading-relaxed">
        {item.placements.length > 0
          ? item.placements.map((p) => `${p.planetHi} (${p.rashiHi})`).join(', ')
          : 'इस तत्व में कोई ग्रह स्थित नहीं'}
      </p>
    </div>
  );
};

export const ElementalBalanceDonutWidget: React.FC = () => {
  const { kundali } = useUserProfile();
  const [selectedId, setSelectedId] = useState<ElementId | null>(null);

  const { buckets, chartSlices, dominant, weakest, lagnaElement } = useMemo(() => {
    const groups: Record<0 | 1 | 2 | 3, PlanetPlacement[]> = {
      0: [],
      1: [],
      2: [],
      3: [],
    };

    for (const p of kundali.planets) {
      const idx = (p.rashiIndex % 4) as 0 | 1 | 2 | 3;
      groups[idx].push({
        planetHi: p.nameHi,
        rashiHi: p.rashiNameHi,
        house: p.house,
      });
    }

    const total = Math.max(1, kundali.planets.length);
    const list: ElementBucket[] = ([0, 1, 2, 3] as const).map((idx) => {
      const meta = ELEMENT_META[idx];
      const placements = groups[idx];
      const count = placements.length;
      return {
        ...meta,
        index: idx,
        count,
        pct: Math.round((count / total) * 100),
        planetsHi: placements.map((item) => item.planetHi),
        placements,
      };
    });

    const sortedDesc = [...list].sort((a, b) => b.count - a.count);
    const sortedAsc = [...list].sort((a, b) => a.count - b.count);
    const lagnaElemIdx = (kundali.lagnaRashiIndex % 4) as 0 | 1 | 2 | 3;

    return {
      buckets: list,
      chartSlices: list.filter((b) => b.count > 0),
      dominant: sortedDesc[0],
      weakest: sortedAsc[0],
      lagnaElement: ELEMENT_META[lagnaElemIdx],
    };
  }, [kundali.planets, kundali.lagnaRashiIndex]);

  const focusedBucket = useMemo(() => {
    if (!selectedId) return dominant;
    return buckets.find((b) => b.id === selectedId) ?? dominant;
  }, [buckets, selectedId, dominant]);

  const isBalancedChart = dominant.count <= 3 && weakest.count >= 1;

  return (
    <article
      aria-labelledby="elemental-balance-heading"
      className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3.5 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>तत्व संतुलन डोनट चक्र (अग्नि · पृथ्वी · वायु · जल)</span>
          </p>
          <h3
            id="elemental-balance-heading"
            className="mt-1 font-display text-xl text-[#1C1814]"
          >
            नवग्रहों में चार तत्वों का संतुलन
          </h3>
        </div>
        <div className="text-xs text-[#645B50] sm:text-right">
          <span>
            प्रमुख तत्व:{' '}
            <strong className="text-[#1C1814]">{dominant.nameHi}</strong> ({dominant.count}/9)
          </span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>
            लग्न तत्व:{' '}
            <strong style={{ color: lagnaElement.color }}>{lagnaElement.shortNameHi}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left 5 Columns: Interactive Recharts 4-Segment Donut Chart */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="relative w-full h-[215px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartSlices}
                  dataKey="count"
                  nameKey="nameHi"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  onClick={(_, index) => {
                    const clicked = chartSlices[index];
                    if (clicked) {
                      setSelectedId((prev) => (prev === clicked.id ? null : clicked.id));
                    }
                  }}
                >
                  {chartSlices.map((slice) => {
                    const isActive = selectedId === null || selectedId === slice.id;
                    return (
                      <Cell
                        key={slice.id}
                        fill={slice.color}
                        fillOpacity={isActive ? 1 : 0.35}
                        className="cursor-pointer transition-opacity"
                      />
                    );
                  })}
                </Pie>
                <Tooltip content={<ElementPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Donut Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span className="text-[10px] font-medium text-[#645B50]">
                {selectedId ? 'चयनित तत्व' : 'प्रमुख तत्व'}
              </span>
              <span
                className="text-xs font-semibold leading-tight mt-0.5"
                style={{ color: focusedBucket.color }}
              >
                {focusedBucket.nameHi}
              </span>
              <span className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#1C1814]">
                {focusedBucket.pct}%
              </span>
              <span className="font-mono text-[10px] tabular-nums text-[#645B50]">
                {focusedBucket.count} / 9 ग्रह
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#645B50] text-center">
            विवरण देखने के लिए किसी भी तत्व खंड पर क्लिक करें
          </p>
        </div>

        {/* Right 7 Columns: Interactive 4-Element Breakdown + Instant Personality Insight */}
        <div className="md:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {buckets.map((b) => {
              const isSelected = selectedId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    setSelectedId((prev) => (prev === b.id ? null : b.id))
                  }
                  className={`p-3 text-left rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFFFFF] border-[#B83B1D] shadow-xs'
                      : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1814]">
                      {renderElementIcon(b.id, b.color)}
                      <span>{b.nameHi}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#1C1814]">
                      {b.count} ग्रह ({b.pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${b.pct}%`,
                        backgroundColor: b.color,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#645B50] truncate">
                    {b.planetsHi.length > 0
                      ? b.planetsHi.join(', ')
                      : 'कोई ग्रह स्थित नहीं'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Instant Personality & Balance Insight Box */}
          <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-xs leading-relaxed space-y-1.5">
            {selectedId ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold" style={{ color: focusedBucket.color }}>
                    {focusedBucket.nameHi} ({focusedBucket.signsHi})
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="text-[11px] text-[#645B50] hover:text-[#B83B1D] underline underline-offset-4 cursor-pointer"
                  >
                    समग्र सार देखें
                  </button>
                </div>
                <p className="text-[#1C1814]">
                  <strong>स्वभाव प्रभाव:</strong> {focusedBucket.traitHi}
                </p>
                <p className="text-[#645B50]">
                  <strong className="text-[#1C1814]">स्थित ग्रह:</strong>{' '}
                  {focusedBucket.placements.length > 0
                    ? focusedBucket.placements
                        .map((p) => `${p.planetHi} (${p.rashiHi}, भाव ${p.house})`)
                        .join(' · ')
                    : 'इस तत्व में कोई ग्रह स्थित नहीं है।'}
                </p>
                <p className="text-[#645B50]">
                  <strong className="text-[#1C1814]">सुझाव:</strong>{' '}
                  {focusedBucket.count <= 1
                    ? focusedBucket.lowElementTipHi
                    : focusedBucket.balanceTipHi}
                </p>
              </>
            ) : (
              <>
                <p className="text-[#1C1814]">
                  <strong style={{ color: dominant.color }}>
                    व्यक्तित्व सार ({isBalancedChart ? 'संतुलित तत्व योग' : `${dominant.nameHi} प्रधान`}):
                  </strong>{' '}
                  {dominant.traitHi}
                </p>
                <p className="text-[#645B50]">
                  <strong className="text-[#1C1814]">
                    संतुलन सुझाव ({weakest.nameHi} — {weakest.count} ग्रह):
                  </strong>{' '}
                  {weakest.count <= 1 ? weakest.lowElementTipHi : dominant.balanceTipHi}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
