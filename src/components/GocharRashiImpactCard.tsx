import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Compass,
  Copy,
  Edit3,
  Moon,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { RASHI_NAMES_HI } from '../lib/vedicKundali';
import {
  RASHI_META_TABLE,
  computeDailyRashifal,
} from '../lib/dailyRashifal';
import { useUserProfile } from '../context/UserProfileContext';

interface GocharRashiImpactCardProps {
  panchang: PanchangData;
  onOpenKundaliProfile: () => void;
}

const HOUSE_LABELS_HI: Record<number, { ordinalHi: string; domainHi: string }> = {
  1: { ordinalHi: 'प्रथम (जन्म)', domainHi: 'तनु, मन व आत्मबल' },
  2: { ordinalHi: 'द्वितीय', domainHi: 'धन, कुटुंब व वाणी' },
  3: { ordinalHi: 'तृतीय', domainHi: 'पराक्रम, साहस व संपर्क' },
  4: { ordinalHi: 'चतुर्थ (केन्द्र)', domainHi: 'सुख, माता व गृह-शांति' },
  5: { ordinalHi: 'पंचम (त्रिकोण)', domainHi: 'बुद्धि, विद्या व रचनात्मकता' },
  6: { ordinalHi: 'षष्ठ (उपचय)', domainHi: 'शत्रु-विजय, सेवा व स्वास्थ्य' },
  7: { ordinalHi: 'सप्तम (केन्द्र)', domainHi: 'दांपत्य, साझेदारी व व्यवहार' },
  8: { ordinalHi: 'अष्टम', domainHi: 'परिवर्तन, शोध व आयु' },
  9: { ordinalHi: 'नवम (त्रिकोण)', domainHi: 'भाग्य, धर्म व गुरु-कृपा' },
  10: { ordinalHi: 'दशम (केन्द्र)', domainHi: 'कर्म, पद व सामाजिक प्रतिष्ठा' },
  11: { ordinalHi: 'एकादश (लाभ)', domainHi: 'आय, लाभ व इच्छापूर्ति' },
  12: { ordinalHi: 'द्वादश', domainHi: 'व्यय, विश्राम व आध्यात्मिकता' },
};

interface ShaniGocharEvaluation {
  house: number;
  titleHi: string;
  tagHi: string;
  isKantakaShani: boolean;
  isDhaiyaOrSadeSati: boolean;
  severity: 'alert' | 'caution' | 'shubh' | 'neutral';
  summaryHi: string;
  remedyHi: string;
}

function evaluateShaniFromJanmaRashi(
  saturnHouse: number,
  saturnRashiHi: string,
  isRetrograde: boolean
): ShaniGocharEvaluation {
  const retroNote = isRetrograde ? ' (वक्री अवस्था में फल की तीव्रता अधिक सूक्ष्म रहती है)' : '';

  if (saturnHouse === 4) {
    return {
      house: 4,
      titleHi: 'कण्टक शनि (अर्धाष्टम ढैया) सक्रिय',
      tagHi: 'कण्टक शनि · चतुर्थ भाव',
      isKantakaShani: true,
      isDhaiyaOrSadeSati: true,
      severity: 'alert',
      summaryHi: `शनि वर्तमान में आपकी जन्म राशि से चतुर्थ भाव (${saturnRashiHi}) में गोचर कर रहे हैं${retroNote}। शास्त्रीय ज्योतिष में इसे प्रमुख "कण्टक शनि" (अर्धाष्टम ढैया) कहा जाता है — यह गृह-सुख, मानसिक शांति और वाहन/संपत्ति निर्णयों में धैर्य व अनुशासन की परीक्षा लेता है।`,
      remedyHi:
        'शनिवार संध्या को तिल के तेल का दीप जलाएँ, माता-वरिष्ठजनों की सेवा करें और बड़े संपत्ति/कार्य परिवर्तन सोच-विचारकर करें।',
    };
  }

  if (saturnHouse === 7) {
    return {
      house: 7,
      titleHi: 'कण्टक शनि (सप्तम केन्द्र गोचर) सक्रिय',
      tagHi: 'कण्टक शनि · सप्तम भाव',
      isKantakaShani: true,
      isDhaiyaOrSadeSati: false,
      severity: 'caution',
      summaryHi: `शनि आपकी जन्म राशि से सप्तम केन्द्र भाव (${saturnRashiHi}) में गोचररत हैं${retroNote}। पाराशरी परंपरा में इसे सप्तम कण्टक शनि माना जाता है, जो जीवनसाथी, व्यापारिक साझेदारी और जन-व्यवहार में गंभीरता, स्पष्टता तथा धैर्यपूर्ण संवाद की माँग करता है।`,
      remedyHi:
        'साझेदारी व पारिवारिक संवाद में विनम्रता व पारदर्शिता रखें; शनिवार को "ॐ शं शनैश्चराय नमः" का १०८ बार शांत जप करें।',
    };
  }

  if (saturnHouse === 10) {
    return {
      house: 10,
      titleHi: 'कण्टक शनि (दशम कर्म-केन्द्र गोचर) सक्रिय',
      tagHi: 'कण्टक शनि · दशम भाव',
      isKantakaShani: true,
      isDhaiyaOrSadeSati: false,
      severity: 'caution',
      summaryHi: `शनि आपकी जन्म राशि से दशम कर्म भाव (${saturnRashiHi}) में स्थित हैं${retroNote}। इसे कर्म-केन्द्र कण्टक शनि कहा जाता है — कार्यभार और उत्तरदायित्व बढ़ सकते हैं, किंतु निष्ठापूर्ण व व्यवस्थित परिश्रम से स्थायी पद-प्रतिष्ठा प्राप्त होती है।`,
      remedyHi:
        'कार्यक्षेत्र में समयबद्धता और शॉर्टकट से दूरी रखें; श्रमजीवी वर्ग के प्रति सम्मान व सहयोग शुभ फल बढ़ाता है।',
    };
  }

  if (saturnHouse === 8) {
    return {
      house: 8,
      titleHi: 'अष्टम शनि (कण्टक ढैया) सक्रिय',
      tagHi: 'अष्टम शनि · ढैया',
      isKantakaShani: false,
      isDhaiyaOrSadeSati: true,
      severity: 'alert',
      summaryHi: `शनि वर्तमान में आपकी जन्म राशि से अष्टम भाव (${saturnRashiHi}) में गोचर कर रहे हैं${retroNote}। इसे अष्टम ढैया कहा जाता है — यह गहन आत्मनिरीक्षण, स्वास्थ्य जागरूकता और आर्थिक जोखिम से बचने का काल है।`,
      remedyHi:
        'हनुमान चालीसा या महामृत्युंजय मंत्र का नियमित पाठ करें, स्वास्थ्य का ध्यान रखें और अनावश्यक ऋण या विवाद टालें।',
    };
  }

  if (saturnHouse === 12 || saturnHouse === 1 || saturnHouse === 2) {
    const phaseHi =
      saturnHouse === 12
        ? 'प्रथम चरण (द्वादश भाव)'
        : saturnHouse === 1
        ? 'मध्य चरण · जन्म शनि (प्रथम केन्द्र)'
        : 'अंतिम चरण (द्वितीय भाव)';
    return {
      house: saturnHouse,
      titleHi: `शनि साढ़ेसाती सक्रिय — ${phaseHi}`,
      tagHi: saturnHouse === 1 ? 'साढ़ेसाती · जन्म शनि' : 'शनि साढ़ेसाती',
      isKantakaShani: saturnHouse === 1,
      isDhaiyaOrSadeSati: true,
      severity: saturnHouse === 1 ? 'alert' : 'caution',
      summaryHi: `शनि आपकी जन्म राशि से ${HOUSE_LABELS_HI[saturnHouse].ordinalHi} भाव (${saturnRashiHi}) में संचरण कर रहे हैं${retroNote}। यह साढ़ेसाती का ${phaseHi} है, जो जीवन में परिपक्वता, संयम और दीर्घकालिक कर्म-शुद्धि का संदेश देता है।`,
      remedyHi:
        'सात्त्विक दिनचर्या, नियमित ध्यान और शनिवार को दीपदान तथा सेवा-दान से मानसिक संतुलन व शुभ परिणाम मिलते हैं।',
    };
  }

  if (saturnHouse === 3 || saturnHouse === 6 || saturnHouse === 11) {
    return {
      house: saturnHouse,
      titleHi: 'कण्टक शनि नहीं · शुभ उपचय शनि गोचर',
      tagHi: `शुभ शनि · ${HOUSE_LABELS_HI[saturnHouse].ordinalHi} भाव`,
      isKantakaShani: false,
      isDhaiyaOrSadeSati: false,
      severity: 'shubh',
      summaryHi: `शनि वर्तमान में आपकी जन्म राशि से ${HOUSE_LABELS_HI[saturnHouse].ordinalHi} भाव (${saturnRashiHi}) में गोचररत हैं${retroNote}। न कण्टक शनि है और न साढ़ेसाती — उपचय भाव का शनि पराक्रम, कार्यसिद्धि, ऋण-मुक्ति और स्थायी उन्नति में सहायक माना जाता है।`,
      remedyHi:
        'इस अनुकूल शनि अवधि का उपयोग दीर्घकालिक अनुशासन, कौशल-निर्माण और स्थायी निवेश की नींव रखने में करें।',
    };
  }

  return {
    house: saturnHouse,
    titleHi: 'कण्टक शनि नहीं · संतुलित त्रिकोण गोचर',
    tagHi: `संतुलित शनि · ${HOUSE_LABELS_HI[saturnHouse].ordinalHi} भाव`,
    isKantakaShani: false,
    isDhaiyaOrSadeSati: false,
    severity: 'neutral',
    summaryHi: `शनि वर्तमान में आपकी जन्म राशि से ${HOUSE_LABELS_HI[saturnHouse].ordinalHi} भाव (${saturnRashiHi}) में स्थित हैं${retroNote}। वर्तमान में कण्टक शनि या ढैया का प्रभाव नहीं है; धैर्यपूर्ण अध्ययन, धर्म-चिंतन और नियमित कर्म से स्थिर प्रगति संभव है।`,
    remedyHi:
      'शनिवार को स्वाध्याय व शांत मनन करें और दीर्घकालिक योजनाओं को क्रमिक रूप से आगे बढ़ाएँ।',
  };
}

function getElementHarmonyHi(janmaElement: string, transitElement: string): {
  labelHi: string;
  noteHi: string;
} {
  if (janmaElement === transitElement) {
    return {
      labelHi: `समान तत्त्व (${janmaElement}–${transitElement})`,
      noteHi: 'मन की सहज प्रवृत्ति और गोचर ऊर्जा में प्रत्यक्ष तालमेल।',
    };
  }
  const pair = new Set([janmaElement, transitElement]);
  if (
    (pair.has('अग्नि') && pair.has('वायु')) ||
    (pair.has('पृथ्वी') && pair.has('जल'))
  ) {
    return {
      labelHi: `मित्र तत्त्व (${janmaElement}–${transitElement})`,
      noteHi: 'भावनात्मक प्रवाह और व्यावहारिक क्रियाशीलता में रचनात्मक सहयोग।',
    };
  }
  return {
    labelHi: `संतुलन अपेक्षित (${janmaElement}–${transitElement})`,
    noteHi: 'विपरीत तत्त्वों के कारण प्रतिक्रिया में संयम व सहज धैर्य लाभकारी है।',
  };
}

export const GocharRashiImpactCard: React.FC<GocharRashiImpactCardProps> = ({
  panchang,
  onOpenKundaliProfile,
}) => {
  const { profile, kundali, transitKundali } = useUserProfile();
  const [inspectedRashiIdx, setInspectedRashiIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const natalMoon = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon') ?? null,
    [kundali.planets]
  );
  const transitSaturn = useMemo(
    () => transitKundali.planets.find((p) => p.key === 'saturn') ?? null,
    [transitKundali.planets]
  );

  const savedJanmaRashiIdx = natalMoon?.rashiIndex ?? 0;
  const savedJanmaNakshatraIdx = natalMoon?.nakshatraIndex ?? null;
  const activeJanmaRashiIdx =
    inspectedRashiIdx !== null ? inspectedRashiIdx : savedJanmaRashiIdx;
  const isViewingOwnRashi = inspectedRashiIdx === null || inspectedRashiIdx === savedJanmaRashiIdx;

  const analysis = useMemo(() => {
    const normMoonLon = ((panchang.moonLongitude % 360) + 360) % 360;
    const transitMoonRashiIdx = Math.floor(normMoonLon / 30) % 12;
    const moonDegInRashi = normMoonLon - transitMoonRashiIdx * 30;
    const remainingMoonHours = Math.max(
      1,
      Math.round(((30 - moonDegInRashi) / 13.176358) * 24)
    );

    const moonHouseFromJanma =
      ((transitMoonRashiIdx - activeJanmaRashiIdx + 12) % 12) + 1;

    const isChandraAshtama = moonHouseFromJanma === 8;
    const chandraAshtamaRashiIdx = (activeJanmaRashiIdx + 7) % 12;
    const chandraAshtamaRashiHi = RASHI_NAMES_HI[chandraAshtamaRashiIdx] ?? '';
    const chandraAshtamaStartLon = chandraAshtamaRashiIdx * 30;
    const deltaToAshtama = ((chandraAshtamaStartLon - normMoonLon) + 360) % 360;
    const daysUntilChandraAshtama = isChandraAshtama
      ? 0
      : Math.max(1, Math.round(deltaToAshtama / 13.176358));

    // Which Janma Rashi in the zodiac is experiencing Chandra Ashtama right now
    const rashiInChandraAshtamaTodayIdx = (transitMoonRashiIdx - 7 + 12) % 12;
    const rashiInChandraAshtamaTodayHi =
      RASHI_NAMES_HI[rashiInChandraAshtamaTodayIdx] ?? '';

    const saturnRashiIdx = transitSaturn?.rashiIndex ?? 11;
    const saturnRashiHi = transitSaturn?.rashiNameHi ?? RASHI_NAMES_HI[saturnRashiIdx];
    const saturnHouseFromJanma =
      ((saturnRashiIdx - activeJanmaRashiIdx + 12) % 12) + 1;
    const shaniEval = evaluateShaniFromJanmaRashi(
      saturnHouseFromJanma,
      saturnRashiHi,
      Boolean(transitSaturn?.isRetrograde)
    );

    const rashifal = computeDailyRashifal(
      panchang,
      activeJanmaRashiIdx,
      isViewingOwnRashi ? savedJanmaNakshatraIdx : null
    );

    const transitMoonMeta =
      RASHI_META_TABLE[transitMoonRashiIdx] ?? RASHI_META_TABLE[0];
    const elementHarmony = getElementHarmonyHi(
      rashifal.rashiMeta.elementHi,
      transitMoonMeta.elementHi
    );

    const moonHouseMeta = HOUSE_LABELS_HI[moonHouseFromJanma] ?? HOUSE_LABELS_HI[1];

    return {
      transitMoonRashiIdx,
      transitMoonRashiHi: panchang.chandraRashiHi,
      transitMoonMeta,
      moonDegInRashi,
      remainingMoonHours,
      moonHouseFromJanma,
      moonHouseMeta,
      isChandraAshtama,
      chandraAshtamaRashiHi,
      daysUntilChandraAshtama,
      rashiInChandraAshtamaTodayHi,
      saturnRashiIdx,
      saturnRashiHi,
      saturnHouseFromJanma,
      shaniEval,
      rashifal,
      elementHarmony,
    };
  }, [
    panchang,
    activeJanmaRashiIdx,
    isViewingOwnRashi,
    savedJanmaNakshatraIdx,
    transitSaturn,
  ]);

  const handleCopySummary = async () => {
    const lines = [
      `गोचर राशि प्रभाव — ${panchang.dateStrHi}`,
      `जन्म राशि: ${analysis.rashifal.rashiMeta.nameHi} · वर्तमान चन्द्र गोचर: ${analysis.transitMoonRashiHi} (${analysis.moonHouseFromJanma}वाँ भाव — ${analysis.moonHouseMeta.ordinalHi})`,
      `चन्द्रबल: ${analysis.rashifal.forecast.chandrabalaLabelHi} · ${analysis.rashifal.forecast.toneHi}`,
      `चन्द्राष्टम स्थिति: ${
        analysis.isChandraAshtama
          ? `सक्रिय (लगभग ${analysis.remainingMoonHours} घंटे शेष)`
          : `सक्रिय नहीं (अगला चन्द्राष्टम लगभग ${analysis.daysUntilChandraAshtama} दिन बाद ${analysis.chandraAshtamaRashiHi} चन्द्र में)`
      }`,
      `शनि गोचर स्थिति (${analysis.saturnRashiHi} · ${analysis.saturnHouseFromJanma}वाँ भाव): ${analysis.shaniEval.titleHi}`,
      `सारांश: ${analysis.rashifal.forecast.summaryHi}`,
      `दैनिक सुझाव: ${analysis.rashifal.rashiMeta.dailyUpayaHi}`,
    ].join('\n');

    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(lines);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = lines;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const hasSpecialTransitAlert =
    analysis.isChandraAshtama ||
    analysis.shaniEval.isKantakaShani ||
    analysis.shaniEval.isDhaiyaOrSadeSati;

  const moonToneColorClass =
    analysis.isChandraAshtama
      ? 'text-[#9F2B2B]'
      : analysis.rashifal.forecast.toneLevel === 'uttam'
      ? 'text-[#1B6B46]'
      : analysis.rashifal.forecast.toneLevel === 'shubh'
      ? 'text-[#8A5A12]'
      : 'text-[#9F2B2B]';

  const shaniToneColorClass =
    analysis.shaniEval.severity === 'alert'
      ? 'text-[#9F2B2B]'
      : analysis.shaniEval.severity === 'caution'
      ? 'text-[#8A5A12]'
      : analysis.shaniEval.severity === 'shubh'
      ? 'text-[#1B6B46]'
      : 'text-[#1C1814]';

  const ownerDisplayHi =
    isViewingOwnRashi && !profile.isDefault && profile.name.trim()
      ? `${profile.name.trim()} की जन्म राशि`
      : isViewingOwnRashi
      ? 'आपकी जन्म राशि (कुंडली अनुसार)'
      : 'अन्य राशि अवलोकन';

  return (
    <section
      id="gochar-rashi-impact"
      aria-labelledby="gochar-rashi-impact-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Archival Section Header */}
      <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            गोचर राशि प्रभाव (Gochar Rashi Impact) · चन्द्राष्टम एवं कण्टक शनि परीक्षण
          </p>
          <h2
            id="gochar-rashi-impact-heading"
            className="font-display text-xl sm:text-2xl text-[#1C1814] mt-0.5"
          >
            {analysis.rashifal.rashiMeta.nameHi} जन्म राशि पर वर्तमान चन्द्र व शनि गोचर का प्रभाव
          </h2>
          <p className="text-xs text-[#645B50] mt-1">
            {ownerDisplayHi} · स्वामी {analysis.rashifal.rashiMeta.lordHi} ·{' '}
            {analysis.elementHarmony.labelHi}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[#645B50]">
            <span className="sr-only">राशि चुनें</span>
            <select
              aria-label="जन्म राशि चुनें"
              value={activeJanmaRashiIdx}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setInspectedRashiIdx(idx === savedJanmaRashiIdx ? null : idx);
              }}
              className="px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] rounded-md focus:outline-none focus:border-[#B83B1D] cursor-pointer"
            >
              {RASHI_META_TABLE.map((r) => (
                <option key={r.rashiIndex} value={r.rashiIndex}>
                  {r.nameHi} राशि
                  {r.rashiIndex === savedJanmaRashiIdx ? ' (आपकी)' : ''}
                </option>
              ))}
            </select>
          </label>

          {!isViewingOwnRashi && (
            <button
              type="button"
              onClick={() => setInspectedRashiIdx(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#B83B1D] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>मेरी राशि</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenKundaliProfile}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#1C1814] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#1C1814] transition-colors cursor-pointer whitespace-nowrap"
            title="जन्म विवरण बदलकर अपनी सटीक जन्म राशि सेट करें"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>जन्म विवरण</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#645B50] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#1C1814] hover:text-[#1C1814] transition-colors cursor-pointer whitespace-nowrap"
            title="गोचर प्रभाव सारांश कॉपी करें"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                <span className="text-[#1B6B46]">कॉपी हुआ</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>कॉपी</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Highlighted Special Period Banner when Chandra Ashtama or Kantaka Shani is Active */}
        {hasSpecialTransitAlert && (
          <div className="p-4 bg-[#FDF6F4] border border-[#9F2B2B]/35 rounded-md flex flex-col sm:flex-row sm:items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 text-[#9F2B2B] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-[#9F2B2B]">
                विशेष गोचर सावधानी सक्रिय:{' '}
                {[
                  analysis.isChandraAshtama ? 'चन्द्राष्टम (८वाँ चन्द्र)' : null,
                  analysis.shaniEval.isKantakaShani
                    ? analysis.shaniEval.tagHi
                    : analysis.shaniEval.isDhaiyaOrSadeSati
                    ? analysis.shaniEval.tagHi
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p className="text-xs text-[#1C1814] leading-relaxed">
                {analysis.isChandraAshtama && analysis.shaniEval.isKantakaShani
                  ? `वर्तमान में ${analysis.rashifal.rashiMeta.nameHi} राशि के लिए अष्टम भाव का चन्द्रमा (चन्द्राष्टम) तथा ${analysis.shaniEval.tagHi} दोनों प्रभाव में हैं। बड़े अनुबंध, विवाद व जल्दबाज़ी टालकर शांत समीक्षा, ध्यान और अनुशासन अपनाएँ।`
                  : analysis.isChandraAshtama
                  ? `गोचर चन्द्रमा आपकी जन्म राशि से अष्टम भाव (${analysis.transitMoonRashiHi}) में हैं — लगभग ${analysis.remainingMoonHours} घंटे शेष। नया बड़ा कार्य, उधार लेन-देन और भावनात्मक आवेग टालना शास्त्रीय दृष्टि से श्रेष्ठ है।`
                  : analysis.shaniEval.summaryHi}
              </p>
            </div>
          </div>
        )}

        {/* Top 3 Archival Telemetry Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Metric 1: Moon Sign Transit House */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1">
            <p className="text-xs text-[#645B50] inline-flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>चन्द्र गोचर स्थिति</span>
            </p>
            <p className="font-display text-lg font-semibold text-[#1C1814]">
              {analysis.transitMoonRashiHi} राशि · {analysis.moonHouseFromJanma}वाँ भाव
            </p>
            <p className={`text-xs font-semibold ${moonToneColorClass}`}>
              {analysis.rashifal.forecast.chandrabalaLabelHi} ·{' '}
              {analysis.moonHouseMeta.ordinalHi}
            </p>
            <p className="text-[11px] text-[#645B50] font-mono tabular-nums pt-0.5">
              अंश: {analysis.moonDegInRashi.toFixed(1)}° · इस राशि में ~
              {analysis.remainingMoonHours} घंटे शेष
            </p>
          </div>

          {/* Metric 2: Chandra Ashtama Check */}
          <div
            className={`p-4 border rounded-md space-y-1 ${
              analysis.isChandraAshtama
                ? 'bg-[#FDF6F4] border-[#9F2B2B]/45'
                : 'bg-[#FAF8F4] border-[#E4DDD1]'
            }`}
          >
            <p className="text-xs text-[#645B50]">चन्द्राष्टम (Chandra Ashtama)</p>
            <p
              className={`font-display text-lg font-semibold ${
                analysis.isChandraAshtama ? 'text-[#9F2B2B]' : 'text-[#1B6B46]'
              }`}
            >
              {analysis.isChandraAshtama ? 'सक्रिय (अष्टम चन्द्र)' : 'सक्रिय नहीं'}
            </p>
            <p className="text-xs text-[#1C1814] leading-snug">
              {analysis.isChandraAshtama
                ? `अष्टम ${analysis.transitMoonRashiHi} चन्द्र में धैर्य, ध्यान व समीक्षा पर केंद्रित रहें।`
                : `अगला चन्द्राष्टम लगभग ${analysis.daysUntilChandraAshtama} दिन बाद (${analysis.chandraAshtamaRashiHi} चन्द्र में)।`}
            </p>
            <p className="text-[11px] text-[#645B50] pt-0.5">
              आज चन्द्राष्टम राशि: <strong className="font-medium text-[#1C1814]">{analysis.rashiInChandraAshtamaTodayHi}</strong>
            </p>
          </div>

          {/* Metric 3: Kantaka Shani / Saturn Transit Check */}
          <div
            className={`p-4 border rounded-md space-y-1 ${
              analysis.shaniEval.severity === 'alert'
                ? 'bg-[#FDF6F4] border-[#9F2B2B]/45'
                : analysis.shaniEval.severity === 'caution'
                ? 'bg-[#FAF5EB] border-[#8A5A12]/40'
                : 'bg-[#FAF8F4] border-[#E4DDD1]'
            }`}
          >
            <p className="text-xs text-[#645B50]">
              कण्टक शनि व शनि गोचर (Kantaka Shani)
            </p>
            <p className={`font-display text-lg font-semibold ${shaniToneColorClass}`}>
              {analysis.shaniEval.tagHi}
            </p>
            <p className="text-xs text-[#1C1814] leading-snug">
              गोचर शनि: <strong>{analysis.saturnRashiHi}</strong> राशि ({analysis.saturnHouseFromJanma}वाँ भाव)
              {transitSaturn?.isRetrograde ? ' · वक्री' : ''}
            </p>
            <p className="text-[11px] text-[#645B50] pt-0.5">
              {analysis.shaniEval.isKantakaShani
                ? 'केन्द्र/अर्धाष्टम कण्टक प्रभाव — संयम व अनुशासन श्रेष्ठ'
                : analysis.shaniEval.isDhaiyaOrSadeSati
                ? 'ढैया/साढ़ेसाती चरण — निरंतर धैर्य व कर्मनिष्ठा रखें'
                : 'कण्टक शनि से मुक्त · सामान्य/अनुकूल शनि बल'}
            </p>
          </div>
        </div>

        {/* Visual 12-House Transit Strip from Janma Rashi */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="font-medium text-[#1C1814] inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>
                {analysis.rashifal.rashiMeta.nameHi} जन्म राशि से १२ भाव गोचर मानचित्र
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#645B50]">
              <span>
                <strong className="text-[#B83B1D]">चन्द्र</strong> = वर्तमान चन्द्र भाव
              </span>
              <span>
                <strong className="text-[#1C1814]">शनि</strong> = वर्तमान शनि भाव
              </span>
              <span>
                <strong className="text-[#9F2B2B]">४ / ८</strong> = कण्टक / अष्टम संवेदनशील भाव
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, idx) => {
              const houseNum = idx + 1;
              const rashiIdx = (activeJanmaRashiIdx + idx) % 12;
              const rashiName = RASHI_NAMES_HI[rashiIdx] ?? '';
              const hasMoon = houseNum === analysis.moonHouseFromJanma;
              const hasSaturn = houseNum === analysis.saturnHouseFromJanma;
              const isAshtamaCell = houseNum === 8;
              const isKantaka4Cell = houseNum === 4;

              let cellBorder = 'border-[#E4DDD1] bg-[#FAF8F4]';
              if (hasMoon && isAshtamaCell) {
                cellBorder = 'border-[#9F2B2B] bg-[#FDF6F4]';
              } else if (hasMoon) {
                cellBorder = 'border-[#B83B1D] bg-[#FAF5EB]';
              } else if (hasSaturn && (isKantaka4Cell || houseNum === 8 || houseNum === 1)) {
                cellBorder = 'border-[#8A5A12] bg-[#FAF5EB]';
              } else if (hasSaturn) {
                cellBorder = 'border-[#1C1814]/50 bg-[#F3EFE7]';
              }

              return (
                <div
                  key={houseNum}
                  className={`px-2.5 py-2 border rounded-md transition-colors ${cellBorder}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-mono tabular-nums font-semibold text-[#645B50]">
                      भाव {houseNum}
                    </span>
                    {houseNum === 1 && (
                      <span className="text-[10px] font-medium text-[#645B50]">जन्म</span>
                    )}
                    {isKantaka4Cell && (
                      <span className="text-[10px] font-medium text-[#8A5A12]">कण्टक</span>
                    )}
                    {isAshtamaCell && (
                      <span className="text-[10px] font-medium text-[#9F2B2B]">अष्टम</span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#1C1814] mt-0.5">
                    {rashiName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1 min-h-[18px]">
                    {hasMoon && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-sm ${
                          isAshtamaCell
                            ? 'bg-[#9F2B2B] text-[#FAF8F4]'
                            : 'bg-[#B83B1D] text-[#FAF8F4]'
                        }`}
                      >
                        चन्द्र
                      </span>
                    )}
                    {hasSaturn && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-sm bg-[#1C1814] text-[#FAF8F4]">
                        शनि
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Dual Interpretation: Moon Interaction + Shani / Remedy Guidance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#E4DDD1]">
          {/* Moon Transit Interaction Column */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1C1814]">
                चन्द्र गोचर × जन्म राशि संवाद
              </h3>
              <span className={`text-xs font-semibold ${moonToneColorClass}`}>
                {analysis.rashifal.forecast.toneHi}
              </span>
            </div>
            <p className="text-sm text-[#1C1814] leading-relaxed">
              {analysis.rashifal.forecast.summaryHi}
            </p>
            <p className="text-xs text-[#645B50] leading-relaxed">
              <strong className="font-medium text-[#1C1814]">तत्त्व प्रभाव:</strong>{' '}
              {analysis.elementHarmony.noteHi}{' '}
              {analysis.rashifal.tarabala && (
                <>
                  · <strong className="font-medium text-[#1C1814]">ताराबल:</strong>{' '}
                  {analysis.rashifal.tarabala.nameHi} ({analysis.rashifal.tarabala.summaryHi})
                </>
              )}
            </p>
            <p className="text-xs text-[#645B50] pt-1 border-t border-[#E4DDD1]/80">
              <strong className="font-medium text-[#1C1814]">आज का मुख्य केंद्र:</strong>{' '}
              {analysis.rashifal.forecast.focusHi}
            </p>
          </div>

          {/* Kantaka Shani & Classical Guidance Column */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1C1814]">
                शनि गोचर एवं व्यावहारिक मार्गदर्शन
              </h3>
              <span className={`text-xs font-semibold inline-flex items-center gap-1 ${shaniToneColorClass}`}>
                {analysis.shaniEval.severity === 'shubh' && (
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{analysis.shaniEval.tagHi}</span>
              </span>
            </div>
            <p className="text-sm text-[#1C1814] leading-relaxed">
              {analysis.shaniEval.summaryHi}
            </p>
            <p className="text-xs text-[#645B50] pt-1 border-t border-[#E4DDD1]/80 leading-relaxed">
              <strong className="font-medium text-[#1C1814]">शास्त्रीय उपाय:</strong>{' '}
              {analysis.isChandraAshtama
                ? 'चन्द्राष्टम शांति हेतु “ॐ सों सोमाय नमः” का शांत जप करें, भगवान शिव को जल अर्पित करें और बड़े जोखिम से बचें। '
                : ''}
              {analysis.shaniEval.remedyHi}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
