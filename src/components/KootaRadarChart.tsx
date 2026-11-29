import React, { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Compass } from 'lucide-react';
import { AshtakootaItem } from '../lib/ashtakootaMilan';

interface KootaRadarChartProps {
  kootas: AshtakootaItem[];
  totalObtained: number;
  percentage: number;
  person1Name?: string;
  person2Name?: string;
}

type RadarScaleMode = 'percent' | 'points';

interface RadarDatum {
  id: AshtakootaItem['id'];
  nameHi: string;
  shortLabelHi: string;
  domainHi: string;
  person1ValueHi: string;
  person2ValueHi: string;
  obtained: number;
  maxPoints: number;
  pct: number;
  idealPct: number;
  statusLabelHi: string;
  status: AshtakootaItem['status'];
  explanationHi: string;
}

interface KootaTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: RadarDatum;
  }>;
}

const CANONICAL_AXIS_LABELS: Record<AshtakootaItem['id'], string> = {
  varna: 'वर्ण',
  vashya: 'वश्य',
  tara: 'तारा',
  yoni: 'योनि',
  'graha-maitri': 'ग्रह मैत्री',
  gana: 'गण',
  bhakoot: 'भकूट',
  nadi: 'नाड़ी',
};

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

const KootaRadarTooltip: React.FC<KootaTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  const statusColor =
    d.status === 'uttam'
      ? 'text-[#1B6B46]'
      : d.status === 'madhyam' || d.status === 'parihar'
      ? 'text-[#8A5A12]'
      : 'text-[#9F2B2B]';

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 shadow-sm max-w-[230px]">
      <p className="text-xs font-semibold text-[#1C1814]">{d.nameHi}</p>
      <p className="mt-0.5 text-[11px] text-[#645B50]">{d.domainHi}</p>
      <p className="mt-1.5 font-mono text-xs tabular-nums text-[#1C1814]">
        प्राप्त: <strong>{formatScore(d.obtained)}</strong> / {d.maxPoints} गुण ({d.pct}%)
      </p>
      <p className="mt-0.5 text-[11px] text-[#645B50]">
        {d.person1ValueHi} ↔ {d.person2ValueHi}
      </p>
      <p className={`mt-1 text-[11px] font-medium ${statusColor}`}>
        स्थिति: {d.statusLabelHi}
      </p>
    </div>
  );
};

export const KootaRadarChart: React.FC<KootaRadarChartProps> = ({
  kootas,
  totalObtained,
  percentage,
  person1Name,
  person2Name,
}) => {
  const [scaleMode, setScaleMode] = useState<RadarScaleMode>('percent');
  const [selectedKootaId, setSelectedKootaId] = useState<AshtakootaItem['id'] | null>(null);

  const radarData = useMemo<RadarDatum[]>(() => {
    return kootas.map((k) => {
      const pct = k.maxPoints > 0 ? Math.round((k.obtained / k.maxPoints) * 100) : 0;
      return {
        id: k.id,
        nameHi: k.nameHi,
        shortLabelHi: CANONICAL_AXIS_LABELS[k.id] ?? k.nameHi,
        domainHi: k.domainHi,
        person1ValueHi: k.person1ValueHi,
        person2ValueHi: k.person2ValueHi,
        obtained: k.obtained,
        maxPoints: k.maxPoints,
        pct,
        idealPct: 100,
        statusLabelHi: k.statusLabelHi,
        status: k.status,
        explanationHi: k.explanationHi,
      };
    });
  }, [kootas]);

  const strongKootas = useMemo(() => radarData.filter((d) => d.pct >= 75), [radarData]);
  const weakKootas = useMemo(() => radarData.filter((d) => d.pct < 50), [radarData]);

  const activeKoota = useMemo(() => {
    if (!selectedKootaId) return null;
    return radarData.find((d) => d.id === selectedKootaId) ?? null;
  }, [radarData, selectedKootaId]);

  const isPercent = scaleMode === 'percent';

  return (
    <section
      aria-labelledby="koota-radar-heading"
      className="mt-6 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg"
    >
      {/* Header Row with Scale Mode Toggle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>८-कूट तुलनात्मक रडार विश्लेषण</span>
          </p>
          <h4 id="koota-radar-heading" className="mt-1 font-display text-xl text-[#1C1814]">
            गुण मिलान रडार ग्राफ़ (अष्टकूट संतुलन)
          </h4>
          {person1Name && person2Name && (
            <p className="mt-0.5 text-xs text-[#645B50]">
              {person1Name} ↔ {person2Name} · वर्ण, वश्य, तारा, योनि, ग्रह मैत्री, गण, भकूट व नाड़ी का दृश्य तुलनात्मक आरेख
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="रडार पैमाना चुनें"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              onClick={() => setScaleMode('percent')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                isPercent
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              प्रतिशत (0–100%)
            </button>
            <button
              type="button"
              onClick={() => setScaleMode('points')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                !isPercent
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              वास्तविक गुण (0–8)
            </button>
          </div>
        </div>
      </div>

      {/* Legend Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#B83B1D]" aria-hidden="true" />
            <span>{isPercent ? 'प्राप्त सामंजस्य (%)' : 'प्राप्त गुण अंक'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 border-t border-dashed border-[#645B50]"
              aria-hidden="true"
            />
            <span>{isPercent ? 'आदर्श १००% सीमा' : 'अधिकतम संभव गुण'}</span>
          </span>
        </div>
        <span className="font-mono tabular-nums text-[#1C1814]">
          कुल: {formatScore(totalObtained)} / 36 गुण ({percentage}%)
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Recharts 8-Axis Spider / Radar Chart */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-3 sm:p-4">
          <div className="w-full h-[310px] sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="73%" data={radarData}>
                <PolarGrid stroke="#D8CFC0" />
                <PolarAngleAxis
                  dataKey="shortLabelHi"
                  tick={{ fill: '#1C1814', fontSize: 12, fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={isPercent ? [0, 100] : [0, 8]}
                  tickCount={5}
                  tick={{ fill: '#645B50', fontSize: 10 }}
                  tickFormatter={(v: number) => (isPercent ? `${v}%` : `${v}`)}
                />
                <Radar
                  name={isPercent ? 'आदर्श सीमा' : 'अधिकतम गुण'}
                  dataKey={isPercent ? 'idealPct' : 'maxPoints'}
                  stroke="#8D8273"
                  strokeDasharray="4 3"
                  strokeWidth={1.25}
                  fill={isPercent ? 'none' : '#E4DDD1'}
                  fillOpacity={isPercent ? 0 : 0.22}
                />
                <Radar
                  name={isPercent ? 'प्राप्त गुण (%)' : 'प्राप्त गुण'}
                  dataKey={isPercent ? 'pct' : 'obtained'}
                  stroke="#B83B1D"
                  strokeWidth={2.2}
                  fill="#B83B1D"
                  fillOpacity={0.25}
                  dot={{ r: 3.5, fill: '#B83B1D', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 5.5, fill: '#932D15', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Tooltip content={<KootaRadarTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-center text-[11px] text-[#645B50]">
            {isPercent
              ? 'प्रत्येक कूट को उसके अधिकतम अंकों के प्रतिशत (0–100%) पर समतुल्य रूप से दर्शाया गया है।'
              : 'वास्तविक भार पैमाना — नाड़ी (8), भकूट (7), गण (6) व ग्रह मैत्री (5) का प्रभाव स्पष्ट दिखता है।'}
          </p>
        </div>

        {/* Right 5 Columns: Interactive 8-Axis Quick Matrix + Strengths Summary */}
        <div className="lg:col-span-5 space-y-4">
          {/* Interactive 8-Koota Score Matrix */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-xs font-semibold text-[#1C1814]">
              सभी ८ कूटों का त्वरित स्कोर (विवरण हेतु क्लिक करें)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {radarData.map((item) => {
                const isSelected = selectedKootaId === item.id;
                const scoreColor =
                  item.status === 'uttam'
                    ? 'text-[#1B6B46]'
                    : item.status === 'madhyam' || item.status === 'parihar'
                    ? 'text-[#8A5A12]'
                    : 'text-[#9F2B2B]';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelectedKootaId((prev) => (prev === item.id ? null : item.id))
                    }
                    className={`px-2.5 py-2 text-left rounded border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FAF8F4] border-[#B83B1D]'
                        : 'bg-[#FAF8F4]/60 border-[#E4DDD1] hover:border-[#B83B1D]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-[#1C1814] truncate">
                        {item.shortLabelHi}
                      </span>
                      <span className={`font-mono text-xs font-semibold tabular-nums ${scoreColor}`}>
                        {formatScore(item.obtained)}/{item.maxPoints}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${item.pct}%`,
                          backgroundColor:
                            item.status === 'uttam'
                              ? '#1B6B46'
                              : item.status === 'madhyam' || item.status === 'parihar'
                              ? '#B57B1B'
                              : '#9F2B2B',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {activeKoota && (
              <div className="mt-3 pt-3 border-t border-[#E4DDD1]">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#B83B1D]">
                    {activeKoota.nameHi} · {activeKoota.domainHi}
                  </p>
                  <span className="font-mono text-xs tabular-nums text-[#1C1814]">
                    {formatScore(activeKoota.obtained)}/{activeKoota.maxPoints} ({activeKoota.pct}%)
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-[#1C1814]">
                  {activeKoota.person1ValueHi} ↔ {activeKoota.person2ValueHi}
                </p>
                <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                  {activeKoota.explanationHi}
                </p>
              </div>
            )}
          </div>

          {/* Instant Strengths vs Attention Takeaways */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B46]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>उच्च सामंजस्य वाले कूट ({strongKootas.length})</span>
              </p>
              <p className="mt-1 text-xs text-[#1C1814] leading-relaxed">
                {strongKootas.length > 0
                  ? strongKootas
                      .map((k) => `${k.shortLabelHi} (${formatScore(k.obtained)}/${k.maxPoints})`)
                      .join(' · ')
                  : 'कोई भी कूट 75% से ऊपर नहीं है।'}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E4DDD1]">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F2B2B]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>संवाद व ध्यान अपेक्षित कूट ({weakKootas.length})</span>
              </p>
              <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                {weakKootas.length > 0
                  ? weakKootas
                      .map((k) => `${k.shortLabelHi} (${formatScore(k.obtained)}/${k.maxPoints})`)
                      .join(' · ')
                  : 'सभी आठ कूट संतोषजनक स्तर (50%+) पर हैं।'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
