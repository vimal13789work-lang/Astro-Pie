import React, { useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Moon } from 'lucide-react';
import {
  PanchangData,
  QualityLevel,
  calculateChandraGochar,
  formatDegreesHi,
  formatDurationHi,
  formatTimeShortHi,
} from '../lib/vedicPanchang';

interface ChandraGocharSectionProps {
  panchang: PanchangData;
  isToday: boolean;
  liveMinute: number;
  onInspectOnDial: (minute: number) => void;
}

function qualityTextClass(q: QualityLevel): string {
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

export const ChandraGocharSection: React.FC<ChandraGocharSectionProps> = ({
  panchang,
  isToday,
  liveMinute,
  onInspectOnDial,
}) => {
  const referenceMinute = isToday ? liveMinute : panchang.solarNoonMinutes;

  const gochar = useMemo(
    () => calculateChandraGochar(panchang.date, panchang.city, referenceMinute),
    [panchang.date, panchang.city, referenceMinute]
  );

  const primaryNakTransit =
    gochar.nakshatraTransitsToday[0] ?? gochar.nextNakshatraTransit;
  const primaryRashiTransit =
    gochar.rashiTransitsToday[0] ?? gochar.nextRashiTransit;

  const formatCountdown = (transitMinutes: number, occursToday: boolean): string | null => {
    if (!isToday) return null;
    if (!occursToday) {
      const diff = transitMinutes - liveMinute;
      return diff > 0 ? `लगभग ${formatDurationHi(diff)} पश्चात्` : null;
    }
    const diff = transitMinutes - liveMinute;
    if (diff > 0) return `आगामी · ${formatDurationHi(diff)} शेष`;
    if (diff >= -5) return 'अभी गोचर हो रहा है';
    return 'आज संपन्न';
  };

  return (
    <section
      id="chandra-gochar"
      aria-labelledby="chandra-gochar-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            05. चन्द्र गोचर — दैनिक नक्षत्र एवं राशि संचरण
          </p>
          <h2
            id="chandra-gochar-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            चन्द्र गोचर एवं आध्यात्मिक प्रभाव ({panchang.dateStrHi})
          </h2>
        </div>

        <p className="text-xs text-[#645B50] font-mono tabular-nums">
          निरयण चन्द्र: {formatDegreesHi(gochar.currentMoonLongitude)} · {gochar.currentRashi.nameHi} राशि
        </p>
      </div>

      {/* Live Moon Position & 24-Hour Transit Track */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#F3EFE7] border border-[#E4DDD1] flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5 text-[#B83B1D]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-[#645B50]">
                {isToday
                  ? `वर्तमान चन्द्र स्थिति (${formatTimeShortHi(liveMinute)})`
                  : `मध्याह्न चन्द्र स्थिति (${panchang.dateStrHi})`}
              </p>
              <p className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814]">
                {gochar.currentRashi.nameHi} राशि ({formatDegreesHi(gochar.currentRashiDegree)}) ·{' '}
                {gochar.currentNakshatraNameHi} नक्षत्र (पाद {gochar.currentNakshatraPada})
              </p>
              <p className="mt-0.5 text-xs text-[#645B50]">
                राशि स्वामी: {gochar.currentRashi.lordHi} · नक्षत्र स्वामी:{' '}
                {gochar.currentNakshatraLordHi} · देवता: {gochar.currentNakshatraDeityHi}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs font-mono tabular-nums shrink-0">
            <div>
              <p className="text-[#645B50]">राशि प्रगति</p>
              <p className="mt-0.5 text-base font-semibold text-[#1C1814]">
                {gochar.currentRashiProgressPct}%
              </p>
            </div>
            <div>
              <p className="text-[#645B50]">नक्षत्र प्रगति</p>
              <p className="mt-0.5 text-base font-semibold text-[#1C1814]">
                {gochar.currentNakshatraProgressPct}%
              </p>
            </div>
          </div>
        </div>

        {/* 24-Hour Horizontal Transit Marker Track */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-[#645B50] mb-2">
            <span>आज का 24 घंटे का चन्द्र संचरण पथ</span>
            <span className="font-mono tabular-nums">
              {gochar.nakshatraTransitsToday.length} नक्षत्र परिवर्तन ·{' '}
              {gochar.rashiTransitsToday.length} राशि परिवर्तन
            </span>
          </div>

          <div className="relative h-9 flex items-center">
            {/* Baseline 24h track */}
            <div className="w-full h-2 bg-[#F3EFE7] border border-[#E4DDD1] rounded-full overflow-hidden relative">
              {isToday && (
                <div
                  className="h-full bg-[#1C1814]/20"
                  style={{ width: `${Math.min(100, (liveMinute / 1440) * 100)}%` }}
                />
              )}
            </div>

            {/* Live current time needle */}
            {isToday && (
              <div
                style={{ left: `${Math.min(100, (liveMinute / 1440) * 100)}%` }}
                className="absolute top-1 bottom-1 w-0.5 bg-[#1C1814] -translate-x-1/2"
                title={`वर्तमान समय: ${formatTimeShortHi(liveMinute)}`}
              />
            )}

            {/* Nakshatra transit markers */}
            {gochar.nakshatraTransitsToday.map((nt) => {
              const pct = Math.max(2, Math.min(98, (nt.transitMinutes / 1440) * 100));
              return (
                <button
                  key={`track-nak-${nt.transitMinutes}`}
                  type="button"
                  onClick={() => {
                    onInspectOnDial(nt.transitMinutes);
                    document.getElementById('surya-chakra')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{ left: `${pct}%` }}
                  title={`नक्षत्र गोचर: ${nt.toNameHi} (${formatTimeShortHi(nt.transitMinutes)})`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#B83B1D] border-2 border-[#FAF8F4] shadow-xs cursor-pointer hover:scale-125 transition-transform"
                  aria-label={`नक्षत्र परिवर्तन ${nt.toNameHi} समय ${formatTimeShortHi(nt.transitMinutes)}`}
                />
              );
            })}

            {/* Rashi transit markers */}
            {gochar.rashiTransitsToday.map((rt) => {
              const pct = Math.max(2, Math.min(98, (rt.transitMinutes / 1440) * 100));
              return (
                <button
                  key={`track-rashi-${rt.transitMinutes}`}
                  type="button"
                  onClick={() => {
                    onInspectOnDial(rt.transitMinutes);
                    document.getElementById('surya-chakra')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{ left: `${pct}%` }}
                  title={`राशि गोचर: ${rt.toRashi.nameHi} (${formatTimeShortHi(rt.transitMinutes)})`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rotate-45 bg-[#1B6B46] border-2 border-[#FAF8F4] shadow-xs cursor-pointer hover:scale-125 transition-transform"
                  aria-label={`राशि परिवर्तन ${rt.toRashi.nameHi} समय ${formatTimeShortHi(rt.transitMinutes)}`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#645B50] mt-1">
            <span>12:00 रात्रि</span>
            <span>06:00 प्रातः</span>
            <span>12:00 मध्याह्न</span>
            <span>06:00 सायं</span>
            <span>12:00 रात्रि</span>
          </div>
        </div>
      </div>

      {/* Two-Column Transit Cards: Nakshatra Transit (Left) & Rashi Transit (Right) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Card 1: Nakshatra Transit (नक्षत्र गोचर) */}
        <article className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <p className="text-xs font-semibold text-[#B83B1D]">
                चन्द्र नक्षत्र गोचर
              </p>
              <span className="text-xs text-[#645B50]">
                {gochar.nakshatraTransitsToday.length > 0
                  ? 'आज नक्षत्र परिवर्तन'
                  : 'आज सम्पूर्ण दिन एक ही नक्षत्र'}
              </span>
            </div>

            {primaryNakTransit ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2 font-display text-2xl text-[#1C1814]">
                  <span>{primaryNakTransit.fromNameHi}</span>
                  <ArrowRight className="w-5 h-5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>{primaryNakTransit.toNameHi} नक्षत्र</span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono text-xl font-semibold tabular-nums text-[#1C1814]">
                    {formatTimeShortHi(primaryNakTransit.transitMinutes)}
                    {!primaryNakTransit.occursToday && (
                      <span className="ml-2 text-xs font-sans font-normal text-[#645B50]">
                        ({primaryNakTransit.transitDateStrHi})
                      </span>
                    )}
                  </p>
                  {formatCountdown(
                    primaryNakTransit.transitMinutes,
                    primaryNakTransit.occursToday
                  ) && (
                    <span className="text-xs font-medium text-[#B83B1D]">
                      {formatCountdown(
                        primaryNakTransit.transitMinutes,
                        primaryNakTransit.occursToday
                      )}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
                  <span>अधिपति देवता: {primaryNakTransit.toDeityHi}</span>
                  <span aria-hidden="true">·</span>
                  <span>स्वामी: {primaryNakTransit.toLordHi}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${qualityTextClass(primaryNakTransit.toQuality)}`}>
                    {primaryNakTransit.toQualityLabelHi}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-[#E4DDD1] space-y-2.5">
                  <p className="text-xs font-semibold text-[#1C1814]">आध्यात्मिक महत्व</p>
                  <p className="text-sm leading-relaxed text-[#1C1814]">
                    {primaryNakTransit.spiritualSignificanceHi}
                  </p>
                  <p className="text-xs text-[#645B50] leading-relaxed">
                    <strong className="text-[#1B6B46] font-medium">साधना मार्गदर्शन:</strong>{' '}
                    {primaryNakTransit.sadhanaTipHi}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#645B50]">
                नक्षत्र गोचर गणना उपलब्ध नहीं है।
              </p>
            )}
          </div>

          {primaryNakTransit && primaryNakTransit.occursToday && (
            <div className="mt-5 pt-3 border-t border-[#E4DDD1] flex items-center justify-between gap-3">
              <span className="text-xs text-[#645B50]">
                गोचर के समय सक्रिय मुहूर्त व चौघड़िया जांचें
              </span>
              <button
                type="button"
                onClick={() => {
                  onInspectOnDial(primaryNakTransit.transitMinutes);
                  document.getElementById('surya-chakra')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>सूर्य चक्र पर देखें</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </article>

        {/* Card 2: Rashi Transit (राशि गोचर) */}
        <article className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <p className="text-xs font-semibold text-[#1B6B46]">
                चन्द्र राशि गोचर
              </p>
              <span className="text-xs text-[#645B50]">
                {gochar.rashiTransitsToday.length > 0
                  ? 'आज राशि परिवर्तन'
                  : `आज सम्पूर्ण दिन ${gochar.currentRashi.nameHi} राशि में`}
              </span>
            </div>

            {primaryRashiTransit ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2 font-display text-2xl text-[#1C1814]">
                  <span>
                    <span className="font-serif text-[#645B50] mr-1" aria-hidden="true">
                      {primaryRashiTransit.fromRashi.symbol}
                    </span>
                    {primaryRashiTransit.fromRashi.nameHi}
                  </span>
                  <ArrowRight className="w-5 h-5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="font-serif text-[#1B6B46] mr-1" aria-hidden="true">
                      {primaryRashiTransit.toRashi.symbol}
                    </span>
                    {primaryRashiTransit.toRashi.nameHi} राशि
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono text-xl font-semibold tabular-nums text-[#1C1814]">
                    {formatTimeShortHi(primaryRashiTransit.transitMinutes)}
                    {!primaryRashiTransit.occursToday && (
                      <span className="ml-2 text-xs font-sans font-normal text-[#645B50]">
                        ({primaryRashiTransit.transitDateStrHi})
                      </span>
                    )}
                  </p>
                  {formatCountdown(
                    primaryRashiTransit.transitMinutes,
                    primaryRashiTransit.occursToday
                  ) && (
                    <span className="text-xs font-medium text-[#1B6B46]">
                      {formatCountdown(
                        primaryRashiTransit.transitMinutes,
                        primaryRashiTransit.occursToday
                      )}
                    </span>
                  )}
                </div>

                {/* Explain active Rashi if transit isn't today, or incoming Rashi if transit is today */}
                {(() => {
                  const displayRashi = primaryRashiTransit.occursToday
                    ? primaryRashiTransit.toRashi
                    : gochar.currentRashi;
                  const headingLabel = primaryRashiTransit.occursToday
                    ? `${displayRashi.nameHi} राशि प्रवेश का आध्यात्मिक महत्व`
                    : `वर्तमान ${displayRashi.nameHi} राशि संचरण का आध्यात्मिक महत्व`;

                  return (
                    <>
                      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
                        <span>स्वामी: {displayRashi.lordHi}</span>
                        <span aria-hidden="true">·</span>
                        <span>{displayRashi.elementHi}</span>
                      </div>

                      <div className="mt-4 pt-4 border-t border-[#E4DDD1] space-y-2.5">
                        <p className="text-xs font-semibold text-[#1C1814]">{headingLabel}</p>
                        <p className="text-sm leading-relaxed text-[#1C1814]">
                          {displayRashi.spiritualSignificanceHi}
                        </p>
                        <p className="text-xs text-[#645B50] leading-relaxed">
                          <strong className="text-[#1C1814] font-medium">मनःस्थिति प्रभाव:</strong>{' '}
                          {displayRashi.emotionalToneHi}
                        </p>
                        <p className="text-xs text-[#645B50] leading-relaxed">
                          <strong className="text-[#1B6B46] font-medium">साधना सुझाव:</strong>{' '}
                          {displayRashi.sadhanaTipHi}
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : null}
          </div>

          <div className="mt-5 pt-3 border-t border-[#E4DDD1] flex items-center justify-between gap-3">
            {primaryRashiTransit && primaryRashiTransit.occursToday ? (
              <>
                <span className="text-xs text-[#645B50]">
                  राशि प्रवेश के क्षण का मुहूर्त जांचें
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onInspectOnDial(primaryRashiTransit.transitMinutes);
                    document.getElementById('surya-chakra')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1B6B46] hover:text-[#145335] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>सूर्य चक्र पर देखें</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            ) : (
              <span className="text-xs text-[#645B50]">
                चन्द्रमा एक राशि में लगभग सवा दो दिन (54 घंटे) तक संचरण करते हैं।
              </span>
            )}
          </div>
        </article>
      </div>

      {/* 24-Hour Nakshatra Pada Shift Strip */}
      <div className="mt-5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
          <p className="text-xs font-semibold text-[#1C1814]">
            आज के नक्षत्र पाद परिवर्तन ({panchang.dateStrHi})
          </p>
          <p className="text-xs text-[#645B50]">
            प्रत्येक नक्षत्र के 4 पाद (प्रत्येक 3°20′) लगभग 6 घंटे में बदलते हैं
          </p>
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {gochar.padaSegments.map((seg) => {
            const isActivePada =
              isToday && liveMinute >= seg.startMinutes && liveMinute < seg.endMinutes;
            return (
              <div
                key={seg.id}
                className={`p-3.5 rounded-md border ${
                  isActivePada
                    ? 'bg-[#FFFFFF] border-[#B83B1D]'
                    : 'bg-[#FAF8F4] border-[#E4DDD1]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1C1814]">
                    {seg.nakshatraNameHi} · पाद {seg.pada}
                  </span>
                  {isActivePada && (
                    <span className="text-[11px] font-semibold text-[#B83B1D]">सक्रिय</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#645B50]">{seg.rashiNameHi} राशि</p>
                <p className="mt-1.5 font-mono text-xs tabular-nums text-[#645B50]">
                  {formatTimeShortHi(seg.startMinutes)} —{' '}
                  {seg.endMinutes >= 1440 ? '12:00 मध्यरात्रि' : formatTimeShortHi(seg.endMinutes)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
