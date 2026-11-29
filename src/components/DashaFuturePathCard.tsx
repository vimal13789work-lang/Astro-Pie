import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Compass, Sparkles } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import {
  DashaPlanetKey,
  DashaPlanetMeta,
  VIMSHOTTARI_PLANETS,
} from '../lib/vimshottariDasha';
import { HINDI_MONTHS_GREGORIAN } from '../lib/vedicPanchang';

interface DashaFuturePathCardProps {
  onSelectMahadasha?: (key: DashaPlanetKey) => void;
}

interface FutureMahaStep {
  stepNumber: 1 | 2 | 3;
  stepLabelHi: string;
  planet: DashaPlanetMeta;
  startDate: Date;
  endDate: Date;
  startStrHi: string;
  endStrHi: string;
  durationYears: number;
  yearsFromNowHi: string;
  accentHex: string;
  natalHouse: number | null;
  natalRashiHi: string | null;
  natalDignityHi: string | null;
  activatedDomainHi: string;
  keyThemesHi: string[];
  planetaryInfluenceHi: string;
  preparationTipHi: string;
  isInCurrentCycle: boolean;
}

const PLANET_ACCENT_HEX: Record<DashaPlanetKey, string> = {
  ketu: '#7A5C43',
  venus: '#8E3F6B',
  sun: '#B83B1D',
  moon: '#356985',
  mars: '#A63A24',
  rahu: '#4D5875',
  jupiter: '#9E6A13',
  saturn: '#3F4B59',
  mercury: '#1B6B46',
};

const HOUSE_DOMAIN_SHORT_HI: Record<number, string> = {
  1: 'व्यक्तित्व, स्वास्थ्य व आत्म-विकास',
  2: 'धन-संचय, वाणी व कुटुंब सुख',
  3: 'पराक्रम, संवाद, कौशल व प्रयास',
  4: 'गृह-सुख, माता, वाहन व मानसिक शांति',
  5: 'विद्या, रचनात्मकता, संतान व विवेक',
  6: 'सेवा, अनुशासन, प्रतिस्पर्धा व आरोग्य',
  7: 'विवाह, साझेदारी व सामाजिक संबंध',
  8: 'गहन शोध, रूपांतरण व आत्म-जागरण',
  9: 'भाग्य, धर्म, गुरु-कृपा व उच्च शिक्षा',
  10: 'कर्म, करियर, पद-प्रतिष्ठा व नेतृत्व',
  11: 'आय, लाभ, मित्र-समूह व लक्ष्य-पूर्ति',
  12: 'आध्यात्मिक उन्नति, विदेश व अंतर्मन',
};

const PLANET_LIFE_FOCUS_CHIPS: Record<DashaPlanetKey, [string, string]> = {
  ketu: ['अंतर्मुखी स्पष्टता', 'आध्यात्मिक शोध'],
  venus: ['सृजन व कला', 'संबंध व समृद्धि'],
  sun: ['नेतृत्व व प्रतिष्ठा', 'स्पष्ट उद्देश्य'],
  moon: ['भावनात्मक पोषण', 'मानसिक शांति'],
  mars: ['साहस व पहल', 'सक्रिय कर्मयोग'],
  rahu: ['नवीन प्रयोग', 'तीव्र विस्तार'],
  jupiter: ['ज्ञान व भाग्य', 'नैतिक उत्थान'],
  saturn: ['दीर्घकालिक स्थिरता', 'कर्म-अनुशासन'],
  mercury: ['बुद्धि व संवाद', 'व्यापारिक कौशल'],
};

const PLANET_PREP_TIP_HI: Record<DashaPlanetKey, string> = {
  ketu: 'अनावश्यक मोह और बाहरी शोर से दूर रहकर ध्यान, स्वाध्याय और गहन विशेषज्ञता की नींव अभी से सुदृढ़ करें।',
  venus: 'रचनात्मक कौशल, कलात्मक अभिरुचि और पारिवारिक संबंधों में सौहार्द बढ़ाने की आदत इस दशा को अत्यंत शुभ बनाती है।',
  sun: 'नेतृत्व के उत्तरदायित्व स्वीकार करें, अनुशासित दिनचर्या रखें और अपने प्रमुख जीवन-लक्ष्य स्पष्ट रूप से तय करें।',
  moon: 'मन की स्थिरता हेतु नियमित प्राणायाम, पर्याप्त विश्राम और आत्मीय संबंधों के पोषण को प्राथमिकता दें।',
  mars: 'शारीरिक ऊर्जा को नियमित व्यायाम और ठोस योजनाओं में लगाएँ तथा महत्वपूर्ण निर्णयों में धैर्य का अभ्यास करें।',
  rahu: 'नवीन तकनीक व आधुनिक कौशल सीखने के लिए खुले रहें, साथ ही वित्तीय व व्यक्तिगत निर्णयों में तथ्यात्मक विवेक बनाए रखें।',
  jupiter: 'उच्च शिक्षा, मार्गदर्शन, लेखन या सेवा-कार्य से जुड़ें — यह काल आपके सद्प्रयासों को व्यापक रूप से फलित करता है।',
  saturn: 'धैर्य, समयबद्ध कार्यशैली और दीर्घकालिक निवेश/कौशल निर्माण पर ध्यान दें; निरंतर परिश्रम से स्थायी सफलता मिलेगी।',
  mercury: 'संवाद, लेखन, विश्लेषण और नेटवर्किंग कौशल को निखारें — बौद्धिक कार्य व व्यापार में नई संभावनाएँ खुलेंगी।',
};

function formatShortMonthYearHi(date: Date): string {
  return `${HINDI_MONTHS_GREGORIAN[date.getMonth()]} ${date.getFullYear()}`;
}

function formatYearsUntilHi(fromDate: Date, toDate: Date): string {
  const diffDays = Math.max(
    0,
    Math.round((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24))
  );
  if (diffDays < 30) return 'शीघ्र प्रारंभ';
  const years = Math.floor(diffDays / 365.25);
  const months = Math.round((diffDays % 365.25) / 30.4375);
  if (years === 0) return `लगभग ${months} माह बाद`;
  if (months === 0) return `लगभग ${years} वर्ष बाद`;
  return `लगभग ${years} वर्ष ${months} माह बाद`;
}

function buildPersonalizedInfluenceHi(
  planet: DashaPlanetMeta,
  natalHouse: number | null,
  natalRashiHi: string | null,
  natalDignityHi: string | null
): string {
  if (natalHouse && natalRashiHi) {
    const houseDomain = HOUSE_DOMAIN_SHORT_HI[natalHouse] ?? 'प्रमुख जीवन-क्षेत्र';
    const dignityClause =
      natalDignityHi && natalDignityHi !== 'सम'
        ? ` (${natalDignityHi} अवस्था)`
        : '';
    return `आपकी जन्म कुंडली में ${planet.nameHi} भाव ${natalHouse} (${natalRashiHi}${dignityClause}) में स्थित होकर ${houseDomain} को सक्रिय करेगा। ${planet.mahadashaThemeHi} इस अवधि की प्रमुख धारा रहेगी।`;
  }
  return `${planet.mahadashaImpactHi}`;
}

export const DashaFuturePathCard: React.FC<DashaFuturePathCardProps> = ({
  onSelectMahadasha,
}) => {
  const { profile, kundali, dasha, selectedDate } = useUserProfile();
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);

  const futureSteps = useMemo<FutureMahaStep[]>(() => {
    const activeIdx = dasha.mahadashas.findIndex(
      (m) => m.planet.key === dasha.activeMahadasha.planet.key
    );
    const startSearchIdx = activeIdx >= 0 ? activeIdx : 0;

    // Collect the next 3 Mahadashas; wrap seamlessly through the 9-planet Vimshottari cycle if needed
    const rawUpcoming: {
      planet: DashaPlanetMeta;
      startDate: Date;
      endDate: Date;
      durationYears: number;
      isInCurrentCycle: boolean;
    }[] = [];

    for (let offset = 1; offset <= 3; offset++) {
      const idx = startSearchIdx + offset;
      if (idx < dasha.mahadashas.length) {
        const m = dasha.mahadashas[idx];
        rawUpcoming.push({
          planet: m.planet,
          startDate: m.startDate,
          endDate: m.endDate,
          durationYears: Math.round(m.durationYears * 10) / 10,
          isInCurrentCycle: true,
        });
      } else {
        const prev =
          rawUpcoming[rawUpcoming.length - 1] ?? {
            planet: dasha.mahadashas[dasha.mahadashas.length - 1].planet,
            endDate: dasha.mahadashas[dasha.mahadashas.length - 1].endDate,
          };
        const prevOrderIdx = VIMSHOTTARI_PLANETS.findIndex(
          (p) => p.key === prev.planet.key
        );
        const nextPlanet =
          VIMSHOTTARI_PLANETS[(prevOrderIdx + 1) % VIMSHOTTARI_PLANETS.length];
        const nextStart = new Date(prev.endDate.getTime());
        const nextEnd = new Date(
          nextStart.getTime() + nextPlanet.years * 365.2425 * 24 * 3600 * 1000
        );
        rawUpcoming.push({
          planet: nextPlanet,
          startDate: nextStart,
          endDate: nextEnd,
          durationYears: nextPlanet.years,
          isInCurrentCycle: false,
        });
      }
    }

    const stepLabels: Record<1 | 2 | 3, string> = {
      1: 'आगामी चरण १',
      2: 'आगामी चरण २',
      3: 'आगामी चरण ३',
    };

    return rawUpcoming.map((item, idx) => {
      const stepNumber = (idx + 1) as 1 | 2 | 3;
      const natalPlanet = kundali.planets.find((p) => p.key === item.planet.key);
      const natalHouse = natalPlanet?.house ?? null;
      const natalRashiHi = natalPlanet?.rashiNameHi ?? null;
      const natalDignityHi = natalPlanet?.dignityLabelHi ?? null;
      const activatedDomainHi = natalHouse
        ? HOUSE_DOMAIN_SHORT_HI[natalHouse]
        : item.planet.mahadashaThemeHi;

      const focusChips = PLANET_LIFE_FOCUS_CHIPS[item.planet.key];
      const keyThemesHi = [
        activatedDomainHi,
        focusChips[0],
        focusChips[1],
      ];

      return {
        stepNumber,
        stepLabelHi: stepLabels[stepNumber],
        planet: item.planet,
        startDate: item.startDate,
        endDate: item.endDate,
        startStrHi: formatShortMonthYearHi(item.startDate),
        endStrHi: formatShortMonthYearHi(item.endDate),
        durationYears: item.durationYears,
        yearsFromNowHi: formatYearsUntilHi(selectedDate, item.startDate),
        accentHex: PLANET_ACCENT_HEX[item.planet.key],
        natalHouse,
        natalRashiHi,
        natalDignityHi,
        activatedDomainHi,
        keyThemesHi,
        planetaryInfluenceHi: buildPersonalizedInfluenceHi(
          item.planet,
          natalHouse,
          natalRashiHi,
          natalDignityHi
        ),
        preparationTipHi: PLANET_PREP_TIP_HI[item.planet.key],
        isInCurrentCycle: item.isInCurrentCycle,
      };
    });
  }, [dasha.mahadashas, dasha.activeMahadasha.planet.key, kundali.planets, selectedDate]);

  const focusedStep = futureSteps[selectedStepIdx] ?? futureSteps[0];
  const totalSpanYears = Math.round(
    futureSteps.reduce((acc, s) => acc + s.durationYears, 0)
  );

  return (
    <section
      aria-labelledby="dasha-future-path-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Header Band */}
      <div className="px-5 sm:px-6 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>दशा भविष्य पथ · आगामी ३ महादशाओं का क्रमिक जीवन-प्रवाह</span>
          </p>
          <h3
            id="dasha-future-path-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            आगामी तीन महादशाएँ — प्रमुख जीवन विषय एवं ग्रह-प्रभाव
          </h3>
        </div>

        <div className="text-xs text-[#645B50] md:text-right">
          <p className="font-medium text-[#1C1814]">
            {profile.name.trim() ? `${profile.name.trim()} · ` : ''}
            {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि
          </p>
          <p className="mt-0.5 font-mono tabular-nums">
            वर्तमान आधार: {dasha.activeMahadasha.planet.nameHi} (समाप्ति {dasha.activeMahadasha.endDate.getFullYear()}) · अगला विस्तार ~{totalSpanYears} वर्ष
          </p>
        </div>
      </div>

      {/* Segmented Arrow-Flow Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Current-to-Future Anchor Bar */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#645B50] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md px-3.5 py-2.5">
          <span className="font-semibold text-[#B83B1D]">वर्तमान पड़ाव:</span>
          <span className="text-[#1C1814] font-medium">
            {dasha.activeMahadasha.planet.symbol} {dasha.activeMahadasha.planet.nameHi} महादशा
          </span>
          <span className="font-mono text-[11px] tabular-nums">
            ({dasha.activeMahadasha.startDate.getFullYear()} — {dasha.activeMahadasha.endDate.getFullYear()})
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <span className="text-[#1C1814]">
            आगामी {dasha.remainingMahaHi} पश्चात{' '}
            <strong className="font-semibold text-[#B83B1D]">
              {futureSteps[0]?.planet.nameHi} महादशा
            </strong>{' '}
            से नया जीवन-अध्याय प्रारंभ होगा
          </span>
        </div>

        {/* 3-Stage Segmented Arrow-Flow Diagram */}
        <div
          role="list"
          aria-label="आगामी तीन महादशाओं का तीर-प्रवाह आरेख"
          className="grid grid-cols-1 lg:grid-cols-[1fr_28px_1fr_28px_1fr] gap-3 lg:gap-0 items-stretch"
        >
          {futureSteps.map((step, idx) => {
            const isSelected = idx === selectedStepIdx;
            return (
              <React.Fragment key={`${step.planet.key}-${step.stepNumber}`}>
                <div role="listitem" className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStepIdx(idx);
                      if (step.isInCurrentCycle && onSelectMahadasha) {
                        onSelectMahadasha(step.planet.key);
                      }
                    }}
                    aria-pressed={isSelected}
                    className={`group flex-1 text-left rounded-lg border transition-all overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B1D] ${
                      isSelected
                        ? 'bg-[#FAF8F4] border-[#B83B1D] shadow-sm'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D]/60 hover:bg-[#FAF8F4]/50'
                    }`}
                  >
                    {/* Segmented Arrow-Flow Top Chevron Banner */}
                    <div
                      className="px-4 py-2.5 flex items-center justify-between gap-2 text-[#FAF8F4]"
                      style={{ backgroundColor: step.accentHex }}
                    >
                      <span className="text-[11px] font-semibold tracking-wide">
                        0{step.stepNumber} · {step.stepLabelHi}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums opacity-95">
                        {step.durationYears} वर्ष
                      </span>
                    </div>

                    {/* Node Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        {/* Planet Title & Window */}
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="font-display text-xl text-[#1C1814] flex items-center gap-2">
                            <span
                              className="font-mono text-base"
                              style={{ color: step.accentHex }}
                              aria-hidden="true"
                            >
                              {step.planet.symbol}
                            </span>
                            <span>{step.planet.nameHi} महादशा</span>
                          </h4>
                        </div>

                        <p className="mt-1 font-mono text-xs tabular-nums text-[#1C1814]">
                          {step.startStrHi} — {step.endStrHi}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#645B50]">
                          {step.yearsFromNowHi}
                          {step.natalHouse && step.natalRashiHi && (
                            <>
                              {' '}
                              ·{' '}
                              <span className="text-[#1C1814] font-medium">
                                भाव {step.natalHouse} ({step.natalRashiHi})
                              </span>
                            </>
                          )}
                        </p>

                        {/* Key Life Themes */}
                        <div className="mt-3 pt-3 border-t border-[#E4DDD1]">
                          <p className="text-[11px] font-semibold text-[#645B50]">
                            प्रमुख जीवन विषय:
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#1C1814] leading-snug">
                            {step.activatedDomainHi}
                          </p>
                          <p className="mt-1 text-[11px] text-[#645B50]">
                            {step.keyThemesHi.slice(1).join(' · ')}
                          </p>
                        </div>

                        {/* Concise Planetary Influence */}
                        <p className="mt-2.5 text-xs text-[#645B50] leading-relaxed">
                          {step.planetaryInfluenceHi}
                        </p>
                      </div>

                      {/* Quiet Footer Indicator */}
                      <div className="pt-2.5 border-t border-[#E4DDD1] flex items-center justify-between text-[11px]">
                        <span className="text-[#645B50] truncate">
                          तत्व: {step.planet.elementHi}
                        </span>
                        <span
                          className={`font-medium shrink-0 ${
                            isSelected ? 'text-[#B83B1D]' : 'text-[#645B50] group-hover:text-[#B83B1D]'
                          }`}
                        >
                          {isSelected ? 'चयनित विवरण ↓' : 'विस्तार देखें →'}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Directional Arrow Connector between segments */}
                {idx < futureSteps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-center py-0.5 lg:py-0"
                  >
                    {/* Desktop Horizontal Segmented Arrow */}
                    <div className="hidden lg:flex items-center justify-center w-7">
                      <svg
                        viewBox="0 0 28 36"
                        className="w-7 h-9 text-[#B83B1D]"
                        fill="none"
                      >
                        <line
                          x1="2"
                          y1="18"
                          x2="21"
                          y2="18"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeDasharray="3 2"
                        />
                        <path
                          d="M16 11L24 18L16 25"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    {/* Mobile Vertical Arrow */}
                    <div className="lg:hidden flex items-center justify-center text-[#B83B1D]">
                      <ArrowDown className="w-4 h-4" />
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Focused Future Mahadasha Deep-Dive & Preparation Strip */}
        {focusedStep && (
          <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Sparkles
                  className="w-4 h-4 shrink-0"
                  style={{ color: focusedStep.accentHex }}
                  aria-hidden="true"
                />
                <h4 className="text-sm font-semibold text-[#1C1814]">
                  {focusedStep.stepLabelHi}: {focusedStep.planet.nameHi} महादशा ({focusedStep.startDate.getFullYear()}–{focusedStep.endDate.getFullYear()}) का समग्र प्रभाव
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
                {focusedStep.planet.mahadashaImpactHi}
              </p>
              {focusedStep.natalHouse && focusedStep.natalRashiHi && (
                <p className="text-xs text-[#645B50] leading-relaxed">
                  <strong className="text-[#1C1814]">जन्म कुंडली संबंध:</strong>{' '}
                  भाव {focusedStep.natalHouse} ({focusedStep.natalRashiHi}
                  {focusedStep.natalDignityHi ? ` · ${focusedStep.natalDignityHi}` : ''}) में स्थित होने से यह काल मुख्यतः{' '}
                  <strong className="text-[#1C1814]">{focusedStep.activatedDomainHi}</strong>{' '}
                  को प्रमुख दिशा देगा।
                </p>
              )}
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-[#E4DDD1] lg:pl-5 space-y-2.5">
              <div>
                <p className="text-xs font-semibold text-[#1B6B46]">
                  अग्रिम तैयारी एवं सकारात्मक दिशा
                </p>
                <p className="mt-1 text-xs text-[#1C1814] leading-relaxed">
                  {focusedStep.preparationTipHi}
                </p>
              </div>
              <div className="pt-2.5 border-t border-[#E4DDD1] text-xs">
                <p className="text-[#645B50]">
                  आराध्य व शांति मंत्र ({focusedStep.planet.deityHi}):
                </p>
                <p className="mt-0.5 font-display text-sm text-[#1C1814]">
                  {focusedStep.planet.mantraHi}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
