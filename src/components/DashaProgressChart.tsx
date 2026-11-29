import React, { useMemo, useState } from 'react';
import { BarChart3, Clock } from 'lucide-react';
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
import {
  DashaPlanetKey,
  MahadashaPeriod,
  VIMSHOTTARI_PLANETS,
  formatShortHindiDate,
} from '../lib/vimshottariDasha';

type ChartViewMode = 'overview' | 'mahadasha' | 'antardasha' | 'pratyantardasha';

interface DashaProgressChartProps {
  inspectedMahadasha: MahadashaPeriod;
  onSelectMahadasha: (key: DashaPlanetKey) => void;
}

const PLANET_COLORS: Record<DashaPlanetKey, string> = {
  ketu: '#8C6A54',
  venus: '#A64B63',
  sun: '#C45A1E',
  moon: '#3B6E8C',
  mars: '#B83B1D',
  rahu: '#52606F',
  jupiter: '#B57B1B',
  saturn: '#3D4856',
  mercury: '#1B6B46',
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_YEAR = 365.2425 * MS_PER_DAY;
const MS_PER_MONTH = 30.437 * MS_PER_DAY;

function formatCompactDurationHi(ms: number): string {
  const totalDays = Math.max(0, Math.round(ms / MS_PER_DAY));
  const years = Math.floor(totalDays / 365.2425);
  const remAfterYears = Math.max(0, Math.round(totalDays - years * 365.2425));
  const months = Math.floor(remAfterYears / 30.437);
  const days = Math.max(0, Math.round(remAfterYears - months * 30.437));
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} वर्ष`);
  if (months > 0) parts.push(`${months} माह`);
  if (years === 0 && days > 0) parts.push(`${days} दिन`);
  return parts.length > 0 ? parts.join(' ') : '1 दिन';
}

interface TimelineBarDatum {
  key: DashaPlanetKey;
  labelHi: string;
  fullTitleHi: string;
  symbol: string;
  startStrHi: string;
  endStrHi: string;
  durationHi: string;
  offset: number;
  elapsed: number;
  remaining: number;
  elapsedPct: number;
  status: 'past' | 'active' | 'future';
  planetColor: string;
}

interface StackedSlotMeta {
  planetKey: DashaPlanetKey;
  planetNameHi: string;
  symbol: string;
  pct: number;
  startStrHi: string;
  endStrHi: string;
  durationHi: string;
  isActive: boolean;
  isPast: boolean;
  color: string;
}

interface OverviewTierRow {
  tierId: 'mahadasha' | 'antardasha' | 'pratyantardasha';
  tierLabelHi: string;
  tierSubHi: string;
  activePlanetNameHi: string;
  activeSymbol: string;
  elapsedPct: number;
  remainingPct: number;
  elapsedDurationHi: string;
  remainingDurationHi: string;
  totalDurationHi: string;
  startStrHi: string;
  endStrHi: string;
  accentHex: string;
  slots: StackedSlotMeta[];
  slot0: number;
  slot1: number;
  slot2: number;
  slot3: number;
  slot4: number;
  slot5: number;
  slot6: number;
  slot7: number;
  slot8: number;
}

const SLOT_KEYS = [
  'slot0',
  'slot1',
  'slot2',
  'slot3',
  'slot4',
  'slot5',
  'slot6',
  'slot7',
  'slot8',
] as const;

interface GanttTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TimelineBarDatum }>;
  unitLabelHi: string;
}

const GanttTooltip: React.FC<GanttTooltipProps> = ({ active, payload, unitLabelHi }) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const statusHi =
    d.status === 'active'
      ? 'वर्तमान सक्रिय चरण'
      : d.status === 'past'
      ? 'पूर्ण चरण'
      : 'आगामी चरण';
  const statusColor =
    d.status === 'active'
      ? 'text-[#B83B1D]'
      : d.status === 'past'
      ? 'text-[#645B50]'
      : 'text-[#1B6B46]';

  return (
    <div className="bg-[#FFFFFF] border border-[#D8CFC0] rounded-md px-3.5 py-2.5 shadow-md text-xs max-w-[270px]">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-[#1C1814]">
          {d.symbol} {d.fullTitleHi}
        </span>
        <span className={`font-semibold text-[11px] ${statusColor}`}>{statusHi}</span>
      </div>
      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#645B50]">
        {d.startStrHi} — {d.endStrHi}
      </p>
      <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-[11px] text-[#645B50]">
        <div className="flex items-center justify-between gap-4">
          <span>कुल अवधि ({unitLabelHi}):</span>
          <strong className="font-mono tabular-nums text-[#1C1814]">{d.durationHi}</strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>व्यतीत प्रगति:</span>
          <strong className="font-mono tabular-nums text-[#B83B1D]">
            {d.elapsedPct.toFixed(1)}%
          </strong>
        </div>
      </div>
    </div>
  );
};

interface OverviewDistributionTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: OverviewTierRow; dataKey?: string }>;
}

const OverviewDistributionTooltip: React.FC<OverviewDistributionTooltipProps> = ({
  active,
  payload,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-[#FFFFFF] border border-[#D8CFC0] rounded-md px-3.5 py-3 shadow-md text-xs max-w-[300px]">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold text-[#1C1814]">{row.tierLabelHi}</p>
        <span
          className="font-mono text-[11px] font-bold tabular-nums"
          style={{ color: row.accentHex }}
        >
          {row.elapsedPct.toFixed(1)}% व्यतीत
        </span>
      </div>
      <p className="mt-0.5 text-[11px] text-[#645B50]">{row.tierSubHi}</p>
      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#645B50]">
        {row.startStrHi} — {row.endStrHi}
      </p>

      <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-[11px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#645B50]">सक्रिय स्वामी:</span>
          <strong className="text-[#1C1814]">
            {row.activeSymbol} {row.activePlanetNameHi}
          </strong>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#645B50]">व्यतीत / शेष:</span>
          <span className="font-mono tabular-nums text-[#1C1814]">
            {row.elapsedDurationHi} · {row.remainingDurationHi}
          </span>
        </div>
      </div>

      {/* Compact 9-planet distribution breakdown */}
      <div className="mt-2 pt-2 border-t border-[#E4DDD1] grid grid-cols-3 gap-x-2 gap-y-1 text-[10px]">
        {row.slots.map((slot) => (
          <div key={slot.planetKey} className="flex items-center gap-1 min-w-0">
            <span
              className="w-2 h-2 rounded-[2px] shrink-0"
              style={{ backgroundColor: slot.color, opacity: slot.isActive ? 1 : 0.72 }}
            />
            <span
              className={`truncate ${
                slot.isActive ? 'font-bold text-[#1C1814]' : 'text-[#645B50]'
              }`}
            >
              {slot.planetNameHi.slice(0, 3)}{' '}
              <span className="font-mono tabular-nums">{slot.pct.toFixed(0)}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ElapsedTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: OverviewTierRow }>;
}

const ElapsedProgressTooltip: React.FC<ElapsedTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-[#FFFFFF] border border-[#D8CFC0] rounded-md px-3.5 py-2.5 shadow-md text-xs max-w-[260px]">
      <p className="font-semibold text-[#1C1814]">
        {row.tierLabelHi} · {row.activeSymbol} {row.activePlanetNameHi}
      </p>
      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#645B50]">
        {row.startStrHi} — {row.endStrHi}
      </p>
      <div className="mt-2 pt-2 border-t border-[#E4DDD1] space-y-1 text-[11px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#645B50]">व्यतीत:</span>
          <strong className="font-mono tabular-nums" style={{ color: row.accentHex }}>
            {row.elapsedPct.toFixed(1)}% ({row.elapsedDurationHi})
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#645B50]">शेष:</span>
          <strong className="font-mono tabular-nums text-[#1C1814]">
            {row.remainingPct.toFixed(1)}% ({row.remainingDurationHi})
          </strong>
        </div>
      </div>
    </div>
  );
};

export const DashaProgressChart: React.FC<DashaProgressChartProps> = ({
  inspectedMahadasha,
  onSelectMahadasha,
}) => {
  const { dasha, selectedDate } = useUserProfile();
  const [viewMode, setViewMode] = useState<ChartViewMode>('overview');

  const {
    mahadashas,
    activeMahadasha,
    activeAntardasha,
    activePratyantardasha,
    activePratyantardashas,
    mahaElapsed,
    antarElapsed,
    pratyantarElapsed,
  } = dasha;

  const refMs = selectedDate.getTime();

  // 1. Overview 3-Tier Distribution Data (Mahadasha, Antardasha, Pratyantardasha normalized 0..100%)
  const overviewRows = useMemo<OverviewTierRow[]>(() => {
    const buildSlots = (
      items: Array<{
        planetKey: DashaPlanetKey;
        planetNameHi: string;
        symbol: string;
        startMs: number;
        endMs: number;
        startStrHi: string;
        endStrHi: string;
        isActive: boolean;
      }>,
      spanStartMs: number,
      spanEndMs: number
    ): StackedSlotMeta[] => {
      const totalSpan = Math.max(1, spanEndMs - spanStartMs);
      return items.slice(0, 9).map((item) => {
        const s = Math.max(spanStartMs, item.startMs);
        const e = Math.min(spanEndMs, item.endMs);
        const dur = Math.max(0, e - s);
        return {
          planetKey: item.planetKey,
          planetNameHi: item.planetNameHi,
          symbol: item.symbol,
          pct: Math.round((dur / totalSpan) * 1000) / 10,
          startStrHi: item.startStrHi,
          endStrHi: item.endStrHi,
          durationHi: formatCompactDurationHi(dur),
          isActive: item.isActive,
          isPast: !item.isActive && e <= refMs,
          color: PLANET_COLORS[item.planetKey],
        };
      });
    };

    const packRow = (
      base: Omit<OverviewTierRow, typeof SLOT_KEYS[number]>
    ): OverviewTierRow => ({
      ...base,
      slot0: base.slots[0]?.pct ?? 0,
      slot1: base.slots[1]?.pct ?? 0,
      slot2: base.slots[2]?.pct ?? 0,
      slot3: base.slots[3]?.pct ?? 0,
      slot4: base.slots[4]?.pct ?? 0,
      slot5: base.slots[5]?.pct ?? 0,
      slot6: base.slots[6]?.pct ?? 0,
      slot7: base.slots[7]?.pct ?? 0,
      slot8: base.slots[8]?.pct ?? 0,
    });

    const cycleStartMs = mahadashas[0]?.startDate.getTime() ?? refMs;
    const cycleEndMs = mahadashas[mahadashas.length - 1]?.endDate.getTime() ?? refMs + MS_PER_YEAR;
    const cycleSlots = buildSlots(
      mahadashas.map((m) => ({
        planetKey: m.planet.key,
        planetNameHi: m.planet.nameHi,
        symbol: m.planet.symbol,
        startMs: m.startDate.getTime(),
        endMs: m.endDate.getTime(),
        startStrHi: m.startStrHi,
        endStrHi: m.endStrHi,
        isActive: m.isActive,
      })),
      cycleStartMs,
      cycleEndMs
    );

    const mahaStartMs = activeMahadasha.startDate.getTime();
    const mahaEndMs = activeMahadasha.endDate.getTime();
    const antarSlots = buildSlots(
      activeMahadasha.antardashas.map((a) => ({
        planetKey: a.planet.key,
        planetNameHi: a.planet.nameHi,
        symbol: a.planet.symbol,
        startMs: a.startDate.getTime(),
        endMs: a.endDate.getTime(),
        startStrHi: a.startStrHi,
        endStrHi: a.endStrHi,
        isActive: a.isActive,
      })),
      mahaStartMs,
      mahaEndMs
    );

    const antarStartMs = activeAntardasha.startDate.getTime();
    const antarEndMs = activeAntardasha.endDate.getTime();
    const pratSlots = buildSlots(
      activePratyantardashas.map((p) => ({
        planetKey: p.planet.key,
        planetNameHi: p.planet.nameHi,
        symbol: p.planet.symbol,
        startMs: p.startDate.getTime(),
        endMs: p.endDate.getTime(),
        startStrHi: p.startStrHi,
        endStrHi: p.endStrHi,
        isActive: p.isActive,
      })),
      antarStartMs,
      antarEndMs
    );

    return [
      packRow({
        tierId: 'mahadasha',
        tierLabelHi: 'महादशा (120 वर्ष)',
        tierSubHi: `सक्रिय: ${activeMahadasha.planet.nameHi} महादशा`,
        activePlanetNameHi: activeMahadasha.planet.nameHi,
        activeSymbol: activeMahadasha.planet.symbol,
        elapsedPct: mahaElapsed.elapsedPctExact,
        remainingPct: mahaElapsed.remainingPctExact,
        elapsedDurationHi: mahaElapsed.elapsedDurationHi,
        remainingDurationHi: mahaElapsed.remainingDurationHi,
        totalDurationHi: mahaElapsed.totalDurationHi,
        startStrHi: activeMahadasha.startStrHi,
        endStrHi: activeMahadasha.endStrHi,
        accentHex: '#B83B1D',
        slots: cycleSlots,
      }),
      packRow({
        tierId: 'antardasha',
        tierLabelHi: 'अन्तर्दशा (9 चरण)',
        tierSubHi: `${activeMahadasha.planet.nameHi} महादशा के भीतर`,
        activePlanetNameHi: activeAntardasha.planet.nameHi,
        activeSymbol: activeAntardasha.planet.symbol,
        elapsedPct: antarElapsed.elapsedPctExact,
        remainingPct: antarElapsed.remainingPctExact,
        elapsedDurationHi: antarElapsed.elapsedDurationHi,
        remainingDurationHi: antarElapsed.remainingDurationHi,
        totalDurationHi: antarElapsed.totalDurationHi,
        startStrHi: activeAntardasha.startStrHi,
        endStrHi: activeAntardasha.endStrHi,
        accentHex: '#1B6B46',
        slots: antarSlots,
      }),
      packRow({
        tierId: 'pratyantardasha',
        tierLabelHi: 'प्रत्यन्तर्दशा (9 चरण)',
        tierSubHi: `${activeMahadasha.planet.nameHi}–${activeAntardasha.planet.nameHi} अन्तर्दशा के भीतर`,
        activePlanetNameHi: activePratyantardasha.planet.nameHi,
        activeSymbol: activePratyantardasha.planet.symbol,
        elapsedPct: pratyantarElapsed.elapsedPctExact,
        remainingPct: pratyantarElapsed.remainingPctExact,
        elapsedDurationHi: pratyantarElapsed.elapsedDurationHi,
        remainingDurationHi: pratyantarElapsed.remainingDurationHi,
        totalDurationHi: pratyantarElapsed.totalDurationHi,
        startStrHi: activePratyantardasha.startStrHi,
        endStrHi: activePratyantardasha.endStrHi,
        accentHex: '#8A5A12',
        slots: pratSlots,
      }),
    ];
  }, [
    mahadashas,
    activeMahadasha,
    activeAntardasha,
    activePratyantardasha,
    activePratyantardashas,
    mahaElapsed,
    antarElapsed,
    pratyantarElapsed,
    refMs,
  ]);

  // 2. Mahadasha Chronological Gantt Data (X-axis in Calendar Years)
  const mahadashaGantt = useMemo(() => {
    if (mahadashas.length === 0) {
      return { data: [] as TimelineBarDatum[], domainMin: 2000, domainMax: 2120, nowX: 2026 };
    }
    const startMs = mahadashas[0].startDate.getTime();
    const endMs = mahadashas[mahadashas.length - 1].endDate.getTime();
    const baseYear = mahadashas[0].startDate.getFullYear();
    const baseYearStartMs = Date.UTC(baseYear, 0, 1);

    const toYearFloat = (ms: number) =>
      Math.round((baseYear + (ms - baseYearStartMs) / MS_PER_YEAR) * 100) / 100;

    const data: TimelineBarDatum[] = mahadashas.map((m) => {
      const sMs = m.startDate.getTime();
      const eMs = m.endDate.getTime();
      const totalY = Math.max(0.05, (eMs - sMs) / MS_PER_YEAR);
      const elapsedRatio = m.isActive
        ? Math.min(1, Math.max(0, (refMs - sMs) / Math.max(1, eMs - sMs)))
        : eMs <= refMs
        ? 1
        : 0;
      const elapsedY = Math.round(totalY * elapsedRatio * 100) / 100;
      const remainingY = Math.max(0, Math.round((totalY - elapsedY) * 100) / 100);
      const status: 'past' | 'active' | 'future' = m.isActive
        ? 'active'
        : eMs <= refMs
        ? 'past'
        : 'future';

      return {
        key: m.planet.key,
        labelHi: `${m.planet.symbol} ${m.planet.nameHi}`,
        fullTitleHi: `${m.planet.nameHi} महादशा`,
        symbol: m.planet.symbol,
        startStrHi: m.startStrHi,
        endStrHi: m.endStrHi,
        durationHi: formatCompactDurationHi(eMs - sMs),
        offset: toYearFloat(sMs),
        elapsed: elapsedY,
        remaining: remainingY,
        elapsedPct: Math.round(elapsedRatio * 1000) / 10,
        status,
        planetColor: PLANET_COLORS[m.planet.key],
      };
    });

    return {
      data,
      domainMin: Math.floor(toYearFloat(startMs)),
      domainMax: Math.ceil(toYearFloat(endMs)),
      nowX: toYearFloat(refMs),
    };
  }, [mahadashas, refMs]);

  // 3. Antardasha Chronological Gantt Data for the inspectedMahadasha (X-axis in Months from start)
  const antardashaGantt = useMemo(() => {
    const startMs = inspectedMahadasha.startDate.getTime();
    const endMs = inspectedMahadasha.endDate.getTime();
    const totalMonths = Math.max(1, Math.ceil((endMs - startMs) / MS_PER_MONTH));

    const data: TimelineBarDatum[] = inspectedMahadasha.antardashas.map((a) => {
      const sMs = a.startDate.getTime();
      const eMs = a.endDate.getTime();
      const offsetM = Math.max(0, Math.round(((sMs - startMs) / MS_PER_MONTH) * 100) / 100);
      const totalM = Math.max(0.1, (eMs - sMs) / MS_PER_MONTH);
      const elapsedRatio = a.isActive
        ? Math.min(1, Math.max(0, (refMs - sMs) / Math.max(1, eMs - sMs)))
        : eMs <= refMs
        ? 1
        : 0;
      const elapsedM = Math.round(totalM * elapsedRatio * 100) / 100;
      const remainingM = Math.max(0, Math.round((totalM - elapsedM) * 100) / 100);
      const status: 'past' | 'active' | 'future' = a.isActive
        ? 'active'
        : eMs <= refMs
        ? 'past'
        : 'future';

      return {
        key: a.planet.key,
        labelHi: `${a.planet.symbol} ${a.planet.nameHi}`,
        fullTitleHi: `${inspectedMahadasha.planet.nameHi}–${a.planet.nameHi} अन्तर्दशा`,
        symbol: a.planet.symbol,
        startStrHi: a.startStrHi,
        endStrHi: a.endStrHi,
        durationHi: formatCompactDurationHi(eMs - sMs),
        offset: offsetM,
        elapsed: elapsedM,
        remaining: remainingM,
        elapsedPct: Math.round(elapsedRatio * 1000) / 10,
        status,
        planetColor: PLANET_COLORS[a.planet.key],
      };
    });

    const nowOffsetM = (refMs - startMs) / MS_PER_MONTH;
    const showNowLine = nowOffsetM >= 0 && nowOffsetM <= totalMonths;

    return {
      data,
      startMs,
      totalMonths,
      nowX: showNowLine ? Math.round(nowOffsetM * 100) / 100 : null,
    };
  }, [inspectedMahadasha, refMs]);

  // 4. Pratyantardasha Chronological Gantt Data for the activeAntardasha (X-axis in Days from start)
  const pratyantardashaGantt = useMemo(() => {
    const startMs = activeAntardasha.startDate.getTime();
    const endMs = activeAntardasha.endDate.getTime();
    const totalDays = Math.max(1, Math.ceil((endMs - startMs) / MS_PER_DAY));

    const data: TimelineBarDatum[] = activePratyantardashas.map((p) => {
      const sMs = p.startDate.getTime();
      const eMs = p.endDate.getTime();
      const offsetD = Math.max(0, Math.round(((sMs - startMs) / MS_PER_DAY) * 10) / 10);
      const totalD = Math.max(0.5, (eMs - sMs) / MS_PER_DAY);
      const elapsedRatio = p.isActive
        ? Math.min(1, Math.max(0, (refMs - sMs) / Math.max(1, eMs - sMs)))
        : eMs <= refMs
        ? 1
        : 0;
      const elapsedD = Math.round(totalD * elapsedRatio * 10) / 10;
      const remainingD = Math.max(0, Math.round((totalD - elapsedD) * 10) / 10);
      const status: 'past' | 'active' | 'future' = p.isActive
        ? 'active'
        : eMs <= refMs
        ? 'past'
        : 'future';

      return {
        key: p.planet.key,
        labelHi: `${p.planet.symbol} ${p.planet.nameHi}`,
        fullTitleHi: `${activeAntardasha.planet.nameHi}–${p.planet.nameHi} प्रत्यन्तर्दशा`,
        symbol: p.planet.symbol,
        startStrHi: p.startStrHi,
        endStrHi: p.endStrHi,
        durationHi: formatCompactDurationHi(eMs - sMs),
        offset: offsetD,
        elapsed: elapsedD,
        remaining: remainingD,
        elapsedPct: Math.round(elapsedRatio * 1000) / 10,
        status,
        planetColor: PLANET_COLORS[p.planet.key],
      };
    });

    const nowOffsetD = (refMs - startMs) / MS_PER_DAY;
    const showNowLine = nowOffsetD >= 0 && nowOffsetD <= totalDays;

    return {
      data,
      startMs,
      totalDays,
      nowX: showNowLine ? Math.round(nowOffsetD * 10) / 10 : null,
    };
  }, [activeAntardasha, activePratyantardashas, refMs]);

  const VIEW_TABS: { id: ChartViewMode; labelHi: string }[] = [
    { id: 'overview', labelHi: 'तीनों स्तर वितरण' },
    { id: 'mahadasha', labelHi: 'महादशा (120 वर्ष)' },
    { id: 'antardasha', labelHi: `अन्तर्दशा (${inspectedMahadasha.planet.nameHi})` },
    { id: 'pratyantardasha', labelHi: `प्रत्यन्तर्दशा (${activeAntardasha.planet.nameHi})` },
  ];

  const activeGanttConfig =
    viewMode === 'mahadasha'
      ? {
          titleHi: '120-वर्षीय महादशा कालक्रम वितरण',
          subtitleHi:
            'जन्म से पूर्ण चक्र तक प्रत्येक महादशा का समय-विस्तार और वर्तमान संदर्भ तिथि रेखा। किसी भी महादशा पर क्लिक कर उसकी अन्तर्दशा देखें।',
          data: mahadashaGantt.data,
          domain: [mahadashaGantt.domainMin, mahadashaGantt.domainMax] as [number, number],
          nowX: mahadashaGantt.nowX,
          unitLabelHi: 'वर्ष',
          activeFill: '#B83B1D',
          activeRemFill: '#F2CFC3',
          tickFormatter: (val: number) => `${Math.round(val)}`,
        }
      : viewMode === 'antardasha'
      ? {
          titleHi: `${inspectedMahadasha.planet.nameHi} महादशा — अन्तर्दशा समयरेखा वितरण`,
          subtitleHi: `${inspectedMahadasha.startStrHi} से ${inspectedMahadasha.endStrHi} तक सभी ${inspectedMahadasha.antardashas.length} अन्तर्दशाओं का अनुपातिक विस्तार।`,
          data: antardashaGantt.data,
          domain: [0, antardashaGantt.totalMonths] as [number, number],
          nowX: antardashaGantt.nowX,
          unitLabelHi: 'माह',
          activeFill: '#1B6B46',
          activeRemFill: '#CBE3D6',
          tickFormatter: (months: number) => {
            const d = new Date(antardashaGantt.startMs + months * MS_PER_MONTH);
            return `${d.getFullYear()}`;
          },
        }
      : {
          titleHi: `${activeMahadasha.planet.nameHi}–${activeAntardasha.planet.nameHi} अन्तर्दशा — प्रत्यन्तर्दशा वितरण`,
          subtitleHi: `${activeAntardasha.startStrHi} से ${activeAntardasha.endStrHi} तक सभी ${activePratyantardashas.length} प्रत्यन्तर्दशाओं का सूक्ष्म कालक्रम।`,
          data: pratyantardashaGantt.data,
          domain: [0, pratyantardashaGantt.totalDays] as [number, number],
          nowX: pratyantardashaGantt.nowX,
          unitLabelHi: 'दिन',
          activeFill: '#8A5A12',
          activeRemFill: '#ECDAC0',
          tickFormatter: (days: number) => {
            const d = new Date(pratyantardashaGantt.startMs + days * MS_PER_DAY);
            return formatShortHindiDate(d).split(' ').slice(0, 2).join(' ');
          },
        };

  return (
    <div
      id="dasha-progress-chart"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Section Header & Mode Switcher */}
      <div className="px-5 sm:px-7 py-5 border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>विंशोत्तरी काल-वितरण ग्राफ़ · महादशा, अन्तर्दशा एवं प्रत्यन्तर्दशा</span>
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
            दशा प्रगति एवं समयरेखा वितरण चार्ट
          </h3>
          <p className="mt-1 text-xs text-[#645B50] leading-relaxed max-w-2xl">
            आपके जन्म नक्षत्र ({dasha.birthMoon.nakshatraNameHi}) पर आधारित महादशा, अन्तर्दशा और प्रत्यन्तर्दशा का अनुपातिक समय-वितरण एवं व्यतीत प्रगति।
          </p>
        </div>

        {/* Segmented Control Tabs */}
        <div
          role="tablist"
          aria-label="दशा चार्ट दृश्य चुनें"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
        >
          {VIEW_TABS.map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {tab.labelHi}
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: 3-TIER OVERVIEW (Stacked Planetary Distribution + Elapsed vs Remaining Comparison) */}
      {viewMode === 'overview' && (
        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: Normalized 0–100% Planetary Distribution across all 3 Dasha Tiers */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#1C1814]">
                  तीन-स्तरीय अनुपातिक ग्रह वितरण (0% – 100%)
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#645B50]">
                  क्रमशः 9 ग्रहों का अनुपातिक अंश
                </span>
              </div>

              <div className="h-[250px] w-full bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-3">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={overviewRows}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
                    barCategoryGap="24%"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD1" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#645B50' }}
                      axisLine={{ stroke: '#D8CFC0' }}
                      tickLine={{ stroke: '#D8CFC0' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="tierLabelHi"
                      width={126}
                      tick={{ fontSize: 11, fill: '#1C1814', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<OverviewDistributionTooltip />}
                      cursor={{ fill: 'rgba(184, 59, 29, 0.05)' }}
                    />
                    {SLOT_KEYS.map((slotKey, slotIndex) => (
                      <Bar
                        key={slotKey}
                        dataKey={slotKey}
                        stackId="distribution"
                        isAnimationActive={false}
                      >
                        {overviewRows.map((row) => {
                          const meta = row.slots[slotIndex];
                          if (!meta) {
                            return <Cell key={`${row.tierId}-${slotKey}`} fill="transparent" />;
                          }
                          return (
                            <Cell
                              key={`${row.tierId}-${slotKey}`}
                              fill={meta.color}
                              fillOpacity={meta.isActive ? 1 : meta.isPast ? 0.36 : 0.68}
                              stroke="#FAF8F4"
                              strokeWidth={meta.isActive ? 2 : 1}
                            />
                          );
                        })}
                      </Bar>
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Clean Unboxed Planet Color Key */}
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-[#645B50]">
                {VIMSHOTTARI_PLANETS.map((planet) => (
                  <span key={planet.key} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                      style={{ backgroundColor: PLANET_COLORS[planet.key] }}
                      aria-hidden="true"
                    />
                    <span>
                      {planet.nameHi}{' '}
                      <span className="font-mono tabular-nums text-[10px]">
                        ({planet.years}व)
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right 5 cols: Elapsed vs Remaining Progress Comparison BarChart */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#1C1814]">
                  व्यतीत बनाम शेष प्रगति (%)
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#645B50]">
                  संदर्भ: {dasha.referenceDateStrHi}
                </span>
              </div>

              <div className="h-[250px] w-full bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-3">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={overviewRows}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                    barCategoryGap="28%"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD1" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      ticks={[0, 50, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#645B50' }}
                      axisLine={{ stroke: '#D8CFC0' }}
                      tickLine={{ stroke: '#D8CFC0' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="activePlanetNameHi"
                      width={78}
                      tickFormatter={(val, idx) => {
                        const row = overviewRows[idx];
                        return row ? `${row.activeSymbol} ${val}` : val;
                      }}
                      tick={{ fontSize: 11, fill: '#1C1814', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<ElapsedProgressTooltip />}
                      cursor={{ fill: 'rgba(28, 24, 20, 0.04)' }}
                    />
                    <ReferenceLine x={50} stroke="#C8BFB0" strokeDasharray="3 3" />
                    <Bar
                      dataKey="elapsedPct"
                      stackId="progress"
                      radius={[3, 0, 0, 3]}
                      isAnimationActive={false}
                    >
                      {overviewRows.map((row) => (
                        <Cell key={`${row.tierId}-elapsed`} fill={row.accentHex} />
                      ))}
                    </Bar>
                    <Bar
                      dataKey="remainingPct"
                      stackId="progress"
                      fill="#E4DDD1"
                      radius={[0, 3, 3, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 rounded-[2px] bg-[#B83B1D]" aria-hidden="true" />
                  <span>महादशा</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 rounded-[2px] bg-[#1B6B46]" aria-hidden="true" />
                  <span>अन्तर्दशा</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 rounded-[2px] bg-[#8A5A12]" aria-hidden="true" />
                  <span>प्रत्यन्तर्दशा</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 rounded-[2px] bg-[#E4DDD1]" aria-hidden="true" />
                  <span>शेष अवधि</span>
                </span>
              </div>
            </div>
          </div>

          {/* 3-Column Tabular Tier Readout Row (clickable to drill into that tier's Gantt chart) */}
          <div className="pt-5 border-t border-[#E4DDD1] grid grid-cols-1 md:grid-cols-3 gap-4">
            {overviewRows.map((row) => (
              <button
                key={row.tierId}
                type="button"
                onClick={() => setViewMode(row.tierId)}
                className="p-4 text-left bg-[#FAF8F4] hover:bg-[#F3EFE7] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: row.accentHex }}>
                    {row.tierLabelHi}
                  </span>
                  <span
                    className="font-mono text-sm font-bold tabular-nums"
                    style={{ color: row.accentHex }}
                  >
                    {row.elapsedPct.toFixed(1)}%
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#1C1814]">
                  {row.activeSymbol} {row.activePlanetNameHi} · कुल {row.totalDurationHi}
                </p>
                <p className="mt-1 font-mono text-[11px] tabular-nums text-[#645B50]">
                  व्यतीत: {row.elapsedDurationHi} · शेष: {row.remainingDurationHi}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* VIEWS 2, 3, 4: CHRONOLOGICAL GANTT TIMELINE DISTRIBUTION CHART */}
      {viewMode !== 'overview' && (
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h4 className="text-sm sm:text-base font-semibold text-[#1C1814]">
                {activeGanttConfig.titleHi}
              </h4>
              <p className="mt-0.5 text-xs text-[#645B50] leading-relaxed">
                {activeGanttConfig.subtitleHi}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#645B50] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2 rounded-[2px] bg-[#C8BFB0]" aria-hidden="true" />
                <span>पूर्ण</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1814]">
                <span
                  className="w-2.5 h-2 rounded-[2px]"
                  style={{ backgroundColor: activeGanttConfig.activeFill }}
                  aria-hidden="true"
                />
                <span>सक्रिय व्यतीत</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2 rounded-[2px]"
                  style={{ backgroundColor: activeGanttConfig.activeRemFill }}
                  aria-hidden="true"
                />
                <span>सक्रिय शेष</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2 rounded-[2px] bg-[#EAE3D7] border border-[#D4CBB9]" aria-hidden="true" />
                <span>आगामी</span>
              </span>
            </div>
          </div>

          <div className="h-[340px] sm:h-[370px] w-full bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-3 sm:p-4">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={activeGanttConfig.data}
                layout="vertical"
                margin={{ top: 18, right: 20, left: 6, bottom: 8 }}
                barCategoryGap="22%"
                onClick={(state) => {
                  if (viewMode === 'mahadasha' && state?.activeTooltipIndex !== undefined) {
                    const idx = Number(state.activeTooltipIndex);
                    const clicked = activeGanttConfig.data[idx];
                    if (clicked) {
                      onSelectMahadasha(clicked.key);
                    }
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD1" horizontal={false} />
                <XAxis
                  type="number"
                  domain={activeGanttConfig.domain}
                  tickFormatter={activeGanttConfig.tickFormatter}
                  tick={{ fontSize: 11, fill: '#645B50' }}
                  axisLine={{ stroke: '#D8CFC0' }}
                  tickLine={{ stroke: '#D8CFC0' }}
                />
                <YAxis
                  type="category"
                  dataKey="labelHi"
                  width={92}
                  tick={{ fontSize: 11, fill: '#1C1814', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<GanttTooltip unitLabelHi={activeGanttConfig.unitLabelHi} />}
                  cursor={{ fill: 'rgba(184, 59, 29, 0.05)' }}
                />

                {/* Transparent Start-Offset Spacer Bar */}
                <Bar
                  dataKey="offset"
                  stackId="span"
                  fill="transparent"
                  isAnimationActive={false}
                />

                {/* Elapsed Segment */}
                <Bar
                  dataKey="elapsed"
                  stackId="span"
                  radius={[3, 0, 0, 3]}
                  isAnimationActive={false}
                >
                  {activeGanttConfig.data.map((entry) => (
                    <Cell
                      key={`${entry.key}-elapsed`}
                      fill={
                        entry.status === 'active'
                          ? activeGanttConfig.activeFill
                          : '#C8BFB0'
                      }
                      className={viewMode === 'mahadasha' ? 'cursor-pointer' : ''}
                    />
                  ))}
                </Bar>

                {/* Remaining Segment */}
                <Bar
                  dataKey="remaining"
                  stackId="span"
                  radius={[0, 3, 3, 0]}
                  isAnimationActive={false}
                >
                  {activeGanttConfig.data.map((entry) => (
                    <Cell
                      key={`${entry.key}-rem`}
                      fill={
                        entry.status === 'active'
                          ? activeGanttConfig.activeRemFill
                          : '#EAE3D7'
                      }
                      stroke={entry.status === 'future' ? '#D4CBB9' : 'none'}
                      strokeWidth={entry.status === 'future' ? 1 : 0}
                      className={viewMode === 'mahadasha' ? 'cursor-pointer' : ''}
                    />
                  ))}
                </Bar>

                {/* Reference Line for Current Date ("आज") */}
                {activeGanttConfig.nowX !== null && (
                  <ReferenceLine
                    x={activeGanttConfig.nowX}
                    stroke="#1C1814"
                    strokeWidth={1.75}
                    strokeDasharray="4 3"
                    label={{
                      value: `आज (${dasha.referenceDateStrHi})`,
                      position: 'top',
                      fill: '#B83B1D',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>
                सक्रिय संयोजन:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {activeMahadasha.planet.nameHi} महादशा · {activeAntardasha.planet.nameHi} अन्तर्दशा ·{' '}
                  {activePratyantardasha.planet.nameHi} प्रत्यन्तर्दशा
                </strong>
              </span>
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              {viewMode === 'mahadasha'
                ? 'किसी महादशा बार पर क्लिक कर उसकी अन्तर्दशा सूची खोलें'
                : `संदर्भ तिथि: ${dasha.referenceDateStrHi}`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
