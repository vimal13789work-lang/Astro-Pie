import React, { useMemo, useState } from 'react';
import { Compass, Eye, Orbit, Sparkles } from 'lucide-react';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from '../lib/vedicKundali';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';
import { GrahaPowerConjunctionSection } from './GrahaPowerConjunctionSection';

interface GrahaSthitiMapSectionProps {
  kundali: KundaliData;
  selectedDate: Date;
}

type SkyOrientation = 'lagna' | 'aries';
type SkySourceMode = 'natal' | 'transit';

const PLANET_COLORS: Record<PlanetKey, string> = {
  sun: '#F6B84C',
  moon: '#E6EEF8',
  mars: '#E86A50',
  mercury: '#6CD49B',
  jupiter: '#F0C76E',
  venus: '#F0A6C4',
  saturn: '#9BB4D8',
  rahu: '#B8A8E8',
  ketu: '#D9A782',
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const OBLIQUITY_DEG = 23.4393;

/** Convert Sidereal Ecliptic Longitude + Ayanamsa -> Tropical Lon, Right Ascension (HHh MMm), Declination (±DD° MM') */
function computeEquatorialCoords(siderealLon: number, ayanamsa: number): {
  tropicalLonDeg: number;
  raFormatted: string;
  decFormatted: string;
} {
  const tropicalLon = (siderealLon + ayanamsa + 360) % 360;
  const lam = tropicalLon * DEG2RAD;
  const eps = OBLIQUITY_DEG * DEG2RAD;

  const sinDec = Math.sin(eps) * Math.sin(lam);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const decDeg = decRad * RAD2DEG;

  const y = Math.cos(eps) * Math.sin(lam);
  const x = Math.cos(lam);
  let raDeg = Math.atan2(y, x) * RAD2DEG;
  if (raDeg < 0) raDeg += 360;

  const raTotalMinutes = Math.round((raDeg / 15) * 60);
  const raHours = Math.floor(raTotalMinutes / 60) % 24;
  const raMins = raTotalMinutes % 60;

  const decSign = decDeg >= 0 ? '+' : '−';
  const absDec = Math.abs(decDeg);
  const dWhole = Math.floor(absDec);
  const dMin = Math.round((absDec - dWhole) * 60);
  const adjDeg = dMin === 60 ? dWhole + 1 : dWhole;
  const adjMin = dMin === 60 ? 0 : dMin;

  return {
    tropicalLonDeg: tropicalLon,
    raFormatted: `${String(raHours).padStart(2, '0')}h ${String(raMins).padStart(2, '0')}m`,
    decFormatted: `${decSign}${adjDeg}° ${String(adjMin).padStart(2, '0')}'`,
  };
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = angleDeg * DEG2RAD;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  // Counter-clockwise on screen (decreasing angle) vs clockwise (increasing angle)
  const sweepOuter = endDeg > startDeg ? 1 : 0;
  const sweepInner = sweepOuter === 1 ? 0 : 1;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} ${sweepOuter} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} ${sweepInner} ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

// Deterministic background star positions for the celestial dome (no Math.random jitter)
const SKY_STARS: { x: number; y: number; r: number; o: number }[] = Array.from(
  { length: 48 },
  (_, idx) => {
    const angle = (idx * 137.508) % 360;
    const dist = 36 + ((idx * 29) % 142);
    const pt = polarToCartesian(240, 240, dist, angle);
    return {
      x: pt.x,
      y: pt.y,
      r: idx % 5 === 0 ? 1.4 : 0.85,
      o: idx % 4 === 0 ? 0.55 : 0.25,
    };
  }
);

export const GrahaSthitiMapSection: React.FC<GrahaSthitiMapSectionProps> = ({
  kundali,
  selectedDate,
}) => {
  const [orientation, setOrientation] = useState<SkyOrientation>('lagna');
  const [sourceMode, setSourceMode] = useState<SkySourceMode>('natal');
  const [selectedPlanetKey, setSelectedPlanetKey] = useState<PlanetKey>('moon');

  // Optional current-date transit sky positions mapped onto user's birth Lagna houses
  const transitKundali = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return calculateVedicKundali({
      name: 'वर्तमान गोचर आकाश',
      birthDateStr: `${y}-${m}-${d}`,
      birthTimeStr: '12:00',
      city: kundali.city,
      referenceDate: selectedDate,
    });
  }, [selectedDate, kundali.city]);

  // Active planets list: either Natal or Live Sky mapped to user's natal Lagna houses
  const displayedPlanets: KundaliPlanetPosition[] = useMemo(() => {
    if (sourceMode === 'natal') return kundali.planets;
    return transitKundali.planets.map((tp) => ({
      ...tp,
      house: ((tp.rashiIndex - kundali.lagnaRashiIndex + 12) % 12) + 1,
    }));
  }, [sourceMode, kundali.planets, kundali.lagnaRashiIndex, transitKundali.planets]);

  const activeAyanamsa =
    sourceMode === 'natal' ? kundali.ayanamsa : transitKundali.ayanamsa;

  const selectedPlanet =
    displayedPlanets.find((p) => p.key === selectedPlanetKey) ??
    displayedPlanets[0];

  const selectedHouseMeta =
    kundali.houses[selectedPlanet.house - 1] ?? kundali.houses[0];

  const selectedEquatorial = useMemo(
    () => computeEquatorialCoords(selectedPlanet.siderealLon, activeAyanamsa),
    [selectedPlanet.siderealLon, activeAyanamsa]
  );

  // Convert Sidereal Longitude (0..360) -> SVG screen angle (degrees)
  // Counter-clockwise zodiacal progression (East/Lagna at 180° left -> 4th at 90° bottom -> 7th at 0° right -> 10th at 270° top)
  const baseZeroLon =
    orientation === 'lagna' ? kundali.lagnaRashiIndex * 30 : 0;

  const lonToScreenAngle = (lonDeg: number): number => {
    const rel = (lonDeg - baseZeroLon + 360) % 360;
    return (180 - rel + 360) % 360;
  };

  // Place planets with radial collision-staggering when longitudes are within 14°
  const placedPlanets = useMemo(() => {
    const sorted = [...displayedPlanets].sort(
      (a, b) => a.siderealLon - b.siderealLon
    );
    const orbitRadii = [142, 118, 94];
    const assigned: {
      planet: KundaliPlanetPosition;
      angleDeg: number;
      orbitR: number;
      x: number;
      y: number;
      rimX: number;
      rimY: number;
    }[] = [];

    for (const planet of sorted) {
      const angleDeg = lonToScreenAngle(planet.siderealLon);
      let trackIdx = 0;
      for (const prev of assigned) {
        const diff = Math.abs(planet.siderealLon - prev.planet.siderealLon);
        const minDiff = Math.min(diff, 360 - diff);
        if (minDiff < 14 && prev.orbitR === orbitRadii[trackIdx]) {
          trackIdx = (trackIdx + 1) % orbitRadii.length;
        }
      }
      const orbitR = orbitRadii[trackIdx];
      const pt = polarToCartesian(240, 240, orbitR, angleDeg);
      const rim = polarToCartesian(240, 240, 174, angleDeg);
      assigned.push({
        planet,
        angleDeg,
        orbitR,
        x: pt.x,
        y: pt.y,
        rimX: rim.x,
        rimY: rim.y,
      });
    }
    return assigned;
  }, [displayedPlanets, baseZeroLon]);

  // Lagna exact point on ecliptic
  const lagnaAngle = lonToScreenAngle(kundali.lagnaLon);
  const lagnaRim = polarToCartesian(240, 240, 174, lagnaAngle);
  const lagnaInner = polarToCartesian(240, 240, 62, lagnaAngle);

  const selectedHouseRashiIdx = (kundali.lagnaRashiIndex + selectedPlanet.house - 1) % 12;
  const selectedSectorStartAngle = lonToScreenAngle(selectedHouseRashiIdx * 30);
  const selectedSectorEndAngle = selectedSectorStartAngle - 30;

  return (
    <section
      id="graha-sthiti-map"
      aria-labelledby="graha-sthiti-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            03. खगोलीय आकाश मानचित्र · ३६०° क्रांतिवृत्त निर्देशांक एवं भाव स्थिति
          </p>
          <h2
            id="graha-sthiti-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            ग्रह स्थिति मानचित्र (इंटरैक्टिव आकाश चक्र)
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            वर्गाकार राशि चक्र के विपरीत, यह ३६०° खगोलीय मानचित्र प्रत्येक ग्रह के सटीक निरयण अंश, विषुवांश-क्रांति (RA/Dec), नक्षत्र व वर्तमान राशि भाव को वास्तविक आकाश वृत्त पर स्पष्ट रूप से दर्शाता है।
          </p>
        </div>

        {/* Mode & Orientation Segmented Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="आकाश डेटा स्रोत"
            className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'natal'}
              onClick={() => setSourceMode('natal')}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                sourceMode === 'natal'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              जन्म आकाश
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'transit'}
              onClick={() => setSourceMode('transit')}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                sourceMode === 'transit'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              वर्तमान गोचर आकाश
            </button>
          </div>

          <div
            role="tablist"
            aria-label="चक्र अभिविन्यास"
            className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={orientation === 'lagna'}
              onClick={() => setOrientation('lagna')}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                orientation === 'lagna'
                  ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              लग्न क्षितिज
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={orientation === 'aries'}
              onClick={() => setOrientation('aries')}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                orientation === 'aries'
                  ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              मेष 0° स्थिर
            </button>
          </div>
        </div>
      </div>

      {/* Main 12-Column Split: Left 7 = Interactive 360° Celestial Sky Map | Right 5 = Coordinate Inspector */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Observatory Celestial Sky Planisphere */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[500px] p-3 sm:p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <svg
              viewBox="0 0 480 480"
              className="w-full h-auto select-none"
              role="img"
              aria-label="३६० डिग्री खगोलीय ग्रह स्थिति मानचित्र"
            >
              <defs>
                <radialGradient id="skyDomeGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#1E2738" />
                  <stop offset="72%" stopColor="#141B27" />
                  <stop offset="100%" stopColor="#0E131C" />
                </radialGradient>
              </defs>

              {/* Outer Archival Bezel */}
              <circle
                cx="240"
                cy="240"
                r="232"
                fill="#141B27"
                stroke="#CBBBA0"
                strokeWidth="1.5"
              />
              {/* Deep Sky Dome */}
              <circle cx="240" cy="240" r="224" fill="url(#skyDomeGrad)" />

              {/* Subtle Starfield */}
              {SKY_STARS.map((st, idx) => (
                <circle
                  key={idx}
                  cx={st.x}
                  cy={st.y}
                  r={st.r}
                  fill="#F3E9D2"
                  opacity={st.o}
                />
              ))}

              {/* Highlighted Sector for Selected Planet's House */}
              <path
                d={describeSectorPath(
                  240,
                  240,
                  62,
                  174,
                  selectedSectorStartAngle,
                  selectedSectorEndAngle
                )}
                fill="#B83B1D"
                opacity="0.22"
              />

              {/* Concentric Celestial Rings */}
              <circle
                cx="240"
                cy="240"
                r="214"
                fill="none"
                stroke="#404D63"
                strokeWidth="1"
              />
              <circle
                cx="240"
                cy="240"
                r="174"
                fill="none"
                stroke="#5A6880"
                strokeWidth="1.2"
              />
              <circle
                cx="240"
                cy="240"
                r="142"
                fill="none"
                stroke="#2E3A4E"
                strokeWidth="0.75"
                strokeDasharray="2 3"
              />
              <circle
                cx="240"
                cy="240"
                r="118"
                fill="none"
                stroke="#2E3A4E"
                strokeWidth="0.75"
                strokeDasharray="2 3"
              />
              <circle
                cx="240"
                cy="240"
                r="94"
                fill="none"
                stroke="#2E3A4E"
                strokeWidth="0.75"
                strokeDasharray="2 3"
              />
              <circle
                cx="240"
                cy="240"
                r="62"
                fill="#0F1520"
                stroke="#5A6880"
                strokeWidth="1"
              />

              {/* 27 Nakshatra subtle ticks along ecliptic rim */}
              {Array.from({ length: 27 }, (_, nIdx) => {
                const nLon = nIdx * (360 / 27);
                const ang = lonToScreenAngle(nLon);
                const p1 = polarToCartesian(240, 240, 174, ang);
                const p2 = polarToCartesian(240, 240, 180, ang);
                return (
                  <line
                    key={`nak-${nIdx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#6E7C94"
                    strokeWidth="0.75"
                    opacity="0.65"
                  />
                );
              })}

              {/* 12 Zodiac Sign Divisions, Rashi Names & House Numbers */}
              {Array.from({ length: 12 }, (_, rashiIdx) => {
                const startLon = rashiIdx * 30;
                const midLon = startLon + 15;
                const boundaryAngle = lonToScreenAngle(startLon);
                const midAngle = lonToScreenAngle(midLon);

                const outerPt = polarToCartesian(240, 240, 214, boundaryAngle);
                const innerPt = polarToCartesian(240, 240, 62, boundaryAngle);
                const rashiLabelPt = polarToCartesian(240, 240, 195, midAngle);
                const degLabelPt = polarToCartesian(240, 240, 222, boundaryAngle);
                const houseNum =
                  ((rashiIdx - kundali.lagnaRashiIndex + 12) % 12) + 1;
                const houseLabelPt = polarToCartesian(240, 240, 74, midAngle);

                const isSelectedHouse = houseNum === selectedPlanet.house;

                return (
                  <g key={`rashi-${rashiIdx}`}>
                    <line
                      x1={outerPt.x}
                      y1={outerPt.y}
                      x2={innerPt.x}
                      y2={innerPt.y}
                      stroke="#3C4A60"
                      strokeWidth="0.9"
                    />
                    {/* Ecliptic 30° degree mark on outer bezel */}
                    <text
                      x={degLabelPt.x}
                      y={degLabelPt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="7.5"
                      fill="#95A4BC"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {startLon}°
                    </text>
                    {/* Rashi Name in Outer Zodiac Band */}
                    <text
                      x={rashiLabelPt.x}
                      y={rashiLabelPt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="10.5"
                      fontWeight={isSelectedHouse ? '700' : '500'}
                      fill={isSelectedHouse ? '#F6B84C' : '#E8E2D5'}
                    >
                      {RASHI_NAMES_HI[rashiIdx]}
                    </text>
                    {/* House Number near Inner Sanctum */}
                    <text
                      x={houseLabelPt.x}
                      y={houseLabelPt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="9.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={isSelectedHouse ? '700' : '500'}
                      fill={isSelectedHouse ? '#F6B84C' : '#8E9DB5'}
                    >
                      भा.{houseNum}
                    </text>
                  </g>
                );
              })}

              {/* Exact Lagna (Eastern Ascendant) Ray */}
              <line
                x1={lagnaInner.x}
                y1={lagnaInner.y}
                x2={lagnaRim.x}
                y2={lagnaRim.y}
                stroke="#E86A50"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <circle cx={lagnaRim.x} cy={lagnaRim.y} r="3.5" fill="#E86A50" />
              <text
                x={polarToCartesian(240, 240, 162, lagnaAngle).x}
                y={polarToCartesian(240, 240, 162, lagnaAngle).y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="9"
                fontWeight="700"
                fill="#F29B87"
              >
                लग्न
              </text>

              {/* Interactive Planet Nodes + Exact Ecliptic Degree Rays */}
              {placedPlanets.map(({ planet, x, y, rimX, rimY }) => {
                const isSelected = planet.key === selectedPlanet.key;
                const color = PLANET_COLORS[planet.key];

                return (
                  <g
                    key={planet.key}
                    role="button"
                    tabIndex={0}
                    aria-label={`${planet.nameHi}, ${planet.rashiNameHi} राशि ${planet.degreeFormatted}, भाव ${planet.house}`}
                    onClick={() => setSelectedPlanetKey(planet.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedPlanetKey(planet.key);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {/* Exact Coordinate Pointer Line to Ecliptic Rim */}
                    <line
                      x1={x}
                      y1={y}
                      x2={rimX}
                      y2={rimY}
                      stroke={color}
                      strokeWidth={isSelected ? '1.8' : '0.8'}
                      opacity={isSelected ? 0.95 : 0.45}
                    />
                    <circle
                      cx={rimX}
                      cy={rimY}
                      r={isSelected ? '3.5' : '2'}
                      fill={color}
                    />

                    {/* Selection Halo */}
                    {isSelected && (
                      <circle
                        cx={x}
                        cy={y}
                        r="18"
                        fill="none"
                        stroke={color}
                        strokeWidth="1.5"
                        strokeDasharray="3 2"
                      />
                    )}

                    {/* Planet Disc */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? '13.5' : '11.5'}
                      fill={isSelected ? color : '#1D2738'}
                      stroke={color}
                      strokeWidth={isSelected ? '2' : '1.4'}
                    />
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={isSelected ? '12.5' : '11'}
                      fontWeight="700"
                      fill={isSelected ? '#141B27' : color}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {planet.symbol}
                    </text>
                  </g>
                );
              })}

              {/* Central Earth / Observatory Hub */}
              <text
                x="240"
                y="228"
                textAnchor="middle"
                fontSize="10"
                fill="#A9B6CA"
              >
                {sourceMode === 'natal' ? 'जन्म आकाश' : 'गोचर आकाश'}
              </text>
              <text
                x="240"
                y="245"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#F3E9D2"
              >
                {kundali.lagnaRashiNameHi} लग्न
              </text>
              <text
                x="240"
                y="261"
                textAnchor="middle"
                fontSize="9"
                fill="#95A4BC"
                fontFamily="IBM Plex Mono, monospace"
              >
                अयनांश {activeAyanamsa.toFixed(2)}°
              </text>
            </svg>

            {/* Orientation Caption */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
              <span>
                {orientation === 'lagna'
                  ? 'बायाँ क्षितिज (180°) = प्रथम भाव (लग्न) · वामावर्त भाव क्रम'
                  : 'बायाँ बिंदु = मेष 0° (अश्विनी आरंभ) · वामावर्त क्रांतिवृत्त'}
              </span>
              <span className="font-mono tabular-nums">360° निरयण वृत्त</span>
            </div>
          </div>

          {/* Quick Clickable 9-Planet Selector Bar */}
          <div
            role="group"
            aria-label="ग्रह चुनें"
            className="mt-4 w-full max-w-[500px] grid grid-cols-3 sm:grid-cols-9 gap-1.5"
          >
            {displayedPlanets.map((p) => {
              const isSel = p.key === selectedPlanet.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedPlanetKey(p.key)}
                  aria-pressed={isSel}
                  className={`py-2 px-1 rounded-md border text-center transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                  }`}
                >
                  <span className="block font-mono text-sm leading-none" aria-hidden="true">
                    {p.symbol}
                  </span>
                  <span className="block mt-1 text-[10px] font-medium truncate">
                    {p.shortHi}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 5 Columns: Celestial Coordinates & House Inspector */}
        <div className="lg:col-span-5 space-y-4">
          {/* Selected Planet Coordinate Card */}
          <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
              <div>
                <p className="text-xs font-medium text-[#B83B1D]">
                  चयनित ग्रह खगोलीय विवरण ·{' '}
                  {sourceMode === 'natal' ? 'जन्मकालीन' : 'वर्तमान गोचर'}
                </p>
                <h3 className="mt-1 font-display text-2xl text-[#1C1814] flex items-center gap-2">
                  <span className="font-mono text-xl text-[#B83B1D]" aria-hidden="true">
                    {selectedPlanet.symbol}
                  </span>
                  <span>{selectedPlanet.nameHi}</span>
                </h3>
                <p className="mt-0.5 text-xs text-[#645B50]">
                  अवस्था: <strong className="text-[#1C1814] font-medium">{selectedPlanet.dignityLabelHi}</strong>
                  {selectedPlanet.isRetrograde ? ' · वक्री (प्रतीप गति)' : ' · मार्गी'}
                  {selectedPlanet.isCombust ? ' · सूर्य-अस्त' : ''}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="font-mono text-lg font-bold tabular-nums text-[#1C1814]">
                  भाव {selectedPlanet.house}
                </p>
                <p className="text-xs text-[#645B50]">
                  {selectedPlanet.rashiNameHi} राशि
                </p>
              </div>
            </div>

            {/* Structured Celestial Coordinates Definition Grid */}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">निरयण क्रांतिवृत्त (Sidereal)</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#1C1814]">
                  {selectedPlanet.siderealLon.toFixed(2)}°
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">राशि में अंश</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#1C1814]">
                  {selectedPlanet.rashiNameHi} · {selectedPlanet.degreeFormatted}
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">विषुवांश (Right Ascension)</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#1C1814]">
                  {selectedEquatorial.raFormatted}
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">क्रांति (Declination)</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#1C1814]">
                  {selectedEquatorial.decFormatted}
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">नक्षत्र एवं चरण</dt>
                <dd className="mt-1 text-sm font-medium text-[#1C1814]">
                  {selectedPlanet.nakshatraNameHi} (चरण {selectedPlanet.nakshatraPada})
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">नक्षत्र स्वामी / नवांश</dt>
                <dd className="mt-1 text-sm font-medium text-[#1C1814]">
                  {selectedPlanet.nakshatraLordHi} · {selectedPlanet.navamshaRashiNameHi}
                </dd>
              </div>
            </dl>

            {/* Current Zodiac House Context */}
            <div className="mt-4 pt-3.5 border-t border-[#E4DDD1]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
                <Compass className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>{selectedHouseMeta.titleHi}</span>
              </div>
              <p className="mt-1 text-xs text-[#B83B1D] font-medium">
                भाव क्षेत्र: {selectedHouseMeta.domainHi}
              </p>
              <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                {selectedHouseMeta.beginnerDescHi}
              </p>
            </div>
          </div>

          {/* Compact All-9 Celestial Coordinates Quick List */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
                <Orbit className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>नवग्रह क्रांतिवृत्त व भाव सूची</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#645B50]">
                <Eye className="w-3 h-3" aria-hidden="true" />
                <span>क्लिक कर देखें</span>
              </span>
            </div>

            <div className="divide-y divide-[#E4DDD1] border border-[#E4DDD1] rounded bg-[#FFFFFF] overflow-hidden">
              {displayedPlanets.map((p) => {
                const isSel = p.key === selectedPlanet.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setSelectedPlanetKey(p.key)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#FCEEE9] text-[#932D15] font-semibold'
                        : 'hover:bg-[#FAF8F4] text-[#1C1814]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span className="font-mono text-sm w-4 text-center shrink-0" aria-hidden="true">
                        {p.symbol}
                      </span>
                      <span className="truncate">
                        {p.nameHi}
                        {p.isRetrograde ? ' (व)' : ''}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#645B50] shrink-0">
                      {p.siderealLon.toFixed(1)}° · {p.rashiNameHi} · भाव {p.house}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quiet Astronomical Difference Note */}
          <p className="text-[11px] text-[#645B50] leading-relaxed flex items-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#B83B1D] mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              निरयण क्रांतिवृत्त अंश (0°–360°) लाहिड़ी अयनांश पर आधारित हैं; विषुवांश (RA) और क्रांति (Dec) सायन क्रांतिवृत्त से खगोलीय सूत्र द्वारा परिकलित हैं।
            </span>
          </p>
        </div>
      </div>

      <GrahaPowerConjunctionSection kundali={kundali} />

      <VedicSectionDeepAnalysis sectionId="graha-sthiti" variant="embedded" />
    </section>
  );
};
