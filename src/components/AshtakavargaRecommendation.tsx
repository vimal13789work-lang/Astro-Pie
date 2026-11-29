import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Copy,
  Lightbulb,
  Moon,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AshtakavargaReport,
  HouseSavSummary,
  analyzeMoonSignAshtakavarga,
} from '../lib/ashtakavarga';
import { useUserProfile } from '../context/UserProfileContext';

export interface WeakestHouseAdvice {
  titleHi: string;
  energyThemeHi: string;
  actionableAdviceHi: string;
  dailyHabitHi: string;
  idealTimeHi: string;
}

const STORAGE_AV_CHECKIN_KEY = 'surya_panchang_av_advice_checkin_v1';
const IDEAL_BINDU_BENCHMARK = 28;

// One simple, practical, actionable Hindi advice for balancing each weakest house's energy (1..12)
const WEAKEST_HOUSE_ADVICE_HI: Record<number, WeakestHouseAdvice> = {
  1: {
    titleHi: 'प्रथम भाव (आत्मबल व स्वास्थ्य) की ऊर्जा संतुलित करें',
    energyThemeHi: 'शारीरिक तेज, आत्मविश्वास व प्राण-ऊर्जा',
    actionableAdviceHi:
      'प्रतिदिन प्रातः सूर्योदय के समय १० मिनट शांत प्राणायाम या सूर्य-दर्शन करें और दिन का एक मुख्य लक्ष्य लिखकर पूरा करें। नियमित शारीरिक अनुशासन से आत्मविश्वास और तेज स्वतः बढ़ता है।',
    dailyHabitHi: 'प्रातः १० मिनट सूर्य-नमस्कार या गहरी श्वास',
    idealTimeHi: 'प्रातः सूर्योदय के १ घंटे के भीतर',
  },
  2: {
    titleHi: 'द्वितीय भाव (धन, वाणी व कुटुम्ब) की ऊर्जा संतुलित करें',
    energyThemeHi: 'आर्थिक स्थायित्व, मधुर वाणी व पारिवारिक सामंजस्य',
    actionableAdviceHi:
      'अपनी मासिक आय का कम से कम १०% हिस्सा अलग सुरक्षित बचत में रखें और परिवार के साथ संवाद में सौम्य, स्पष्ट शब्दों का चयन करें। संयमित वाणी और नियमित बचत इस भाव की ऊर्जा को शीघ्र स्थिर करती है।',
    dailyHabitHi: 'आय-व्यय का सरल लेखा व मधुर वाणी का अभ्यास',
    idealTimeHi: 'प्रत्येक सायंकाल ५ मिनट दैनिक हिसाब-समीक्षा',
  },
  3: {
    titleHi: 'तृतीय भाव (पराक्रम, संवाद व कौशल) की ऊर्जा संतुलित करें',
    energyThemeHi: 'साहस, अभिव्यक्ति व सतत प्रयास',
    actionableAdviceHi:
      'किसी एक नए उपयोगी कौशल या लेखन/प्रस्तुति का प्रतिदिन २० मिनट नियमित अभ्यास करें और महत्वपूर्ण काम टालने के बजाय छोटे चरणों में तुरंत शुरू करें।',
    dailyHabitHi: 'रोज़ २० मिनट कौशल-अभ्यास और स्पष्ट संवाद',
    idealTimeHi: 'दिन के प्रारंभिक कार्य-घंटों में',
  },
  4: {
    titleHi: 'चतुर्थ भाव (मानसिक शांति व गृह-सुख) की ऊर्जा संतुलित करें',
    energyThemeHi: 'हृदय की शांति, गृह-सौहार्द व भावनात्मक स्थिरता',
    actionableAdviceHi:
      'घर के ईशान कोण या पूजा-स्थान को स्वच्छ और व्यवस्थित रखें तथा सप्ताह में एक शाम बिना स्क्रीन के परिवार व माता/बुजुर्गों के साथ शांत समय बिताएँ।',
    dailyHabitHi: 'गृह-स्वच्छता व रात्रि सोने से पहले ५ मिनट शांत ध्यान',
    idealTimeHi: 'संध्या समय या शयन से पूर्व',
  },
  5: {
    titleHi: 'पंचम भाव (बुद्धि, एकाग्रता व सृजन) की ऊर्जा संतुलित करें',
    energyThemeHi: 'विवेक, रचनात्मकता व एकाग्र चित्त',
    actionableAdviceHi:
      'प्रतिदिन १५ मिनट किसी सार्थक पुस्तक, शास्त्र या रचनात्मक विषय का मनन-अध्ययन करें और भावनात्मक निर्णयों से पहले तथ्यों को शांत चित्त से परखें।',
    dailyHabitHi: 'प्रतिदिन १५ मिनट एकाग्र स्वाध्याय या रचनात्मक लेखन',
    idealTimeHi: 'प्रातःकाल या शांत संध्या वेला में',
  },
  6: {
    titleHi: 'षष्ठ भाव (दिनचर्या, स्वास्थ्य व ऋण-मुक्ति) की ऊर्जा संतुलित करें',
    energyThemeHi: 'नियमित दिनचर्या, रोग-प्रतिरोध व कार्य-अनुशासन',
    actionableAdviceHi:
      'भोजन व नींद का समय निश्चित रखें, अनावश्यक उधार या विवाद से दूर रहें और हर कार्य की सरल कार्य-सूची बनाकर क्रमशः निपटाएँ। नियमित अनुशासन इस भाव की सर्वोत्तम औषधि है।',
    dailyHabitHi: 'नियत समय पर सात्त्विक भोजन और दैनिक कार्य-सूची',
    idealTimeHi: 'प्रातः दिन प्रारंभ करते समय',
  },
  7: {
    titleHi: 'सप्तम भाव (साझेदारी व संबंध सामंजस्य) की ऊर्जा संतुलित करें',
    energyThemeHi: 'पारस्परिक सम्मान, विश्वास व साझेदारी संतुलन',
    actionableAdviceHi:
      'जीवनसाथी या व्यापारिक साझेदारों की बात बिना बीच में टोके धैर्य से सुनें और किसी भी समझौते या अपेक्षा को पहले से स्पष्ट शब्दों में साझा करें।',
    dailyHabitHi: 'सक्रिय श्रवण (धैर्य से सुनना) व पारदर्शी संवाद',
    idealTimeHi: 'सायंकाल परिवार या सहयोगी संवाद के समय',
  },
  8: {
    titleHi: 'अष्टम भाव (धैर्य, सुरक्षा व गहन विवेक) की ऊर्जा संतुलित करें',
    energyThemeHi: 'आंतरिक स्थिरता, आकस्मिक सुरक्षा व संयम',
    actionableAdviceHi:
      'आकस्मिक वित्तीय निर्णयों व जल्दबाज़ी से बचें; आपातकालीन बचत कोष बनाकर रखें और कठिन परिस्थितियों में ५ मिनट शांत मनन के बाद ही प्रतिक्रिया दें।',
    dailyHabitHi: 'आपातकालीन कोष की सुरक्षा और सायंकाल ५ मिनट मौन',
    idealTimeHi: 'किसी भी बड़े निर्णय या संध्या ध्यान के समय',
  },
  9: {
    titleHi: 'नवम भाव (भाग्य, धर्म व मार्गदर्शन) की ऊर्जा संतुलित करें',
    energyThemeHi: 'शुभ संकल्प, गुरु-कृपा व नैतिक दिशा',
    actionableAdviceHi:
      'गुरुजनों, माता-पिता या अनुभवी मार्गदर्शकों का नियमित सम्मान व परामर्श लें तथा सप्ताह में एक बार किसी जरूरतमंद की निःस्वार्थ सहायता या सात्त्विक दान करें।',
    dailyHabitHi: 'गुरु-स्मरण व साप्ताहिक सात्त्विक सेवा/दान',
    idealTimeHi: 'प्रातः प्रणाम अथवा गुरुवार को विशेष संकल्प',
  },
  10: {
    titleHi: 'दशम भाव (कर्मक्षेत्र, करियर व प्रतिष्ठा) की ऊर्जा संतुलित करें',
    energyThemeHi: 'कर्म-निष्ठा, समयबद्धता व व्यावसायिक स्थिरता',
    actionableAdviceHi:
      'अपनी पेशेवर जिम्मेदारियों को समय से पहले व पूरी गुणवत्ता के साथ पूरा करने की आदत डालें और कार्यक्षेत्र में किसी भी वचन को निभाने में पूर्ण निष्ठा रखें।',
    dailyHabitHi: 'समयबद्ध कार्य-निष्ठा और स्पष्ट दैनिक प्राथमिकता',
    idealTimeHi: 'कार्यदिवस प्रारंभ होने के प्रथम १० मिनट',
  },
  11: {
    titleHi: 'एकादश भाव (आय, लाभ व शुभ संपर्क) की ऊर्जा संतुलित करें',
    energyThemeHi: 'लक्ष्य-पूर्ति, लाभ-प्रवाह व सकारात्मक संगति',
    actionableAdviceHi:
      'अपने लक्ष्य को छोटे, मापने योग्य मासिक पड़ावों में बाँटें और हर सप्ताह कम से कम दो सकारात्मक, अनुभवी मित्रों या सहयोगियों से सार्थक संपर्क बनाए रखें।',
    dailyHabitHi: 'मासिक लक्ष्य समीक्षा व सकारात्मक संपर्क-संवाद',
    idealTimeHi: 'प्रत्येक रविवार या सप्ताह के प्रारंभ में',
  },
  12: {
    titleHi: 'द्वादश भाव (व्यय-नियंत्रण, निद्रा व साधना) की ऊर्जा संतुलित करें',
    energyThemeHi: 'विवेकपूर्ण व्यय, गहन विश्राम व आत्म-शांति',
    actionableAdviceHi:
      'अनावश्यक खर्चों पर साप्ताहिक सीमा तय करें, सोने से ३० मिनट पहले मोबाइल से दूरी बनाएँ और रात्रि में २ मिनट कृतज्ञता व शांत श्वास के साथ दिन का समापन करें।',
    dailyHabitHi: 'साप्ताहिक व्यय-समीक्षा और शांत रात्रि-विश्राम',
    idealTimeHi: 'रात्रि शयन से ३० मिनट पूर्व',
  },
};

export interface AshtakavargaRecommendationData {
  highestHouse: HouseSavSummary;
  lowestHouse: HouseSavSummary;
  tiedHighestHouses: HouseSavSummary[];
  tiedLowestHouses: HouseSavSummary[];
  binduGap: number;
  highestDeltaFromIdeal: number;
  lowestDeltaFromIdeal: number;
  strongestPlanetInHighestHi: string | null;
  weakestPlanetInHouseHi: string | null;
  advice: WeakestHouseAdvice;
  supportBridgeHi: string;
}

export function analyzeAshtakavargaRecommendation(
  report: AshtakavargaReport
): AshtakavargaRecommendationData {
  const sortedDesc = [...report.houses].sort(
    (a, b) => b.savBindus - a.savBindus || a.houseNumber - b.houseNumber
  );
  const highestHouse = sortedDesc[0] ?? report.houses[0];
  const lowestHouse =
    sortedDesc[sortedDesc.length - 1] ?? report.houses[0];

  const tiedHighestHouses = report.houses.filter(
    (h) =>
      h.savBindus === highestHouse.savBindus &&
      h.houseNumber !== highestHouse.houseNumber
  );
  const tiedLowestHouses = report.houses.filter(
    (h) =>
      h.savBindus === lowestHouse.savBindus &&
      h.houseNumber !== lowestHouse.houseNumber
  );

  const binduGap = highestHouse.savBindus - lowestHouse.savBindus;
  const highestDeltaFromIdeal = highestHouse.savBindus - IDEAL_BINDU_BENCHMARK;
  const lowestDeltaFromIdeal = lowestHouse.savBindus - IDEAL_BINDU_BENCHMARK;

  const strongestPlanet = [...highestHouse.planetScores].sort(
    (a, b) => b.bindus - a.bindus
  )[0];
  const strongestPlanetInHighestHi = strongestPlanet
    ? `${strongestPlanet.symbol} ${strongestPlanet.nameHi} (${strongestPlanet.bindus}/8 बिंदु)`
    : null;

  const lowestPlanet = [...lowestHouse.planetScores].sort(
    (a, b) => a.bindus - b.bindus
  )[0];
  const weakestPlanetInHouseHi = lowestPlanet
    ? `${lowestPlanet.symbol} ${lowestPlanet.nameHi} (${lowestPlanet.bindus}/8 बिंदु)`
    : null;

  const advice =
    WEAKEST_HOUSE_ADVICE_HI[lowestHouse.houseNumber] ??
    WEAKEST_HOUSE_ADVICE_HI[1];

  const supportBridgeHi = `आपके सर्वाधिक सबल भाव ${highestHouse.houseNumber} (${highestHouse.titleHi} · ${highestHouse.savBindus} बिंदु) से मिलने वाला आत्मबल और स्थिरता आपके भाव ${lowestHouse.houseNumber} (${lowestHouse.titleHi} · ${lowestHouse.savBindus} बिंदु) की ऊर्जा को संतुलित करने में स्वाभाविक सहारा देगी।`;

  return {
    highestHouse,
    lowestHouse,
    tiedHighestHouses,
    tiedLowestHouses,
    binduGap,
    highestDeltaFromIdeal,
    lowestDeltaFromIdeal,
    strongestPlanetInHighestHi,
    weakestPlanetInHouseHi,
    advice,
    supportBridgeHi,
  };
}

function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function loadCheckinMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_AV_CHECKIN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveCheckinDone(key: string, done: boolean): Record<string, boolean> {
  const nextMap = { ...loadCheckinMap(), [key]: done };
  try {
    localStorage.setItem(STORAGE_AV_CHECKIN_KEY, JSON.stringify(nextMap));
  } catch {
    // Ignore storage quota errors
  }
  return nextMap;
}

function formatSignedDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  return String(delta);
}

interface AshtakavargaRecommendationProps {
  /**
   * 'standalone': white archival card on Personal Kundali Dashboard focused on balancing the lowest-bindu house
   * 'full': parchment card nested inside AshtakavargaChartSection with full side-by-side comparison
   * 'embedded': compact summary block
   */
  variant?: 'standalone' | 'full' | 'embedded';
  onSelectHouse?: (houseNumber: number) => void;
  onOpenFullAshtakavarga?: () => void;
}

export const AshtakavargaRecommendation: React.FC<
  AshtakavargaRecommendationProps
> = ({ variant = 'standalone', onSelectHouse, onOpenFullAshtakavarga }) => {
  const {
    profile,
    birthCity,
    ashtakavargaReport,
    kundali,
    setIsProfileEditorOpen,
  } = useUserProfile();

  const rec = useMemo(
    () => analyzeAshtakavargaRecommendation(ashtakavargaReport),
    [ashtakavargaReport]
  );

  const moonAnalysis = useMemo(
    () => analyzeMoonSignAshtakavarga(kundali, ashtakavargaReport),
    [kundali, ashtakavargaReport]
  );

  const [selectedChandraHouseNum, setSelectedChandraHouseNum] = useState<number>(1);

  useEffect(() => {
    setSelectedChandraHouseNum(1);
  }, [moonAnalysis.moonRashiIndex, profile.birthDateStr, profile.birthTimeStr]);

  const activeChandraHouse =
    moonAnalysis.chandraHouses[selectedChandraHouseNum - 1] ??
    moonAnalysis.moonSignProfile;

  const checkinKey = `${getTodayDateKey()}-h${rec.lowestHouse.houseNumber}`;
  const houseSuffix = `-h${rec.lowestHouse.houseNumber}`;

  const [checkinMap, setCheckinMap] = useState<Record<string, boolean>>(() =>
    loadCheckinMap()
  );
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCheckinMap(loadCheckinMap());
  }, [checkinKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const practicedToday = Boolean(checkinMap[checkinKey]);
  const totalPracticedDaysForHouse = useMemo(
    () =>
      Object.entries(checkinMap).filter(
        ([k, v]) => v && k.endsWith(houseSuffix)
      ).length,
    [checkinMap, houseSuffix]
  );

  const handleTogglePracticed = () => {
    const updated = saveCheckinDone(checkinKey, !practicedToday);
    setCheckinMap(updated);
  };

  const handleCopyAdvice = async () => {
    const text =
      variant === 'standalone'
        ? [
            `अष्टकवर्ग अनुशंसा — ${moonAnalysis.moonRashiNameHi} चन्द्र राशि (${profile.birthDateStr})`,
            `चयनित भाव: ${
              activeChandraHouse.chandraHouseNumber === 1
                ? 'चन्द्र राशि (भाव १)'
                : `चन्द्र से भाव ${activeChandraHouse.chandraHouseNumber}`
            } · ${activeChandraHouse.rashiNameHi} राशि — ${activeChandraHouse.savBindus} सर्वाष्टकवर्ग बिंदु (${activeChandraHouse.tierLabelHi})`,
            `चन्द्र भिन्नाष्टकवर्ग: ${activeChandraHouse.moonBavBindus}/8 बिंदु`,
            `विश्लेषण: ${activeChandraHouse.interpretationHi}`,
            'अनुकूल शुभ कार्य:',
            ...activeChandraHouse.auspiciousActivitiesHi.map((a) => `• ${a}`),
          ].join('\n')
        : [
            `अष्टकवर्ग ऊर्जा-संतुलन अनुशंसा (${kundali.lagnaRashiNameHi} लग्न · ${profile.birthDateStr})`,
            `न्यूनतम बिंदु वाला भाव: भाव ${rec.lowestHouse.houseNumber} (${rec.lowestHouse.titleHi}) — ${rec.lowestHouse.savBindus} बिंदु`,
            `सर्वाधिक सबल भाव: भाव ${rec.highestHouse.houseNumber} (${rec.highestHouse.titleHi}) — ${rec.highestHouse.savBindus} बिंदु`,
            `सरल उपाय: ${rec.advice.actionableAdviceHi}`,
            `दैनिक अभ्यास: ${rec.advice.dailyHabitHi}`,
          ].join('\n');

    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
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
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const highestPct = Math.min(100, Math.round((rec.highestHouse.savBindus / 44) * 100));
  const lowestPct = Math.min(100, Math.round((rec.lowestHouse.savBindus / 44) * 100));
  const benchmarkPct = Math.round((IDEAL_BINDU_BENCHMARK / 44) * 100);
  const ownerPrefix = profile.name.trim() ? `${profile.name.trim()} · ` : '';

  if (variant === 'embedded') {
    return (
      <div
        id="ashtakavarga-weakest-advice"
        className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              भाव {rec.lowestHouse.houseNumber} ({rec.lowestHouse.savBindus} बिंदु) सुधार हेतु एक सरल उपाय
            </span>
          </p>
          <button
            type="button"
            onClick={handleTogglePracticed}
            aria-pressed={practicedToday}
            className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
              practicedToday
                ? 'text-[#1B6B46]'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            {practicedToday ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{practicedToday ? 'आज अभ्यास पूर्ण' : 'आज का अभ्यास चिह्नित करें'}</span>
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
          {rec.advice.actionableAdviceHi}
        </p>

        <p className="text-[11px] text-[#645B50]">
          <strong className="text-[#1B6B46] font-medium">दैनिक संकल्प:</strong>{' '}
          {rec.advice.dailyHabitHi}
          {rec.weakestPlanetInHouseHi && (
            <>
              {' '}· <span className="font-mono tabular-nums">न्यूनतम ग्रह सहयोग: {rec.weakestPlanetInHouseHi}</span>
            </>
          )}
        </p>
      </div>
    );
  }

  // STANDALONE KUNDALI OVERVIEW VARIANT: Interprets Sarvashtakavarga scores for the user's Moon sign
  // (Chandra Lagna) and recommends specific auspicious activities based on house strength.
  if (variant === 'standalone') {
    const activeSavPct = Math.min(
      100,
      Math.round((activeChandraHouse.savBindus / 44) * 100)
    );
    const activeTierTextColor =
      activeChandraHouse.tier === 'strong'
        ? 'text-[#1B6B46]'
        : activeChandraHouse.tier === 'balanced'
        ? 'text-[#8A5A12]'
        : 'text-[#B83B1D]';
    const activeTierBarColor =
      activeChandraHouse.tier === 'strong'
        ? 'bg-[#1B6B46]'
        : activeChandraHouse.tier === 'balanced'
        ? 'bg-[#B57B1B]'
        : 'bg-[#B83B1D]';
    const isViewingMoonSign = activeChandraHouse.chandraHouseNumber === 1;

    return (
      <section
        id="ashtakavarga-recommendation"
        aria-labelledby="av-rec-standalone-heading"
        className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5 scroll-mt-24"
      >
        {/* Editorial Header Row */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
              <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                अष्टकवर्ग अनुशंसा · आपकी {moonAnalysis.moonRashiNameHi} चन्द्र राशि सर्वाष्टकवर्ग विश्लेषण
              </span>
            </p>
            <h3
              id="av-rec-standalone-heading"
              className="font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
            >
              {moonAnalysis.moonRashiNameHi} चन्द्र राशि — सर्वाष्टकवर्ग फल एवं शुभ कार्य सुझाव
            </h3>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
              <span className="font-mono tabular-nums">
                {ownerPrefix}चन्द्र राशि: {moonAnalysis.moonRashiNameHi} (लग्न से भाव{' '}
                {moonAnalysis.moonHouseFromLagna}) · {moonAnalysis.moonNakshatraHi} नक्षत्र
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                चन्द्र-केंद्र औसत {moonAnalysis.chandraKendraAvg} · चन्द्र-त्रिकोण औसत{' '}
                {moonAnalysis.chandraTrikonaAvg}
              </span>
              {profile.isDefault && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setIsProfileEditorOpen(true)}
                    className="inline-flex items-center gap-1 font-medium text-[#B83B1D] hover:underline cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>अपना जन्म विवरण दर्ज करें</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyAdvice}
              aria-label="शुभ कार्य सुझाव कॉपी करें"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? 'कॉपी हो गया' : 'सुझाव कॉपी करें'}</span>
            </button>

            {onOpenFullAshtakavarga && (
              <button
                type="button"
                onClick={onOpenFullAshtakavarga}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>पूर्ण अष्टकवर्ग चक्र</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* 12-Column Asymmetric Split: Left (Moon-Sign SAV Diagnostic) / Right (Auspicious Activities by House Strength) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 5 Columns: Active Moon-Sign / Chandra-Lagna House SAV Score & Interpretation */}
          <div className="lg:col-span-5 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className={`font-semibold ${activeTierTextColor}`}>
                      {isViewingMoonSign
                        ? 'आपकी जन्म (चन्द्र) राशि'
                        : `चन्द्र राशि से भाव ${activeChandraHouse.chandraHouseNumber}`}
                    </span>
                    {!isViewingMoonSign && (
                      <>
                        <span className="text-[#645B50]" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedChandraHouseNum(1)}
                          className="text-[#B83B1D] font-medium hover:underline cursor-pointer"
                        >
                          चन्द्र राशि पर लौटें
                        </button>
                      </>
                    )}
                  </div>
                  <p className="mt-1 font-display text-xl text-[#1C1814] leading-snug">
                    {activeChandraHouse.rashiNameHi} राशि ·{' '}
                    {activeChandraHouse.domainTitleHi}
                  </p>
                  <p className="mt-0.5 text-xs text-[#645B50] font-mono tabular-nums">
                    जन्म लग्न से भाव {activeChandraHouse.lagnaHouseNumber} · चन्द्र भिन्नाष्टकवर्ग:{' '}
                    <strong className="text-[#1C1814]">
                      {activeChandraHouse.moonBavBindus}/8 बिंदु
                    </strong>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`font-mono text-3xl sm:text-4xl font-bold tabular-nums leading-none ${activeTierTextColor}`}
                  >
                    {activeChandraHouse.savBindus}
                  </p>
                  <p
                    className={`mt-1 font-mono text-[11px] tabular-nums ${activeTierTextColor}`}
                  >
                    मानक २८ से {formatSignedDelta(activeChandraHouse.deltaFromIdeal)}
                  </p>
                </div>
              </div>

              {/* 28-Bindu Benchmark Gauge */}
              <div className="space-y-1.5">
                <div className="relative h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${activeTierBarColor}`}
                    style={{ width: `${activeSavPct}%` }}
                  />
                  <span
                    aria-hidden="true"
                    title="२८ बिंदु मानक औसत"
                    className="absolute inset-y-0 w-0.5 bg-[#1C1814]/60"
                    style={{ left: `${benchmarkPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#645B50] font-mono tabular-nums">
                  <span>
                    बल श्रेणी:{' '}
                    <strong className={`font-semibold ${activeTierTextColor}`}>
                      {activeChandraHouse.tierLabelHi}
                    </strong>
                  </span>
                  <span>मानक औसत: 28 बिंदु</span>
                </div>
              </div>

              {/* Plain-Hindi Sarvashtakavarga Interpretation */}
              <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
                {activeChandraHouse.interpretationHi}
              </p>
            </div>

            {/* Concise Strategic Focus Footnote */}
            <div className="pt-3 border-t border-[#E4DDD1] space-y-2 text-xs">
              <p className="text-[#645B50] leading-relaxed">
                <strong className="text-[#1C1814] font-medium">मुख्य संकेत:</strong>{' '}
                {activeChandraHouse.cautionOrFocusHi}
              </p>
              <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                कुल चन्द्र राशि बल: {moonAnalysis.moonSignProfile.savBindus} बिंदु (
                {moonAnalysis.moonSignProfile.tierLabelHi}) · {birthCity.nameHi}
              </p>
            </div>
          </div>

          {/* Right 7 Columns: Auspicious Activities Suggested Based on House Strength */}
          <div className="lg:col-span-7 p-4 sm:p-5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#B83B1D]">
                  <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isViewingMoonSign
                      ? `${moonAnalysis.moonRashiNameHi} चन्द्र राशि (${activeChandraHouse.savBindus} बिंदु) के अनुकूल शुभ कार्य`
                      : `चन्द्र से भाव ${activeChandraHouse.chandraHouseNumber} (${activeChandraHouse.rashiNameHi} · ${activeChandraHouse.savBindus} बिंदु) के शुभ कार्य`}
                  </span>
                </p>
                <span className={`text-xs font-medium ${activeTierTextColor}`}>
                  {activeChandraHouse.tier === 'strong'
                    ? 'उच्च शुभता · विस्तार अनुकूल'
                    : activeChandraHouse.tier === 'balanced'
                    ? 'स्थिर शुभता · नियोजित कार्य'
                    : 'सौम्य व रक्षात्मक कार्य श्रेष्ठ'}
                </span>
              </div>

              {/* Actionable Auspicious Activities List */}
              <ul className="space-y-2">
                {activeChandraHouse.auspiciousActivitiesHi.map((activity, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 p-2.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-xs sm:text-sm text-[#1C1814] leading-relaxed"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 mt-0.5 shrink-0 ${activeTierTextColor}`}
                      aria-hidden="true"
                    />
                    <span>{activity}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Top 3 Strongest Houses from Moon Sign (Power Activity Jump Strip) */}
            <div className="pt-3.5 border-t border-[#E4DDD1] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1C1814]">
                  चन्द्र राशि से आपके ३ सर्वाधिक शक्तिशाली शुभ-कार्य क्षेत्र
                </span>
                <span className="text-[11px] text-[#645B50]">
                  विवरण हेतु चुनें
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {moonAnalysis.topAuspiciousHouses.map((house) => {
                  const isCurrent =
                    house.chandraHouseNumber === activeChandraHouse.chandraHouseNumber;
                  return (
                    <button
                      key={house.chandraHouseNumber}
                      type="button"
                      onClick={() =>
                        setSelectedChandraHouseNum(house.chandraHouseNumber)
                      }
                      aria-pressed={isCurrent}
                      className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span
                          className={`text-[11px] font-medium ${
                            isCurrent ? 'text-[#FAF8F4]/80' : 'text-[#645B50]'
                          }`}
                        >
                          {house.chandraHouseNumber === 1
                            ? 'चन्द्र राशि (भा.१)'
                            : `चन्द्र से भा.${house.chandraHouseNumber}`}
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            isCurrent ? 'text-[#FAF8F4]' : 'text-[#1B6B46]'
                          }`}
                        >
                          {house.savBindus} बिंदु
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold truncate">
                        {house.rashiNameHi} · {house.domainTitleHi.split('·')[0].trim()}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Quiet Energy-Balance Habit Check-in for Lowest-Bindu House */}
              <div className="pt-2.5 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#645B50]">
                <p className="leading-relaxed">
                  <strong className="text-[#1C1814] font-medium">
                    दैनिक संतुलन (भाव {rec.lowestHouse.houseNumber} ·{' '}
                    {rec.lowestHouse.savBindus} बिंदु):
                  </strong>{' '}
                  {rec.advice.dailyHabitHi}
                </p>
                <button
                  type="button"
                  onClick={handleTogglePracticed}
                  aria-pressed={practicedToday}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0 ${
                    practicedToday
                      ? 'bg-[#EDF6F0] border-[#1B6B46]/50 text-[#1B6B46]'
                      : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                  }`}
                >
                  {practicedToday ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {practicedToday ? 'अभ्यास पूर्ण' : 'आज का संकल्प'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Interactive 12-House Chandra Lagna SAV Map */}
        <div className="pt-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="font-medium text-[#1C1814]">
              {moonAnalysis.moonRashiNameHi} चन्द्र लग्न से १२ भावों का सर्वाष्टकवर्ग बल (किसी भी भाव पर क्लिक करें)
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#645B50]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#1B6B46]" aria-hidden="true" />
                <span>सबल (30+)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#B57B1B]" aria-hidden="true" />
                <span>संतुलित (25–29)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#B83B1D]" aria-hidden="true" />
                <span>सचेत (≤24)</span>
              </span>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="चन्द्र लग्न से १२ भाव चुनें"
            className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5"
          >
            {moonAnalysis.chandraHouses.map((h) => {
              const isSelected =
                h.chandraHouseNumber === activeChandraHouse.chandraHouseNumber;
              const scoreColor =
                h.tier === 'strong'
                  ? 'text-[#1B6B46]'
                  : h.tier === 'balanced'
                  ? 'text-[#8A5A12]'
                  : 'text-[#B83B1D]';

              return (
                <button
                  key={h.chandraHouseNumber}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedChandraHouseNum(h.chandraHouseNumber)}
                  className={`px-2 py-2 rounded-md border text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                  }`}
                >
                  <span
                    className={`block text-[10px] font-medium truncate ${
                      isSelected ? 'text-[#FAF8F4]/80' : 'text-[#645B50]'
                    }`}
                  >
                    {h.chandraHouseNumber === 1 ? 'चन्द्र १' : `भा.${h.chandraHouseNumber}`}
                  </span>
                  <span
                    className={`block font-mono text-sm font-bold tabular-nums mt-0.5 ${
                      isSelected ? 'text-[#FAF8F4]' : scoreColor
                    }`}
                  >
                    {h.savBindus}
                  </span>
                  <span
                    className={`block text-[10px] truncate ${
                      isSelected ? 'text-[#FAF8F4]/80' : 'text-[#645B50]'
                    }`}
                  >
                    {h.rashiNameHi}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // FULL VARIANT (used inside AshtakavargaChartSection with interactive house selection)
  return (
    <section
      id="ashtakavarga-chart-recommendation"
      aria-labelledby="av-rec-full-heading"
      className="mt-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5 scroll-mt-24"
    >
      {/* Editorial Header Row */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#B83B1D]">
            अष्टकवर्ग सुधार अनुशंसा · उच्चतम बनाम न्यूनतम बिंदु विश्लेषण
          </p>
          <h3
            id="av-rec-full-heading"
            className="font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            {rec.advice.titleHi}
          </h3>
          <p className="text-xs text-[#645B50] font-mono tabular-nums">
            {ownerPrefix}{kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि · उच्चतम–न्यूनतम अंतर: {rec.binduGap} बिंदु
          </p>
        </div>
      </div>

      {/* Highest vs Lowest Bindu Side-by-Side Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Highest Bindu Card */}
        <div
          className={`p-4 rounded-md space-y-3 bg-[#FFFFFF] border border-[#E4DDD1] ${
            onSelectHouse ? 'hover:border-[#1B6B46] transition-colors' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B46]">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>सर्वाधिक बिंदु वाला भाव (प्रमुख शक्ति)</span>
              </p>
              <p className="mt-1 font-display text-lg text-[#1C1814] leading-snug">
                भाव {rec.highestHouse.houseNumber} · {rec.highestHouse.titleHi}
              </p>
              <p className="mt-0.5 text-xs text-[#645B50]">
                {rec.highestHouse.rashiNameHi} राशि · {rec.highestHouse.domainHi}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#1B6B46] leading-none">
                {rec.highestHouse.savBindus}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-[#1B6B46]">
                मानक २८ से {formatSignedDelta(rec.highestDeltaFromIdeal)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="relative h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1B6B46] rounded-full"
                style={{ width: `${highestPct}%` }}
              />
              <span
                aria-hidden="true"
                title="२८ बिंदु मानक औसत"
                className="absolute inset-y-0 w-0.5 bg-[#1C1814]/50"
                style={{ left: `${benchmarkPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
              <span>
                स्थिति: <strong className="text-[#1C1814] font-medium">{rec.highestHouse.tierLabelHi}</strong>
              </span>
              {rec.strongestPlanetInHighestHi && (
                <span className="font-mono tabular-nums">
                  प्रमुख सहयोग: {rec.strongestPlanetInHighestHi}
                </span>
              )}
            </div>
          </div>

          {onSelectHouse && (
            <button
              type="button"
              onClick={() => onSelectHouse(rec.highestHouse.houseNumber)}
              className="pt-2 border-t border-[#E4DDD1] w-full text-left text-xs font-medium text-[#1B6B46] hover:underline cursor-pointer"
            >
              ग्रिड में भाव {rec.highestHouse.houseNumber} का विवरण चुनें →
            </button>
          )}
        </div>

        {/* Lowest Bindu Card (Target House for Improvement) */}
        <div
          className={`p-4 rounded-md space-y-3 bg-[#FFFFFF] border border-[#E4DDD1] ${
            onSelectHouse ? 'hover:border-[#B83B1D] transition-colors' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F2B2B]">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>न्यूनतम बिंदु वाला भाव (ऊर्जा संतुलन लक्ष्य)</span>
              </p>
              <p className="mt-1 font-display text-lg text-[#1C1814] leading-snug">
                भाव {rec.lowestHouse.houseNumber} · {rec.lowestHouse.titleHi}
              </p>
              <p className="mt-0.5 text-xs text-[#645B50]">
                {rec.lowestHouse.rashiNameHi} राशि · {rec.lowestHouse.domainHi}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#9F2B2B] leading-none">
                {rec.lowestHouse.savBindus}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-[#9F2B2B]">
                मानक २८ से {formatSignedDelta(rec.lowestDeltaFromIdeal)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="relative h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#9F2B2B] rounded-full"
                style={{ width: `${lowestPct}%` }}
              />
              <span
                aria-hidden="true"
                title="२८ बिंदु मानक औसत"
                className="absolute inset-y-0 w-0.5 bg-[#1C1814]/50"
                style={{ left: `${benchmarkPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
              <span>
                स्थिति: <strong className="text-[#1C1814] font-medium">{rec.lowestHouse.tierLabelHi}</strong>
              </span>
              {rec.weakestPlanetInHouseHi && (
                <span className="font-mono tabular-nums">
                  न्यूनतम सहयोग: {rec.weakestPlanetInHouseHi}
                </span>
              )}
            </div>
          </div>

          {onSelectHouse && (
            <button
              type="button"
              onClick={() => onSelectHouse(rec.lowestHouse.houseNumber)}
              className="pt-2 border-t border-[#E4DDD1] w-full text-left text-xs font-medium text-[#B83B1D] hover:underline cursor-pointer"
            >
              ग्रिड में भाव {rec.lowestHouse.houseNumber} का विवरण चुनें →
            </button>
          )}
        </div>
      </div>

      {/* Optional transparent tie note */}
      {(rec.tiedHighestHouses.length > 0 || rec.tiedLowestHouses.length > 0) && (
        <p className="text-xs text-[#645B50] leading-relaxed">
          {rec.tiedHighestHouses.length > 0 && (
            <span>
              समान उच्चतम बिंदु ({rec.highestHouse.savBindus}):{' '}
              <strong className="text-[#1C1814] font-medium">
                {rec.tiedHighestHouses
                  .map((h) => `भाव ${h.houseNumber} (${h.titleHi})`)
                  .join(', ')}
              </strong>
              {rec.tiedLowestHouses.length > 0 ? ' · ' : ''}
            </span>
          )}
          {rec.tiedLowestHouses.length > 0 && (
            <span>
              समान न्यूनतम बिंदु ({rec.lowestHouse.savBindus}):{' '}
              <strong className="text-[#1C1814] font-medium">
                {rec.tiedLowestHouses
                  .map((h) => `भाव ${h.houseNumber} (${h.titleHi})`)
                  .join(', ')}
              </strong>
            </span>
          )}
        </p>
      )}

      {/* Focal Anchor: Single Clear Actionable Hindi Advice */}
      <div className="p-4 sm:p-5 rounded-md space-y-3.5 bg-[#FFFFFF] border border-[#E4DDD1]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#B83B1D]">
            <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              कमज़ोर भाव {rec.lowestHouse.houseNumber} ({rec.lowestHouse.titleHi}) सुधारने का एक सरल व्यावहारिक उपाय
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePracticed}
              aria-pressed={practicedToday}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                practicedToday
                  ? 'bg-[#EDF6F0] border-[#1B6B46]/50 text-[#1B6B46]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              {practicedToday ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {practicedToday ? 'आज का अभ्यास पूर्ण' : 'आज का संकल्प चिह्नित करें'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyAdvice}
              aria-label="यह उपाय कॉपी करें"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? 'कॉपी हो गया' : 'उपाय कॉपी करें'}</span>
            </button>
          </div>
        </div>

        <p className="text-sm sm:text-[15px] text-[#1C1814] leading-relaxed max-w-prose">
          {rec.advice.actionableAdviceHi}
        </p>

        <div className="pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs text-[#645B50]">
          <span>
            <strong className="text-[#1B6B46] font-medium">दैनिक अभ्यास:</strong>{' '}
            {rec.advice.dailyHabitHi}
          </span>
          <span>
            <strong className="text-[#1C1814] font-medium">उपयुक्त समय:</strong>{' '}
            {rec.advice.idealTimeHi}
          </span>
          {totalPracticedDaysForHouse > 0 && (
            <span className="font-mono tabular-nums text-[#1B6B46] font-medium">
              कुल पूर्ण दिवस: {totalPracticedDaysForHouse}
            </span>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#E4DDD1] flex items-start gap-2 text-xs text-[#645B50] leading-relaxed">
          <Compass
            className="w-3.5 h-3.5 text-[#1B6B46] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>{rec.supportBridgeHi}</span>
        </div>
      </div>
    </section>
  );
};
