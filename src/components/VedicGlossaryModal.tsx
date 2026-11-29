import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search, X } from 'lucide-react';

export type WorkspaceTabId =
  | 'home'
  | 'panchang'
  | 'kundali'
  | 'pooja'
  | 'jyotish'
  | 'settings';

interface GlossaryItem {
  id: string;
  termHi: string;
  category: 'panchang' | 'muhurat' | 'kundali';
  categoryLabelHi: string;
  simpleMeaningHi: string;
  howToUseHi: string;
  targetTab: WorkspaceTabId;
  targetSectionId: string;
}

const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    id: 'tithi',
    termHi: 'तिथि (Tithi)',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    simpleMeaningHi: 'सूर्य और चन्द्रमा के बीच हर 12 डिग्री के अंतर से एक तिथि बनती है। एक महीने में शुक्ल पक्ष और कृष्ण पक्ष की 30 तिथियाँ होती हैं।',
    howToUseHi: 'एकादशी, पूर्णिमा, प्रदोष और शुभ कार्यों के चयन के लिए सबसे पहले तिथि देखी जाती है।',
    targetTab: 'panchang',
    targetSectionId: 'vaidik-panchang',
  },
  {
    id: 'nakshatra',
    termHi: 'नक्षत्र (Nakshatra)',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    simpleMeaningHi: 'आकाश में चन्द्रमा जिस तारा-समूह के सामने से गुजरता है, वह नक्षत्र कहलाता है। कुल 27 नक्षत्र होते हैं।',
    howToUseHi: 'जन्म नक्षत्र से स्वभाव, नामाक्षर और विंशोत्तरी दशा तय होती है; पुष्य व रोहिणी जैसे नक्षत्र खरीदारी हेतु श्रेष्ठ हैं।',
    targetTab: 'jyotish',
    targetSectionId: 'chandra-gochar',
  },
  {
    id: 'yoga-karana',
    termHi: 'योग एवं करण',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    simpleMeaningHi: 'सूर्य और चन्द्र की संयुक्त स्थिति से 27 योग बनते हैं, जबकि तिथि का आधा भाग करण कहलाता है।',
    howToUseHi: 'योग दिन के समग्र परिणाम और करण कार्य की गति व व्यावहारिक सफलता का संकेत देते हैं।',
    targetTab: 'panchang',
    targetSectionId: 'panchang-bodh',
  },
  {
    id: 'abhijit',
    termHi: 'अभिजित मुहूर्त',
    category: 'muhurat',
    categoryLabelHi: 'शुभ समय',
    simpleMeaningHi: 'दोपहर के मध्य लगभग 48 मिनट का अत्यंत शुभ समय, जिसे भगवान विष्णु का प्रिय मुहूर्त माना जाता है।',
    howToUseHi: 'यदि किसी दिन अन्य शुभ मुहूर्त न मिल पाए, तो महत्वपूर्ण कार्य की शुरुआत अभिजित मुहूर्त में की जा सकती है।',
    targetTab: 'panchang',
    targetSectionId: 'shubh-muhurat',
  },
  {
    id: 'rahu-kaal',
    termHi: 'राहुकाल (वर्ज्य समय)',
    category: 'muhurat',
    categoryLabelHi: 'सावधानी',
    simpleMeaningHi: 'सूर्योदय से सूर्यास्त के बीच प्रतिदिन लगभग डेढ़ घंटे का ऐसा समय जब नए शुभ कार्य शुरू करने से बचा जाता है।',
    howToUseHi: 'नया अनुबंध, यात्रा आरंभ या निवेश राहुकाल के बाद करें; पहले से चल रहे सामान्य काम जारी रख सकते हैं।',
    targetTab: 'panchang',
    targetSectionId: 'surya-chakra',
  },
  {
    id: 'choghadiya',
    termHi: 'चौघड़िया (अमृत, शुभ, लाभ, चर)',
    category: 'muhurat',
    categoryLabelHi: 'शुभ समय',
    simpleMeaningHi: 'दिन और रात को 8-8 बराबर हिस्सों (लगभग 90 मिनट) में बाँटकर हर खंड की शुभता बताई जाती है।',
    howToUseHi: 'तुरंत यात्रा, दुकान खोलने या खरीदारी के लिए अमृत, शुभ, लाभ या चर चौघड़िया चुनना सबसे सरल तरीका है।',
    targetTab: 'panchang',
    targetSectionId: 'shubh-muhurat',
  },
  {
    id: 'hora',
    termHi: 'ग्रह होरा (Planetary Hora)',
    category: 'muhurat',
    categoryLabelHi: 'शुभ समय',
    simpleMeaningHi: 'दिन के हर लगभग 1 घंटे पर सात ग्रहों (सूर्य से शनि) में से किसी एक का विशेष प्रभाव रहता है।',
    howToUseHi: 'बृहस्पति व शुक्र होरा शुभ कार्यों हेतु, बुध होरा व्यापार-शिक्षा हेतु और सूर्य होरा राजकीय कार्यों हेतु उत्तम है।',
    targetTab: 'panchang',
    targetSectionId: 'graha-hora',
  },
  {
    id: 'lagna',
    termHi: 'लग्न एवं 12 भाव (जन्म कुंडली)',
    category: 'kundali',
    categoryLabelHi: 'जन्म कुंडली',
    simpleMeaningHi: 'आपके जन्म के ठीक समय और स्थान पर पूर्वी क्षितिज में उगने वाली राशि को लग्न (प्रथम भाव) कहते हैं।',
    howToUseHi: 'कुंडली के 12 घर (भाव) जीवन के 12 अलग-अलग क्षेत्र — जैसे व्यक्तित्व, धन, परिवार, करियर और विवाह — दिखाते हैं।',
    targetTab: 'kundali',
    targetSectionId: 'janam-kundali',
  },
  {
    id: 'navamsha',
    termHi: 'नवांश कुंडली (D9)',
    category: 'kundali',
    categoryLabelHi: 'जन्म कुंडली',
    simpleMeaningHi: 'हर राशि को 9 सूक्ष्म भागों में बाँटकर बनने वाली कुंडली, जो ग्रहों की वास्तविक आंतरिक शक्ति और दांपत्य जीवन को दर्शाती है।',
    howToUseHi: 'लग्न कुंडली के साथ नवांश देखने से पता चलता है कि कोई ग्रह समय के साथ कितना मज़बूत फल देगा।',
    targetTab: 'kundali',
    targetSectionId: 'janam-kundali',
  },
  {
    id: 'manglik-sadesati',
    termHi: 'मांगलिक योग व शनि साढ़ेसाती',
    category: 'kundali',
    categoryLabelHi: 'जन्म कुंडली',
    simpleMeaningHi: 'लग्न से विशेष भावों में मंगल होने को मांगलिक योग और जन्म चन्द्र राशि के आसपास शनि के गोचर को साढ़ेसाती कहते हैं।',
    howToUseHi: 'इनसे डरने की आवश्यकता नहीं होती — ये केवल ऊर्जा, धैर्य और अनुशासन को सही दिशा देने का संकेत देते हैं।',
    targetTab: 'kundali',
    targetSectionId: 'janam-kundali',
  },
  {
    id: 'dasha',
    termHi: 'विंशोत्तरी दशा (महादशा व अंतर्दशा)',
    category: 'kundali',
    categoryLabelHi: 'जन्म कुंडली',
    simpleMeaningHi: 'जन्म के समय चन्द्रमा के नक्षत्र से शुरू होने वाला 120 वर्षों का ग्रह समय-चक्र, जो बताता है अभी किस ग्रह का समय चल रहा है।',
    howToUseHi: 'यह समझने में मदद मिलती है कि जीवन के वर्तमान चरण में शिक्षा, करियर या अध्यात्म में से किस पर ध्यान देना श्रेष्ठ है।',
    targetTab: 'kundali',
    targetSectionId: 'vimshottari-dasha',
  },
  {
    id: 'tarabala',
    termHi: 'ताराबल व चन्द्रबल (पंचांग अनुकूलता)',
    category: 'kundali',
    categoryLabelHi: 'जन्म कुंडली',
    simpleMeaningHi: 'आपके जन्म नक्षत्र और जन्म राशि से आज के नक्षत्र व चन्द्रमा की दूरी गिनकर आज का दिन आपके लिए कितना अनुकूल है, यह जाना जाता है।',
    howToUseHi: 'दंपति या व्यापारिक साझेदार मिलकर कोई निर्णय लेने से पहले दोनों का संयुक्त अनुकूल समय देख सकते हैं।',
    targetTab: 'kundali',
    targetSectionId: 'panchang-anukulta',
  },
];

interface VedicGlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToSection: (tab: WorkspaceTabId, sectionId: string) => void;
}

export const VedicGlossaryModal: React.FC<VedicGlossaryModalProps> = ({
  isOpen,
  onClose,
  onJumpToSection,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'panchang' | 'muhurat' | 'kundali'>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.termHi.toLowerCase().includes(q) ||
        item.simpleMeaningHi.toLowerCase().includes(q) ||
        item.howToUseHi.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1814]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg max-w-3xl w-full max-h-[86vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#FFFFFF] border-b border-[#E4DDD1] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="glossary-modal-title" className="font-display text-xl text-[#1C1814]">
                पंचांग और कुंडली कैसे समझें?
              </h2>
              <p className="text-xs text-[#645B50]">
                सभी वैदिक शब्दों का सरल, बोलचाल की हिंदी में परिचय
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#645B50] hover:text-[#1C1814] hover:bg-[#F3EFE7] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Category Controls */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#645B50] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="कोई शब्द खोजें (जैसे: तिथि, लग्न, राहुकाल, दशा)..."
              className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md self-start">
            {(
              [
                { id: 'all', label: 'सभी' },
                { id: 'panchang', label: 'पंचांग' },
                { id: 'muhurat', label: 'मुहूर्त' },
                { id: 'kundali', label: 'कुंडली' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  category === c.id
                    ? 'bg-[#B83B1D] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Glossary Cards List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {filtered.length === 0 ? (
            <p className="text-sm text-[#645B50] text-center py-8">
              इस खोज के लिए कोई शब्द नहीं मिला। कृपया अन्य शब्द आज़माएँ।
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg text-[#1C1814]">{item.termHi}</h3>
                      <span className="text-xs text-[#B83B1D] font-medium whitespace-nowrap">
                        {item.categoryLabelHi}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#1C1814] leading-relaxed">
                      {item.simpleMeaningHi}
                    </p>
                    <p className="mt-2 text-xs text-[#645B50] leading-relaxed">
                      <strong className="text-[#1C1814] font-medium">उपयोग:</strong> {item.howToUseHi}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToSection(item.targetTab, item.targetSectionId);
                    }}
                    className="mt-3 pt-2.5 border-t border-[#E4DDD1] inline-flex items-center gap-1 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer"
                  >
                    <span>इसे ऐप में खोलें</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
