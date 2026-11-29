import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Flame,
  MessageCircleHeart,
  Sparkles,
  Square,
} from 'lucide-react';
import { AshtakootaMilanReport } from '../lib/ashtakootaMilan';
import { AshtakavargaPlanetKey } from '../lib/ashtakavarga';
import {
  calculateCouplePowerDominanceReport,
  calculatePartnerShadbalaAshtakavargaReport,
} from '../lib/grahaPowerAndDominance';

interface RelationshipGuidanceTipsCardProps {
  report: AshtakootaMilanReport;
}

type GuidanceFilter = 'all' | 'remedy' | 'communication';

interface GuidanceTipItem {
  id: string;
  category: 'remedy' | 'communication';
  categoryLabelHi: string;
  triggerLabelHi: string;
  titleHi: string;
  actionStepHi: string;
  timingOrCadenceHi: string;
  benefitHi: string;
}

const STORAGE_GUIDANCE_CHECKS_KEY = 'surya_panchang_couple_guidance_v1';

const PLANET_REMEDY_CATALOG: Record<
  AshtakavargaPlanetKey,
  { titleHi: string; stepHi: string; timingHi: string; benefitHi: string }
> = {
  sun: {
    titleHi: 'सूर्य तेज एवं आत्मविश्वास संवर्धन उपाय',
    stepHi: 'प्रातः तांबे के लोटे से सूर्य को जल अर्पित करें, “ॐ घृणि सूर्याय नमः” का ११ बार जप करें और घर में प्रातःकालीन सूर्यप्रकाश आने दें।',
    timingHi: 'रविवार एवं दैनिक सूर्योदय काल',
    benefitHi: 'निर्णय-स्पष्टता, पारस्परिक सम्मान और करियर नेतृत्व में स्थिरता आती है।',
  },
  moon: {
    titleHi: 'चन्द्र मन-शांति एवं भावनात्मक संबल उपाय',
    stepHi: 'सोमवार को शिवलिंग पर शुद्ध जल व कच्चा दूध अर्पित करें, चाँदी के गिलास में जल पिएँ और रात्रि ५ मिनट शांत श्वास-ध्यान करें।',
    timingHi: 'सोमवार प्रातः व रात्रि विश्राम पूर्व',
    benefitHi: 'मन की संवेदनशीलता शांत होती है और घर का भावनात्मक वातावरण मधुर बनता है।',
  },
  mars: {
    titleHi: 'मंगल ऊर्जा संतुलन एवं धैर्य उपाय',
    stepHi: 'मंगलवार को हनुमान चालीसा का शांत पाठ करें, गुड़-चने का दान करें और तेज ऊर्जा को नियमित व्यायाम या योग में लगाएँ।',
    timingHi: 'मंगलवार प्रातः या संध्या',
    benefitHi: 'अनावश्यक आवेश घटता है और साहस सकारात्मक पारिवारिक सुरक्षा में बदलता है।',
  },
  mercury: {
    titleHi: 'बुध वाणी-शुद्धि एवं संवाद उपाय',
    stepHi: 'बुधवार को श्री गणेश को दूर्वा अर्पित करें, हरी मूंग या हरे फल दान करें और घर की तुलसी को नियमित जल दें।',
    timingHi: 'बुधवार प्रातःकाल',
    benefitHi: 'संवाद में गलतफहमी दूर होती है और घरेलू वित्तीय नियोजन स्पष्ट होता है।',
  },
  jupiter: {
    titleHi: 'बृहस्पति विवेक एवं दांपत्य सौभाग्य उपाय',
    stepHi: 'गुरुवार को मस्तक पर हल्दी/केसर तिलक लगाएँ, केले के वृक्ष को जल दें और पीले अन्न/चने की दाल का दान करें।',
    timingHi: 'गुरुवार प्रातः स्नान उपरांत',
    benefitHi: 'दांपत्य में क्षमाशीलता, दीर्घकालिक समृद्धि और पारिवारिक संस्कार प्रबल होते हैं।',
  },
  venus: {
    titleHi: 'शुक्र सौहार्द एवं स्नेह संवर्धन उपाय',
    stepHi: 'शुक्रवार को घर को स्वच्छ व सुगंधित रखें, देवी लक्ष्मी या गौरी को सफेद पुष्प अर्पित करें और सफेद अन्न/खीर का दान करें।',
    timingHi: 'शुक्रवार प्रातः व संध्या',
    benefitHi: 'आपसी आकर्षण, मधुर वाणी और गृहस्थ सुख-सुविधाओं में वृद्धि होती है।',
  },
  saturn: {
    titleHi: 'शनि धैर्य एवं कर्म-स्थिरता उपाय',
    stepHi: 'शनिवार संध्या को पीपल के नीचे सरसों के तेल का दीपक जलाएँ और जरूरतमंद को अन्न या काले तिल दान करें।',
    timingHi: 'शनिवार सूर्यास्त पश्चात्',
    benefitHi: 'कठिन दौर में धैर्य बढ़ता है और रिश्ते में दीर्घकालिक निष्ठा व स्थायित्व आता है।',
  },
};

function loadCheckedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_GUIDANCE_CHECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export const RelationshipGuidanceTipsCard: React.FC<
  RelationshipGuidanceTipsCardProps
> = ({ report }) => {
  const [filter, setFilter] = useState<GuidanceFilter>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadCheckedIds());

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_GUIDANCE_CHECKS_KEY,
        JSON.stringify(checkedIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [checkedIds]);

  const tips: GuidanceTipItem[] = useMemo(() => {
    const shadbalaAv = calculatePartnerShadbalaAshtakavargaReport(
      report.person1,
      report.person2
    );
    const dominance = calculateCouplePowerDominanceReport(
      report.person1,
      report.person2
    );
    const name1 = shadbalaAv.person1Name;
    const name2 = shadbalaAv.person2Name;

    const kootaById = new Map(report.kootas.map((k) => [k.id, k]));
    const nadi = kootaById.get('nadi');
    const bhakoot = kootaById.get('bhakoot');
    const gana = kootaById.get('gana');
    const maitri = kootaById.get('graha-maitri');

    const result: GuidanceTipItem[] = [];

    // ------------------------------------------------------------------
    // VEDIC REMEDIES (Tailored to Guna Milan Score + Weakest Shadbala)
    // ------------------------------------------------------------------

    // 1. Primary Koota / Score-Driven Vedic Remedy
    if (nadi && nadi.status === 'dosh') {
      result.push({
        id: 'rem-nadi-shanti',
        category: 'remedy',
        categoryLabelHi: 'वैदिक उपाय',
        triggerLabelHi: `नाड़ी कूट (${nadi.obtained}/${nadi.maxPoints}) व ${report.percentage}% स्कोर`,
        titleHi: 'नाड़ी शांति एवं संयुक्त महामृत्युंजय जप संकल्प',
        actionStepHi:
          'सोमवार को दोनों साथी मिलकर भगवान शिव को शुद्ध जल अर्पित करें और “ॐ त्र्यम्बकं यजामहे...” मंत्र का ११ बार शांत पाठ करें; वर्ष में एक बार अन्न व वस्त्र दान करें।',
        timingOrCadenceHi: 'प्रत्येक सोमवार एवं पूर्णिमा',
        benefitHi: 'शारीरिक ऊर्जा संतुलन, स्वास्थ्य रक्षा और पारिवारिक कल्याण में सुरक्षा कवच बनता है।',
      });
    } else if (bhakoot && bhakoot.status === 'dosh') {
      result.push({
        id: 'rem-bhakoot-shanti',
        category: 'remedy',
        categoryLabelHi: 'वैदिक उपाय',
        triggerLabelHi: `भकूट कूट (${bhakoot.obtained}/${bhakoot.maxPoints})`,
        titleHi: 'भकूट समरसता हेतु गौरी–शंकर संयुक्त दीपदान',
        actionStepHi:
          'सोमवार व शुक्रवार संध्या को घर के मंदिर में घी का दीपक जलाकर “ॐ गौरीशंकराय नमः” का २१ बार स्मरण करें और साथ मिलकर प्रसाद ग्रहण करें।',
        timingOrCadenceHi: 'सोमवार एवं शुक्रवार संध्या',
        benefitHi: 'भावनात्मक दूरी घटती है और घरेलू आर्थिक-पारिवारिक तालमेल सुदृढ़ होता है।',
      });
    } else {
      result.push({
        id: 'rem-gauri-shankar-harmony',
        category: 'remedy',
        categoryLabelHi: 'वैदिक उपाय',
        triggerLabelHi: `अष्टकूट स्कोर ${report.totalObtained}/36 (${report.percentage}%)`,
        titleHi: 'दांपत्य सौभाग्य संरक्षण हेतु साप्ताहिक संयुक्त आरती व दीपदान',
        actionStepHi:
          'शुक्रवार या सोमवार संध्या को दोनों साथ मिलकर तुलसी या देवस्थान पर घी का दीपक जलाएँ और एक-दूसरे के उत्तम स्वास्थ्य व शांति की कामना करें।',
        timingOrCadenceHi: 'प्रत्येक शुक्रवार संध्या',
        benefitHi: 'शुभ गुणों की सकारात्मक ऊर्जा दीर्घकाल तक स्थिर और जीवंत बनी रहती है।',
      });
    }

    // 2. Manglik Balance Remedy
    if (!report.manglikComparison.compatible) {
      result.push({
        id: 'rem-manglik-balance',
        category: 'remedy',
        categoryLabelHi: 'वैदिक उपाय',
        triggerLabelHi: `मंगल मिलान: ${report.manglikComparison.verdictTitleHi}`,
        titleHi: 'मंगल ऊर्जा समन्वय एवं हनुमान चालीसा नियम',
        actionStepHi:
          'मंगलवार को हनुमान चालीसा का शांत पाठ करें, मसूर दाल या गुड़ का दान करें और घर के शयनकक्ष में हल्के शांत रंगों का प्रयोग बढ़ाएँ।',
        timingOrCadenceHi: 'प्रत्येक मंगलवार प्रातः',
        benefitHi: 'अग्नि-तत्व के असंतुलन से होने वाले त्वरित क्रोध व वैचारिक तनाव शांत होते हैं।',
      });
    }

    // 3. Partner 1 Weakest Shadbala Planet Remedy
    const weak1 = shadbalaAv.shadbala1.weakestPlanet;
    const rem1 = PLANET_REMEDY_CATALOG[weak1.key];
    result.push({
      id: `rem-p1-${weak1.key}`,
      category: 'remedy',
      categoryLabelHi: 'वैदिक उपाय',
      triggerLabelHi: `${name1} का न्यूनतम षड्बल ग्रह: ${weak1.nameHi} (${weak1.totalRupas.toFixed(2)} रूपा · ${weak1.ratioPct}%)`,
      titleHi: `${name1} हेतु ${rem1.titleHi}`,
      actionStepHi: rem1.stepHi,
      timingOrCadenceHi: rem1.timingHi,
      benefitHi: rem1.benefitHi,
    });

    // 4. Partner 2 Weakest Shadbala Planet Remedy
    const weak2 = shadbalaAv.shadbala2.weakestPlanet;
    const rem2 = PLANET_REMEDY_CATALOG[weak2.key];
    result.push({
      id: `rem-p2-${weak2.key}`,
      category: 'remedy',
      categoryLabelHi: 'वैदिक उपाय',
      triggerLabelHi: `${name2} का न्यूनतम षड्बल ग्रह: ${weak2.nameHi} (${weak2.totalRupas.toFixed(2)} रूपा · ${weak2.ratioPct}%)`,
      titleHi: `${name2} हेतु ${rem2.titleHi}`,
      actionStepHi: rem2.stepHi,
      timingOrCadenceHi: rem2.timingHi,
      benefitHi: rem2.benefitHi,
    });

    // ------------------------------------------------------------------
    // COMMUNICATION & RELATIONSHIP STRATEGIES (Tailored to Graha Power)
    // ------------------------------------------------------------------

    // 5. Shadbala Power-Balance & Decision Protocol
    const strongerName =
      shadbalaAv.overallShadbalaLeader === 'person1'
        ? name1
        : shadbalaAv.overallShadbalaLeader === 'person2'
        ? name2
        : null;
    const gentlerName =
      strongerName === name1 ? name2 : strongerName === name2 ? name1 : null;

    result.push({
      id: 'comm-power-decision',
      category: 'communication',
      categoryLabelHi: 'संवाद रणनीति',
      triggerLabelHi: `षड्बल तुलना: ${shadbalaAv.overallShadbalaLeaderLabelHi} (अंतर ${shadbalaAv.shadbalaGapRupas.toFixed(2)} रूपा)`,
      titleHi: strongerName
        ? `${strongerName} व ${gentlerName} हेतु “पहले सुनें, फिर तय करें” निर्णय नियम`
        : 'समान शक्ति साझेदारी हेतु “स्पष्ट क्षेत्र-विभाजन” नियम',
      actionStepHi: strongerName
        ? `चूँकि ${strongerName} का कुल षड्बल अधिक प्रबल है, बड़े घरेलू या करियर निर्णयों में ${gentlerName} को सबसे पहले अपनी बात रखने का अवसर दें और अंतिम निर्णय दोनों की सहमति से लें।`
        : 'दोनों का कुल षड्बल समान होने से विचारों का टकराव रोकने हेतु हर बड़े निर्णय में “किसके क्षेत्र की प्राथमिकता है” पहले से स्पष्ट तय करें।',
      timingOrCadenceHi: 'हर बड़े निर्णय से पूर्व',
      benefitHi: 'नेतृत्व कभी नियंत्रण नहीं बनता और दोनों साथियों को समान सम्मान का अनुभव होता है।',
    });

    // 6. Conflict De-Escalation Strategy (Overpowering Risk + Gana)
    const isElevated = dominance.overpoweringRiskLevel !== 'low';
    const ganaNote =
      gana && gana.obtained <= 1
        ? `गण अंतर (${gana.person1ValueHi} ↔ ${gana.person2ValueHi})`
        : `दबाव स्तर: ${dominance.overpoweringRiskLabelHi}`;

    result.push({
      id: 'comm-conflict-cooldown',
      category: 'communication',
      categoryLabelHi: 'संवाद रणनीति',
      triggerLabelHi: ganaNote,
      titleHi: 'तनाव-विराम (१५-मिनट कूल-डाउन) एवं “मैं” भाषा संवाद',
      actionStepHi: isElevated
        ? 'तीव्र मंगल/सूर्य ऊर्जा के कारण मतभेद बढ़ते ही १५ मिनट का शांत विराम लें; “आप हमेशा…” के बजाय “मुझे ऐसा अनुभव हो रहा है…” शैली से बात करें और तीसरे व्यक्ति के सामने असहमति न उठाएँ।'
        : 'छोटी असहमतियों को दिन के अंत तक टालने के बजाय शांत स्वर में उसी शाम ५ मिनट में सुलझा लें ताकि मन में गाँठ न बने।',
      timingOrCadenceHi: 'असहमति के क्षण में तुरंत',
      benefitHi: 'तीव्र ग्रह-ऊर्जा को रचनात्मक संवाद में बदलकर विश्वास की रक्षा करता है।',
    });

    // 7. Domestic vs Professional Sphere Sync Ritual
    result.push({
      id: 'comm-weekly-sync',
      category: 'communication',
      categoryLabelHi: 'संवाद रणनीति',
      triggerLabelHi: `घरेलू: ${shadbalaAv.domesticLeaderLabelHi} · पेशेवर: ${shadbalaAv.professionalLeaderLabelHi}`,
      titleHi: 'साप्ताहिक २०-मिनट “गृह व वित्त समीक्षा” बैठक',
      actionStepHi:
        'सप्ताह में एक निश्चित समय (जैसे रविवार प्रातः चाय के साथ) केवल आगामी सप्ताह की घरेलू जिम्मेदारियाँ, बजट, स्वास्थ्य दिनचर्या और करियर प्राथमिकताओं पर शांत समन्वय करें।',
      timingOrCadenceHi: 'प्रत्येक रविवार २० मिनट',
      benefitHi: 'घरेलू और पेशेवर दोनों भूमिकाओं में स्पष्टता आती है और अनकही अपेक्षाएँ समाप्त होती हैं।',
    });

    // 8. Emotional Appreciation & Graha Maitri Bridge
    const maitriWeak = maitri && maitri.obtained < 3;
    result.push({
      id: 'comm-emotional-checkin',
      category: 'communication',
      categoryLabelHi: 'संवाद रणनीति',
      triggerLabelHi: maitriWeak
        ? `ग्रह मैत्री (${maitri.obtained}/${maitri.maxPoints}) सुदृढ़ीकरण`
        : 'चन्द्र–शुक्र भावनात्मक पोषण',
      titleHi: 'दैनिक स्क्रीन-मुक्त कृतज्ञता एवं स्नेह संवाद (१० मिनट)',
      actionStepHi:
        'प्रतिदिन संध्या या रात्रि भोजन के बाद १० मिनट बिना मोबाइल के बैठें और दिन में साथी के किए किसी एक छोटे सहयोग की खुलकर सराहना करें।',
      timingOrCadenceHi: 'प्रतिदिन संध्या १० मिनट',
      benefitHi: 'मानसिक मित्रता (ग्रह मैत्री) गहरी होती है और रिश्ता वर्षों तक ताज़ा व आत्मीय रहता है।',
    });

    return result;
  }, [report]);

  const visibleTips = useMemo(() => {
    if (filter === 'all') return tips;
    return tips.filter((t) => t.category === filter);
  }, [tips, filter]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const completedInCurrentSet = tips.filter((t) =>
    checkedIds.includes(t.id)
  ).length;
  const remedyCount = tips.filter((t) => t.category === 'remedy').length;
  const commCount = tips.filter((t) => t.category === 'communication').length;

  return (
    <section
      id="relationship-guidance-tips"
      aria-labelledby="relationship-guidance-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5 scroll-mt-24"
    >
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>संबंध मार्गदर्शन एवं उपाय · Relationship Guidance Tips</span>
          </p>
          <h3
            id="relationship-guidance-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            वैदिक उपाय एवं व्यावहारिक संवाद रणनीतियाँ (Guna Milan व Graha Power आधारित)
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl leading-relaxed">
            आपके अष्टकूट गुण मिलान ({report.totalObtained}/36 · {report.percentage}%), कमजोर षड्बल ग्रहों और पारस्परिक नेतृत्व-संतुलन के आधार पर तैयार व्यक्तिगत साधना उपाय और दैनिक संवाद सूत्र।
          </p>
        </div>

        {/* Filter Controls */}
        <div
          role="tablist"
          aria-label="मार्गदर्शन श्रेणी फ़िल्टर"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
        >
          {(
            [
              { id: 'all' as const, label: `सभी (${tips.length})` },
              { id: 'remedy' as const, label: `वैदिक उपाय (${remedyCount})` },
              {
                id: 'communication' as const,
                label: `संवाद रणनीति (${commCount})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Joint Commitment Progress Bar */}
      <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs">
          <p className="font-semibold text-[#1C1814]">
            दंपति संयुक्त संकल्प प्रगति (Couple Action Checklist)
          </p>
          <p className="text-[#645B50] mt-0.5">
            जिन उपायों व संवाद नियमों को आप दोनों अपनाना चाहते हैं, उन्हें नीचे चिह्नित करें।
          </p>
        </div>

        <div className="flex items-center gap-3 sm:min-w-[210px]">
          <div className="flex-1 h-2 bg-[#E4DDD1] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1B6B46] rounded-full transition-all duration-300"
              style={{
                width: `${
                  tips.length > 0
                    ? Math.round((completedInCurrentSet / tips.length) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#1B6B46] whitespace-nowrap">
            {completedInCurrentSet}/{tips.length} चयनित
          </span>
        </div>
      </div>

      {/* Tips Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleTips.map((tip) => {
          const isChecked = checkedIds.includes(tip.id);
          const isRemedy = tip.category === 'remedy';
          return (
            <article
              key={tip.id}
              className={`p-4 border rounded-md transition-colors flex flex-col justify-between space-y-3 ${
                isChecked
                  ? 'bg-[#F2F7F4] border-[#1B6B46]/45'
                  : 'bg-[#FAF8F4] border-[#E4DDD1]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p
                      className={`text-[11px] font-semibold inline-flex items-center gap-1.5 ${
                        isRemedy ? 'text-[#B83B1D]' : 'text-[#1B6B46]'
                      }`}
                    >
                      {isRemedy ? (
                        <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <MessageCircleHeart
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{tip.categoryLabelHi}</span>
                      <span className="text-[#645B50] font-normal">·</span>
                      <span className="text-[#645B50] font-normal truncate">
                        {tip.triggerLabelHi}
                      </span>
                    </p>
                    <h4 className="text-sm font-semibold text-[#1C1814] leading-snug">
                      {tip.titleHi}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCheck(tip.id)}
                    aria-pressed={isChecked}
                    aria-label={`${tip.titleHi} को संकल्प सूची में जोड़ें`}
                    className="p-1 text-[#645B50] hover:text-[#1B6B46] transition-colors cursor-pointer shrink-0"
                  >
                    {isChecked ? (
                      <CheckSquare
                        className="w-4 h-4 text-[#1B6B46]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-[#1C1814] leading-relaxed">
                  {tip.actionStepHi}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#E4DDD1] space-y-1 text-[11px]">
                <p className="text-[#645B50]">
                  <strong className="text-[#1C1814] font-medium">
                    समय / आवृत्ति:{' '}
                  </strong>
                  {tip.timingOrCadenceHi}
                </p>
                <p className="text-[#1B6B46]">
                  <strong className="font-semibold">लाभ: </strong>
                  {tip.benefitHi}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
