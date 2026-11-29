import React, { useMemo } from 'react';
import { Sunrise, Sunset, Sun, Moon, RotateCcw, Clock } from 'lucide-react';
import {
  PanchangData,
  QualityLevel,
  formatDurationHi,
  formatTimeHi,
  formatTimeShortHi,
  inspectMomentOfDay,
} from '../lib/vedicPanchang';

interface SolarMuhuratDialProps {
  panchang: PanchangData;
  inspectedMinute: number;
  onChangeMinute: (min: number) => void;
  isToday: boolean;
  liveMinute: number;
  onResetToNow: () => void;
}

function qualityTextColor(q: QualityLevel): string {
  switch (q) {
    case 'ati-shubh':
    case 'shubh':
      return 'text-[#1B6B46]';
    case 'samanya':
      return 'text-[#9A6314]';
    case 'ashubh':
      return 'text-[#9F2B2B]';
  }
}

export const SolarMuhuratDial: React.FC<SolarMuhuratDialProps> = ({
  panchang,
  inspectedMinute,
  onChangeMinute,
  isToday,
  liveMinute,
  onResetToNow,
}) => {
  const minSlider = Math.max(0, panchang.sunriseMinutes - 105);
  const maxSlider = panchang.nextSunriseMinutes;

  const inspection = useMemo(
    () => inspectMomentOfDay(panchang, inspectedMinute),
    [panchang, inspectedMinute]
  );

  // SVG Solar Arc geometry (viewBox 0 0 640 250)
  // Horizon at y = 178; Sunrise at x = 76, Sunset at x = 564
  const horizonY = 178;
  const startX = 76;
  const endX = 564;
  const arcWidth = endX - startX; // 488
  const centerX = (startX + endX) / 2; // 320
  const rx = arcWidth / 2; // 244
  const ry = 134;

  // Map sunProgress (0..1 daytime) to angle along top semi-ellipse (PI -> 0)
  // Nighttime maps along subtle bottom reflection or clamped edge
  const clampedDayProgress = Math.max(0, Math.min(1, inspection.sunProgress));
  const sunAngle = Math.PI * (1 - clampedDayProgress);
  const sunX = inspection.isDaytime
    ? centerX + rx * Math.cos(sunAngle)
    : inspection.sunProgress < 0
    ? startX - Math.min(54, Math.abs(inspection.sunProgress) * 140)
    : endX + Math.min(54, (inspection.sunProgress - 1) * 140);
  const sunY = inspection.isDaytime
    ? horizonY - ry * Math.sin(sunAngle)
    : horizonY + 26;

  // Helper to convert any daytime minute to X on the horizon timeline bar (x=40..600 represents full Vedic day)
  const timelineStartX = 36;
  const timelineWidth = 568;
  const mapMinToBarX = (m: number) => {
    const ratio = (m - minSlider) / Math.max(1, maxSlider - minSlider);
    return timelineStartX + Math.max(0, Math.min(1, ratio)) * timelineWidth;
  };

  const quickJumps = useMemo(() => {
    const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');
    const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
    const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
    const godhuli = panchang.shubhMuhurats.find((w) => w.id === 'godhuli');
    const nishita = panchang.shubhMuhurats.find((w) => w.id === 'nishita');
    return [
      brahma && { label: 'ब्रह्म मुहूर्त', minute: brahma.startMinutes + 10 },
      { label: 'सूर्योदय', minute: panchang.sunriseMinutes },
      abhijit && { label: 'अभिजित मुहूर्त', minute: abhijit.startMinutes + 10 },
      rahu && { label: 'राहुकाल', minute: rahu.startMinutes + 15 },
      godhuli && { label: 'गोधूलि वेला', minute: godhuli.startMinutes + 6 },
      nishita && { label: 'निशिता मुहूर्त', minute: nishita.startMinutes + 10 },
    ].filter(Boolean) as { label: string; minute: number }[];
  }, [panchang]);

  const isViewingLive = isToday && Math.abs(inspectedMinute - liveMinute) <= 2;

  return (
    <section
      id="surya-chakra"
      aria-labelledby="surya-chakra-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            01. खगोलीय सूर्य पथ एवं मुहूर्त पर्यवेक्षक
          </p>
          <h2
            id="surya-chakra-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            सूर्योदय, सूर्यास्त एवं सम्पूर्ण दिन का मुहूर्त चक्र
          </h2>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#645B50] font-mono tabular-nums">
          <span>दिनमान: {formatDurationHi(panchang.dayDurationMinutes)}</span>
          <span aria-hidden="true">·</span>
          <span>रात्रिमान: {formatDurationHi(panchang.nightDurationMinutes)}</span>
        </div>
      </div>

      {/* 4-Column Full-Width Sun & Moon KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#E4DDD1] bg-[#FFFFFF]">
        <div className="p-5 sm:p-6 border-r border-b lg:border-b-0 border-[#E4DDD1]">
          <div className="flex items-center justify-between text-xs text-[#645B50]">
            <span>सूर्योदय</span>
            <Sunrise className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl sm:text-[26px] font-mono font-semibold tabular-nums text-[#1C1814]">
            {formatTimeShortHi(panchang.sunriseMinutes)}
          </p>
          <p className="mt-1 text-xs text-[#645B50]">
            वैदिक दिन आरंभ · {panchang.city.nameHi}
          </p>
        </div>

        <div className="p-5 sm:p-6 lg:border-r border-b lg:border-b-0 border-[#E4DDD1]">
          <div className="flex items-center justify-between text-xs text-[#645B50]">
            <span>सूर्यास्त</span>
            <Sunset className="w-4 h-4 text-[#9A6314]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl sm:text-[26px] font-mono font-semibold tabular-nums text-[#1C1814]">
            {formatTimeShortHi(panchang.sunsetMinutes)}
          </p>
          <p className="mt-1 text-xs text-[#645B50]">
            रात्रि चौघड़िया एवं संध्या आरंभ
          </p>
        </div>

        <div className="p-5 sm:p-6 border-r border-[#E4DDD1]">
          <div className="flex items-center justify-between text-xs text-[#645B50]">
            <span>चन्द्रोदय</span>
            <Moon className="w-4 h-4 text-[#645B50]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl sm:text-[26px] font-mono font-semibold tabular-nums text-[#1C1814]">
            {panchang.moonriseMinutes !== null
              ? formatTimeShortHi(panchang.moonriseMinutes)
              : 'चन्द्रोदय नहीं'}
          </p>
          <p className="mt-1 text-xs text-[#645B50]">
            चन्द्र प्रकाश {panchang.moonIllumination}% · {panchang.pakshaHi}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between text-xs text-[#645B50]">
            <span>चन्द्रास्त</span>
            <Sun className="w-4 h-4 text-[#645B50]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl sm:text-[26px] font-mono font-semibold tabular-nums text-[#1C1814]">
            {panchang.moonsetMinutes !== null
              ? formatTimeShortHi(panchang.moonsetMinutes)
              : 'चन्द्रास्त नहीं'}
          </p>
          <p className="mt-1 text-xs text-[#645B50]">
            मध्याह्न सूर्य: {formatTimeShortHi(panchang.solarNoonMinutes)}
          </p>
        </div>
      </div>

      {/* Main Interactive Solar Arc + Moment Inspector Split */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 cols: Interactive SVG Solar Arc & Scrubber */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 text-sm font-medium text-[#1C1814]">
                <Clock className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
                <span>समय स्लाइडर घुमाकर किसी भी क्षण का मुहूर्त जांचें</span>
              </div>
              {isToday && !isViewingLive && (
                <button
                  type="button"
                  onClick={onResetToNow}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>वर्तमान समय पर लौटें</span>
                </button>
              )}
            </div>

            {/* Precision Astronomical SVG Solar Arc */}
            <div className="w-full overflow-hidden">
              <svg
                viewBox="0 0 640 252"
                className="w-full h-auto block"
                role="img"
                aria-label="सूर्योदय से सूर्यास्त तक का खगोलीय सूर्य पथ एवं मुहूर्त आरेख"
              >
                <defs>
                  <linearGradient id="dayArcFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#B83B1D" stopOpacity="0.11" />
                    <stop offset="100%" stopColor="#FAF8F4" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Subtle meridian coordinate grid lines */}
                <line
                  x1={centerX}
                  y1={28}
                  x2={centerX}
                  y2={horizonY}
                  stroke="#E4DDD1"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
                <line
                  x1={startX}
                  y1={horizonY}
                  x2={endX}
                  y2={horizonY}
                  stroke="#D5CCB9"
                  strokeWidth="1"
                />

                {/* Filled solar dome */}
                <path
                  d={`M ${startX} ${horizonY} A ${rx} ${ry} 0 0 1 ${endX} ${horizonY} Z`}
                  fill="url(#dayArcFill)"
                />

                {/* Full Solar Track Arc */}
                <path
                  d={`M ${startX} ${horizonY} A ${rx} ${ry} 0 0 1 ${endX} ${horizonY}`}
                  fill="none"
                  stroke="#D8CFC0"
                  strokeWidth="1.75"
                  strokeDasharray="4 4"
                />

                {/* Elapsed daytime arc up to inspected sun position */}
                {inspection.isDaytime && clampedDayProgress > 0.005 && (
                  <path
                    d={`M ${startX} ${horizonY} A ${rx} ${ry} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`}
                    fill="none"
                    stroke="#B83B1D"
                    strokeWidth="2.5"
                  />
                )}

                {/* Horizon endpoints */}
                <circle cx={startX} cy={horizonY} r="4" fill="#B83B1D" />
                <circle cx={endX} cy={horizonY} r="4" fill="#9A6314" />

                {/* Zenith label (Abhijit / Solar Noon) */}
                <text
                  x={centerX}
                  y={22}
                  textAnchor="middle"
                  fill="#645B50"
                  fontSize="11"
                  fontFamily="Noto Sans Devanagari, sans-serif"
                >
                  मध्याह्न · {formatTimeShortHi(panchang.solarNoonMinutes)}
                </text>

                {/* Horizon labels */}
                <text
                  x={startX}
                  y={horizonY + 18}
                  textAnchor="middle"
                  fill="#1C1814"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Noto Sans Devanagari, sans-serif"
                >
                  सूर्योदय ({formatTimeShortHi(panchang.sunriseMinutes)})
                </text>
                <text
                  x={endX}
                  y={horizonY + 18}
                  textAnchor="middle"
                  fill="#1C1814"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Noto Sans Devanagari, sans-serif"
                >
                  सूर्यास्त ({formatTimeShortHi(panchang.sunsetMinutes)})
                </text>

                {/* Active Sun or Moon Marker */}
                {inspection.isDaytime ? (
                  <g transform={`translate(${sunX.toFixed(1)}, ${sunY.toFixed(1)})`}>
                    <circle r="16" fill="#B83B1D" fillOpacity="0.14" />
                    <circle r="8.5" fill="#B83B1D" stroke="#FAF8F4" strokeWidth="2" />
                  </g>
                ) : (
                  <g transform={`translate(${sunX.toFixed(1)}, ${sunY.toFixed(1)})`}>
                    <circle r="13" fill="#1C1814" fillOpacity="0.1" />
                    <circle r="7.5" fill="#1C1814" stroke="#FAF8F4" strokeWidth="2" />
                    <circle cx="3" cy="-2" r="5" fill="#FAF8F4" />
                  </g>
                )}

                {/* 24-Hour Vedic Muhurat Ribbon Bar (Bottom of SVG) */}
                <g transform="translate(0, 214)">
                  <rect
                    x={timelineStartX}
                    y={0}
                    width={timelineWidth}
                    height={10}
                    rx={3}
                    fill="#F3EFE7"
                    stroke="#E4DDD1"
                    strokeWidth="0.75"
                  />

                  {/* Shubh Muhurat segments in Forest Emerald */}
                  {panchang.shubhMuhurats.map((w) => {
                    const x1 = mapMinToBarX(w.startMinutes);
                    const x2 = mapMinToBarX(w.endMinutes);
                    return (
                      <rect
                        key={w.id}
                        x={x1}
                        y={1}
                        width={Math.max(3, x2 - x1)}
                        height={8}
                        rx={1.5}
                        fill="#1B6B46"
                        fillOpacity="0.78"
                      />
                    );
                  })}

                  {/* Ashubh Kaal segments in Crimson */}
                  {panchang.ashubhKaals
                    .filter((a) => a.quality === 'ashubh')
                    .map((w) => {
                      const x1 = mapMinToBarX(w.startMinutes);
                      const x2 = mapMinToBarX(w.endMinutes);
                      return (
                        <rect
                          key={w.id}
                          x={x1}
                          y={1}
                          width={Math.max(3, x2 - x1)}
                          height={8}
                          rx={1.5}
                          fill="#9F2B2B"
                          fillOpacity="0.82"
                        />
                      );
                    })}

                  {/* Scrubber needle on ribbon */}
                  <line
                    x1={mapMinToBarX(inspectedMinute)}
                    y1={-4}
                    x2={mapMinToBarX(inspectedMinute)}
                    y2={14}
                    stroke="#1C1814"
                    strokeWidth="2"
                  />

                  {/* Legend text below ribbon */}
                  <text
                    x={timelineStartX}
                    y={28}
                    fill="#645B50"
                    fontSize="10.5"
                    fontFamily="Noto Sans Devanagari, sans-serif"
                  >
                    प्रातः {formatTimeShortHi(minSlider)}
                  </text>
                  <text
                    x={timelineStartX + timelineWidth / 2}
                    y={28}
                    textAnchor="middle"
                    fill="#645B50"
                    fontSize="10.5"
                    fontFamily="Noto Sans Devanagari, sans-serif"
                  >
                    हरा: शुभ मुहूर्त · लाल: अशुभ काल
                  </text>
                  <text
                    x={timelineStartX + timelineWidth}
                    y={28}
                    textAnchor="end"
                    fill="#645B50"
                    fontSize="10.5"
                    fontFamily="Noto Sans Devanagari, sans-serif"
                  >
                    अगला सूर्योदय
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Interactive Range Scrubber & Quick Jump Controls */}
          <div className="pt-4 border-t border-[#E4DDD1] mt-2">
            <div className="flex items-center justify-between text-xs text-[#645B50] mb-2">
              <label htmlFor="solar-time-scrubber" className="font-medium text-[#1C1814]">
                चयनित समय: <span className="font-mono tabular-nums text-[#B83B1D]">{formatTimeHi(inspectedMinute)}</span>
              </label>
              <span>{inspection.isDaytime ? 'दिन (दिवा काल)' : 'रात्रि (निशा काल)'}</span>
            </div>

            <input
              id="solar-time-scrubber"
              type="range"
              min={minSlider}
              max={maxSlider}
              step={5}
              value={Math.max(minSlider, Math.min(maxSlider, inspectedMinute))}
              onChange={(e) => onChangeMinute(Number(e.target.value))}
              className="w-full solar-scrubber h-7"
              aria-label="दिन के समय का चयन करें"
            />

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {quickJumps.map((item) => {
                const isActive = Math.abs(inspectedMinute - item.minute) <= 12;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onChangeMinute(item.minute)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      isActive
                        ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                        : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Live Inspected Moment Readout */}
        <div className="lg:col-span-5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E4DDD1]">
              <div>
                <p className="text-xs text-[#645B50]">
                  {isViewingLive ? 'वर्तमान सक्रिय समय स्थिति' : 'चयनित क्षण का मुहूर्त विश्लेषण'}
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1C1814]">
                  {formatTimeHi(inspectedMinute)}
                </p>
              </div>
              <div className="text-right">
                <p className={`text-sm font-semibold ${qualityTextColor(inspection.overallQuality)}`}>
                  {inspection.overallLabelHi}
                </p>
                <p className="text-xs text-[#645B50] mt-0.5">
                  {inspection.isDaytime ? 'सूर्य क्षितिज से ऊपर' : 'सूर्यास्त पश्चात्'}
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#1C1814]">
              {inspection.summaryHi}
            </p>

            {/* Structured Definition List (No cards-within-cards, hairline dividers only) */}
            <dl className="mt-5 divide-y divide-[#E4DDD1] border-t border-b border-[#E4DDD1] text-sm">
              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-[#645B50] shrink-0">सक्रिय मुहूर्त</dt>
                <dd className="text-right font-medium text-[#1C1814]">
                  {inspection.activeShubh.length > 0 ? (
                    <span className="text-[#1B6B46]">
                      {inspection.activeShubh.map((s) => s.nameHi).join(' · ')}
                    </span>
                  ) : (
                    <span className="text-[#645B50] font-normal">कोई विशेष मुहूर्त नहीं</span>
                  )}
                </dd>
              </div>

              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-[#645B50] shrink-0">सक्रिय चौघड़िया</dt>
                <dd className="text-right">
                  {inspection.activeChoghadiya ? (
                    <div>
                      <span className={`font-medium ${qualityTextColor(inspection.activeChoghadiya.quality)}`}>
                        {inspection.activeChoghadiya.nameHi}
                      </span>
                      <span className="text-xs text-[#645B50] ml-1.5">
                        ({inspection.activeChoghadiya.qualityLabelHi})
                      </span>
                      <div className="text-xs font-mono tabular-nums text-[#645B50] mt-0.5">
                        {formatTimeShortHi(inspection.activeChoghadiya.startMinutes)} –{' '}
                        {formatTimeShortHi(inspection.activeChoghadiya.endMinutes)}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[#645B50]">—</span>
                  )}
                </dd>
              </div>

              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-[#645B50] shrink-0">ग्रह होरा</dt>
                <dd className="text-right">
                  {inspection.activeHora ? (
                    <div>
                      <span className="font-medium text-[#1C1814]">
                        {inspection.activeHora.nameHi}
                      </span>
                      <span className="text-xs text-[#645B50] ml-1.5">
                        · {inspection.activeHora.qualityLabelHi}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[#645B50]">—</span>
                  )}
                </dd>
              </div>

              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-[#645B50] shrink-0">अशुभ काल जांच</dt>
                <dd className="text-right">
                  {inspection.activeAshubh.length > 0 ? (
                    <span className="font-medium text-[#9F2B2B]">
                      सावधान: {inspection.activeAshubh.map((a) => a.nameHi).join(', ')}
                    </span>
                  ) : (
                    <span className="text-[#1B6B46] font-medium">कोई वर्ज्य काल नहीं</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Suitable Activities Summary */}
          <div className="mt-4 pt-2">
            <p className="text-xs text-[#645B50]">इस समय के अनुकूल कार्य:</p>
            <p className="mt-1 text-sm font-medium text-[#1C1814]">
              {inspection.activeAshubh.some((a) => a.quality === 'ashubh')
                ? 'नवीन मांगलिक कार्य या यात्रा आरंभ वर्जित; केवल नित्य व पूर्व निर्धारित कार्य करें।'
                : (
                    inspection.activeShubh[0]?.suitableForHi ??
                    inspection.activeChoghadiya?.suitableForHi ?? ['दैनिक नियमित कार्य']
                  ).join(' · ')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
