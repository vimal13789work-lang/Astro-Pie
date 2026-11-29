import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { KundaliData } from '../lib/vedicKundali';
import {
  ConjunctionPairInteraction,
  PlanetPowerProfile,
  calculateKundaliGrahaPowerReport,
} from '../lib/grahaPowerAndDominance';

interface GrahaPowerConjunctionSectionProps {
  kundali: KundaliData;
}

type PowerViewMode = 'conjunctions' | 'all-planets';

function getTierColor(tier: PlanetPowerProfile['strengthTier']): string {
  switch (tier) {
    case 'very-strong':
      return 'text-[#1B6B46]';
    case 'strong':
      return 'text-[#1C1814]';
    case 'moderate':
      return 'text-[#8A5A12]';
    case 'diluted':
      return 'text-[#9F2B2B]';
  }
}

function getTierBarHex(tier: PlanetPowerProfile['strengthTier']): string {
  switch (tier) {
    case 'very-strong':
      return '#1B6B46';
    case 'strong':
      return '#5F6F52';
    case 'moderate':
      return '#B57B1B';
    case 'diluted':
      return '#B83B1D';
  }
}

function getInteractionTone(
  type: ConjunctionPairInteraction['interactionType']
): string {
  switch (type) {
    case 'friendly-boost':
      return 'text-[#1B6B46]';
    case 'neutral-blend':
      return 'text-[#8A5A12]';
    default:
      return 'text-[#9F2B2B]';
  }
}

export const GrahaPowerConjunctionSection: React.FC<
  GrahaPowerConjunctionSectionProps
> = ({ kundali }) => {
  const report = useMemo(
    () => calculateKundaliGrahaPowerReport(kundali),
    [kundali]
  );

  const [viewMode, setViewMode] = useState<PowerViewMode>(
    report.multiPlanetHouses.length > 0 ? 'conjunctions' : 'all-planets'
  );

  return (
    <section
      id="graha-power-conjunction"
      aria-labelledby="graha-power-conjunction-heading"
      className="mt-8 pt-6 border-t border-[#E4DDD1] scroll-mt-24 space-y-5"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            ग्रह–नक्षत्र शक्ति एवं भाव-युति क्षरण विश्लेषण (Graha Power &amp; Conjunction Dilution)
          </p>
          <h3
            id="graha-power-conjunction-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            अंश-बल, नक्षत्र मैत्री एवं बहु-ग्रह युति में प्रभाव क्षरण (ग्रह युद्ध व प्रभुत्व)
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl leading-relaxed">
            जब एक ही भाव में दो या अधिक ग्रह बैठते हैं, तो अधिक अंश-बल (युवावस्था), उच्च/स्वराशि बल, सूर्य-अस्तता या पंचधा शत्रुता वाला ग्रह दूसरे ग्रह के फल को दबा या क्षीण (dilute) कर देता है।
          </p>
        </div>

        {/* Segmented View Switcher */}
        <div
          role="tablist"
          aria-label="ग्रह शक्ति दृश्य चुनें"
          className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'conjunctions'}
            onClick={() => setViewMode('conjunctions')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'conjunctions'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>बहु-ग्रह युति क्षरण ({report.multiPlanetHouses.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'all-planets'}
            onClick={() => setViewMode('all-planets')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'all-planets'
                ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>नवग्रह व नक्षत्र बल (9)</span>
          </button>
        </div>
      </div>

      {/* 4 Compact KPI Summary Cells */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
          <p className="text-[11px] text-[#645B50]">समग्र कुंडली ग्रह-शक्ति</p>
          <p className="mt-0.5 font-mono tabular-nums text-2xl font-bold text-[#1C1814]">
            {report.overallChartPower}
            <span className="text-xs font-normal text-[#645B50]">/100</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50]">
            अवस्था · मर्यादा · दिग्बल · नक्षत्र
          </p>
        </div>

        <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
          <p className="text-[11px] text-[#645B50]">सर्वाधिक प्रबल ग्रह</p>
          <p className="mt-0.5 font-display text-lg font-semibold text-[#1B6B46] truncate">
            {report.strongestPlanet.planet.symbol}{' '}
            {report.strongestPlanet.planet.nameHi}{' '}
            <span className="font-mono text-sm tabular-nums">
              ({report.strongestPlanet.effectivePower})
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
            भाव {report.strongestPlanet.planet.house} ·{' '}
            {report.strongestPlanet.planet.nakshatraNameHi}
          </p>
        </div>

        <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
          <p className="text-[11px] text-[#645B50]">बहु-ग्रह युति भाव (2+ ग्रह)</p>
          <p className="mt-0.5 font-mono tabular-nums text-2xl font-bold text-[#B83B1D]">
            {report.multiPlanetHouses.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50]">
            {report.grahaYuddhaCount > 0
              ? `${report.grahaYuddhaCount} ग्रह युद्ध सक्रिय`
              : 'युति-प्रभुत्व व क्षरण जाँचित'}
          </p>
        </div>

        <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
          <p className="text-[11px] text-[#645B50]">दबा / क्षीण प्रभाव ग्रह</p>
          <p
            className={`mt-0.5 font-mono tabular-nums text-2xl font-bold ${
              report.dilutedPlanetCount > 0 ? 'text-[#9F2B2B]' : 'text-[#1B6B46]'
            }`}
          >
            {report.dilutedPlanetCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
            सबसे संवेदनशील: {report.weakestPlanet.planet.nameHi} (
            {report.weakestPlanet.effectivePower})
          </p>
        </div>
      </div>

      {/* Executive Verdict Line */}
      <p className="text-xs sm:text-sm text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md px-4 py-3 leading-relaxed">
        <strong className="font-semibold text-[#B83B1D]">निष्कर्ष: </strong>
        {report.overallVerdictHi}
      </p>

      {/* TAB 1: MULTI-PLANET HOUSE CONJUNCTIONS & DILUTION */}
      {viewMode === 'conjunctions' && (
        <div className="space-y-4">
          {report.multiPlanetHouses.length === 0 ? (
            <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="text-sm font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>इस कुंडली में किसी भी भाव में बहु-ग्रह युति नहीं है</span>
              </p>
              <p className="text-xs text-[#645B50] leading-relaxed">
                सभी ग्रह स्वतंत्र भावों में बैठे हैं, इसलिए किसी अन्य सह-स्थित ग्रह द्वारा सीधा युति-क्षरण या ग्रह युद्ध नहीं हो रहा है। प्रत्येक ग्रह का अंश-बल व नक्षत्र-स्वामी मैत्री देखने के लिए ऊपर “नवग्रह व नक्षत्र बल” टैब चुनें।
              </p>
            </div>
          ) : (
            report.multiPlanetHouses.map((conj) => {
              const harmonyColor =
                conj.netHarmony === 'harmonious'
                  ? 'text-[#1B6B46]'
                  : conj.netHarmony === 'tense'
                  ? 'text-[#9F2B2B]'
                  : 'text-[#8A5A12]';

              return (
                <article
                  key={conj.houseNumber}
                  className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-4 sm:p-5 space-y-4"
                >
                  {/* Conjunction House Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
                        <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                          भाव {conj.houseNumber} · {conj.rashiNameHi} राशि
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{conj.occupants.length} ग्रह युति</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${harmonyColor}`}>
                          {conj.netHarmonyLabelHi}
                        </span>
                      </div>
                      <h4 className="mt-1 font-display text-lg text-[#1C1814]">
                        {conj.houseTitleHi} —{' '}
                        {conj.occupants.map((o) => o.planet.nameHi).join(' + ')}
                      </h4>
                    </div>

                    <div className="text-xs text-[#645B50] sm:text-right shrink-0">
                      <p>
                        प्रभुत्वशाली:{' '}
                        <strong className="text-[#1B6B46] font-semibold">
                          {conj.dominantProfile.planet.symbol}{' '}
                          {conj.dominantProfile.planet.nameHi} (
                          <span className="font-mono tabular-nums">
                            {conj.dominantProfile.effectivePower}/100
                          </span>
                          )
                        </strong>
                      </p>
                      {conj.mostDilutedProfile && (
                        <p className="mt-0.5">
                          क्षीण/दबा ग्रह:{' '}
                          <strong className="text-[#9F2B2B] font-semibold">
                            {conj.mostDilutedProfile.planet.symbol}{' '}
                            {conj.mostDilutedProfile.planet.nameHi} (
                            <span className="font-mono tabular-nums">
                              {conj.mostDilutedProfile.effectivePower}/100
                            </span>
                            )
                          </strong>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Summary Line */}
                  <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
                    {conj.summaryHi}
                  </p>

                  {/* Occupant Power Ranking Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {conj.occupants.map((occ, rankIdx) => (
                      <div
                        key={occ.planet.key}
                        className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#1C1814] whitespace-nowrap">
                            {rankIdx === 0 ? '★ ' : ''}
                            {occ.planet.symbol} {occ.planet.nameHi}
                            {occ.planet.isCombust ? ' (अस्त)' : ''}
                            {occ.planet.isRetrograde &&
                            occ.planet.key !== 'rahu' &&
                            occ.planet.key !== 'ketu'
                              ? ' (वक्री)'
                              : ''}
                          </span>
                          <span
                            className={`font-mono font-bold tabular-nums ${getTierColor(
                              occ.strengthTier
                            )}`}
                          >
                            {occ.effectivePower}/100
                          </span>
                        </div>

                        <div className="h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${occ.effectivePower}%`,
                              backgroundColor: getTierBarHex(occ.strengthTier),
                            }}
                          />
                        </div>

                        <div className="text-[11px] text-[#645B50] space-y-0.5">
                          <p className="font-mono tabular-nums">
                            अंश {occ.planet.degreeFormatted} · {occ.baladiAvasthaHi.split(' (')[0]}
                          </p>
                          <p>
                            नक्षत्र: {occ.planet.nakshatraNameHi} ({occ.nakshatraMaitriLabelHi.split(' (')[0]})
                          </p>
                          <p className="font-mono tabular-nums">
                            मूल बल {occ.rawPower}{' '}
                            {occ.conjunctionDelta !== 0 ? (
                              <span
                                className={
                                  occ.conjunctionDelta < 0
                                    ? 'text-[#9F2B2B] font-semibold'
                                    : 'text-[#1B6B46] font-semibold'
                                }
                              >
                                ({occ.conjunctionDelta > 0 ? '+' : ''}
                                {occ.conjunctionDelta} युति प्रभाव)
                              </span>
                            ) : (
                              <span>(स्थिर)</span>
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pair-by-Pair Dilution & Friend/Foe Interaction Breakdown */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#1C1814]">
                      परस्पर ग्रह-युति, अंश अंतर एवं मित्र–शत्रु क्षरण विवरण:
                    </p>
                    <div className="divide-y divide-[#E4DDD1] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
                      {conj.pairInteractions.map((pair, pIdx) => (
                        <div key={pIdx} className="p-3 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[#1C1814]">
                              {pair.dominant.symbol} {pair.dominant.nameHi} बनाम{' '}
                              {pair.subordinate.symbol} {pair.subordinate.nameHi}
                            </span>
                            <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
                              अंतर {pair.degreeGap}° · पंचधा: {pair.panchadhaLabelHi.split(' (')[0]} ·{' '}
                              <strong className={getInteractionTone(pair.interactionType)}>
                                {pair.dilutionPct > 0
                                  ? `${pair.subordinate.nameHi} पर ~${pair.dilutionPct}% क्षरण`
                                  : pair.dilutionPct < 0
                                  ? `+${Math.abs(pair.dilutionPct)}% मित्र संवर्धन`
                                  : 'संतुलित'}
                              </strong>
                            </span>
                          </div>
                          <p className="text-[#645B50] leading-relaxed">
                            <span
                              className={`font-medium ${getInteractionTone(
                                pair.interactionType
                              )}`}
                            >
                              {pair.interactionLabelHi}:
                            </span>{' '}
                            {pair.explanationHi}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Effect, Precaution & Targeted Home Remedy */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[#E4DDD1] text-xs">
                    <div>
                      <p className="font-semibold text-[#1C1814]">व्यावहारिक प्रभाव</p>
                      <p className="mt-1 text-[#645B50] leading-relaxed">
                        {conj.effectHi}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#9F2B2B]">विशेष सावधानी</p>
                      <p className="mt-1 text-[#645B50] leading-relaxed">
                        {conj.precautionHi}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#1B6B46]">
                        घरेलू उपाय ({conj.homeRemedy.titleHi})
                      </p>
                      <p className="mt-1 text-[#645B50] leading-relaxed">
                        {conj.homeRemedy.stepHi}{' '}
                        <span className="text-[#8A5A12] font-medium">
                          ({conj.homeRemedy.timingHi})
                        </span>
                      </p>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: COMPLETE 9-PLANET & NAKSHATRA POWER MATRIX */}
      {viewMode === 'all-planets' && (
        <div className="overflow-x-auto border border-[#E4DDD1] rounded-lg">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-[#645B50]">
                <th className="py-2.5 px-3 font-semibold">ग्रह व भाव</th>
                <th className="py-2.5 px-3 font-semibold">अंश व बलादि अवस्था</th>
                <th className="py-2.5 px-3 font-semibold">नक्षत्र व स्वामी मैत्री</th>
                <th className="py-2.5 px-3 font-semibold text-right">मूल बल</th>
                <th className="py-2.5 px-3 font-semibold text-right">युति प्रभाव</th>
                <th className="py-2.5 px-3 font-semibold text-right">अंतिम शक्ति</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD1] bg-[#FFFFFF]">
              {report.planetProfiles.map((prof) => (
                <tr key={prof.planet.key} className="hover:bg-[#FAF8F4]">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="font-semibold text-[#1C1814]">
                      {prof.planet.symbol} {prof.planet.nameHi}
                    </span>
                    <span className="block text-[11px] text-[#645B50] font-mono tabular-nums">
                      भाव {prof.planet.house} · {prof.planet.rashiNameHi} ·{' '}
                      {prof.planet.dignityLabelHi}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="font-mono tabular-nums text-[#1C1814]">
                      {prof.planet.degreeFormatted}
                    </span>
                    <span className="block text-[11px] text-[#645B50]">
                      {prof.baladiAvasthaHi}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-[#1C1814] font-medium">
                      {prof.planet.nakshatraNameHi} (स्वामी: {prof.planet.nakshatraLordHi})
                    </span>
                    <span className="block text-[11px] text-[#645B50]">
                      नक्षत्र मैत्री: {prof.nakshatraMaitriLabelHi}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#645B50]">
                    {prof.rawPower}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {prof.conjunctionDelta === 0 ? (
                      <span className="text-[#645B50]">0</span>
                    ) : prof.conjunctionDelta < 0 ? (
                      <span className="text-[#9F2B2B] font-semibold">
                        {prof.conjunctionDelta}
                      </span>
                    ) : (
                      <span className="text-[#1B6B46] font-semibold">
                        +{prof.conjunctionDelta}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2 justify-end">
                      <div className="w-14 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden hidden sm:block">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${prof.effectivePower}%`,
                            backgroundColor: getTierBarHex(prof.strengthTier),
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums ${getTierColor(
                          prof.strengthTier
                        )}`}
                      >
                        {prof.effectivePower}/100
                      </span>
                    </div>
                    <span className="block text-[10px] text-[#645B50]">
                      {prof.strengthTierLabelHi}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Compact Scripture Citations */}
      <div className="p-3.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start gap-2 min-w-0">
          <BookOpen className="w-3.5 h-3.5 text-[#B83B1D] mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-[#645B50] leading-relaxed">
            <strong className="text-[#1C1814]">शास्त्रीय आधार:</strong>{' '}
            {report.scriptures.map((s) => `${s.nameHi} (${s.chapterCitationHi})`).join(' · ')}
          </p>
        </div>
        <a
          href={report.scriptures[0].url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B83B1D] hover:underline whitespace-nowrap shrink-0"
        >
          <span>मूल ग्रंथ देखें</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};
