import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Flame,
  HeartHandshake,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DoshSeverity,
  KundaliData,
  KundaliDoshItem,
  calculateKundaliDoshas,
} from '../lib/vedicKundali';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface DoshRemediesSectionProps {
  kundali: KundaliData;
}

interface ActionableUpayaStep {
  id: string;
  category: 'mantra' | 'daan' | 'acharan';
  categoryLabelHi: string;
  titleHi: string;
  detailHi: string;
}

interface DoshRemedyGuide {
  doshId: string;
  titleHi: string;
  deityHi: string;
  auspiciousDayHi: string;
  mantraHi: string;
  mantraCountHi: string;
  spiritNoteHi: string;
  steps: ActionableUpayaStep[];
}

const STORAGE_REMEDIES_KEY = 'surya_panchang_dosh_remedies_v1';

type RemedyViewScope = 'detected' | 'all';
type StepCategoryFilter = 'all' | 'mantra' | 'daan' | 'acharan';

const DOSH_REMEDY_LIBRARY: Record<string, DoshRemedyGuide> = {
  mangal: {
    doshId: 'mangal',
    titleHi: 'मंगल दोष शांति उपाय',
    deityHi: 'श्री हनुमान जी एवं भगवान कार्तिकेय',
    auspiciousDayHi: 'मंगलवार (प्रातः या संध्या)',
    mantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः।',
    mantraCountHi: 'प्रातः 21 या 108 बार शांत मन से जप',
    spiritNoteHi:
      'मंगल की ऊर्जा क्रोध नहीं, बल्कि साहस और रक्षा की शक्ति है। इसे सेवा, व्यायाम और सौम्य संवाद में ढालने से यह अत्यंत शुभ फल देती है।',
    steps: [
      {
        id: 'mangal-mantra',
        category: 'mantra',
        categoryLabelHi: 'मंत्र व पूजा',
        titleHi: 'मंगलवार को हनुमान चालीसा पाठ व मंगल मंत्र जप',
        detailHi:
          'प्रति मंगलवार स्नान के पश्चात श्री हनुमान चालीसा का एक बार शांत पाठ करें और चमेली या तिल के तेल का दीप जलाएँ।',
      },
      {
        id: 'mangal-daan',
        category: 'daan',
        categoryLabelHi: 'दान व सेवा',
        titleHi: 'लाल मसूर, गुड़ या मीठे अन्न का सात्त्विक दान',
        detailHi:
          'मंगलवार को किसी जरूरतमंद व्यक्ति या श्रमजीवी को मसूर दाल, गुड़ या ताज़े फल विनम्र भाव से भेंट करें।',
      },
      {
        id: 'mangal-acharan',
        category: 'acharan',
        categoryLabelHi: 'दैनिक आचरण',
        titleHi: 'संवाद में धैर्य एवं नियमित शारीरिक व्यायाम',
        detailHi:
          'आवेश में आकर निर्णय लेने से बचें, प्रतिदिन 15–20 मिनट योग या तेज़ चलना अपनाएँ और पारिवारिक संवाद में कोमलता रखें।',
      },
    ],
  },
  'kaal-sarp': {
    doshId: 'kaal-sarp',
    titleHi: 'कालसर्प योग शांति उपाय',
    deityHi: 'भगवान शिव (महामृत्युंजय एवं नागेश्वर)',
    auspiciousDayHi: 'सोमवार एवं नाग पंचमी / प्रदोष',
    mantraHi: 'ॐ नमः शिवाय। (अथवा महामृत्युंजय मंत्र)',
    mantraCountHi: 'प्रतिदिन 108 बार शांत मन से जप',
    spiritNoteHi:
      'कालसर्प योग भय का कारण नहीं है; यह एकाग्र संकल्प और शिव-भक्ति के माध्यम से साधारण से असाधारण ऊँचाई तक पहुँचाने की क्षमता रखता है।',
    steps: [
      {
        id: 'kaalsarp-mantra',
        category: 'mantra',
        categoryLabelHi: 'मंत्र व पूजा',
        titleHi: 'सोमवार को शिवलिंग पर शुद्ध जल अर्पण व पंचाक्षर जप',
        detailHi:
          'सोमवार के दिन भगवान शिव को स्वच्छ जल एवं बेलपत्र अर्पित करें और “ॐ नमः शिवाय” का शांत जप करें।',
      },
      {
        id: 'kaalsarp-daan',
        category: 'daan',
        categoryLabelHi: 'दान व सेवा',
        titleHi: 'अन्नदान एवं पक्षियों-जीवों को भोजन सेवा',
        detailHi:
          'अमावस्या या शनिवार को जरूरतमंदों को अनाज दान करें तथा प्रतिदिन पक्षियों के लिए दाना-पानी रखें।',
      },
      {
        id: 'kaalsarp-acharan',
        category: 'acharan',
        categoryLabelHi: 'दैनिक आचरण',
        titleHi: 'नियमित ध्यान एवं चरणबद्ध लक्ष्य निर्धारण',
        detailHi:
          'मन के भटकाव को शांत करने के लिए प्रतिदिन 10 मिनट मौन ध्यान करें और बड़े आर्थिक या करियर निर्णय राहुकाल में टालें।',
      },
    ],
  },
  pitra: {
    doshId: 'pitra',
    titleHi: 'पितृ दोष शांति एवं कृतज्ञता उपाय',
    deityHi: 'भगवान सूर्य नारायण एवं पूर्वज (पितृ देव)',
    auspiciousDayHi: 'अमावस्या एवं रविवार प्रातः',
    mantraHi: 'ॐ श्री पितृदेवाय नमः। / ॐ घृणि सूर्याय नमः।',
    mantraCountHi: 'प्रातः सूर्योदय पर 11 या 21 बार स्मरण',
    spiritNoteHi:
      'पितृ दोष का मूल संदेश पूर्वजों, माता-पिता और पारिवारिक मूल्यों के प्रति कृतज्ञता, सेवा और सम्मान का भाव जागृत करना है।',
    steps: [
      {
        id: 'pitra-mantra',
        category: 'mantra',
        categoryLabelHi: 'मंत्र व पूजा',
        titleHi: 'तांबे के पात्र से प्रातः सूर्य अर्घ्य एवं पीपल जल अर्पण',
        detailHi:
          'प्रतिदिन सूर्योदय के समय सूर्य देव को जल अर्पित करें और अमावस्या/शनिवार को पीपल के वृक्ष की जड़ में जल चढ़ाएँ।',
      },
      {
        id: 'pitra-daan',
        category: 'daan',
        categoryLabelHi: 'दान व सेवा',
        titleHi: 'अमावस्या पर अन्न, जल या वस्त्र का सेवा-दान',
        detailHi:
          'प्रत्येक अमावस्या पर पूर्वजों के नाम से किसी वृद्ध, निर्धन या गौशाला में सात्त्विक भोजन व जल सेवा करें।',
      },
      {
        id: 'pitra-acharan',
        category: 'acharan',
        categoryLabelHi: 'दैनिक आचरण',
        titleHi: 'माता-पिता व वरिष्ठजनों का नित्य आशीर्वाद',
        detailHi:
          'घर के बुजुर्गों के साथ सौम्य व्यवहार रखें, उनकी सेवा करें और संध्या समय दक्षिण दिशा की ओर शांत भाव से एक दीप प्रज्वलित करें।',
      },
    ],
  },
  grahan: {
    doshId: 'grahan',
    titleHi: 'ग्रहण योग (सूर्य / चन्द्र) शांति उपाय',
    deityHi: 'भगवान सूर्य नारायण एवं भगवान शिव',
    auspiciousDayHi: 'रविवार (सूर्य) एवं सोमवार (चन्द्र)',
    mantraHi: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्।',
    mantraCountHi: 'प्रातः 11 या 21 बार गायत्री मंत्र जप',
    spiritNoteHi:
      'ग्रहण योग मन और आत्मविश्वास को धुंधला होने से बचाने तथा स्पष्ट विवेक व भावनात्मक स्थिरता विकसित करने की प्रेरणा देता है।',
    steps: [
      {
        id: 'grahan-mantra',
        category: 'mantra',
        categoryLabelHi: 'मंत्र व पूजा',
        titleHi: 'गायत्री मंत्र या शिव पंचाक्षर का शांत पाठ',
        detailHi:
          'चन्द्र ग्रहण योग में सोमवार को शिव अभिषेक तथा सूर्य ग्रहण योग में रविवार को आदित्य हृदय स्तोत्र या गायत्री जप अत्यंत प्रभावी है।',
      },
      {
        id: 'grahan-daan',
        category: 'daan',
        categoryLabelHi: 'दान व सेवा',
        titleHi: 'श्वेत अन्न (चावल/दूध) या गेहूँ का विनम्र दान',
        detailHi:
          'पूर्णिमा या सोमवार को चावल/दूध तथा रविवार को गेहूँ या गुड़ का दान मानसिक स्पष्टता और आत्मबल बढ़ाता है।',
      },
      {
        id: 'grahan-acharan',
        category: 'acharan',
        categoryLabelHi: 'दैनिक आचरण',
        titleHi: 'प्रतिदिन 10 मिनट अनुलोम-विलोम प्राणायाम',
        detailHi:
          'अति-चिंतन या भ्रम से बचने हेतु प्रातः श्वास अभ्यास करें, पर्याप्त जल पिएँ और महत्वपूर्ण निर्णय शांत मन से लिखकर लें।',
      },
    ],
  },
  'guru-chandal': {
    doshId: 'guru-chandal',
    titleHi: 'गुरु चांडाल योग संतुलन उपाय',
    deityHi: 'भगवान श्री विष्णु एवं देवगुरु बृहस्पति',
    auspiciousDayHi: 'गुरुवार (बृहस्पतिवार)',
    mantraHi: 'ॐ बृं बृहस्पतये नमः। / ॐ नमो भगवते वासुदेवाय।',
    mantraCountHi: 'गुरुवार प्रातः 21 या 108 बार जप',
    spiritNoteHi:
      'यह योग नवीन और स्वतंत्र सोच देता है; गुरुजनों के सम्मान और नियमित स्वाध्याय से यह बौद्धिक प्रतिभा को सन्मार्ग पर स्थिर करता है।',
    steps: [
      {
        id: 'chandal-mantra',
        category: 'mantra',
        categoryLabelHi: 'मंत्र व पूजा',
        titleHi: 'गुरुवार को विष्णु स्मरण एवं केसर/हल्दी तिलक',
        detailHi:
          'प्रति गुरुवार भगवान विष्णु या गुरु दत्तात्रेय का ध्यान करें, विष्णु सहस्रनाम सुनें/पढ़ें और मस्तक पर हल्दी का सौम्य तिलक लगाएँ।',
      },
      {
        id: 'chandal-daan',
        category: 'daan',
        categoryLabelHi: 'दान व सेवा',
        titleHi: 'चने की दाल, पीले फल या विद्यार्थियों को पुस्तक दान',
        detailHi:
          'गुरुवार को किसी विद्यार्थी की शिक्षा में सहयोग करें अथवा पीले फल, बेसन या चना दाल का दान करें।',
      },
      {
        id: 'chandal-acharan',
        category: 'acharan',
        categoryLabelHi: 'दैनिक आचरण',
        titleHi: 'सत्संग, स्वाध्याय एवं अनुभवी सलाह का सम्मान',
        detailHi:
          'बड़े वित्तीय या शैक्षिक निर्णयों में अनुभवी मार्गदर्शक की सलाह लें और प्रतिदिन 10 मिनट भगवद्गीता या सत्साहित्य का पठन करें।',
      },
    ],
  },
  'sade-sati': {
    doshId: 'sade-sati',
    titleHi: 'शनि साढ़ेसाती / ढैया शांति उपाय',
    deityHi: 'श्री हनुमान जी एवं भगवान शिव',
    auspiciousDayHi: 'शनिवार (सायं गोधूलि बेला)',
    mantraHi: 'ॐ शं शनैश्चराय नमः।',
    mantraCountHi: 'शनिवार सायं 21 या 108 बार शांत जप',
    spiritNoteHi:
      'शनि देव न्याय, धैर्य और कर्म-शुद्धि के महान शिक्षक हैं। विनम्रता, सत्यनिष्ठा और सेवा भाव रखने वालों को शनिदेव स्थायी उन्नति प्रदान करते हैं।',
    steps: [
      {
        id: 'shani-mantra',
        category: 'mantra',
        categoryLabelHi: 'मंत्र व पूजा',
        titleHi: 'शनिवार सायं तिल या सरसों के तेल का दीप प्रज्वलन',
        detailHi:
          'शनिवार को सूर्यास्त के पश्चात पीपल के नीचे या घर के पूजा स्थान में तिल के तेल का दीप जलाकर हनुमान चालीसा या शनि मंत्र का पाठ करें।',
      },
      {
        id: 'shani-daan',
        category: 'daan',
        categoryLabelHi: 'दान व सेवा',
        titleHi: 'श्रमजीवी, वृद्ध व असहाय जनों की विनम्र सहायता',
        detailHi:
          'शनिवार को काले तिल, उड़द, कंबल या भोजन का दान करें तथा कर्मचारियों व मेहनतकश लोगों के प्रति सदा सम्मानजनक व्यवहार रखें।',
      },
      {
        id: 'shani-acharan',
        category: 'acharan',
        categoryLabelHi: 'दैनिक आचरण',
        titleHi: 'समय-अनुशासन, धैर्य और सत्यनिष्ठ कर्मयोग',
        detailHi:
          'शॉर्टकट या आलस्य से बचें, अपने वादों व समय का पालन करें और कठिन परिस्थितियों में शांत धैर्य बनाए रखें।',
      },
    ],
  },
};

const PREVENTIVE_SATTVIC_STEPS: ActionableUpayaStep[] = [
  {
    id: 'sattvic-surya',
    category: 'mantra',
    categoryLabelHi: 'मंत्र व पूजा',
    titleHi: 'प्रातः सूर्य अर्घ्य एवं 11 बार गायत्री मंत्र जप',
    detailHi:
      'सूर्योदय के समय तांबे के लोटे से जल अर्पित करने से लग्न और आत्मबल निरंतर तेजस्वी बने रहते हैं।',
  },
  {
    id: 'sattvic-daan',
    category: 'daan',
    categoryLabelHi: 'दान व सेवा',
    titleHi: 'सप्ताह में एक दिन अन्न, जल या विद्या सेवा',
    detailHi:
      'पक्षी-प्राणियों के लिए जल-दाना या किसी जरूरतमंद की सहायता कुंडली के शुभ योगों को और प्रबल करती है।',
  },
  {
    id: 'sattvic-acharan',
    category: 'acharan',
    categoryLabelHi: 'दैनिक आचरण',
    titleHi: 'संध्या दीप प्रज्वलन एवं 10 मिनट शांत ध्यान',
    detailHi:
      'सायंकाल घर में दीप जलाकर शांत श्वास-ध्यान करने से चन्द्र बल और पारिवारिक सौहार्द सदैव संतुलित रहता है।',
  },
];

function getSeverityTextClass(severity: DoshSeverity): string {
  if (severity === 'high') return 'text-[#9F2B2B]';
  if (severity === 'moderate') return 'text-[#B85D19]';
  if (severity === 'mild') return 'text-[#8A5A12]';
  return 'text-[#1B6B46]';
}

function loadCompletedSteps(profileKey: string): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_REMEDIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    const list = parsed?.[profileKey];
    return Array.isArray(list)
      ? list.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveCompletedSteps(profileKey: string, stepIds: string[]): void {
  try {
    const raw = localStorage.getItem(STORAGE_REMEDIES_KEY);
    const map: Record<string, string[]> = raw ? JSON.parse(raw) : {};
    map[profileKey] = stepIds;
    localStorage.setItem(STORAGE_REMEDIES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export const DoshRemediesSection: React.FC<DoshRemediesSectionProps> = ({
  kundali,
}) => {
  const doshReport = useMemo(() => calculateKundaliDoshas(kundali), [kundali]);
  const detectedDoshas = useMemo(
    () => doshReport.items.filter((item) => item.present),
    [doshReport.items]
  );

  const profileKey = `${kundali.birthDateStr}_${kundali.birthTimeStr}_${kundali.city.id}`;

  const [scope, setScope] = useState<RemedyViewScope>('detected');
  const [categoryFilter, setCategoryFilter] =
    useState<StepCategoryFilter>('all');
  const [completedStepIds, setCompletedStepIds] = useState<string[]>(() =>
    loadCompletedSteps(profileKey)
  );
  const [copiedMantraId, setCopiedMantraId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCompletedStepIds(loadCompletedSteps(profileKey));
  }, [profileKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const toggleStep = (stepId: string) => {
    setCompletedStepIds((prev) => {
      const next = prev.includes(stepId)
        ? prev.filter((id) => id !== stepId)
        : [...prev, stepId];
      saveCompletedSteps(profileKey, next);
      return next;
    });
  };

  const resetProgress = () => {
    setCompletedStepIds([]);
    saveCompletedSteps(profileKey, []);
  };

  const handleCopyMantra = async (doshId: string, mantra: string) => {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(mantra);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = mantra;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedMantraId(doshId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedMantraId(null), 2400);
    }
  };

  // Resolve list of dosha items to show
  const displayedItems: KundaliDoshItem[] = useMemo(() => {
    if (scope === 'all') return doshReport.items;
    return detectedDoshas;
  }, [scope, doshReport.items, detectedDoshas]);

  // Count progress specifically for the user's relevant personalized remedies
  const personalizedStepIds = useMemo(() => {
    if (detectedDoshas.length === 0) {
      return PREVENTIVE_SATTVIC_STEPS.map((s) => s.id);
    }
    return detectedDoshas.flatMap(
      (d) => DOSH_REMEDY_LIBRARY[d.id]?.steps.map((s) => s.id) ?? []
    );
  }, [detectedDoshas]);

  const completedRelevantCount = personalizedStepIds.filter((id) =>
    completedStepIds.includes(id)
  ).length;
  const totalRelevantCount = personalizedStepIds.length;
  const completionPct =
    totalRelevantCount > 0
      ? Math.round((completedRelevantCount / totalRelevantCount) * 100)
      : 0;

  return (
    <section
      id="dosh-upaya"
      aria-labelledby="dosh-upaya-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            07. दोष शांति एवं वैदिक उपाय · सात्त्विक मंत्र, दान व सरल दैनिक आचरण
          </p>
          <h2
            id="dosh-upaya-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            दोष निवारण एवं सरल वैदिक उपाय
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            आपकी जन्म कुंडली में पाए गए दोषों के अनुरूप शांत, व्यावहारिक और शास्त्रसम्मत वैदिक उपाय — बिना किसी भय या जटिल कर्मकांड के, केवल सरल मंत्र, सेवा-दान और दैनिक आचरण द्वारा ग्रह-संतुलन।
          </p>
        </div>

        {/* Active Birth Profile & Progress Summary */}
        <div className="text-xs text-[#645B50] md:text-right shrink-0">
          <p className="font-medium text-[#1C1814]">
            {kundali.name ? `${kundali.name} · ` : ''}
            {detectedDoshas.length > 0
              ? `${detectedDoshas.length} सक्रिय दोषों हेतु उपाय`
              : 'दोष-मुक्त संतुलित कुंडली'}
          </p>
          <p className="mt-0.5 font-mono tabular-nums">
            संकल्प प्रगति: {completedRelevantCount} / {totalRelevantCount} उपाय ({completionPct}%)
          </p>
        </div>
      </div>

      {/* Personal Sankalpa Progress Banner + Scope & Category Filter Bar */}
      <div className="mt-6 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {detectedDoshas.length === 0 ? (
              <ShieldCheck
                className="w-5 h-5 text-[#1B6B46] mt-0.5 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Flame
                className="w-5 h-5 text-[#B83B1D] mt-0.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <div>
              <h3 className="text-sm font-semibold text-[#1C1814]">
                {detectedDoshas.length > 0
                  ? `आपकी कुंडली के ${detectedDoshas.length} चिह्नित प्रभावों के लिए व्यक्तिगत उपाय योजना`
                  : 'आपकी कुंडली प्रमुख दोषों से मुक्त है — सात्त्विक ग्रह-पोषण उपाय'}
              </h3>
              <p className="mt-0.5 text-xs text-[#645B50] leading-relaxed">
                नीचे दिए गए सरल उपायों को अभ्यास में लाने पर आप उन्हें चिह्नित कर सकते हैं; आपकी प्रगति इस डिवाइस पर सुरक्षित रहती है।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="tablist"
              aria-label="उपाय सूची चुनें"
              className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'detected'}
                onClick={() => setScope('detected')}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'detected'
                    ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                मेरी कुंडली ({detectedDoshas.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                onClick={() => setScope('all')}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'all'
                    ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                सभी ६ दोष संदर्भ
              </button>
            </div>

            {completedStepIds.length > 0 && (
              <button
                type="button"
                onClick={resetProgress}
                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#9F2B2B] text-[#645B50] hover:text-[#9F2B2B] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>रीसेट</span>
              </button>
            )}
          </div>
        </div>

        {/* Sankalpa Progress Bar + Category Filter */}
        <div className="pt-3 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-md">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#645B50] mb-1.5">
              <span>व्यक्तिगत उपाय पूर्णता</span>
              <span className="text-[#1B6B46] font-semibold">
                {completedRelevantCount}/{totalRelevantCount} ({completionPct}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="व्यक्तिगत वैदिक उपाय पूर्णता"
              aria-valuenow={completionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-[#1B6B46] rounded-full transition-[width] duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          <div
            role="group"
            aria-label="उपाय प्रकार फ़िल्टर"
            className="inline-flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'all' as const, label: 'सभी प्रकार' },
                { id: 'mantra' as const, label: 'मंत्र व पूजा' },
                { id: 'daan' as const, label: 'दान व सेवा' },
                { id: 'acharan' as const, label: 'दैनिक आचरण' },
              ] as const
            ).map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#B83B1D]'
                      : 'bg-[#FFFFFF]/70 border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Zero Detected Doshas View (when scope === 'detected' and chart is clear) */}
      {scope === 'detected' && detectedDoshas.length === 0 && (
        <div className="mt-6 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
            <div>
              <p className="text-xs font-semibold text-[#1B6B46]">
                शुभ एवं संतुलित ग्रह स्थिति · कोई प्रमुख दोष सक्रिय नहीं
              </p>
              <h3 className="mt-1 font-display text-xl text-[#1C1814]">
                लग्नेश ({kundali.avakahada.lagnaLordHi}) व राशि स्वामी ({kundali.avakahada.janmaRashiLordHi}) हेतु सात्त्विक बलवर्धन उपाय
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setScope('all')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer self-start whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>सभी ६ दोषों के वैदिक उपाय देखें</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PREVENTIVE_SATTVIC_STEPS.filter(
              (s) => categoryFilter === 'all' || s.category === categoryFilter
            ).map((step) => {
              const checked = completedStepIds.includes(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  aria-pressed={checked}
                  className={`p-4 text-left rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
                    checked
                      ? 'bg-[#FFFFFF] border-[#1B6B46]/60'
                      : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#CBBBA0]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#B83B1D]">
                        {step.categoryLabelHi}
                      </span>
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#1B6B46] border-[#1B6B46] text-[#FFFFFF]'
                            : 'bg-[#FAF8F4] border-[#CBBBA0] text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <h4
                      className={`mt-2 text-sm font-semibold ${
                        checked ? 'text-[#1B6B46]' : 'text-[#1C1814]'
                      }`}
                    >
                      {step.titleHi}
                    </h4>
                    <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                      {step.detailHi}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Detected (or All 6 Reference) Dosha Remedy Cards */}
      {displayedItems.length > 0 && (
        <div className="mt-6 space-y-5">
          {displayedItems.map((doshItem) => {
            const guide = DOSH_REMEDY_LIBRARY[doshItem.id];
            if (!guide) return null;

            const visibleSteps = guide.steps.filter(
              (s) => categoryFilter === 'all' || s.category === categoryFilter
            );
            const isCopied = copiedMantraId === doshItem.id;

            return (
              <article
                key={doshItem.id}
                className="p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg"
              >
                {/* Remedy Card Header */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="font-semibold text-[#1C1814]">
                        {doshItem.nameHi}
                      </span>
                      {doshItem.subtypeHi && (
                        <>
                          <span className="text-[#645B50]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#B83B1D] font-medium">
                            {doshItem.subtypeHi}
                          </span>
                        </>
                      )}
                      <span className="text-[#645B50]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`font-semibold ${getSeverityTextClass(
                          doshItem.severity
                        )}`}
                      >
                        {doshItem.present ? doshItem.severityLabelHi : 'आपकी कुंडली में मुक्त'}
                      </span>
                    </div>

                    <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
                      {guide.titleHi}
                    </h3>

                    <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                      {guide.spiritNoteHi}
                    </p>
                  </div>

                  {/* Auspicious Day & Presiding Deity Metadata */}
                  <div className="text-xs text-[#645B50] lg:text-right shrink-0 space-y-1">
                    <p>
                      आराध्य देव:{' '}
                      <strong className="text-[#1C1814] font-medium">
                        {guide.deityHi}
                      </strong>
                    </p>
                    <p>
                      श्रेष्ठ वार / अवसर:{' '}
                      <strong className="text-[#B83B1D] font-medium">
                        {guide.auspiciousDayHi}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Highlighted Sacred Mantra Plate */}
                <div className="mt-4 p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-[#645B50]">
                      शांति मंत्र · {guide.mantraCountHi}
                    </p>
                    <p className="mt-1 font-display text-lg sm:text-xl text-[#1C1814]">
                      {guide.mantraHi}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyMantra(doshItem.id, guide.mantraHi)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium border rounded-md transition-colors cursor-pointer self-start sm:self-center whitespace-nowrap shrink-0 ${
                      isCopied
                        ? 'bg-[#F3EFE7] border-[#1B6B46] text-[#1B6B46]'
                        : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>मंत्र कॉपी हुआ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                        <span>मंत्र कॉपी करें</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Actionable Checklist Steps Grid */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {visibleSteps.map((step) => {
                    const checked = completedStepIds.includes(step.id);
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => toggleStep(step.id)}
                        aria-pressed={checked}
                        className={`p-4 text-left rounded-md border transition-colors cursor-pointer flex flex-col justify-between ${
                          checked
                            ? 'bg-[#FFFFFF] border-[#1B6B46]/60'
                            : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#CBBBA0]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B83B1D]">
                              {step.category === 'daan' ? (
                                <HeartHandshake className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <Sparkles className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>{step.categoryLabelHi}</span>
                            </span>

                            <span
                              className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                checked
                                  ? 'bg-[#1B6B46] border-[#1B6B46] text-[#FFFFFF]'
                                  : 'bg-[#FAF8F4] border-[#CBBBA0] text-transparent'
                              }`}
                              aria-hidden="true"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          </div>

                          <h4
                            className={`mt-2 text-sm font-semibold leading-snug ${
                              checked ? 'text-[#1B6B46]' : 'text-[#1C1814]'
                            }`}
                          >
                            {step.titleHi}
                          </h4>
                          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                            {step.detailHi}
                          </p>
                        </div>

                        <p className="mt-3 pt-2 border-t border-[#E4DDD1] text-[11px] font-medium text-[#645B50]">
                          {checked ? 'अभ्यास में चिह्नित' : 'संकल्प में जोड़ने हेतु क्लिक करें'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Calm Archival Closing Note */}
      <p className="mt-6 pt-4 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
        वैदिक मार्गदर्शन टिप्पणी: शास्त्रों में ग्रह-उपाय का उद्देश्य मन की शांति, सद्कर्म और आत्म-अनुशासन को बढ़ाना है। किसी भी उपाय को श्रद्धा, सरलता और बिना किसी अंधविश्वास या भय के अपनाना ही सर्वाधिक फलदायी माना गया है।
      </p>

      <VedicSectionDeepAnalysis sectionId="dosh-remedies" variant="embedded" />
    </section>
  );
};
