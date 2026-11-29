import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  Orbit,
  Sparkles,
  X,
} from 'lucide-react';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
} from '../lib/vedicKundali';
import {
  DashaPlanetKey,
  VimshottariResult,
} from '../lib/vimshottariDasha';
import { useUserProfile } from '../context/UserProfileContext';

// Classical Parashari Natural Friendship (Naisargika Maitri) table
const NATURAL_FRIENDS: Record<PlanetKey, PlanetKey[]> = {
  sun: ['moon', 'mars', 'jupiter'],
  moon: ['sun', 'mercury'],
  mars: ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus'],
  jupiter: ['sun', 'moon', 'mars'],
  venus: ['mercury', 'saturn'],
  saturn: ['mercury', 'venus'],
  rahu: ['venus', 'saturn', 'mercury'],
  ketu: ['mars', 'jupiter', 'venus'],
};

const NATURAL_ENEMIES: Record<PlanetKey, PlanetKey[]> = {
  sun: ['venus', 'saturn', 'rahu'],
  moon: ['rahu', 'ketu'],
  mars: ['mercury', 'rahu'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus'],
  venus: ['sun', 'moon'],
  saturn: ['sun', 'moon', 'mars'],
  rahu: ['sun', 'moon', 'mars'],
  ketu: ['sun', 'moon'],
};

// Map Hindi Rashi Lord names (from avakahada.janmaRashiLordHi) back to PlanetKey
const LORD_NAME_TO_KEY: Record<string, PlanetKey> = {
  सूर्य: 'sun',
  चन्द्र: 'moon',
  मंगल: 'mars',
  बुध: 'mercury',
  बृहस्पति: 'jupiter',
  गुरु: 'jupiter',
  शुक्र: 'venus',
  शनि: 'saturn',
  राहु: 'rahu',
  केतु: 'ketu',
};

// 9-fold Tara Chakra names & quality relative to user's Janma Nakshatra
const TARA_CHAKRA_INFO: {
  nameHi: string;
  quality: 'uttam' | 'madhyam' | 'sanyam';
  summaryHi: string;
}[] = [
  {
    nameHi: 'जन्म तारा',
    quality: 'madhyam',
    summaryHi: 'आत्म-जागरूकता व व्यक्तित्व विकास सक्रिय रहता है; स्वास्थ्य और निर्णयों में सहज संतुलन रखें।',
  },
  {
    nameHi: 'सम्पत् तारा',
    quality: 'uttam',
    summaryHi: 'आर्थिक वृद्धि, संसाधनों के विस्तार और नए अवसरों के लिए अत्यंत शुभ तारा-योग है।',
  },
  {
    nameHi: 'विपत् तारा',
    quality: 'sanyam',
    summaryHi: 'अनावश्यक जोखिम से बचें; धैर्य, योजना और शांत मन से लिए गए निर्णय स्थिर सफलता देंगे।',
  },
  {
    nameHi: 'क्षेम तारा',
    quality: 'uttam',
    summaryHi: 'मानसिक शांति, सुरक्षा, पारिवारिक सुख और स्थिर उन्नति प्रदान करने वाला शुभ तारा है।',
  },
  {
    nameHi: 'प्रत्यरि तारा',
    quality: 'sanyam',
    summaryHi: 'वाद-विवाद व जल्दबाज़ी से दूर रहें; अनुशासन और स्पष्ट संवाद से हर बाधा सरल होगी।',
  },
  {
    nameHi: 'साधक तारा',
    quality: 'uttam',
    summaryHi: 'कठिन लक्ष्यों की सिद्धि, साधना-बल और करियर में श्रेष्ठ उपलब्धि देने वाला तारा है।',
  },
  {
    nameHi: 'वध / नैधन तारा',
    quality: 'sanyam',
    summaryHi: 'बड़े परिवर्तन सोच-समझकर करें; नियमित ध्यान और सात्विक दिनचर्या रक्षात्मक कवच बनेगी।',
  },
  {
    nameHi: 'मित्र तारा',
    quality: 'uttam',
    summaryHi: 'मित्रों, सहयोगियों और परिवार से सहज सहायता व सौहार्दपूर्ण प्रगति प्राप्त होती है।',
  },
  {
    nameHi: 'अति-मित्र तारा',
    quality: 'uttam',
    summaryHi: 'उच्च सौभाग्य, रचनात्मक विस्तार और दीर्घकालिक मान-सम्मान देने वाला अत्यंत अनुकूल तारा है।',
  },
];

// House-from-Moon brief Hindi themes for Mahadasha lord placement
const CHANDRA_HOUSE_THEMES_HI: Record<number, string> = {
  1: 'सीधे आपकी जन्म राशि में स्थित होकर मन, आत्मविश्वास और व्यक्तिगत पहल को प्रबल कर रहे हैं।',
  2: 'चन्द्र राशि से द्वितीय भाव में स्थित होकर वाणी, कुटुम्ब और आर्थिक संचय के विषय सक्रिय कर रहे हैं।',
  3: 'चन्द्र राशि से तृतीय भाव में स्थित होकर साहस, कौशल, संवाद और स्वयं के पराक्रम से लाभ दिलाते हैं।',
  4: 'चन्द्र राशि से चतुर्थ भाव में स्थित होकर गृह-सुख, माता के आशीर्वाद और आंतरिक स्थिरता पर ध्यान केंद्रित करते हैं।',
  5: 'चन्द्र राशि से पंचम भाव में स्थित होकर बुद्धि, शिक्षा, रचनात्मकता और संतान/नवाचार को ऊर्जा देते हैं।',
  6: 'चन्द्र राशि से षष्ठ भाव में स्थित होकर कार्य-अनुशासन, स्वास्थ्य सजगता और प्रतिस्पर्धा में विजय दिलाते हैं।',
  7: 'चन्द्र राशि से सप्तम भाव में स्थित होकर साझेदारी, संबंधों और जनसंपर्क से नए मार्ग खोलते हैं।',
  8: 'चन्द्र राशि से अष्टम भाव में स्थित होकर गहन शोध, आत्म-चिंतन और धैर्यपूर्ण रूपांतरण की सीख देते हैं।',
  9: 'चन्द्र राशि से नवम भाव में स्थित होकर भाग्य, उच्च ज्ञान, धर्म-रुचि और दूरदर्शी उन्नति को बल देते हैं।',
  10: 'चन्द्र राशि से दशम भाव में स्थित होकर कर्मक्षेत्र, नेतृत्व और सामाजिक प्रतिष्ठा को शीर्ष पर रखते हैं।',
  11: 'चन्द्र राशि से एकादश भाव में स्थित होकर आय के अवसर, लाभ और इच्छा-पूर्ति के प्रबल योग बनाते हैं।',
  12: 'चन्द्र राशि से द्वादश भाव में स्थित होकर आध्यात्मिक शांति, विदेश/दूरस्थ संपर्क और संयमित व्यय का बोध कराते हैं।',
};

export interface DashaAlignmentAnalysis {
  mahaKey: DashaPlanetKey;
  mahaNameHi: string;
  mahaSymbol: string;
  natalPlanet: KundaliPlanetPosition;
  houseFromMoon: number;
  rashiRelationLabelHi: string;
  rashiRelationTone: 'uttam' | 'madhyam' | 'sanyam';
  taraNameHi: string;
  taraQuality: 'uttam' | 'madhyam' | 'sanyam';
  isJanmaRashiLord: boolean;
  isJanmaNakshatraLord: boolean;
  headlineHi: string;
  rashiImpactHi: string;
  nakshatraImpactHi: string;
  spiritualImpactHi: string;
  elementBridgeHi: string;
  spiritualDeityHi: string;
  spiritualMantraHi: string;
  cohesiveActionTipHi: string;
}

export function computeDashaPlanetaryAlignment(
  kundali: KundaliData,
  dasha: VimshottariResult
): DashaAlignmentAnalysis {
  const mahaPlanetMeta = dasha.activeMahadasha.planet;
  const mahaKey: PlanetKey = mahaPlanetMeta.key;

  const natalPlanet =
    kundali.planets.find((p) => p.key === mahaKey) ?? kundali.planets[0];
  const moonPlanet =
    kundali.planets.find((p) => p.key === 'moon') ?? kundali.planets[1];

  const houseFromMoon =
    ((natalPlanet.rashiIndex - moonPlanet.rashiIndex + 12) % 12) + 1;

  const janmaRashiLordKey: PlanetKey =
    LORD_NAME_TO_KEY[kundali.avakahada.janmaRashiLordHi] ?? 'moon';
  const janmaNakshatraLordKey: PlanetKey | undefined =
    LORD_NAME_TO_KEY[dasha.birthMoon.nakshatraLordHi];

  const isJanmaRashiLord = mahaKey === janmaRashiLordKey;
  const isJanmaNakshatraLord = janmaNakshatraLordKey === mahaKey;

  let rashiRelationLabelHi = 'सम-मैत्री संबंध';
  let rashiRelationTone: 'uttam' | 'madhyam' | 'sanyam' = 'madhyam';

  if (isJanmaRashiLord) {
    rashiRelationLabelHi = 'स्व-राशि स्वामी (अति अनुकूल)';
    rashiRelationTone = 'uttam';
  } else if (NATURAL_FRIENDS[mahaKey]?.includes(janmaRashiLordKey)) {
    rashiRelationLabelHi = 'नैसर्गिक मित्र संबंध (शुभ)';
    rashiRelationTone = 'uttam';
  } else if (NATURAL_ENEMIES[mahaKey]?.includes(janmaRashiLordKey)) {
    rashiRelationLabelHi = 'सचेत समन्वय संबंध (धैर्य अपेक्षित)';
    rashiRelationTone = 'sanyam';
  }

  // Tara-Chakra index between natal Moon Nakshatra and Mahadasha planet's natal Nakshatra
  const taraOffset =
    ((natalPlanet.nakshatraIndex - moonPlanet.nakshatraIndex + 27) % 27) % 9;
  const taraInfo = TARA_CHAKRA_INFO[taraOffset] ?? TARA_CHAKRA_INFO[0];

  const chandraTheme =
    CHANDRA_HOUSE_THEMES_HI[houseFromMoon] ?? CHANDRA_HOUSE_THEMES_HI[1];

  const headlineHi = isJanmaRashiLord
    ? `${mahaPlanetMeta.nameHi} आपकी ${kundali.avakahada.janmaRashiHi} राशि के स्वयं स्वामी हैं — आत्मबल व स्पष्ट दिशा का काल`
    : rashiRelationTone === 'uttam'
    ? `${mahaPlanetMeta.nameHi} महादशा का आपकी ${kundali.avakahada.janmaRashiHi} राशि व ${kundali.avakahada.janmaNakshatraHi} नक्षत्र के साथ शुभ समन्वय`
    : rashiRelationTone === 'sanyam'
    ? `${mahaPlanetMeta.nameHi} महादशा में ${kundali.avakahada.janmaRashiHi} राशि हेतु धैर्य, अनुशासन व संतुलित कदम फलदायी`
    : `${mahaPlanetMeta.nameHi} महादशा आपकी ${kundali.avakahada.janmaRashiHi} राशि के लिए संतुलित एवं कर्म-प्रधान प्रगति लाती है`;

  const rashiImpactHi = `आपकी जन्म कुंडली में ${mahaPlanetMeta.nameHi} भाव ${natalPlanet.house} (${natalPlanet.rashiNameHi}, ${natalPlanet.dignityLabelHi.split(' ')[0]}) में विराजमान हैं। आपकी जन्म राशि ${kundali.avakahada.janmaRashiHi} (स्वामी: ${kundali.avakahada.janmaRashiLordHi}) के साथ इनका ${rashiRelationLabelHi} है और ये ${chandraTheme}`;

  const nakshatraRoleNote = isJanmaNakshatraLord
    ? `विशेष संयोग यह है कि ${mahaPlanetMeta.nameHi} स्वयं आपके जन्म नक्षत्र ${kundali.avakahada.janmaNakshatraHi} के अधिपति हैं, जिससे आपकी स्वाभाविक प्रतिभा और अंतर्ज्ञान तीव्र होते हैं।`
    : `कुंडली में ${mahaPlanetMeta.nameHi} ${natalPlanet.nakshatraNameHi} नक्षत्र में स्थित हैं, जो आपके जन्म नक्षत्र ${kundali.avakahada.janmaNakshatraHi} (पाद ${kundali.avakahada.janmaPada}, ${kundali.avakahada.ganaHi}) से “${taraInfo.nameHi}” बनाता है।`;

  const nakshatraImpactHi = `${nakshatraRoleNote} ${taraInfo.summaryHi}`;

  // Spiritual synthesis cross-referencing Mahadasha lord deity/element with natal Rashi & Nakshatra Gana
  const ganaSpiritualNuanceHi =
    kundali.avakahada.ganaHi.includes('देव')
      ? 'आपके देव गण की सात्त्विक संवेदनशीलता इस महादशा में शांत ध्यान, करुणा और आंतरिक स्पष्टता को शीघ्र जाग्रत करती है।'
      : kundali.avakahada.ganaHi.includes('राक्षस')
      ? 'आपके राक्षस गण की प्रबल इच्छाशक्ति और निर्भीकता को यह महादशा आत्म-अनुशासन, संकल्प-बल और गहरे आध्यात्मिक रूपांतरण की ओर मोड़ती है।'
      : 'आपके मनुष्य गण का व्यावहारिक संतुलन इस महादशा में कर्मयोग, सेवा-भाव और पारिवारिक उत्तरदायित्व को साधना का रूप देता है।';

  const elementBridgeHi = `${mahaPlanetMeta.nameHi} (${mahaPlanetMeta.elementHi}) ↔ ${kundali.avakahada.janmaRashiHi} (${kundali.avakahada.tattvaHi})`;

  const spiritualImpactHi = `आध्यात्मिक दृष्टि से ${mahaPlanetMeta.nameHi} महादशा (${mahaPlanetMeta.mahadashaThemeHi}) आपकी जन्म राशि ${kundali.avakahada.janmaRashiHi} और जन्म नक्षत्र ${kundali.avakahada.janmaNakshatraHi} के भीतर स्थित ${mahaPlanetMeta.deityHi} की कृपा-चेतना को सक्रिय करती है। ${ganaSpiritualNuanceHi} चन्द्र से भाव ${houseFromMoon} और “${taraInfo.nameHi}” का संयोग आपको अहंकार से ऊपर उठकर सहज स्थिरता व आत्म-बोध प्राप्त करने का अवसर देता है।`;

  const cohesiveActionTipHi =
    rashiRelationTone === 'sanyam' || taraInfo.quality === 'sanyam'
      ? `${kundali.avakahada.tattvaHi} तत्व व ${kundali.avakahada.janmaRashiHi} राशि की स्वाभाविक गति को शांत रखते हुए भाव ${natalPlanet.house} से जुड़े कार्यों में धैर्य रखें; ${mahaPlanetMeta.sadhanaUpayaHi}`
      : `इस महादशा में भाव ${natalPlanet.house} और चन्द्र से भाव ${houseFromMoon} से जुड़े अवसरों को प्राथमिकता दें — ${mahaPlanetMeta.nameHi} व ${kundali.avakahada.janmaNakshatraHi} नक्षत्र का संयोग आपके प्रयासों को सहज गति देगा।`;

  return {
    mahaKey,
    mahaNameHi: mahaPlanetMeta.nameHi,
    mahaSymbol: mahaPlanetMeta.symbol,
    natalPlanet,
    houseFromMoon,
    rashiRelationLabelHi,
    rashiRelationTone,
    taraNameHi: taraInfo.nameHi,
    taraQuality: taraInfo.quality,
    isJanmaRashiLord,
    isJanmaNakshatraLord,
    headlineHi,
    rashiImpactHi,
    nakshatraImpactHi,
    spiritualImpactHi,
    elementBridgeHi,
    spiritualDeityHi: mahaPlanetMeta.deityHi,
    spiritualMantraHi: mahaPlanetMeta.mantraHi,
    cohesiveActionTipHi,
  };
}

function getToneClass(tone: 'uttam' | 'madhyam' | 'sanyam'): string {
  if (tone === 'uttam') return 'text-[#1B6B46]';
  if (tone === 'madhyam') return 'text-[#8A5A12]';
  return 'text-[#B83B1D]';
}

interface DashaAlignmentTooltipButtonProps {
  onOpenDashaView?: () => void;
}

/**
 * Interactive archival popover/tooltip that explains how the active Mahadasha ruler
 * specifically aligns with the user's natal Rashi & Nakshatra.
 */
export const DashaAlignmentTooltipButton: React.FC<
  DashaAlignmentTooltipButtonProps
> = ({ onOpenDashaView }) => {
  const { kundali, dasha } = useUserProfile();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const alignment = useMemo(
    () => computeDashaPlanetaryAlignment(kundali, dasha),
    [kundali, dasha]
  );

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="महादशा और जन्म राशि-नक्षत्र समन्वय देखें"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B83B1D] hover:underline underline-offset-2 cursor-pointer whitespace-nowrap"
      >
        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>राशि-नक्षत्र प्रभाव</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="दशा-ग्रह एवं जन्म राशि-नक्षत्र समन्वय विवरण"
          className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-30 w-[300px] sm:w-[360px] p-4 bg-[#FFFFFF] border border-[#C8BCA8] rounded-lg shadow-lg text-left"
        >
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E4DDD1]">
            <div>
              <p className="text-[11px] font-semibold text-[#B83B1D]">
                दशा–कुंडली समन्वय
              </p>
              <p className="font-display text-base text-[#1C1814] leading-snug">
                {alignment.mahaSymbol} {alignment.mahaNameHi} महादशा ↔{' '}
                {kundali.avakahada.janmaRashiHi} राशि
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="विवरण बंद करें"
              className="p-1 text-[#645B50] hover:text-[#1C1814] rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-[#463F37]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#645B50]">
              <span>
                कुंडली भाव:{' '}
                <strong className="font-mono tabular-nums text-[#1C1814]">
                  भाव {alignment.natalPlanet.house}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                चन्द्र से:{' '}
                <strong className="font-mono tabular-nums text-[#1C1814]">
                  भाव {alignment.houseFromMoon}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${getToneClass(alignment.taraQuality)}`}>
                {alignment.taraNameHi}
              </span>
            </div>

            <p>{alignment.rashiImpactHi}</p>
            <p>{alignment.nakshatraImpactHi}</p>

            {onOpenDashaView && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenDashaView();
                }}
                className="pt-2 border-t border-[#E4DDD1] w-full inline-flex items-center justify-between text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer"
              >
                <span>संपूर्ण विंशोत्तरी दशा व गोचर खोलें</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface DashaPlanetaryAlignmentCardProps {
  mode?: 'dashboard' | 'dasha-context';
  onOpenDashaView?: () => void;
  onOpenKundaliCharts?: () => void;
}

/**
 * Full cohesive editorial card linking the active Vimshottari Mahadasha ruler
 * directly to the user's natal Rashi, Nakshatra, Lagna house, and spiritual impact.
 */
export const DashaPlanetaryAlignmentCard: React.FC<
  DashaPlanetaryAlignmentCardProps
> = ({ mode = 'dashboard', onOpenDashaView, onOpenKundaliCharts }) => {
  const { kundali, dasha } = useUserProfile();

  const alignment = useMemo(
    () => computeDashaPlanetaryAlignment(kundali, dasha),
    [kundali, dasha]
  );

  const isDashaContext = mode === 'dasha-context';

  return (
    <article
      id={isDashaContext ? 'dasha-alignment-context' : 'dasha-planetary-alignment'}
      aria-labelledby={
        isDashaContext ? 'dasha-alignment-context-heading' : 'dasha-alignment-heading'
      }
      className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg flex flex-col justify-between gap-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            {isDashaContext
              ? 'दशा–कुंडली आध्यात्मिक समन्वय संदर्भ · महादशा स्वामी ↔ जन्म राशि एवं नक्षत्र'
              : 'दशा–ग्रह एवं जन्म कुंडली समन्वय · विंशोत्तरी दशा ↔ जन्म राशि व नक्षत्र'}
          </p>
          <h3
            id={
              isDashaContext
                ? 'dasha-alignment-context-heading'
                : 'dasha-alignment-heading'
            }
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            {alignment.headlineHi}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isDashaContext && (
            <span className="text-xs text-[#645B50] font-medium">
              तत्व संगम: <strong className="text-[#1C1814]">{alignment.elementBridgeHi}</strong>
            </span>
          )}
          {onOpenDashaView && (
            <button
              type="button"
              onClick={onOpenDashaView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Orbit className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>पूर्ण दशा चक्र</span>
            </button>
          )}
          {onOpenKundaliCharts && (
            <button
              type="button"
              onClick={onOpenKundaliCharts}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>लग्न चक्र में देखें</span>
            </button>
          )}
        </div>
      </div>

      {/* Quiet Archival Link Strip: Mahadasha Ruler ↔ Natal Position ↔ Rashi & Tara */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-xs">
        <div>
          <span className="text-[#645B50]">महादशा स्वामी (कुंडली)</span>
          <p className="mt-0.5 font-semibold text-[#1C1814]">
            {alignment.mahaSymbol} {alignment.mahaNameHi} · भाव{' '}
            <span className="font-mono tabular-nums">
              {alignment.natalPlanet.house}
            </span>
          </p>
          <p className="text-[11px] text-[#645B50]">
            {alignment.natalPlanet.rashiNameHi} ({alignment.natalPlanet.dignityLabelHi.split(' ')[0]})
          </p>
        </div>

        <div>
          <span className="text-[#645B50]">जन्म राशि से स्थिति</span>
          <p className="mt-0.5 font-semibold text-[#1C1814]">
            {kundali.avakahada.janmaRashiHi} से भाव{' '}
            <span className="font-mono tabular-nums">
              {alignment.houseFromMoon}
            </span>
          </p>
          <p className={`text-[11px] font-medium ${getToneClass(alignment.rashiRelationTone)}`}>
            {alignment.rashiRelationLabelHi}
          </p>
        </div>

        <div>
          <span className="text-[#645B50]">जन्म नक्षत्र तारा-योग</span>
          <p className={`mt-0.5 font-semibold ${getToneClass(alignment.taraQuality)}`}>
            {alignment.taraNameHi}
          </p>
          <p className="text-[11px] text-[#645B50]">
            {kundali.avakahada.janmaNakshatraHi} (पाद {kundali.avakahada.janmaPada})
          </p>
        </div>

        <div>
          <span className="text-[#645B50]">वर्तमान दशा प्रगति</span>
          <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#B83B1D]">
            {dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% पूर्ण
          </p>
          <p className="text-[11px] text-[#645B50]">
            अन्तर्दशा: {dasha.activeAntardasha.planet.nameHi}
          </p>
        </div>
      </div>

      {/* 2-Column Plain-Hindi Impact on Natal Rashi & Natal Nakshatra */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <Sparkles className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>
              आपकी {kundali.avakahada.janmaRashiHi} राशि पर {alignment.mahaNameHi} का प्रभाव
            </span>
          </div>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#463F37]">
            {alignment.rashiImpactHi}
          </p>
        </div>

        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
            <span>
              {kundali.avakahada.janmaNakshatraHi} नक्षत्र एवं ताराबल समन्वय
            </span>
          </div>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#463F37]">
            {alignment.nakshatraImpactHi}
          </p>
        </div>
      </div>

      {/* Spiritual Impact Cross-Reference Panel (Featured prominently in Dasha Alignment Context) */}
      {isDashaContext && (
        <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-semibold text-[#1B6B46]">
              आध्यात्मिक प्रभाव एवं अंतर्मन की दिशा ({alignment.mahaNameHi} ↔ {kundali.avakahada.janmaRashiHi} / {kundali.avakahada.janmaNakshatraHi})
            </h4>
            <span className="text-xs text-[#645B50]">
              अधिष्ठाता देव:{' '}
              <strong className="text-[#1C1814] font-medium">
                {alignment.spiritualDeityHi}
              </strong>
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#1C1814]">
            {alignment.spiritualImpactHi}
          </p>

          <div className="pt-3 border-t border-[#E4DDD1] flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <span className="text-[#645B50]">
              महादशा समन्वय जप मंत्र ({alignment.mahaNameHi}):
            </span>
            <span className="font-display text-base text-[#1C1814]">
              {alignment.spiritualMantraHi}
            </span>
          </div>
        </div>
      )}

      {/* Cohesive Practical Guidance Footer */}
      <div className="p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md flex items-start gap-3 text-xs sm:text-sm leading-relaxed">
        <Orbit
          className="w-4 h-4 text-[#B83B1D] mt-0.5 shrink-0"
          aria-hidden="true"
        />
        <div>
          <span className="font-semibold text-[#1C1814]">
            दशा–कुंडली समन्वय सुझाव:{' '}
          </span>
          <span className="text-[#463F37]">{alignment.cohesiveActionTipHi}</span>
        </div>
      </div>
    </article>
  );
};
