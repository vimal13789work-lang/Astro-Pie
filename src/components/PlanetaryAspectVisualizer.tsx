import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Eye, RotateCcw } from 'lucide-react';
import {
  AspectNature,
  KundaliData,
  PlanetKey,
  PlanetaryAspectLink,
  RASHI_NAMES_HI,
  calculatePlanetaryAspects,
} from '../lib/vedicKundali';

interface PlanetaryAspectVisualizerProps {
  kundali: KundaliData;
}

type AspectFilter = 'all' | 'benefic' | 'special' | 'conjunction' | 'intense';

const WHEEL_SIZE = 460;
const CX = WHEEL_SIZE / 2;
const CY = WHEEL_SIZE / 2;
const R_OUTER = 216;
const R_SIGN_INNER = 178;
const R_PLANET_RING = 148;
const R_CHORD_ANCHOR = 122;

const DEG2RAD = Math.PI / 180;

// Map sidereal longitude relative to Lagna so Lagna (Ascendant) sits cleanly at top (12 o'clock)
// and zodiac progresses counter-clockwise (traditional astronomical/Vedic direction)
function lonToWheelAngleRad(siderealLon: number, lagnaLon: number): number {
  const relDeg = ((siderealLon - lagnaLon) % 360 + 360) % 360;
  // 0° relative -> -90° (top), increasing counter-clockwise -> subtract relDeg
  const screenDeg = -90 - relDeg;
  return screenDeg * DEG2RAD;
}

function polarToXY(radius: number, angleRad: number): { x: number; y: number } {
  return {
    x: CX + radius * Math.cos(angleRad),
    y: CY + radius * Math.sin(angleRad),
  };
}

function getAspectStrokeColor(nature: AspectNature): string {
  if (nature === 'benefic') return '#1B6B46';
  if (nature === 'conjunction') return '#8A5A12';
  return '#B83B1D';
}

function getAspectTextClass(nature: AspectNature): string {
  if (nature === 'benefic') return 'text-[#1B6B46]';
  if (nature === 'conjunction') return 'text-[#8A5A12]';
  return 'text-[#B83B1D]';
}

function getAspectDashArray(aspect: PlanetaryAspectLink): string | undefined {
  if (aspect.aspectHouseOffset === 1) return '2 3';
  if (aspect.isSpecialVedicAspect) return '6 3';
  return undefined;
}

export const PlanetaryAspectVisualizer: React.FC<PlanetaryAspectVisualizerProps> = ({
  kundali,
}) => {
  const analysis = useMemo(() => calculatePlanetaryAspects(kundali), [kundali]);

  const [filter, setFilter] = useState<AspectFilter>('all');
  const [selectedPlanetKey, setSelectedPlanetKey] = useState<PlanetKey | null>(null);
  const [selectedAspectId, setSelectedAspectId] = useState<string | null>(null);
  const [hoveredAspectId, setHoveredAspectId] = useState<string | null>(null);

  // De-cluster planet display angles slightly (only for node badges) if planets sit within 11°
  const planetNodes = useMemo(() => {
    const raw = kundali.planets.map((planet) => {
      const relDeg = ((planet.siderealLon - kundali.lagnaLon) % 360 + 360) % 360;
      return {
        planet,
        trueRelDeg: relDeg,
        displayRelDeg: relDeg,
      };
    });

    raw.sort((a, b) => a.trueRelDeg - b.trueRelDeg);

    // 3 relaxation passes to prevent overlapping glyph circles while preserving zodiac order
    const minSep = 14;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < raw.length; i++) {
        const nextIdx = (i + 1) % raw.length;
        const cur = raw[i];
        const nxt = raw[nextIdx];
        const gap =
          nextIdx === 0
            ? nxt.displayRelDeg + 360 - cur.displayRelDeg
            : nxt.displayRelDeg - cur.displayRelDeg;
        if (gap < minSep) {
          const push = (minSep - gap) / 2;
          cur.displayRelDeg = (cur.displayRelDeg - push + 360) % 360;
          nxt.displayRelDeg = (nxt.displayRelDeg + push) % 360;
        }
      }
    }

    const byKey = {} as Record<
      PlanetKey,
      {
        planet: (typeof kundali.planets)[number];
        truePos: { x: number; y: number };
        nodePos: { x: number; y: number };
        anchorPos: { x: number; y: number };
      }
    >;

    for (const item of raw) {
      const trueRad = (-90 - item.trueRelDeg) * DEG2RAD;
      const dispRad = (-90 - item.displayRelDeg) * DEG2RAD;
      byKey[item.planet.key] = {
        planet: item.planet,
        truePos: polarToXY(R_SIGN_INNER, trueRad),
        nodePos: polarToXY(R_PLANET_RING, dispRad),
        anchorPos: polarToXY(R_CHORD_ANCHOR, dispRad),
      };
    }

    return { list: raw.map((r) => byKey[r.planet.key]), byKey };
  }, [kundali]);

  // Filter visible aspects
  const visibleAspects = useMemo(() => {
    return analysis.aspects.filter((asp) => {
      if (filter === 'benefic' && asp.nature !== 'benefic') return false;
      if (filter === 'special' && !asp.isSpecialVedicAspect) return false;
      if (filter === 'conjunction' && asp.aspectHouseOffset !== 1) return false;
      if (filter === 'intense' && asp.nature !== 'intense') return false;

      if (selectedPlanetKey) {
        return asp.from.key === selectedPlanetKey || asp.to.key === selectedPlanetKey;
      }
      return true;
    });
  }, [analysis.aspects, filter, selectedPlanetKey]);

  const activeAspect = useMemo(() => {
    const id = hoveredAspectId ?? selectedAspectId;
    if (id) {
      const found = visibleAspects.find((a) => a.id === id);
      if (found) return found;
    }
    return visibleAspects[0] ?? null;
  }, [hoveredAspectId, selectedAspectId, visibleAspects]);

  const selectedPlanetProfile = selectedPlanetKey
    ? analysis.profiles[selectedPlanetKey]
    : null;

  // Compute zodiac sign ring segments (rotated relative to Lagna degree)
  const signSegments = useMemo(() => {
    return Array.from({ length: 12 }, (_, rashiIdx) => {
      const startLon = rashiIdx * 30;
      const midLon = startLon + 15;
      const startRad = lonToWheelAngleRad(startLon, kundali.lagnaLon);
      const midRad = lonToWheelAngleRad(midLon, kundali.lagnaLon);
      const outerStart = polarToXY(R_OUTER, startRad);
      const innerStart = polarToXY(R_SIGN_INNER, startRad);
      const labelPos = polarToXY((R_OUTER + R_SIGN_INNER) / 2, midRad);
      const houseNum = ((rashiIdx - kundali.lagnaRashiIndex + 12) % 12) + 1;
      return {
        rashiIdx,
        nameHi: RASHI_NAMES_HI[rashiIdx],
        houseNum,
        outerStart,
        innerStart,
        labelPos,
      };
    });
  }, [kundali.lagnaLon, kundali.lagnaRashiIndex]);

  const handleTogglePlanet = (key: PlanetKey) => {
    if (selectedPlanetKey === key) {
      setSelectedPlanetKey(null);
    } else {
      setSelectedPlanetKey(key);
      setSelectedAspectId(null);
    }
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Top Explanation & Filter Control Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <h3 className="font-display text-xl text-[#1C1814]">
            आकाशीय ग्रह दृष्टि चक्र (Planetary Aspects · Drishti)
          </h3>
          <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
            किसी भी ग्रह या दृष्टि रेखा पर क्लिक करें — जानें किन ग्रहों के बीच कौन-सा कोण (अंश) बन रहा है और वे एक-दूसरे को कैसे प्रभावित करते हैं।
          </p>
        </div>

        {/* Clean Unboxed Aspect Summary Metrics */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#645B50] shrink-0">
          <span>
            कुल दृष्टियाँ: <strong className="font-mono tabular-nums text-[#1C1814]">{analysis.totalCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            शुभ: <strong className="font-mono tabular-nums text-[#1B6B46]">{analysis.beneficCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            विशेष दृष्टि: <strong className="font-mono tabular-nums text-[#B83B1D]">{analysis.specialCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            युति: <strong className="font-mono tabular-nums text-[#8A5A12]">{analysis.conjunctionCount}</strong>
          </span>
        </div>
      </div>

      {/* Filter Tabs + Planet Quick Selector */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="दृष्टि श्रेणी फ़िल्टर"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] rounded-md"
          >
            {(
              [
                { id: 'all', labelHi: 'सभी दृष्टियाँ' },
                { id: 'benefic', labelHi: 'सौम्य व शुभ' },
                { id: 'special', labelHi: 'विशेष (मंगल/गुरु/शनि)' },
                { id: 'conjunction', labelHi: 'युति (0°)' },
                { id: 'intense', labelHi: 'तीव्र प्रभाव' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  setSelectedAspectId(null);
                }}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === f.id
                    ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {f.labelHi}
              </button>
            ))}
          </div>

          {(selectedPlanetKey || filter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedPlanetKey(null);
                setSelectedAspectId(null);
                setFilter('all');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-[#B83B1D] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>सभी ग्रह दिखाएँ</span>
            </button>
          )}
        </div>

        {/* Planet Isolation Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#645B50] mr-1">ग्रह चुनें:</span>
          {kundali.planets.map((p) => {
            const isSel = selectedPlanetKey === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => handleTogglePlanet(p.key)}
                className={`px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  isSel
                    ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                <span className="mr-1" aria-hidden="true">
                  {p.symbol}
                </span>
                {p.nameHi}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Visualization + Interactive Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 6 Columns: 360° Nirayana Aspect Wheel SVG */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="w-full max-w-[460px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-3 sm:p-4">
            <svg
              viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
              role="img"
              aria-label="जन्म कुंडली ग्रह दृष्टि चक्र — ग्रहों के आपसी कोण और प्रभाव"
              className="w-full h-auto select-none"
            >
              <defs>
                {/* Directional arrowheads for one-way Vedic aspects */}
                <marker
                  id="arrow-benefic"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1B6B46" />
                </marker>
                <marker
                  id="arrow-intense"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#B83B1D" />
                </marker>
              </defs>

              {/* Outer Zodiac Circle & Concentric Archival Rings */}
              <circle
                cx={CX}
                cy={CY}
                r={R_OUTER}
                fill="#FFFFFF"
                stroke="#C8BCA8"
                strokeWidth="1.5"
              />
              <circle
                cx={CX}
                cy={CY}
                r={R_SIGN_INNER}
                fill="#FAF8F4"
                stroke="#C8BCA8"
                strokeWidth="1.25"
              />
              <circle
                cx={CX}
                cy={CY}
                r={R_CHORD_ANCHOR}
                fill="#FFFFFF"
                stroke="#E4DDD1"
                strokeWidth="1"
              />
              {/* Subtle inner focal circle */}
              <circle
                cx={CX}
                cy={CY}
                r={28}
                fill="#FAF8F4"
                stroke="#E4DDD1"
                strokeWidth="1"
              />

              {/* 12 Zodiac Sign Dividers & Labels */}
              {signSegments.map((seg) => (
                <g key={seg.rashiIdx}>
                  <line
                    x1={seg.innerStart.x}
                    y1={seg.innerStart.y}
                    x2={seg.outerStart.x}
                    y2={seg.outerStart.y}
                    stroke="#D6CCB8"
                    strokeWidth="1"
                  />
                  <text
                    x={seg.labelPos.x}
                    y={seg.labelPos.y - 3}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={seg.houseNum === 1 ? '#B83B1D' : '#645B50'}
                    fontSize="10.5"
                    fontWeight={seg.houseNum === 1 ? '700' : '500'}
                  >
                    {seg.nameHi}
                  </text>
                  <text
                    x={seg.labelPos.x}
                    y={seg.labelPos.y + 10}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#9C9082"
                    fontSize="8.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    भा.{seg.houseNum}
                  </text>
                </g>
              ))}

              {/* Lagna Ascendant Pointer at 12 o'clock */}
              <g>
                <line
                  x1={CX}
                  y1={CY - R_OUTER - 4}
                  x2={CX}
                  y2={CY - R_SIGN_INNER + 4}
                  stroke="#B83B1D"
                  strokeWidth="2"
                />
                <polygon
                  points={`${CX},${CY - R_OUTER + 5} ${CX - 4.5},${CY - R_OUTER - 4} ${CX + 4.5},${CY - R_OUTER - 4}`}
                  fill="#B83B1D"
                />
              </g>

              {/* Aspect Chords (Curved Quadratic Bezier Lines through center) */}
              {visibleAspects.map((asp) => {
                const fromNode = planetNodes.byKey[asp.from.key];
                const toNode = planetNodes.byKey[asp.to.key];
                if (!fromNode || !toNode) return null;

                const isHighlighted = activeAspect?.id === asp.id;
                const isDimmed = activeAspect !== null && !isHighlighted;
                const strokeColor = getAspectStrokeColor(asp.nature);

                // Pull chord subtly toward center (conjunctions bend gently inward near perimeter)
                const pullFactor = asp.aspectHouseOffset === 1 ? 0.72 : 0.14;
                const midX = (fromNode.anchorPos.x + toNode.anchorPos.x) / 2;
                const midY = (fromNode.anchorPos.y + toNode.anchorPos.y) / 2;
                const ctrlX = CX + (midX - CX) * pullFactor;
                const ctrlY = CY + (midY - CY) * pullFactor;

                // Midpoint on quadratic Bezier (t=0.5) for angle label when highlighted
                const labelX = 0.25 * fromNode.anchorPos.x + 0.5 * ctrlX + 0.25 * toNode.anchorPos.x;
                const labelY = 0.25 * fromNode.anchorPos.y + 0.5 * ctrlY + 0.25 * toNode.anchorPos.y;

                const markerEnd =
                  asp.aspectHouseOffset !== 1 && !asp.isMutual
                    ? asp.nature === 'benefic'
                      ? 'url(#arrow-benefic)'
                      : 'url(#arrow-intense)'
                    : undefined;

                return (
                  <g
                    key={asp.id}
                    onMouseEnter={() => setHoveredAspectId(asp.id)}
                    onMouseLeave={() => setHoveredAspectId(null)}
                    onClick={() => setSelectedAspectId(asp.id)}
                    className="cursor-pointer"
                  >
                    {/* Invisible wide hit-area path for effortless clicking */}
                    <path
                      d={`M ${fromNode.anchorPos.x} ${fromNode.anchorPos.y} Q ${ctrlX} ${ctrlY} ${toNode.anchorPos.x} ${toNode.anchorPos.y}`}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="14"
                    />
                    {/* Visible Aspect Chord */}
                    <path
                      d={`M ${fromNode.anchorPos.x} ${fromNode.anchorPos.y} Q ${ctrlX} ${ctrlY} ${toNode.anchorPos.x} ${toNode.anchorPos.y}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isHighlighted ? 2.6 : 1.35}
                      strokeDasharray={getAspectDashArray(asp)}
                      strokeOpacity={isHighlighted ? 0.98 : isDimmed ? 0.18 : 0.62}
                      markerEnd={markerEnd}
                      className="transition-opacity"
                    />

                    {/* Degree readout on highlighted chord */}
                    {isHighlighted && (
                      <g>
                        <rect
                          x={labelX - 24}
                          y={labelY - 10}
                          width="48"
                          height="20"
                          rx="4"
                          fill="#FFFFFF"
                          stroke={strokeColor}
                          strokeWidth="1.2"
                        />
                        <text
                          x={labelX}
                          y={labelY + 0.5}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={strokeColor}
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {Math.round(asp.shortestAngleDeg)}°
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Center Emblem */}
              <text
                x={CX}
                y={CY - 4}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#B83B1D"
                fontSize="10"
                fontWeight="600"
              >
                दृष्टि
              </text>
              <text
                x={CX}
                y={CY + 9}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#645B50"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
              >
                360°
              </text>

              {/* Planet Nodes around Inner Zodiac Track */}
              {planetNodes.list.map((node) => {
                const isPlanetSelected = selectedPlanetKey === node.planet.key;
                const isPartOfActiveAspect =
                  activeAspect?.from.key === node.planet.key ||
                  activeAspect?.to.key === node.planet.key;

                return (
                  <g
                    key={node.planet.key}
                    onClick={() => handleTogglePlanet(node.planet.key)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.planet.nameHi} — ${node.planet.rashiNameHi} ${node.planet.degreeFormatted}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTogglePlanet(node.planet.key);
                      }
                    }}
                  >
                    {/* True sidereal tick line to zodiac edge */}
                    <line
                      x1={node.truePos.x}
                      y1={node.truePos.y}
                      x2={node.nodePos.x}
                      y2={node.nodePos.y}
                      stroke={isPlanetSelected || isPartOfActiveAspect ? '#B83B1D' : '#C8BCA8'}
                      strokeWidth={isPlanetSelected || isPartOfActiveAspect ? 1.5 : 0.9}
                    />
                    <circle
                      cx={node.truePos.x}
                      cy={node.truePos.y}
                      r={2.5}
                      fill={isPlanetSelected || isPartOfActiveAspect ? '#B83B1D' : '#8A7E70'}
                    />

                    {/* Planet Node Circle */}
                    <circle
                      cx={node.nodePos.x}
                      cy={node.nodePos.y}
                      r={isPlanetSelected ? 17 : 15}
                      fill={
                        isPlanetSelected
                          ? '#B83B1D'
                          : isPartOfActiveAspect
                          ? '#F3E5DC'
                          : '#FFFFFF'
                      }
                      stroke={
                        isPlanetSelected || isPartOfActiveAspect ? '#B83B1D' : '#B8A992'
                      }
                      strokeWidth={isPlanetSelected || isPartOfActiveAspect ? 2 : 1.25}
                    />

                    {/* Hindi Short Planet Name */}
                    <text
                      x={node.nodePos.x}
                      y={node.nodePos.y + 0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isPlanetSelected ? '#FAF8F4' : '#1C1814'}
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {node.planet.shortHi}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Visual Legend (Color + Line Style — accessible, never hue-only) */}
            <div className="mt-3 pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-[#645B50]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-5 h-0.5 bg-[#1B6B46]" aria-hidden="true" />
                <span>सौम्य व शुभ दृष्टि</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-5 border-t-2 border-dashed border-[#B83B1D]"
                  aria-hidden="true"
                />
                <span>विशेष / तीव्र दृष्टि</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-5 border-t-2 border-dotted border-[#8A5A12]"
                  aria-hidden="true"
                />
                <span>युति (0° संयोग)</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right 6 Columns: Selected Aspect Spotlight + Planet Summary + All Aspect Pairs */}
        <div className="lg:col-span-6 space-y-5">
          {/* Selected Planet Drishti Summary (shown when a specific planet is focused) */}
          {selectedPlanetProfile && (
            <div className="p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#1C1814]">
                  {selectedPlanetProfile.planet.symbol} {selectedPlanetProfile.planet.nameHi} की दृष्टि रूपरेखा
                </p>
                <span className="text-xs font-mono tabular-nums text-[#645B50]">
                  भाव {selectedPlanetProfile.planet.house} · {selectedPlanetProfile.planet.rashiNameHi}{' '}
                  {selectedPlanetProfile.planet.degreeFormatted}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#645B50]">
                <strong className="text-[#1C1814] font-medium">दृष्टि नियम:</strong>{' '}
                {selectedPlanetProfile.aspectRulesHi}
              </p>
              <p className="mt-1 text-xs text-[#645B50]">
                <strong className="text-[#1C1814] font-medium">दृष्टि प्राप्त भाव:</strong>{' '}
                {selectedPlanetProfile.aspectedHouseNumbers.map((h) => `भाव ${h}`).join(', ')}
              </p>
            </div>
          )}

          {/* Active / Hovered Aspect Detail Spotlight */}
          {activeAspect ? (
            <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
                <span className={`font-semibold ${getAspectTextClass(activeAspect.nature)}`}>
                  {activeAspect.natureLabelHi}
                </span>
                <span className="font-mono tabular-nums">
                  कोण {activeAspect.shortestAngleDeg}° · अंश अंतर {activeAspect.orbDeg}°
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="font-display text-xl text-[#1C1814]">
                  {activeAspect.from.symbol} {activeAspect.from.nameHi}
                </span>
                {activeAspect.isMutual ? (
                  <ArrowLeftRight className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                )}
                <span className="font-display text-xl text-[#1C1814]">
                  {activeAspect.to.symbol} {activeAspect.to.nameHi}
                </span>
              </div>

              <p className="mt-1 text-xs font-medium text-[#645B50]">
                {activeAspect.aspectTypeHi} · भाव {activeAspect.from.house} → भाव {activeAspect.to.house}
              </p>

              {/* Drishti Strength Bar */}
              <div className="mt-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#645B50]">दृष्टि प्रभाव बल ({activeAspect.strengthLabelHi})</span>
                  <span className="font-mono font-semibold tabular-nums text-[#1C1814]">
                    {activeAspect.strengthPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${activeAspect.strengthPct}%`,
                      backgroundColor: getAspectStrokeColor(activeAspect.nature),
                    }}
                  />
                </div>
              </div>

              <p className="mt-4 text-sm text-[#1C1814] leading-relaxed">
                {activeAspect.explanationHi}
              </p>
              <p className="mt-3 pt-3 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
                <strong className="text-[#1C1814] font-medium">व्यावहारिक मार्गदर्शन:</strong>{' '}
                {activeAspect.practicalTipHi}
              </p>
            </div>
          ) : (
            <div className="p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg text-center">
              <Eye className="w-6 h-6 text-[#645B50] mx-auto" aria-hidden="true" />
              <p className="mt-2 text-sm text-[#1C1814] font-medium">
                इस फ़िल्टर के अंतर्गत कोई सक्रिय ग्रह दृष्टि नहीं मिली
              </p>
              <p className="mt-1 text-xs text-[#645B50]">
                कृपया "सभी दृष्टियाँ" चुनें या किसी अन्य ग्रह पर क्लिक करें।
              </p>
            </div>
          )}

          {/* Interactive List of Active Planetary Aspects */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold text-[#645B50]">
                सक्रिय ग्रह संबंध सूची ({visibleAspects.length}) — विवरण देखने हेतु चुनें
              </h4>
            </div>

            {visibleAspects.length > 0 && (
              <div className="max-h-[260px] overflow-y-auto border border-[#E4DDD1] rounded-lg divide-y divide-[#E4DDD1] bg-[#FFFFFF]">
                {visibleAspects.map((asp) => {
                  const isActive = activeAspect?.id === asp.id;
                  return (
                    <button
                      key={asp.id}
                      type="button"
                      onClick={() => setSelectedAspectId(asp.id)}
                      onMouseEnter={() => setHoveredAspectId(asp.id)}
                      onMouseLeave={() => setHoveredAspectId(null)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F3E5DC]/70' : 'hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
                          <span>{asp.from.nameHi}</span>
                          <span className="text-[#B83B1D]" aria-hidden="true">
                            {asp.isMutual ? '↔' : '→'}
                          </span>
                          <span>{asp.to.nameHi}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
                          {asp.aspectTypeHi}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p
                          className={`font-mono text-xs font-semibold tabular-nums ${getAspectTextClass(
                            asp.nature
                          )}`}
                        >
                          {asp.shortestAngleDeg}°
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-[#645B50]">
                          बल {asp.strengthPct}%
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Educational Footer Strip: Classical Parashari Drishti Rules */}
      <div className="pt-4 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#645B50]">
        <p>
          <strong className="text-[#1C1814]">सभी नवग्रह:</strong> अपने स्थान से ठीक सामने <span className="font-mono tabular-nums">7वें</span> भाव (<span className="font-mono tabular-nums">180°</span>) पर पूर्ण दृष्टि डालते हैं।
        </p>
        <p>
          <strong className="text-[#1B6B46]">बृहस्पति विशेष दृष्टि:</strong> <span className="font-mono tabular-nums">5वें (120°)</span>, <span className="font-mono tabular-nums">7वें</span> व <span className="font-mono tabular-nums">9वें (240°)</span> भाव पर ज्ञान व संरक्षण देते हैं।
        </p>
        <p>
          <strong className="text-[#B83B1D]">मंगल विशेष दृष्टि:</strong> <span className="font-mono tabular-nums">4थे (90°)</span>, <span className="font-mono tabular-nums">7वें</span> व <span className="font-mono tabular-nums">8वें (210°)</span> भाव पर ऊर्जा व साहस सक्रिय करते हैं।
        </p>
        <p>
          <strong className="text-[#1C1814]">शनि विशेष दृष्टि:</strong> <span className="font-mono tabular-nums">3रे (60°)</span>, <span className="font-mono tabular-nums">7वें</span> व <span className="font-mono tabular-nums">10वें (270°)</span> भाव में कर्म व अनुशासन की परीक्षा लेते हैं।
        </p>
      </div>
    </div>
  );
};
