import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Moon, RotateCcw } from 'lucide-react';
import {
  PanchangData,
  formatDegreesHi,
  formatTimeShortHi,
} from '../lib/vedicPanchang';

interface MoonIlluminationGaugeCardProps {
  panchang: PanchangData;
}

const TITHI_NAMES_15 = [
  'प्रतिपदा',
  'द्वितीया',
  'तृतीया',
  'चतुर्थी',
  'पंचमी',
  'षष्ठी',
  'सप्तमी',
  'अष्टमी',
  'नवमी',
  'दशमी',
  'एकादशी',
  'द्वादशी',
  'त्रयोदशी',
  'चतुर्दशी',
  'पूर्णिमा',
];

function formatTithiLabel(tithiNum: number): string {
  if (tithiNum === 15) return 'शुक्ल पूर्णिमा';
  if (tithiNum === 30) return 'कृष्ण अमावस्या';
  if (tithiNum < 15) return `शुक्ल ${TITHI_NAMES_15[tithiNum - 1]}`;
  return `कृष्ण ${TITHI_NAMES_15[tithiNum - 16]}`;
}

function getPhaseStageHi(angleDeg: number): {
  stageHi: string;
  directionHi: string;
  isWaxing: boolean;
} {
  const angle = ((angleDeg % 360) + 360) % 360;
  const isWaxing = angle > 0 && angle <= 180;

  if (angle < 6 || angle >= 354) {
    return { stageHi: 'अमावस्या (नव चन्द्र)', directionHi: 'संयुति · नया चक्र', isWaxing: true };
  }
  if (angle >= 174 && angle <= 186) {
    return { stageHi: 'पूर्णिमा (पूर्ण चन्द्र)', directionHi: 'पूर्ण प्रकाश (१००%)', isWaxing: true };
  }
  if (angle < 84) {
    return { stageHi: 'वर्धमान बाल चन्द्र', directionHi: 'शुक्ल पक्ष · प्रकाश बढ़ रहा है', isWaxing: true };
  }
  if (angle <= 96) {
    return { stageHi: 'शुक्ल अर्ध चन्द्र', directionHi: 'प्रथम चतुर्थांश (९०°)', isWaxing: true };
  }
  if (angle < 174) {
    return { stageHi: 'वर्धमान अधिकार्ध चन्द्र', directionHi: 'शुक्ल पक्ष · पूर्णिमा की ओर', isWaxing: true };
  }
  if (angle < 264) {
    return { stageHi: 'क्षीयमाण अधिकार्ध चन्द्र', directionHi: 'कृष्ण पक्ष · प्रकाश घट रहा है', isWaxing: false };
  }
  if (angle <= 276) {
    return { stageHi: 'कृष्ण अर्ध चन्द्र', directionHi: 'अंतिम चतुर्थांश (२७०°)', isWaxing: false };
  }
  return { stageHi: 'क्षीयमाण बाल चन्द्र', directionHi: 'कृष्ण पक्ष · अमावस्या की ओर', isWaxing: false };
}

/**
 * Generates an astronomically accurate spherical terminator SVG path
 * for a moon disc centered at (0, 0) with given radius.
 */
function buildMoonLitPath(radius: number, phaseAngleDeg: number): string {
  const rad = ((((phaseAngleDeg % 360) + 360) % 360) * Math.PI) / 180;
  const illum = (1 - Math.cos(rad)) / 2;

  if (illum <= 0.006) return '';
  if (illum >= 0.994) {
    return `M 0 ${-radius} A ${radius} ${radius} 0 1 1 0 ${radius} A ${radius} ${radius} 0 1 1 0 ${-radius} Z`;
  }

  const isWaxing = rad < Math.PI;
  const termRx = Math.max(0.5, Math.abs(Math.cos(rad)) * radius);

  if (isWaxing) {
    const sweep = rad < Math.PI / 2 ? 0 : 1;
    return `M 0 ${-radius} A ${radius} ${radius} 0 0 1 0 ${radius} A ${termRx.toFixed(2)} ${radius} 0 0 ${sweep} 0 ${-radius} Z`;
  }
  const sweep = rad < (3 * Math.PI) / 2 ? 0 : 1;
  return `M 0 ${-radius} A ${radius} ${radius} 0 0 0 0 ${radius} A ${termRx.toFixed(2)} ${radius} 0 0 ${sweep} 0 ${-radius} Z`;
}

const PHASE_MILESTONES = [
  { tithi: 1, labelHi: 'शुक्ल १', angle: 6, shortPct: '१%' },
  { tithi: 8, labelHi: 'शुक्ल अष्टमी', angle: 90, shortPct: '५०%' },
  { tithi: 15, labelHi: 'पूर्णिमा', angle: 180, shortPct: '१००%' },
  { tithi: 23, labelHi: 'कृष्ण अष्टमी', angle: 270, shortPct: '५०%' },
  { tithi: 30, labelHi: 'अमावस्या', angle: 0, shortPct: '०%' },
];

export const MoonIlluminationGaugeCard: React.FC<
  MoonIlluminationGaugeCardProps
> = ({ panchang }) => {
  const [previewTithi, setPreviewTithi] = useState<number | null>(null);

  useEffect(() => {
    setPreviewTithi(null);
  }, [panchang.dateStrHi, panchang.tithiNumber]);

  const isLiveToday = previewTithi === null || previewTithi === panchang.tithiNumber;
  const activeTithiNumber = previewTithi ?? panchang.tithiNumber;

  const activePhaseAngle = useMemo(() => {
    if (isLiveToday) return ((panchang.moonPhaseAngle % 360) + 360) % 360;
    if (activeTithiNumber === 15) return 180;
    if (activeTithiNumber === 30) return 0;
    return ((activeTithiNumber - 0.5) * 12) % 360;
  }, [isLiveToday, panchang.moonPhaseAngle, activeTithiNumber]);

  const illuminationPct = useMemo(() => {
    if (isLiveToday) {
      return Math.max(0, Math.min(100, Math.round(panchang.moonIllumination)));
    }
    const rad = (activePhaseAngle * Math.PI) / 180;
    return Math.max(0, Math.min(100, Math.round(((1 - Math.cos(rad)) / 2) * 100)));
  }, [isLiveToday, panchang.moonIllumination, activePhaseAngle]);

  const stageMeta = useMemo(
    () => getPhaseStageHi(activePhaseAngle),
    [activePhaseAngle]
  );

  // Exact intra-tithi completion (each Tithi spans exactly 12 degrees of Sun-Moon elongation)
  const tithiElapsedDeg = isLiveToday ? activePhaseAngle % 12 : 6;
  const intraTithiPct = Math.max(
    1,
    Math.min(100, Math.round((tithiElapsedDeg / 12) * 100))
  );

  // Paksha progress (1..15 within Shukla or Krishna Paksha)
  const isShukla = activeTithiNumber <= 15;
  const pakshaDay = isShukla ? activeTithiNumber : activeTithiNumber - 15;
  const pakshaProgressPct = Math.round((pakshaDay / 15) * 100);

  // Remaining Tithis to next Purnima & Amavasya
  const tithisToPurnima =
    activeTithiNumber <= 15
      ? 15 - activeTithiNumber
      : 30 - activeTithiNumber + 15;
  const tithisToAmavasya = 30 - activeTithiNumber;

  // Shodashakala (1..16 classical lunar Kala count)
  const kalaNumber =
    activeTithiNumber === 15
      ? 16
      : activeTithiNumber === 30
      ? 0
      : isShukla
      ? activeTithiNumber
      : Math.max(1, 16 - (activeTithiNumber - 15));

  // Circular SVG Gauge geometry
  const gaugeSize = 224;
  const center = gaugeSize / 2;
  const ringRadius = 88;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - illuminationPct / 100);

  // Endpoint dot coordinates on the circular progress arc (0% at 12 o'clock, clockwise)
  const arcEndRad = ((illuminationPct / 100) * 360 - 90) * (Math.PI / 180);
  const dotX = center + ringRadius * Math.cos(arcEndRad);
  const dotY = center + ringRadius * Math.sin(arcEndRad);

  const progressStrokeColor = isShukla ? '#B57B1B' : '#B83B1D';
  const moonDiscRadius = 42;
  const moonLitPath = buildMoonLitPath(moonDiscRadius, activePhaseAngle);

  const tithiLimb = panchang.limbs[0];

  const handleStepTithi = (delta: number) => {
    const next = ((activeTithiNumber - 1 + delta + 30) % 30) + 1;
    setPreviewTithi(next === panchang.tithiNumber ? null : next);
  };

  return (
    <section
      id="moon-illumination-gauge"
      aria-labelledby="moon-illumination-gauge-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Editorial Section Header */}
      <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>चन्द्र प्रकाश एवं तिथि प्रगति मापक · Lunar Illumination Gauge</span>
          </p>
          <h2
            id="moon-illumination-gauge-heading"
            className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            वर्तमान चन्द्र प्रकाश ({illuminationPct}%) एवं दृश्य तिथि चक्र
          </h2>
        </div>

        {/* Stepper / Reset Controls */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center bg-[#FFFFFF] border border-[#E4DDD1] rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => handleStepTithi(-1)}
              aria-label="पिछली तिथि देखें"
              className="px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#1C1814] hover:bg-[#FAF8F4] border-r border-[#E4DDD1] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>पिछली तिथि</span>
            </button>
            <button
              type="button"
              onClick={() => handleStepTithi(1)}
              aria-label="अगली तिथि देखें"
              className="px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#1C1814] hover:bg-[#FAF8F4] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>अगली तिथि</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {!isLiveToday && (
            <button
              type="button"
              onClick={() => setPreviewTithi(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] hover:bg-[#332C25] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>आज की स्थिति</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 12-Column Split: Left Circular Gauge / Right Tithi Progress & Visual Phase Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD1]">
        {/* Left 5 Columns: Circular Progress Gauge + Centered Visual Moon Phase */}
        <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col items-center justify-center bg-[#FAF8F4]/55">
          <div className="relative flex items-center justify-center">
            <svg
              width={gaugeSize}
              height={gaugeSize}
              viewBox={`0 0 ${gaugeSize} ${gaugeSize}`}
              role="img"
              aria-label={`चन्द्र प्रकाश ${illuminationPct} प्रतिशत — ${formatTithiLabel(
                activeTithiNumber
              )}, ${stageMeta.stageHi}`}
              className="block overflow-visible"
            >
              <defs>
                <radialGradient id="gauge-moon-lit" cx="36%" cy="32%" r="72%">
                  <stop offset="0%" stopColor="#FFFDF8" />
                  <stop offset="68%" stopColor="#F0E5CD" />
                  <stop offset="100%" stopColor="#D4C29F" />
                </radialGradient>
                <radialGradient id="gauge-moon-shadow" cx="50%" cy="50%" r="65%">
                  <stop offset="0%" stopColor="#352F28" />
                  <stop offset="100%" stopColor="#1C1814" />
                </radialGradient>
                <clipPath id="gauge-moon-clip">
                  <circle cx={0} cy={0} r={moonDiscRadius} />
                </clipPath>
              </defs>

              {/* Outer 30-Tithi Subtle Calibration Ticks */}
              {Array.from({ length: 30 }).map((_, idx) => {
                const deg = idx * 12 - 90;
                const rad = (deg * Math.PI) / 180;
                const isMajor = idx % 5 === 0;
                const rInner = ringRadius + 10;
                const rOuter = ringRadius + (isMajor ? 16 : 13);
                return (
                  <line
                    key={idx}
                    x1={center + rInner * Math.cos(rad)}
                    y1={center + rInner * Math.sin(rad)}
                    x2={center + rOuter * Math.cos(rad)}
                    y2={center + rOuter * Math.sin(rad)}
                    stroke={isMajor ? '#8A5A12' : '#CFC5B4'}
                    strokeWidth={isMajor ? 1.5 : 1}
                    strokeOpacity={isMajor ? 0.85 : 0.75}
                  />
                );
              })}

              {/* Circular Background Track */}
              <circle
                cx={center}
                cy={center}
                r={ringRadius}
                fill="none"
                stroke="#E4DDD1"
                strokeWidth={11}
              />

              {/* Dynamic Circular Illumination Progress Bar */}
              <circle
                cx={center}
                cy={center}
                r={ringRadius}
                fill="none"
                stroke={progressStrokeColor}
                strokeWidth={11}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${center} ${center})`}
                className="transition-all duration-500 ease-out"
              />

              {/* Active Endpoint Indicator Dot */}
              {illuminationPct > 0 && (
                <circle
                  cx={dotX}
                  cy={dotY}
                  r={6.5}
                  fill="#FAF8F4"
                  stroke={progressStrokeColor}
                  strokeWidth={2.5}
                  className="transition-all duration-500 ease-out"
                />
              )}

              {/* Subtle Inner Observatory Rim */}
              <circle
                cx={center}
                cy={center}
                r={moonDiscRadius + 10}
                fill="#FFFFFF"
                stroke="#E4DDD1"
                strokeWidth={1}
              />

              {/* Centered Visual Moon Phase Disc */}
              <g transform={`translate(${center}, ${center})`}>
                <circle
                  r={moonDiscRadius}
                  fill="url(#gauge-moon-shadow)"
                  stroke="#5A5045"
                  strokeWidth={1}
                />
                <g clipPath="url(#gauge-moon-clip)">
                  {moonLitPath && (
                    <path d={moonLitPath} fill="url(#gauge-moon-lit)" />
                  )}
                  {/* Subtle lunar craters / maria */}
                  <ellipse
                    cx={-13}
                    cy={-10}
                    rx={11}
                    ry={8}
                    fill="#7A6C58"
                    fillOpacity={0.14}
                  />
                  <ellipse
                    cx={12}
                    cy={6}
                    rx={10}
                    ry={12}
                    fill="#7A6C58"
                    fillOpacity={0.13}
                  />
                  <ellipse
                    cx={-4}
                    cy={15}
                    rx={12}
                    ry={7}
                    fill="#7A6C58"
                    fillOpacity={0.12}
                  />
                </g>
              </g>
            </svg>
          </div>

          {/* Crisp Illumination Percentage Readout Below Gauge */}
          <div className="mt-3 text-center">
            <p className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-[#1C1814] leading-none">
              {illuminationPct}%
            </p>
            <p className="mt-1 text-xs font-semibold text-[#1C1814]">
              {stageMeta.stageHi}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50]">
              {stageMeta.directionHi}
            </p>
          </div>
        </div>

        {/* Right 7 Columns: Tithi Progress Tracker & Interactive Visual Phase Milestones */}
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
          {/* Active Tithi Header & Intra-Tithi Completion Bar */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-[#645B50]">
                  {isLiveToday ? 'वर्तमान सक्रिय तिथि' : 'चयनित अनुकरण तिथि'} ·{' '}
                  {isShukla ? 'शुक्ल पक्ष (वर्धमान)' : 'कृष्ण पक्ष (क्षीयमाण)'}
                </p>
                <h3 className="mt-0.5 font-display text-2xl text-[#1C1814]">
                  {formatTithiLabel(activeTithiNumber)}
                </h3>
              </div>
              <p className="font-mono text-xs tabular-nums text-[#645B50]">
                तिथि <strong className="text-[#1C1814]">{activeTithiNumber}</strong> / 30 · कला{' '}
                <strong className="text-[#B83B1D]">{kalaNumber}</strong> / 16
              </p>
            </div>

            {/* Dual Progress Track: Intra-Tithi (12° Span) & Paksha (15-Day Span) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1C1814]">
                    {isLiveToday ? 'तिथि पूर्णता (12° कोणीय प्रगति)' : 'तिथि मध्य बिंदु (12° खंड)'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#B83B1D]">
                    {intraTithiPct}%
                  </span>
                </div>
                <div className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#B83B1D] rounded-full transition-all duration-300"
                    style={{ width: `${intraTithiPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                  {isLiveToday && tithiLimb.endTimeMinutes !== null
                    ? `समाप्ति: ${formatTimeShortHi(tithiLimb.endTimeMinutes)}${
                        tithiLimb.nextNameHi ? ` → ${tithiLimb.nextNameHi}` : ''
                      }`
                    : `${tithiElapsedDeg.toFixed(1)}° / 12.0° पूर्ण`}
                </p>
              </div>

              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1C1814]">
                    {isShukla ? 'शुक्ल पक्ष प्रगति' : 'कृष्ण पक्ष प्रगति'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#8A5A12]">
                    {pakshaDay} / 15
                  </span>
                </div>
                <div className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#B57B1B] rounded-full transition-all duration-300"
                    style={{ width: `${pakshaProgressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#645B50]">
                  {isShukla
                    ? tithisToPurnima === 0
                      ? 'आज पूर्णिमा पूर्णता दिवस है'
                      : `पूर्णिमा में ${tithisToPurnima} तिथियाँ शेष`
                    : tithisToAmavasya === 0
                    ? 'आज अमावस्या संयुति दिवस है'
                    : `अमावस्या में ${tithisToAmavasya} तिथियाँ शेष`}
                </p>
              </div>
            </div>

            {/* Key Astronomical Metrics Strip (Zero Pills) */}
            <div className="pt-3 border-t border-[#E4DDD1] grid grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-[#645B50]">सूर्य–चन्द्र कोण</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                  {formatDegreesHi(activePhaseAngle)}
                </p>
              </div>
              <div>
                <p className="text-[#645B50]">आगामी पूर्णिमा</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#8A5A12]">
                  {tithisToPurnima === 0 ? 'आज' : `${tithisToPurnima} तिथि शेष`}
                </p>
              </div>
              <div>
                <p className="text-[#645B50]">आगामी अमावस्या</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                  {tithisToAmavasya === 0 ? 'आज' : `${tithisToAmavasya} तिथि शेष`}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive 5-Milestone Visual Moon Phase Strip */}
          <div className="pt-4 border-t border-[#E4DDD1] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#1C1814]">
                प्रमुख चन्द्र कला पड़ाव (तुलना हेतु क्लिक करें)
              </span>
              <span className="text-[11px] text-[#645B50]">
                दृश्य कला बनाम तिथि
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {PHASE_MILESTONES.map((ms) => {
                const isSelected = activeTithiNumber === ms.tithi;
                const miniR = 11;
                const miniLit = buildMoonLitPath(miniR, ms.angle);

                return (
                  <button
                    key={ms.tithi}
                    type="button"
                    onClick={() =>
                      setPreviewTithi(
                        ms.tithi === panchang.tithiNumber ? null : ms.tithi
                      )
                    }
                    aria-pressed={isSelected}
                    className={`p-2 rounded-md border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                        : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                    }`}
                  >
                    <svg
                      width={26}
                      height={26}
                      viewBox="-13 -13 26 26"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <circle
                        r={miniR}
                        fill="#2A241E"
                        stroke={isSelected ? '#D4A359' : '#645B50'}
                        strokeWidth={0.8}
                      />
                      {miniLit && <path d={miniLit} fill="#F4EAD4" />}
                    </svg>
                    <span className="text-[10px] font-medium leading-tight text-center truncate w-full">
                      {ms.labelHi}
                    </span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        isSelected ? 'text-[#FAF8F4]/80' : 'text-[#645B50]'
                      }`}
                    >
                      {ms.shortPct}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
