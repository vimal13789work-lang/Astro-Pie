import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Info,
  Search,
  Sparkles,
} from 'lucide-react';
import { AshtakootaItem, AshtakootaMilanReport } from '../lib/ashtakootaMilan';

interface VedicCompatibilityTermsSectionProps {
  report: AshtakootaMilanReport;
  onSelectKoota?: (kootaId: AshtakootaItem['id']) => void;
}

interface VedicTermGuide {
  id: AshtakootaItem['id'];
  order: number;
  nameHi: string;
  nameEn: string;
  maxPoints: number;
  coreAspectHi: string;
  meaningHi: string;
  scoringRuleHi: string;
  practicalImpactHi: string;
}

const VEDIC_KOOTA_TERMS: VedicTermGuide[] = [
  {
    id: 'varna',
    order: 1,
    nameHi: 'वर्ण कूट',
    nameEn: 'Varna',
    maxPoints: 1,
    coreAspectHi: 'आध्यात्मिक झुकाव, कार्य-संस्कृति एवं अहं संतुलन',
    meaningHi:
      'वर्ण का संबंध किसी सामाजिक जाति से नहीं, बल्कि जन्म चन्द्र राशि के स्वभाव (ब्राह्मण, क्षत्रिय, वैश्य, शूद्र — ज्ञान, नेतृत्व, उद्यम व सेवा भाव) से है। यह दर्शाता है कि दोनों साथियों की जीवन-प्राथमिकताएँ और मूल्य एक-दूसरे के पूरक हैं या नहीं।',
    scoringRuleHi:
      'समान या अनुकूल वर्ण श्रेणी होने पर पूर्ण 1/1 अंक मिलता है; विपरीत क्रम होने पर 0 अंक प्राप्त होते हैं।',
    practicalImpactHi:
      'उच्च वर्ण तालमेल से घर व करियर के लक्ष्यों में आपसी सम्मान और वैचारिक शांति बनी रहती है।',
  },
  {
    id: 'vashya',
    order: 2,
    nameHi: 'वश्य कूट',
    nameEn: 'Vashya',
    maxPoints: 2,
    coreAspectHi: 'पारस्परिक आकर्षण, प्रभाव एवं सहज समर्पण',
    meaningHi:
      'वश्य कूट यह मापता है कि दोनों साथियों के बीच स्वाभाविक चुम्बकीय आकर्षण, तालमेल और एक-दूसरे की बात सहजता से स्वीकार करने की प्रवृत्ति कितनी प्रबल है। चन्द्र राशियों को पाँच वश्य वर्गों (द्विपद, चतुष्पद, जलचर, वनचर, कीट) में बाँटा जाता है।',
    scoringRuleHi:
      'मित्र या समान वश्य वर्ग होने पर 2/2 अंक, आंशिक सहयोग में 1 या 0.5 अंक, और विरोधी वर्ग में 0 अंक दिए जाते हैं।',
    practicalImpactHi:
      'अच्छा वश्य स्कोर संबंध में अपनापन, सहयोग और छोटे मतभेदों को शीघ्र सुलझाने की क्षमता देता है।',
  },
  {
    id: 'tara',
    order: 3,
    nameHi: 'तारा कूट',
    nameEn: 'Tara',
    maxPoints: 3,
    coreAspectHi: 'भाग्य-वृद्धि, दीर्घायु एवं समृद्धि का साथ',
    meaningHi:
      'तारा कूट दोनों के जन्म नक्षत्रों की परस्पर गणना (नव-तारा चक्र: जन्म, सम्पत, विपत, क्षेम, प्रत्यरि, साधक, वध, मित्र, अति-मित्र) द्वारा यह परखता है कि एक-दूसरे के जीवन में आने से सौभाग्य, स्वास्थ्य और अवसरों में कैसी वृद्धि होगी।',
    scoringRuleHi:
      'दोनों दिशाओं से शुभ तारा (2, 4, 6, 8, 9) आने पर पूर्ण 3/3 अंक, एक ओर शुभ होने पर 1.5/3 अंक, और दोनों ओर अशुभ होने पर 0 अंक।',
    practicalImpactHi:
      'मजबूत तारा मिलान विवाह या साझेदारी के बाद संयुक्त उन्नति, स्वास्थ्य और आर्थिक सुगमता का सूचक है।',
  },
  {
    id: 'yoni',
    order: 4,
    nameHi: 'योनि कूट',
    nameEn: 'Yoni',
    maxPoints: 4,
    coreAspectHi: 'शारीरिक आकर्षण, अंतरंगता एवं सहज प्रकृति',
    meaningHi:
      'वैदिक परंपरा में २७ नक्षत्रों को १४ प्रतीकात्मक योनि स्वभावों (जैसे अश्व, गज, मृग, सिंह आदि) से जोड़ा गया है। यह कूट दंपति की शारीरिक लय, स्नेह-अभिव्यक्ति, संवेदनशीलता और अंतरंग अनुकूलता को दर्शाता है।',
    scoringRuleHi:
      'समान योनि पर 4/4, मित्र योनि पर 3/4, सम पर 2/4, शत्रु पर 1/4 और अति-शत्रु (वैर) योनि पर 0/4 अंक प्राप्त होते हैं।',
    practicalImpactHi:
      'उच्च योनि अंक दांपत्य जीवन में प्राकृतिक निकटता, प्रसन्नता और ऊर्जा-संतुलन को पुष्ट करते हैं।',
  },
  {
    id: 'graha-maitri',
    order: 5,
    nameHi: 'ग्रह मैत्री कूट',
    nameEn: 'Graha Maitri',
    maxPoints: 5,
    coreAspectHi: 'मानसिक तारतम्य, मित्रता एवं बौद्धिक समझ',
    meaningHi:
      'यह कूट दोनों की जन्म चन्द्र राशियों के स्वामी ग्रहों (जैसे सूर्य, चन्द्र, मंगल, बुध, गुरु, शुक्र, शनि) के बीच नैसर्गिक मित्रता या शत्रुता की जाँच करता है। इसे मानसिक और संवाद अनुकूलता का सबसे प्रमुख स्तंभ माना जाता है।',
    scoringRuleHi:
      'दोनों राशि स्वामी परस्पर मित्र या एक ही ग्रह होने पर 5/5 अंक, एक मित्र व एक सम पर 4/5, दोनों सम पर 3/5, और शत्रुता होने पर 0.5 या 0 अंक।',
    practicalImpactHi:
      'मजबूत ग्रह मैत्री जीवन भर गहरी मित्रता, स्पष्ट संवाद और कठिन निर्णयों में वैचारिक एकजुटता देती है।',
  },
  {
    id: 'gana',
    order: 6,
    nameHi: 'गण कूट',
    nameEn: 'Gana',
    maxPoints: 6,
    coreAspectHi: 'स्वभाव, जीवन-शैली एवं प्रतिक्रिया का ढंग',
    meaningHi:
      'नक्षत्र के आधार पर प्रत्येक व्यक्ति तीन गणों में से एक से संबंधित होता है — देव गण (सौम्य व आदर्शवादी), मनुष्य गण (व्यावहारिक व संतुलित), और राक्षस गण (प्रखर, स्वतंत्र व निर्णायक)। गण कूट दैनिक व्यवहार और स्वभाव की संगति मापता है।',
    scoringRuleHi:
      'समान गण पर 6/6 अंक, देव-मनुष्य के बीच 5 या 6 अंक, जबकि देव-राक्षस या मनुष्य-राक्षस संयोजन में 0 से 1 अंक मिलते हैं।',
    practicalImpactHi:
      'उत्तम गण तालमेल दैनिक दिनचर्या, सामाजिक व्यवहार और तनाव के समय सहज प्रतिक्रिया सुनिश्चित करता है।',
  },
  {
    id: 'bhakoot',
    order: 7,
    nameHi: 'भकूट कूट',
    nameEn: 'Bhakoot',
    maxPoints: 7,
    coreAspectHi: 'भावनात्मक गहराई, पारिवारिक सुख एवं आर्थिक स्थिरता',
    meaningHi:
      'भकूट कूट दोनों की चन्द्र राशियों की परस्पर दूरी (1/1, 1/7, 3/11, 4/10 शुभ; जबकि 2/12, 5/9, 6/8 विशेष विचारणीय) के आधार पर पारिवारिक समृद्धि, भावनात्मक स्थिरता और दीर्घकालिक जीवन-प्रवाह का आकलन करता है।',
    scoringRuleHi:
      'शुभ राशि-संबंध होने पर सीधे 7/7 अंक मिलते हैं। 2/12, 5/9 या 6/8 स्थिति में 0 अंक होते हैं, किंतु राशि स्वामी मित्र होने पर शास्त्रीय भकूट परिहार लागू होता है।',
    practicalImpactHi:
      'अधिक भार (7 अंक) वाला यह कूट घर की सुख-शांति, भावनात्मक सुरक्षा और साझा समृद्धि का आधार है।',
  },
  {
    id: 'nadi',
    order: 8,
    nameHi: 'नाड़ी कूट',
    nameEn: 'Nadi',
    maxPoints: 8,
    coreAspectHi: 'स्वास्थ्य, जीवन-शक्ति (प्राण ऊर्जा) एवं संतति कल्याण',
    meaningHi:
      'अष्टकूट में सर्वाधिक महत्व (8 अंक) रखने वाला नाड़ी कूट आयुर्वेदिक त्रिदोष सिद्धांत — आदि (वात), मध्य (पित्त) और अंत्य (कफ) नाड़ी — पर आधारित है। यह दंपति के शारीरिक संतुलन, रोग-प्रतिरोधक क्षमता और वंश-वृद्धि की अनुकूलता बताता है।',
    scoringRuleHi:
      'दोनों की नाड़ी भिन्न होने पर पूर्ण 8/8 अंक मिलते हैं। समान नाड़ी होने पर 0 अंक (नाड़ी दोष) माना जाता है, यद्यपि भिन्न राशि या भिन्न चरण होने पर कई शास्त्रीय परिहार मान्य हैं।',
    practicalImpactHi:
      'भिन्न नाड़ी होने से दोनों की जीवन-ऊर्जा एक-दूसरे की कमी को पूर्ण करती है और स्वास्थ्य-संतुलन सुदृढ़ रहता है।',
  },
];

type TermFilter = 'all' | 'strong' | 'watch';

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

export const VedicCompatibilityTermsSection: React.FC<
  VedicCompatibilityTermsSectionProps
> = ({ report, onSelectKoota }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<TermFilter>('all');

  const kootaById = useMemo(
    () => new Map(report.kootas.map((k) => [k.id, k])),
    [report.kootas]
  );

  const filteredTerms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return VEDIC_KOOTA_TERMS.filter((term) => {
      const live = kootaById.get(term.id);
      if (filterMode === 'strong' && live?.status !== 'uttam') return false;
      if (filterMode === 'watch' && live?.status === 'uttam') return false;
      if (!q) return true;
      return (
        term.nameHi.toLowerCase().includes(q) ||
        term.nameEn.toLowerCase().includes(q) ||
        term.coreAspectHi.toLowerCase().includes(q) ||
        term.meaningHi.toLowerCase().includes(q)
      );
    });
  }, [searchTerm, filterMode, kootaById]);

  return (
    <section
      id="vedic-compatibility-terms"
      aria-labelledby="vedic-compatibility-terms-heading"
      className="mt-8 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>वैदिक अनुकूलता शब्दावली · Vedic Compatibility Terms</span>
          </p>
          <h3
            id="vedic-compatibility-terms-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]"
          >
            अष्टकूट के ८ प्रमुख पारिभाषिक शब्द और अंक-गणना समझें
          </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            वर्ण (Varna) से नाड़ी (Nadi) तक प्रत्येक वैदिक शब्द का सरल अर्थ, अधिकतम अंक-भार और {report.person1.name} ↔ {report.person2.name} के वर्तमान स्कोर से सीधा संबंध
          </p>
        </div>

        {/* Search & Quick Filter */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#645B50] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Varna, Nadi, भकूट खोजें..."
              aria-label="वैदिक अनुकूलता शब्द खोजें"
              className="w-48 sm:w-56 pl-8 pr-3 py-1.5 min-h-[36px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814] placeholder:text-[#8C8175]"
            />
          </div>

          <div
            role="group"
            aria-label="शब्दावली फ़िल्टर"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            {(
              [
                { id: 'all' as const, label: 'सभी (8)' },
                { id: 'strong' as const, label: 'सबल' },
                { id: 'watch' as const, label: 'ध्यान दें' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-2.5 py-1.5 min-h-[32px] text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === tab.id
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 8-Term Editorial Glossary Grid */}
      {filteredTerms.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTerms.map((term) => {
            const liveKoota = kootaById.get(term.id);
            const obtained = liveKoota?.obtained ?? 0;
            const pct =
              term.maxPoints > 0
                ? Math.round((obtained / term.maxPoints) * 100)
                : 0;
            const statusColor =
              liveKoota?.status === 'uttam'
                ? 'text-[#1B6B46]'
                : liveKoota?.status === 'madhyam' ||
                  liveKoota?.status === 'parihar'
                ? 'text-[#8A5A12]'
                : 'text-[#9F2B2B]';
            const barHex =
              liveKoota?.status === 'uttam'
                ? '#1B6B46'
                : liveKoota?.status === 'madhyam' ||
                  liveKoota?.status === 'parihar'
                ? '#B57B1B'
                : '#9F2B2B';

            return (
              <article
                key={term.id}
                className="p-4 sm:p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2.5">
                  {/* Top Row: Bilingual Name + Live Couple Score */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
                        0{term.order} · अधिकतम {term.maxPoints} गुण (
                        {Math.round((term.maxPoints / 36) * 100)}% भार)
                      </p>
                      <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
                        {term.nameHi}{' '}
                        <span className="font-sans text-sm font-medium text-[#645B50]">
                          ({term.nameEn})
                        </span>
                      </h4>
                      <p className="text-xs font-medium text-[#B83B1D] mt-0.5">
                        {term.coreAspectHi}
                      </p>
                    </div>

                    {liveKoota && (
                      <div className="text-right shrink-0">
                        <p
                          className={`font-mono text-sm font-bold tabular-nums ${statusColor}`}
                        >
                          {formatScore(obtained)} / {term.maxPoints}
                        </p>
                        <p className={`text-[10px] font-semibold ${statusColor}`}>
                          {liveKoota.statusLabelHi}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Proportional Score Bar */}
                  <div className="h-1 w-full bg-[#F3EFE7] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: barHex }}
                    />
                  </div>

                  {/* Meaning & Scoring Rule */}
                  <p className="text-xs text-[#1C1814] leading-relaxed">
                    {term.meaningHi}
                  </p>

                  <div className="p-2.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded space-y-1 text-[11px]">
                    <p className="text-[#645B50] leading-relaxed">
                      <strong className="text-[#1C1814] font-semibold">
                        अंक-गणना नियम:
                      </strong>{' '}
                      {term.scoringRuleHi}
                    </p>
                    <p className="text-[#645B50] leading-relaxed">
                      <strong className="text-[#1C1814] font-semibold">
                        व्यावहारिक प्रभाव:
                      </strong>{' '}
                      {term.practicalImpactHi}
                    </p>
                  </div>
                </div>

                {/* Live Couple Match Context + Jump Action */}
                {liveKoota && (
                  <div className="pt-2.5 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#645B50]">
                      आपका संयोग:{' '}
                      <strong className="text-[#1C1814] font-medium">
                        {liveKoota.person1ValueHi} ↔ {liveKoota.person2ValueHi}
                      </strong>
                    </span>

                    {onSelectKoota && (
                      <button
                        type="button"
                        onClick={() => onSelectKoota(term.id)}
                        className="inline-flex items-center gap-1 font-semibold text-[#B83B1D] hover:text-[#932D15] cursor-pointer whitespace-nowrap"
                      >
                        <span>विस्तृत कार्ड देखें</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 py-5 text-center text-xs text-[#645B50] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          आपकी खोज या फ़िल्टर के अनुरूप कोई वैदिक शब्द नहीं मिला।
        </p>
      )}

      {/* Quick 3-Point Score Interpretation Reference */}
      <div className="mt-5 pt-4 border-t border-[#E4DDD1] grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
        <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>३६-गुण मानक पैमाना (36-Point Scale)</span>
          </p>
          <p className="mt-1 text-[#645B50] leading-relaxed">
            सभी ८ कूटों का कुल योग 1+2+3+4+5+6+7+8 = <strong className="text-[#1C1814]">36 गुण</strong> होता है। शास्त्रीय रूप से 18+ गुण स्वीकार्य, 24+ उत्तम और 32+ अति-उत्तम माने जाते हैं।
          </p>
        </div>

        <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          <p className="font-semibold text-[#8A5A12] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>परिहार / दोष-भंग (Classical Exceptions)</span>
          </p>
          <p className="mt-1 text-[#645B50] leading-relaxed">
            भकूट या नाड़ी में 0 अंक आने पर भी यदि राशि स्वामी मित्र हों, नक्षत्र चरण भिन्न हों या गुरु-शुक्र बलवान हों, तो शास्त्रीय परिहार से नकारात्मक प्रभाव स्वतः शांत हो जाता है।
          </p>
        </div>

        <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          <p className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>षड्बल व अष्टकवर्ग की भूमिका</span>
          </p>
          <p className="mt-1 text-[#645B50] leading-relaxed">
            अष्टकूट केवल चन्द्र-नक्षत्र पर आधारित है; सटीक निर्णय हेतु दोनों की कुंडली में ग्रह-बल (षड्बल), सप्तम भाव और अष्टकवर्ग बिंदुओं का समन्वय देखना श्रेष्ठ रहता है।
          </p>
        </div>
      </div>
    </section>
  );
};
