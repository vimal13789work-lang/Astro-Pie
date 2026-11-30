import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Coins,
  Flame,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import { AshtakootaMilanReport } from '../lib/ashtakootaMilan';
import { AshtakavargaPlanetKey } from '../lib/ashtakavarga';
import { calculatePartnerShadbalaAshtakavargaReport } from '../lib/grahaPowerAndDominance';

interface VedicLifestylePlannerCardProps {
  report: AshtakootaMilanReport;
}

type PlannerFocusFilter = 'all' | 'ritual' | 'finance' | 'dialogue';

interface WeeklyPlanDay {
  id: string;
  dayIndex: number; // 0 = Mon .. 6 = Sun
  dayNameHi: string;
  dayShortEn: string;
  lordKey: AshtakavargaPlanetKey;
  lordNameHi: string;
  combinedLordRupas: number;
  dayScore: number; // 0..100
  isBestRitualDay: boolean;
  isBestFinanceDay: boolean;
  primaryCategory: 'ritual' | 'finance' | 'dialogue';
  categoryLabelHi: string;
  sharedRitualHi: string;
  financeOrDecisionHi: string;
  communicationTipHi: string;
  bestTimeWindowHi: string;
}

export const VedicLifestylePlannerCard: React.FC<
  VedicLifestylePlannerCardProps
> = ({ report }) => {
  const [focusFilter, setFocusFilter] = useState<PlannerFocusFilter>('all');
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);

  const planner = useMemo(() => {
    const shadbalaAv = calculatePartnerShadbalaAshtakavargaReport(
      report.person1,
      report.person2
    );
    const name1 = shadbalaAv.person1Name;
    const name2 = shadbalaAv.person2Name;
    const { shadbala1, shadbala2 } = shadbalaAv;

    const kootaById = new Map(report.kootas.map((k) => [k.id, k]));
    const hasNadiDosh = kootaById.get('nadi')?.status === 'dosh';
    const hasBhakootDosh = kootaById.get('bhakoot')?.status === 'dosh';
    const manglikCaution = !report.manglikComparison.compatible;
    const highScore = report.percentage >= 65;

    const financeLeader =
      shadbalaAv.domesticDomains[1]?.dominantPartner === 'person1'
        ? name1
        : shadbalaAv.domesticDomains[1]?.dominantPartner === 'person2'
        ? name2
        : 'दोनों साथ मिलकर';

    const careerLeader =
      shadbalaAv.professionalLeader === 'person1'
        ? name1
        : shadbalaAv.professionalLeader === 'person2'
        ? name2
        : 'दोनों साझेदारी में';

    const combinedStrength = (key: AshtakavargaPlanetKey) => {
      const r1 = shadbala1.byKey[key];
      const r2 = shadbala2.byKey[key];
      const totalRupas =
        Math.round((r1.totalRupas + r2.totalRupas) * 100) / 100;
      const avgRatio = (r1.ratioPct + r2.ratioPct) / 2;
      const gunaBoost = Math.round((report.percentage - 50) * 0.25);
      const score = Math.max(
        35,
        Math.min(98, Math.round(avgRatio * 0.68 + 12 + gunaBoost))
      );
      return { totalRupas, score };
    };

    const rawDays: Omit<
      WeeklyPlanDay,
      'isBestRitualDay' | 'isBestFinanceDay'
    >[] = [
      (() => {
        const s = combinedStrength('moon');
        return {
          id: 'mon',
          dayIndex: 0,
          dayNameHi: 'सोमवार',
          dayShortEn: 'Mon',
          lordKey: 'moon',
          lordNameHi: 'चन्द्र वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: 'ritual',
          categoryLabelHi: 'संयुक्त अनुष्ठान व शांति',
          sharedRitualHi: hasNadiDosh
            ? 'संयुक्त शिव-अभिषेक व ११ बार महामृत्युंजय मंत्र पाठ (नाड़ी शांति हेतु)।'
            : hasBhakootDosh
            ? 'गौरी–शंकर को जल अर्पण व सायंकालीन घी दीपक (भकूट समरसता हेतु)।'
            : 'शिवलिंग पर शुद्ध जल अर्पण और ५ मिनट संयुक्त श्वास-ध्यान।',
          financeOrDecisionHi:
            'दैनिक घरेलू व्यय व परिवार-कल्याण के छोटे निर्णय लें; अस्थिर जोखिम-निवेश से बचें।',
          communicationTipHi:
            'भावनात्मक हालचाल पूछने व पिछले सप्ताह की थकान दूर करने के लिए श्रेष्ठ दिन।',
          bestTimeWindowHi: 'प्रातः ६:३० – ८:०० · संध्या ६:३० – ७:३०',
        };
      })(),
      (() => {
        const s = combinedStrength('mars');
        return {
          id: 'tue',
          dayIndex: 1,
          dayNameHi: 'मंगलवार',
          dayShortEn: 'Tue',
          lordKey: 'mars',
          lordNameHi: 'मंगल वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: manglikCaution ? 'ritual' : 'dialogue',
          categoryLabelHi: manglikCaution
            ? 'मंगल शांति अनुष्ठान'
            : 'ऊर्जा, स्वास्थ्य व साहस',
          sharedRitualHi: manglikCaution
            ? 'हनुमान चालीसा का शांत पाठ व गुड़-चने का दान (मंगल ऊर्जा संतुलन हेतु)।'
            : 'संकटमोचन स्मरण और प्रातः संयुक्त योग या तेज़ टहलना।',
          financeOrDecisionHi:
            'भूमि, संपत्ति-जाँच, ऋण-चुकौती या साहसिक कार्य-निर्णयों की योजना बनाने हेतु उपयोगी।',
          communicationTipHi:
            'तीव्र बहस से बचें; असहमति होने पर १५-मिनट कूल-डाउन नियम का पालन करें।',
          bestTimeWindowHi: 'प्रातः ७:०० – ९:००',
        };
      })(),
      (() => {
        const s = combinedStrength('mercury');
        return {
          id: 'wed',
          dayIndex: 2,
          dayNameHi: 'बुधवार',
          dayShortEn: 'Wed',
          lordKey: 'mercury',
          lordNameHi: 'बुध वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: 'finance',
          categoryLabelHi: 'वित्तीय गणना व अनुबंध',
          sharedRitualHi:
            'श्री गणेश को दूर्वा अर्पित कर तुलसी को जल दें (संवाद व बुद्धि शुद्धि हेतु)।',
          financeOrDecisionHi: highScore
            ? `मासिक बजट, अनुबंध, व्यापारिक सौदे व डिजिटल बैंकिंग समीक्षा (${financeLeader} की पहल शुभ)।`
            : `बजट व खर्च-सूची की पारदर्शी लिखित समीक्षा करें (${financeLeader} नेतृत्व में संतुलन)।`,
          communicationTipHi:
            'स्पष्ट तथ्य-आधारित चर्चा, यात्रा या दस्तावेज़ योजनाओं को अंतिम रूप देने का उत्तम दिन।',
          bestTimeWindowHi: 'प्रातः ९:३० – १२:००',
        };
      })(),
      (() => {
        const s = combinedStrength('jupiter');
        return {
          id: 'thu',
          dayIndex: 3,
          dayNameHi: 'गुरुवार',
          dayShortEn: 'Thu',
          lordKey: 'jupiter',
          lordNameHi: 'बृहस्पति वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: 'finance',
          categoryLabelHi: 'प्रमुख वित्तीय व शुभ निर्णय',
          sharedRitualHi:
            'हल्दी/केसर तिलक लगाकर केले के वृक्ष को जल दें व विष्णु-लक्ष्मी स्मरण करें।',
          financeOrDecisionHi: highScore
            ? `दीर्घकालिक निवेश, स्वर्ण/संपत्ति क्रय, बचत विस्तार व संतान-शिक्षा निधि हेतु सर्वोत्तम (${report.percentage}% अनुकूलता बल)।`
            : 'बड़े वित्तीय निर्णय से पूर्व अनुभवी सलाहकार व दोनों की लिखित सहमति से कदम बढ़ाएँ।',
          communicationTipHi:
            'पारिवारिक मूल्य, बच्चों की शिक्षा और ५-वर्षीय दीर्घकालिक सपनों पर संवाद करें।',
          bestTimeWindowHi: 'प्रातः ८:०० – ११:३० (अभिजित काल विशेष)',
        };
      })(),
      (() => {
        const s = combinedStrength('venus');
        return {
          id: 'fri',
          dayIndex: 4,
          dayNameHi: 'शुक्रवार',
          dayShortEn: 'Fri',
          lordKey: 'venus',
          lordNameHi: 'शुक्र वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: 'ritual',
          categoryLabelHi: 'दांपत्य सौहार्द व समृद्धि',
          sharedRitualHi:
            'सायंकाल गौरी–शंकर व महालक्ष्मी के समक्ष घी का दीपक जलाएँ तथा सफेद मिठाई/अन्न दान करें।',
          financeOrDecisionHi:
            'गृह-सज्जा, सुख-सुविधा, कलात्मक वस्तुएँ और जीवनसाथी हेतु उपहार क्रय के लिए श्रेष्ठ।',
          communicationTipHi:
            'स्क्रीन-मुक्त संध्या भोजन व एक-दूसरे के गुणों की कृतज्ञता व्यक्त करने का सर्वश्रेष्ठ दिन।',
          bestTimeWindowHi: 'संध्या ६:०० – ८:३०',
        };
      })(),
      (() => {
        const s = combinedStrength('saturn');
        return {
          id: 'sat',
          dayIndex: 5,
          dayNameHi: 'शनिवार',
          dayShortEn: 'Sat',
          lordKey: 'saturn',
          lordNameHi: 'शनि वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: 'dialogue',
          categoryLabelHi: 'स्थिरता, सेवा व समीक्षा',
          sharedRitualHi:
            'सूर्यास्त पश्चात् पीपल के नीचे सरसों के तेल का दीपक जलाएँ व जरूरतमंद को अन्न दान करें।',
          financeOrDecisionHi:
            'दीर्घकालिक बीमा, कर-नियोजन, गृह-मरम्मत व पुराने लंबित कार्यों को व्यवस्थित करने हेतु अनुकूल।',
          communicationTipHi:
            'धैर्यपूर्वक घर की व्यवस्था, दायित्व-विभाजन और शांत सेवा-कार्य साथ करें।',
          bestTimeWindowHi: 'संध्या ५:४५ – ७:१५',
        };
      })(),
      (() => {
        const s = combinedStrength('sun');
        return {
          id: 'sun',
          dayIndex: 6,
          dayNameHi: 'रविवार',
          dayShortEn: 'Sun',
          lordKey: 'sun',
          lordNameHi: 'सूर्य वार',
          combinedLordRupas: s.totalRupas,
          dayScore: s.score,
          primaryCategory: 'dialogue',
          categoryLabelHi: 'साप्ताहिक नेतृत्व व योजना',
          sharedRitualHi:
            'प्रातः तांबे के लोटे से सूर्य को संयुक्त अर्घ्य दें और गायत्री मंत्र का ११ बार पाठ करें।',
          financeOrDecisionHi: `आगामी सप्ताह के करियर लक्ष्य, प्रमुख पारिवारिक निर्णय व कार्य-प्राथमिकता तय करें (${careerLeader} दृष्टि से)।`,
          communicationTipHi:
            '२०-मिनट की शांत “रविवार गृह व वित्त समीक्षा” बैठक के लिए सर्वोत्तम समय।',
          bestTimeWindowHi: 'प्रातः सूर्योदय काल · १०:०० – ११:००',
        };
      })(),
    ];

    // Pick top 2 ritual days and top 2 financial/decision days dynamically by score
    const ritualCandidates = [...rawDays]
      .filter((d) => ['mon', 'fri', 'thu', 'tue'].includes(d.id))
      .sort((a, b) => b.dayScore - a.dayScore);
    const bestRitualIds = new Set(ritualCandidates.slice(0, 2).map((d) => d.id));

    const financeCandidates = [...rawDays]
      .filter((d) => ['thu', 'wed', 'fri', 'sun'].includes(d.id))
      .sort((a, b) => b.dayScore - a.dayScore);
    const bestFinanceIds = new Set(
      financeCandidates.slice(0, 2).map((d) => d.id)
    );

    const days: WeeklyPlanDay[] = rawDays.map((d) => ({
      ...d,
      isBestRitualDay: bestRitualIds.has(d.id),
      isBestFinanceDay: bestFinanceIds.has(d.id),
    }));

    const bestRitualNames = days
      .filter((d) => d.isBestRitualDay)
      .map((d) => d.dayNameHi)
      .join(' व ');
    const bestFinanceNames = days
      .filter((d) => d.isBestFinanceDay)
      .map((d) => d.dayNameHi)
      .join(' व ');

    return {
      days,
      bestRitualNames,
      bestFinanceNames,
      name1,
      name2,
    };
  }, [report]);

  const visibleDays = useMemo(() => {
    if (focusFilter === 'all') return planner.days;
    if (focusFilter === 'ritual') {
      return planner.days.filter(
        (d) => d.isBestRitualDay || d.primaryCategory === 'ritual'
      );
    }
    if (focusFilter === 'finance') {
      return planner.days.filter(
        (d) => d.isBestFinanceDay || d.primaryCategory === 'finance'
      );
    }
    return planner.days.filter((d) => d.primaryCategory === 'dialogue');
  }, [planner.days, focusFilter]);

  const activeDay =
    planner.days.find((d) => d.id === selectedDayId) ??
    planner.days.find((d) => d.isBestFinanceDay) ??
    planner.days[0];

  return (
    <section
      id="vedic-lifestyle-planner"
      aria-labelledby="vedic-lifestyle-planner-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5 scroll-mt-24"
    >
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D] inline-flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>वैदिक जीवनशैली साप्ताहिक योजना · Vedic Lifestyle Planner</span>
          </p>
          <h3
            id="vedic-lifestyle-planner-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            साप्ताहिक दांपत्य कैलेंडर: संयुक्त अनुष्ठान, वित्तीय निर्णय व संवाद के श्रेष्ठ दिन
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl leading-relaxed">
            आपके संयुक्त अष्टकूट स्कोर (<strong className="font-mono tabular-nums text-[#1C1814]">{report.totalObtained}/36 · {report.percentage}%</strong>) और सप्तग्रह षड्बल के आधार पर पूरे सप्ताह के ७ दिनों की व्यावहारिक कार्य-योजना।
          </p>
        </div>

        {/* Filter Controls */}
        <div
          role="tablist"
          aria-label="साप्ताहिक योजना फ़िल्टर"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
        >
          {(
            [
              { id: 'all' as const, label: 'सभी ७ दिन' },
              { id: 'ritual' as const, label: 'संयुक्त अनुष्ठान' },
              { id: 'finance' as const, label: 'वित्तीय व निर्णय' },
              { id: 'dialogue' as const, label: 'संवाद व समीक्षा' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={focusFilter === tab.id}
              onClick={() => setFocusFilter(tab.id)}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                focusFilter === tab.id
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Recommendation Highlight Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex items-start gap-3">
          <Flame
            className="w-4 h-4 text-[#B83B1D] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div className="text-xs space-y-0.5">
            <p className="font-semibold text-[#B83B1D]">
              संयुक्त अनुष्ठान व साधना के सर्वश्रेष्ठ दिन (Best Shared Ritual Days)
            </p>
            <p className="font-display text-base text-[#1C1814]">
              {planner.bestRitualNames}
            </p>
            <p className="text-[#645B50]">
              इन दिनों में दोनों की ग्रह-ऊर्जा संयुक्त पूजा, दीपदान और शांति पाठ के लिए सर्वाधिक ग्रहणशील रहती है।
            </p>
          </div>
        </div>

        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex items-start gap-3">
          <Coins
            className="w-4 h-4 text-[#1B6B46] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div className="text-xs space-y-0.5">
            <p className="font-semibold text-[#1B6B46]">
              प्रमुख वित्तीय व पारिवारिक निर्णयों के श्रेष्ठ दिन (Best Financial Days)
            </p>
            <p className="font-display text-base text-[#1C1814]">
              {planner.bestFinanceNames}
            </p>
            <p className="text-[#645B50]">
              निवेश, बचत, संपत्ति-विचार और महत्वपूर्ण अनुबंध हेतु संयुक्त बृहस्पति–बुध बल इन दिनों सर्वाधिक सहायक है।
            </p>
          </div>
        </div>
      </div>

      {/* 7-Day Weekly Calendar Strip (Compact Overview Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {planner.days.map((day) => {
          const isSelected = activeDay.id === day.id;
          const scoreColor =
            day.dayScore >= 75
              ? 'text-[#1B6B46]'
              : day.dayScore >= 58
              ? 'text-[#8A5A12]'
              : 'text-[#B83B1D]';
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => setSelectedDayId(day.id)}
              className={`text-left p-3 rounded-md border transition-colors cursor-pointer flex flex-col justify-between space-y-2 ${
                isSelected
                  ? 'bg-[#FAF5EB] border-[#B83B1D]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D]/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#1C1814]">
                    {day.dayNameHi}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-bold tabular-nums ${scoreColor}`}
                  >
                    {day.dayScore}%
                  </span>
                </div>
                <p className="text-[10px] text-[#645B50] mt-0.5">
                  {day.lordNameHi}
                </p>
              </div>

              <div className="h-1 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${day.dayScore}%`,
                    backgroundColor:
                      day.dayScore >= 75
                        ? '#1B6B46'
                        : day.dayScore >= 58
                        ? '#B57B1B'
                        : '#B83B1D',
                  }}
                />
              </div>

              <p className="text-[10px] font-semibold text-[#1C1814] leading-tight">
                {day.isBestFinanceDay && day.isBestRitualDay
                  ? 'अनुष्ठान · वित्त श्रेष्ठ'
                  : day.isBestFinanceDay
                  ? 'वित्तीय निर्णय श्रेष्ठ'
                  : day.isBestRitualDay
                  ? 'संयुक्त अनुष्ठान श्रेष्ठ'
                  : day.categoryLabelHi}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Day Spotlight Panel */}
      <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
          <div>
            <p className="text-[11px] font-semibold text-[#B83B1D]">
              चयनित दिवस कार्य-सारणी · {activeDay.lordNameHi} (संयुक्त बल{' '}
              <span className="font-mono tabular-nums">
                {activeDay.combinedLordRupas.toFixed(2)} रूपा
              </span>
              )
            </p>
            <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
              {activeDay.dayNameHi} — {activeDay.categoryLabelHi}
            </h4>
          </div>
          <p className="font-mono text-xs tabular-nums text-[#645B50]">
            श्रेष्ठ समय: <strong className="text-[#1C1814]">{activeDay.bestTimeWindowHi}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
          <div className="space-y-1">
            <p className="font-semibold text-[#B83B1D] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>संयुक्त वैदिक अनुष्ठान</span>
            </p>
            <p className="text-[#1C1814]">{activeDay.sharedRitualHi}</p>
          </div>

          <div className="space-y-1 md:border-l md:border-[#E4DDD1] md:pl-4">
            <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>वित्तीय व महत्वपूर्ण निर्णय</span>
            </p>
            <p className="text-[#1C1814]">{activeDay.financeOrDecisionHi}</p>
          </div>

          <div className="space-y-1 md:border-l md:border-[#E4DDD1] md:pl-4">
            <p className="font-semibold text-[#8A5A12] inline-flex items-center gap-1.5">
              <MessageCircleHeart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>संवाद एवं संबंध सूत्र</span>
            </p>
            <p className="text-[#1C1814]">{activeDay.communicationTipHi}</p>
          </div>
        </div>
      </div>

      {/* Filtered Weekly Schedule Table (Scannable All-Week View) */}
      <div className="overflow-x-auto border border-[#E4DDD1] rounded-md">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-[#645B50]">
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">दिन व ग्रह</th>
              <th className="py-2.5 px-3 font-semibold">संयुक्त अनुष्ठान</th>
              <th className="py-2.5 px-3 font-semibold">वित्तीय / प्रमुख निर्णय</th>
              <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                अनुकूलता
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DDD1]">
            {visibleDays.map((day) => (
              <tr
                key={day.id}
                onClick={() => setSelectedDayId(day.id)}
                className={`cursor-pointer transition-colors ${
                  activeDay.id === day.id
                    ? 'bg-[#FAF5EB]'
                    : 'hover:bg-[#FAF8F4]'
                }`}
              >
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                    {(day.isBestRitualDay || day.isBestFinanceDay) && (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{day.dayNameHi}</span>
                  </div>
                  <div className="text-[11px] text-[#645B50]">{day.lordNameHi}</div>
                </td>
                <td className="py-2.5 px-3 text-[#1C1814] leading-relaxed">
                  {day.sharedRitualHi}
                </td>
                <td className="py-2.5 px-3 text-[#645B50] leading-relaxed">
                  {day.financeOrDecisionHi}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                  <span
                    className={
                      day.dayScore >= 75
                        ? 'text-[#1B6B46]'
                        : day.dayScore >= 58
                        ? 'text-[#8A5A12]'
                        : 'text-[#B83B1D]'
                    }
                  >
                    {day.dayScore}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
