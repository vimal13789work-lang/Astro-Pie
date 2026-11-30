import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Home,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { WorkspaceTabId } from './VedicGlossaryModal';

export interface QuickJumpDestination {
  id: string;
  titleHi: string;
  subtitleHi: string;
  categoryHi: string;
  tab: WorkspaceTabId;
  sectionId: string;
  /** Keywords (Hindi + Romanized transliteration for easy typing on any keyboard) */
  keywords: string;
}

export const QUICK_JUMP_DESTINATIONS: QuickJumpDestination[] = [
  {
    id: 'jump-rahu',
    titleHi: 'राहुकाल, शुभ मुहूर्त व चौघड़िया',
    subtitleHi: 'अभिजित मुहूर्त, ब्रह्म मुहूर्त, अमृत काल और वर्ज्य राहुकाल',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'shubh-muhurat',
    keywords: 'राहुकाल rahu kaal muhurat मुहूर्त abhijit अभिजित choghadiya चौघड़िया shubh शुभ',
  },
  {
    id: 'jump-rashifal',
    titleHi: 'आज का दैनिक राशिफल',
    subtitleHi: 'आपकी जन्म राशि पर आधारित व्यक्तिगत दैनिक मार्गदर्शन',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'dainik-rashifal',
    keywords: 'राशिफल rashifal horoscope rashi राशि आज का दिन',
  },
  {
    id: 'jump-surya-chakra',
    titleHi: 'सूर्य चक्र व मुहूर्त घड़ी',
    subtitleHi: 'सूर्योदय से सूर्यास्त का इंटरैक्टिव दैनिक चक्र',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'surya-chakra',
    keywords: 'सूर्य चक्र surya chakra dial sunrise सूर्योदय सूर्यास्त',
  },
  {
    id: 'jump-hora',
    titleHi: 'दैनिक ग्रह होरा तालिका',
    subtitleHi: 'प्रत्येक घंटे का स्वामी ग्रह और उपयुक्त कार्य',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'graha-hora',
    keywords: 'होरा hora graha ग्रह समय',
  },
  {
    id: 'jump-panchang-table',
    titleHi: 'संपूर्ण पंचांग तालिका (तिथि, नक्षत्र, योग, करण)',
    subtitleHi: 'पाँचों अंगों का विस्तृत विवरण और समाप्ति समय',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'panchang-talika',
    keywords: 'पंचांग panchang tithi तिथि nakshatra नक्षत्र yoga योग karana करण तालिका',
  },
  {
    id: 'jump-kundali-dashboard',
    titleHi: 'व्यक्तिगत कुंडली डैशबोर्ड व तत्व संतुलन',
    subtitleHi: 'जन्म विवरण, तत्व चक्र, अष्टकवर्ग ग्राफ़ और डैशबोर्ड सेटिंग्स',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'kundali-dashboard-hub',
    keywords: 'कुंडली kundali dashboard डैशबोर्ड तत्व tattva elemental balance birth profile',
  },
  {
    id: 'jump-jyotish-acharya-qa',
    titleHi: 'आचार्य ज्योतिष प्रश्नोत्तरी (कुंडली, दशा व गोचर आधारित)',
    subtitleHi: 'आपकी सक्रिय जन्म कुंडली, महादशा, योग, दोष और आज के पंचांग पर आधारित व्यक्तिगत प्रश्नोत्तरी',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'jyotish-acharya-qa',
    keywords: 'आचार्य प्रश्नोत्तरी acharya qa jyotish question answer प्रश्न उत्तर kundali dasha gochar सलाह guidance career marriage',
  },
  {
    id: 'jump-kundali-chart',
    titleHi: 'लग्न (D1), नवांश (D9) व ग्रह दृष्टि चक्र',
    subtitleHi: 'उत्तर व दक्षिण भारतीय जन्म कुंडली और सरल कुंडली फल',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'janam-kundali',
    keywords: 'लग्न lagna navamsha नवांश d1 d9 chart चक्र drishti दृष्टि',
  },
  {
    id: 'jump-varga-chalit',
    titleHi: 'वर्ग कुंडली (D10, D9, D7, D2) एवं भाव चलित तुलना',
    subtitleHi: 'दशमांश (करियर), सप्तांश (संतान), होरा (धन), नवांश व भाव चलित की आमने-सामने तुलना',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'varga-chalit-charts',
    keywords: 'वर्ग कुंडली varga d10 dashamsha दशमांश d7 saptamsha सप्तांश d2 hora होरा bhava chalit भाव चलित vargottama वर्गोत्तम career wealth progeny',
  },
  {
    id: 'jump-varshaphal-prashna',
    titleHi: 'ताजिक वर्षफल (वार्षिक कुंडली) व तत्काल प्रश्न कुंडली',
    subtitleHi: 'किसी भी जन्मदिन वर्ष का सूर्य-प्रवेश वर्षफल, मुंथा, मुद्दा दशा तथा १-टैप तात्कालिक प्रश्न कुंडली',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'varshaphal-prashna',
    keywords: 'वर्षफल varshaphal tajika ताजिक solar return muntha मुंथा varshesh वर्षेश mudda dasha मुद्दा दशा prashna kundali प्रश्न कुंडली horary urgent question',
  },
  {
    id: 'jump-baby-name-finder',
    titleHi: 'वैदिक नामकरण संस्कार — शिशु नाम खोजक (Baby Name Finder)',
    subtitleHi: 'जन्म नक्षत्र व चरण के सटीक शुभ नामाक्षर से संस्कृत व हिंदी शिशु नाम और पसंदीदा सूची',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'baby-name-finder',
    keywords: 'नामकरण संस्कार namakaran baby name finder शिशु नाम नक्षत्र अक्षर syllable nakshatra pada boy girl sanskrit hindi',
  },
  {
    id: 'jump-pitra-dosh-analysis',
    titleHi: 'पितृ दोष सूक्ष्म विश्लेषण (Pitra Dosh Analysis)',
    subtitleHi: '८-सूत्रीय जन्म कुंडली पितृ दोष परीक्षण, शुभ रक्षक योग और तर्पण, श्राद्ध व वैदिक पितृ शांति उपाय',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'pitra-dosh-analysis',
    keywords: 'पितृ दोष pitra dosh tarpan तर्पण shradh श्राद्ध pind daan पिंडदान ancestors पूर्वज amavasya अमावस्या mantra मंत्र',
  },
  {
    id: 'jump-ashtakavarga',
    titleHi: 'अष्टकवर्ग चक्र (३३७ बिंदु)',
    subtitleHi: '१२ भावों का सर्वाष्टकवर्ग व भिन्नाष्टकवर्ग बल विश्लेषण',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'ashtakavarga-chakra',
    keywords: 'अष्टकवर्ग ashtakavarga bindu बिंदु strength शक्ति',
  },
  {
    id: 'jump-ashtakavarga-rec',
    titleHi: 'अष्टकवर्ग अनुशंसा (चन्द्र राशि एवं शुभ कार्य सुझाव)',
    subtitleHi: 'आपकी जन्म (चन्द्र) राशि के सर्वाष्टकवर्ग स्कोर और भाव-बल के अनुसार अनुकूल शुभ कार्य',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'ashtakavarga-recommendation',
    keywords: 'अष्टकवर्ग अनुशंसा चन्द्र राशि शुभ कार्य ashtakavarga recommendation moon sign sarvashtakavarga auspicious activities bindu बिंदु',
  },
  {
    id: 'jump-ashtakavarga-detailed-report',
    titleHi: 'अष्टकवर्ग विस्तृत रिपोर्ट (१२ भाव मानक तुलना व व्याख्या)',
    subtitleHi: 'प्रत्येक भाव के सर्वाष्टकवर्ग बिंदु, २८-बिंदु मानक से अंतर, सबल पक्ष, सुधार क्षेत्र और सप्तग्रह योगदान',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'ashtakavarga-detailed-report',
    keywords: 'अष्टकवर्ग विस्तृत रिपोर्ट ashtakavarga detailed report baseline 28 sarvashtakavarga strengths weaknesses 12 houses मानक तुलना',
  },
  {
    id: 'jump-lal-kitab-eastern',
    titleHi: 'लाल किताब, प्राच्य ज्योतिष व जन्म कुंडली विश्लेषण',
    subtitleHi: 'पक्का घर, नेक/बद ग्रह, ५ कर्म-ऋण, प्राच्य राशि-तत्व व १२-भाव शुभ-अशुभ, व्यवहार सुधार एवं घरेलू उपाय',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'lal-kitab-eastern-analysis',
    keywords: 'लाल किताब lal kitab eastern astrology प्राच्य ज्योतिष birth chart जन्म कुंडली good bad remedy home remedies घरेलू उपाय rin ऋण behaviour व्यवहार',
  },
  {
    id: 'jump-ashtakavarga-trends',
    titleHi: 'अष्टकवर्ग शक्ति प्रवृत्ति (12-भाव लाइन ग्राफ़)',
    subtitleHi: '१२ भावों में ग्रह-सहयोग के शिखर, उतार–चढ़ाव व जीवन संभावना प्रवाह रेखा',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'ashtakavarga-strength-trends',
    keywords: 'अष्टकवर्ग शक्ति प्रवृत्ति ashtakavarga strength trends line chart रेखा ग्राफ़ trajectory प्रवाह peak शिखर',
  },
  {
    id: 'jump-ashtakavarga-radar',
    titleHi: 'अष्टकवर्ग प्रदर्शन रडार (१२-भाव बनाम आदर्श २८)',
    subtitleHi: '१२ भावों का रडार चार्ट और आदर्श २८-बिंदु औसत तुलना स्विच',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'ashtakavarga-performance-radar',
    keywords: 'अष्टकवर्ग रडार ashtakavarga performance analysis radar chart आदर्श ideal toggle तुलना 12 houses',
  },
  {
    id: 'jump-manglik-dosh',
    titleHi: 'मांगलिक दोष, कालसर्प व अन्य दोष जाँच',
    subtitleHi: 'कुंडली के प्रमुख दोषों का परीक्षण और सरल वैदिक उपाय',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'kundali-dosh',
    keywords: 'मांगलिक manglik dosh दोष kalsarpa कालसर्प pitra पितृ remedy उपाय',
  },
  {
    id: 'jump-remedies-dashboard',
    titleHi: 'व्यक्तिगत उपाय डैशबोर्ड (Remedies Dashboard)',
    subtitleHi: 'दशा–भुक्ति, ग्रह, जन्म नक्षत्र व सक्रिय दोष के उपाय, बीज मंत्र, जीवनशैली व साप्ताहिक सारणी एक साथ',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'remedies-dashboard',
    keywords: 'उपाय डैशबोर्ड remedies dashboard dasha bhukti दशा भुक्ति mantra मंत्र lifestyle जीवनशैली graha ग्रह nakshatra नक्षत्र dosh दोष plan checklist weekly',
  },
  {
    id: 'jump-graha-nakshatra-remedies',
    titleHi: 'प्रबल व कमज़ोर ग्रह, नक्षत्र व दोष — व्यवहार, परिवेश, उपाय व सावधानियाँ',
    subtitleHi: 'प्रबल व कमज़ोर ग्रह, जन्म नक्षत्र और दोष का स्वभाव व वातावरण पर प्रभाव, घरेलू उपाय एवं सावधानियाँ',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'graha-nakshatra-remedies',
    keywords: 'प्रबल ग्रह कमज़ोर ग्रह powerful strong weak low power graha planet behaviour व्यवहार environment वातावरण परिवेश precaution सावधानी home remedies घरेलू उपाय nakshatra नक्षत्र dosha दोष',
  },
  {
    id: 'jump-yogas',
    titleHi: 'सक्रिय कुंडली योग (गजकेसरी, बुधादित्य आदि)',
    subtitleHi: '१२ प्रमुख वैदिक राजयोग व धनयोग की जाँच',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'kundali-yogas',
    keywords: 'योग yoga gajakesari गजकेसरी rajyoga राजयोग',
  },
  {
    id: 'jump-dasha',
    titleHi: 'विंशोत्तरी महादशा–भुक्ति चक्र, व्यवहार प्रभाव व जीवनशैली',
    subtitleHi: '१२०-वर्षीय महादशा–भुक्ति चयन, विस्तृत व्यवहार प्रभाव, दैनिक जीवनशैली सुझाव और उपाय डैशबोर्ड जुड़ाव',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'vimshottari-dasha',
    keywords: 'दशा dasha bhukti भुक्ति mahadasha महादशा antardasha अन्तर्दशा vimshottari विंशोत्तरी behaviour व्यवहार lifestyle जीवनशैली remedies उपाय',
  },
  {
    id: 'jump-dasha-behavioral-impact',
    titleHi: 'दशा व्यवहार प्रभाव कार्ड (Dasha Behavioral Impact)',
    subtitleHi: 'वर्तमान दशा–भुक्ति हेतु व्यवहारिक परिवर्तन, भावनात्मक प्रवृत्तियाँ, व्यावसायिक दृष्टिकोण व उपाय डैशबोर्ड सिंक',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'dasha-bhukti-behaviour-lifestyle',
    keywords: 'दशा व्यवहार प्रभाव dasha behavioral impact behavioural shifts emotional tendencies भावनात्मक professional outlook करियर व्यावसायिक remedies cross reference',
  },
  {
    id: 'jump-dasha-chart',
    titleHi: 'दशा प्रगति एवं समयरेखा वितरण चार्ट',
    subtitleHi: 'महादशा, अन्तर्दशा व प्रत्यन्तर्दशा का इंटरैक्टिव Recharts कालक्रम वितरण ग्राफ़',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'dasha-progress-chart',
    keywords: 'दशा चार्ट dasha chart progress graph recharts महादशा अन्तर्दशा प्रत्यन्तर्दशा pratyantardasha distribution वितरण',
  },
  {
    id: 'jump-dasha-phala',
    titleHi: 'सक्रिय दशा फल शिक्षिका (Phala)',
    subtitleHi: 'कुंडली भाव, स्वामित्व, ग्रह बल व पारस्परिक अक्ष पर आधारित महादशा–अन्तर्दशा जीवन प्रभाव',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'dasha-phala-education',
    keywords: 'दशा फल dasha phala प्रभाव influence education शिक्षिका mahadasha antardasha महादशा अन्तर्दशा placement भाव स्वामित्व',
  },
  {
    id: 'jump-gochar',
    titleHi: 'गोचर समयरेखा व १२-मासीय हीटमैप',
    subtitleHi: 'शनि, गुरु व अन्य सप्तग्रहों का वर्तमान और आगामी १२ माह का गोचर',
    categoryHi: 'कुंडली',
    tab: 'kundali',
    sectionId: 'gochar-timeline',
    keywords: 'गोचर gochar transit heatmap हीटमैप shani शनि guru गुरु sade sati साढ़ेसाती',
  },
  {
    id: 'jump-muhurat-month-search',
    titleHi: 'मासिक शुभ मुहूर्त खोज (विवाह, गृह प्रवेश, वाहन, व्यापार)',
    subtitleHi: 'वर्तमान माह के विवाह, गृह प्रवेश, वाहन, व्यापार, मुंडन व भूमि पूजन मुहूर्त तुरंत खोजें',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'muhurat-month-search',
    keywords: 'मुहूर्त खोज muhurat search vivah विवाह griha pravesh गृह प्रवेश vahan वाहन vyapar व्यापार bhoomi pujan भूमि पूजन monthly मासिक',
  },
  {
    id: 'jump-muhurat-calendar',
    titleHi: 'वैदिक मुहूर्त कैलेंडर (आगामी १२ माह — विवाह, गृह प्रवेश)',
    subtitleHi: 'विवाह, गृह प्रवेश, वाहन, व्यापार, नामकरण व भूमि पूजन के शहर-अनुसार शुभ मुहूर्त',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'vedic-muhurat-calendar',
    keywords: 'विवाह vivah marriage गृह प्रवेश griha pravesh house warming muhurat calendar मुहूर्त कैलेंडर 12 months वाहन vahan व्यापार bhoomi pujan भूमि पूजन',
  },
  {
    id: 'jump-lunar-calendar',
    titleHi: 'मासिक चन्द्र कला एवं पूर्णिमा–अमावस्या कैलेंडर',
    subtitleHi: 'हर दिन की चन्द्र कला, पूर्णिमा, अमावस्या, एकादशी व अनुष्ठान योजना',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'lunar-phase-calendar',
    keywords: 'पूर्णिमा purnima full moon अमावस्या amavasya new moon lunar calendar चन्द्र कैलेंडर',
  },
  {
    id: 'jump-milan',
    titleHi: '३६-गुण अष्टकूट मिलान व रडार ग्राफ़',
    subtitleHi: '८-कूट रडार चार्ट और मंगल दोष तुलना सहित विवाह मिलान',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'kundali-milan',
    keywords: 'गुण मिलान guna milan compatibility विवाह marriage radar रडार ashtakoota अष्टकूट',
  },
  {
    id: 'jump-milan-summary',
    titleHi: 'अनुकूलता सारांश — प्रतिशत प्रगति व शीर्ष ३ अनुकूल गुण (Compatibility Summary)',
    subtitleHi: 'कुल गुण मिलान प्रतिशत प्रगति सूचक और दोनों साथियों के बीच शीर्ष ३ सर्वाधिक अनुकूल गुणों का त्वरित सारांश',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'milan-summary',
    keywords: 'अनुकूलता सारांश मिलान सारांश compatibility summary milan summary percentage प्रतिशत progress indicator प्रगति top 3 compatible gunas शीर्ष ३ अनुकूल गुण guna milan score',
  },
  {
    id: 'jump-milan-report-summary',
    titleHi: 'मिलान रिपोर्ट सारांश (Milan Report Summary)',
    subtitleHi: '३६-गुण स्कोर गेज, ४ प्रमुख अनुकूलता स्तंभ, नाड़ी–भकूट–मंगल जाँच व संक्षिप्त ८-कूट तालिका',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'milan-report-summary',
    keywords: 'मिलान रिपोर्ट milan report summary सारांश guna milan score गुण मिलान compatibility factors अनुकूलता स्तंभ nadi bhakoot manglik download',
  },
  {
    id: 'jump-graha-power-conjunction',
    titleHi: 'ग्रह–नक्षत्र शक्ति एवं बहु-ग्रह युति क्षरण (Graha Power & Dilution)',
    subtitleHi: 'एक भाव में २+ ग्रहों का प्रभाव क्षरण, ग्रह युद्ध, अंश-अवस्था बल व नक्षत्र स्वामी मैत्री विश्लेषण',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'graha-power-conjunction',
    keywords: 'ग्रह बल graha power nakshatra power नक्षत्र शक्ति conjunction युति dilution क्षरण graha yuddha ग्रह युद्ध friend foe मित्र शत्रु avastha अवस्था',
  },
  {
    id: 'jump-partner-power-dominance',
    titleHi: 'ग्रह शक्ति विश्लेषण — षड्बल व अष्टकवर्ग साथी तुलना (Graha Power Analysis)',
    subtitleHi: 'षड्बल रूपा व अष्टकवर्ग से घरेलू (भाव २, ४, ५, ७) व पेशेवर (भाव १, ३, ६, १०, ११) क्षेत्रों में प्रभुत्व व गृह-नेतृत्व तुलना',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'partner-power-dominance',
    keywords: 'ग्रह शक्ति विश्लेषण graha power analysis shadbala षड्बल ashtakavarga अष्टकवर्ग domestic घरेलू professional पेशेवर partner power dominance प्रभुत्व boss of household गृह नेतृत्व energy match ऊर्जा सामंजस्य',
  },
  {
    id: 'jump-relationship-dynamics',
    titleHi: 'संबंध गतिशीलता — वित्त, स्वास्थ्य व निर्णय नेतृत्व (Relationship Dynamics)',
    subtitleHi: 'ग्रह-शक्ति तुलना के आधार पर वित्त, स्वास्थ्य, निर्णय-क्षमता, भावनात्मक सामंजस्य व पारिवारिक योजना में स्वाभाविक नेतृत्व',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'relationship-dynamics',
    keywords: 'संबंध गतिशीलता relationship dynamics finance वित्त health स्वास्थ्य decision making निर्णय नेतृत्व household roles गृहस्थ भूमिका graha power pdf print',
  },
  {
    id: 'jump-saved-partner-profiles',
    titleHi: 'सहेजी गई साथी एवं साझेदार प्रोफ़ाइल — १-टैप तुलना (Saved Profiles)',
    subtitleHi: 'जीवनसाथी या व्यापारिक साझेदारों की प्रोफ़ाइल खोजें, सहेजें और एक क्लिक में तुरंत मिलान करें',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'saved-partner-profiles',
    keywords: 'सहेजी प्रोफ़ाइल saved profiles search partner business associate व्यापारिक साझेदार one tap compare १ टैप तुलना',
  },
  {
    id: 'jump-compatibility-trend',
    titleHi: 'समय-अनुसार अनुकूलता प्रवृत्ति — D3 रेखा ग्राफ़ (Compatibility Trend)',
    subtitleHi: 'ऐतिहासिक बनाम भविष्य ग्रह स्थितियों (±7 दिन, ±14 दिन, ±6 माह) में गुण मिलान स्कोर का उतार–चढ़ाव',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'compatibility-trend-chart',
    keywords: 'अनुकूलता प्रवृत्ति compatibility trend over time d3 line graph रेखा ग्राफ़ historical future ऐतिहासिक भविष्य guna milan',
  },
  {
    id: 'jump-relationship-guidance',
    titleHi: 'संबंध मार्गदर्शन — वैदिक उपाय व संवाद रणनीतियाँ (Relationship Guidance Tips)',
    subtitleHi: 'गुण मिलान व ग्रह-शक्ति के आधार पर व्यक्तिगत वैदिक उपाय, संवाद नियम और संयुक्त संकल्प सूची',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'relationship-guidance-tips',
    keywords: 'संबंध मार्गदर्शन relationship guidance tips vedic remedies वैदिक उपाय communication strategies संवाद रणनीति checklist संकल्प',
  },
  {
    id: 'jump-vedic-lifestyle-planner',
    titleHi: 'वैदिक जीवनशैली साप्ताहिक योजना (Vedic Lifestyle Planner)',
    subtitleHi: 'साप्ताहिक कैलेंडर प्रारूप में संयुक्त अनुष्ठान व प्रमुख वित्तीय निर्णयों के सर्वश्रेष्ठ दिन',
    categoryHi: 'जन्म कुंडली',
    tab: 'kundali',
    sectionId: 'vedic-lifestyle-planner',
    keywords: 'वैदिक जीवनशैली योजना vedic lifestyle planner weekly calendar साप्ताहिक कैलेंडर shared rituals अनुष्ठान financial decisions वित्तीय निर्णय',
  },
  {
    id: 'jump-festivals',
    titleHi: 'आगामी वैदिक पर्व, व्रत व मासिक कैलेंडर',
    subtitleHi: 'प्रमुख त्योहार, एकादशी, प्रदोष और मासिक हिंदी कैलेंडर',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'vaidik-parva',
    keywords: 'पर्व festival व्रत vrat ekadashi एकादशी calendar कैलेंडर त्योहार',
  },
  {
    id: 'jump-moon-illumination-gauge',
    titleHi: 'चन्द्र प्रकाश प्रतिशत एवं तिथि प्रगति मापक',
    subtitleHi: 'वृत्ताकार प्रगति चक्र के साथ सजीव चन्द्र प्रकाश प्रतिशत, दृश्य चन्द्र कला और तिथि पूर्णता',
    categoryHi: 'ज्योतिष ज्ञान',
    tab: 'jyotish',
    sectionId: 'moon-illumination-gauge',
    keywords: 'चन्द्र प्रकाश moon illumination gauge circular progress तिथि tithi phase कला percentage प्रतिशत',
  },
  {
    id: 'jump-lunar-impact',
    titleHi: 'चन्द्र प्रभाव — तिथि का आध्यात्मिक एवं ध्यान महत्व',
    subtitleHi: 'वर्तमान तिथि का व्यक्तिगत ऊर्जा, मनःस्थिति, प्राणायाम और ध्यान साधना पर ज्योतिषीय प्रभाव',
    categoryHi: 'ज्योतिष ज्ञान',
    tab: 'jyotish',
    sectionId: 'lunar-impact',
    keywords: 'चन्द्र प्रभाव lunar impact tithi तिथि spiritual आध्यात्मिक meditation ध्यान energy ऊर्जा pranayama प्राणायाम mantra मंत्र',
  },
  {
    id: 'jump-gochar-rashi-impact',
    titleHi: 'गोचर राशि प्रभाव — चन्द्राष्टम एवं कण्टक शनि परीक्षण',
    subtitleHi: 'पंचांग में जन्म राशि पर वर्तमान चन्द्र व शनि गोचर का प्रभाव, चन्द्राष्टम व कण्टक शनि स्थिति',
    categoryHi: 'पंचांग',
    tab: 'panchang',
    sectionId: 'gochar-rashi-impact',
    keywords: 'गोचर राशि प्रभाव gochar rashi impact panchang पंचांग chandra ashtama चन्द्राष्टम kantaka shani कण्टक शनि janma rashi जन्म राशि saturn moon transit',
  },
  {
    id: 'jump-chandra',
    titleHi: 'चन्द्र गोचर, कला दर्शक व खगोल तथ्य',
    subtitleHi: 'वर्तमान चन्द्र कला, प्रकाश प्रतिशत और वैदिक खगोल विज्ञान',
    categoryHi: 'ज्योतिष ज्ञान',
    tab: 'jyotish',
    sectionId: 'chandra-gochar',
    keywords: 'चन्द्र moon lunar phase कला खगोल astronomy eclipse ग्रहण jyotish gyan',
  },
  {
    id: 'jump-mantra',
    titleHi: 'दैनिक मंत्र व अनुष्ठान (जप गणना एवं नित्य नियम)',
    subtitleHi: 'वार व नक्षत्र आधारित संस्कृत मंत्र, १०८ जप काउंटर और दैनिक अनुष्ठान मार्गदर्शिका',
    categoryHi: 'ज्योतिष ज्ञान',
    tab: 'jyotish',
    sectionId: 'vaidik-mantra',
    keywords: 'दैनिक मंत्र अनुष्ठान dainik mantra anushthan japa जप साधना sadhana rituals प्रार्थना jyotish gyan',
  },
  {
    id: 'jump-sadhana-tracker',
    titleHi: 'साधना प्रगति व दैनंदिनी (Tracker & Journal)',
    subtitleHi: 'दैनिक जप-पूजा प्रगति ट्रैकर एवं व्यक्तिगत वैदिक दैनंदिनी',
    categoryHi: 'ज्योतिष ज्ञान',
    tab: 'jyotish',
    sectionId: 'sadhana-progress',
    keywords: 'साधना प्रगति दैनंदिनी sadhana progress tracker vedic journal diary jyotish gyan',
  },
  {
    id: 'jump-bhakti-mantra',
    titleHi: 'संपूर्ण दैनिक पूजा मंत्र, दिनचर्या व कर्मकांड श्लोक संग्रह',
    subtitleHi: 'गणेश, गायत्री, महामृत्युंजय, पंचाक्षरी, नवार्ण, लक्ष्मी, हनुमान, कुबेर, तुलसी, सूर्य अर्घ्य, आचमन, तिलक, नैवेद्य, पुष्पांजलि व शांति पाठ',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-mantra',
    keywords: 'मंत्र श्लोक mantra shloka ganesh om gam ganapataye gayatri mahamrityunjaya om namo bhagavate vasudevaya om namah shivaya navarna lakshmi kamale hanuman karagre vasate gange cha yamune shubham karoti deep prajwalan surya arghya guru vandana bhojan brahmarpanam kshama prarthana shanti path achaman apavitrah tilak naivedya pushpanjali pradakshina bhumi vandana saraswati vidyarambham sarva mangala yatra ratri shayan kuber krishna sharanam hanuman raksha tulsi navagraha पूजा पाठ',
  },
  {
    id: 'jump-bhakti-aarti',
    titleHi: 'सभी देवी-देवताओं की संपूर्ण आरती संग्रह',
    subtitleHi: 'गणेश, शिव, जगदीश, लक्ष्मी, अम्बे, हनुमान, कुंजबिहारी, सूर्य, सरस्वती, सत्यनारायण, राम व शनि आरती',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-aarti',
    keywords: 'आरती aarti ganesh shiv lakshmi durga hanuman krishna surya saraswati satyanarayan ram shani pooja पूजा',
  },
  {
    id: 'jump-bhakti-chalisa',
    titleHi: 'चालीसा संग्रह (हनुमान, शिव, गणेश, दुर्गा, शनि)',
    subtitleHi: 'संपूर्ण श्री हनुमान चालीसा सहित प्रमुख देवताओं की चालीसा पाठ',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-chalisa',
    keywords: 'चालीसा chalisa hanuman हनुमान shiv शिव ganesh गणेश durga दुर्गा shani शनि',
  },
  {
    id: 'jump-bhakti-stuti',
    titleHi: 'संपूर्ण वैदिक स्तुति एवं प्रमुख संस्कृत स्तोत्र संग्रह',
    subtitleHi: 'गणपति अथर्वशीर्ष, ऋणहर्ता गणेश, शिव ताण्डव, रुद्राष्टकम्, बिल्वाष्टकम्, कालभैरवाष्टकम्, महिषासुरमर्दिनी, अर्गला, सिद्ध कुंजिका, कनकधारा, विष्णु सहस्रनाम, राम रक्षा, मधुराष्टकम्, नारायण कवच, आदित्य हृदय, नवग्रह व गंगा स्तोत्र',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-stuti',
    keywords: 'स्तुति stuti stotra stotram स्तोत्र संकटनाशन sankata nashana गणपति अथर्वशीर्ष ganapati atharvashirsha atharvashirsham ऋणहर्ता rinaharta श्री सूक्त shrisukt shri suktam देवी क्षमापन devi kshama शिव ताण्डव shiv tandav रुद्राष्टकम् rudrashtakam बिल्वाष्टकम् bilvashtakam कालभैरवाष्टकम् kalabhairavashtakam लिङ्गाष्टकम् lingashtakam पंचाक्षर panchakshar महिषासुरमर्दिनी mahishasuramardini अर्गला argala सिद्ध कुंजिका siddha kunjika भवानी अष्टकम् bhavani ashtakam कनकधारा kanakadhara महालक्ष्मी अष्टकम् laxmi astakam विष्णु सहस्रनाम vishnu sahasranamam राम रक्षा ram raksha मधुराष्टकम् madhurashtakam अच्युताष्टकम् achyutashtakam नारायण कवच narayana kavacham संकटमोचन हनुमानाष्टक hanumanashtak आदित्य हृदय aditya hridaya नवग्रह स्तोत्र navagraha stotram गंगा स्तोत्र ganga stotram',
  },
  {
    id: 'jump-bhakti-katha',
    titleHi: 'ग्रह–नक्षत्र एवं पौराणिक कथाएँ (कहानी)',
    subtitleHi: 'चन्द्रमा–२७ नक्षत्र, शनि देव, सूर्य रथ, राहु–केतु, ध्रुव तारा व मंगल कथा',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-katha',
    keywords: 'कथा katha कहानी kahani graha ग्रह nakshatra नक्षत्र shani शनि chandra चन्द्र rahu राहु dhruva ध्रुव',
  },
  {
    id: 'jump-bhakti-pooja',
    titleHi: 'दैनिक पूजा-पाठ विधि, षोडशोपचार व संकल्प नियम',
    subtitleHi: 'पंचोपचार व षोडशोपचार १६-चरण पूजन, संकल्प नियम, वार पूजा एवं क्षमा प्रार्थना',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-pooja',
    keywords: 'पूजा पाठ pooja paath vidhi विधि षोडशोपचार shodashopachar संकल्प sankalpa samagri सामग्री क्षमा प्रार्थना kshama prarthana',
  },
  {
    id: 'jump-pooja-sankalp',
    titleHi: 'व्यक्तिगत पूजा संकल्प जनरेटर (संवत्सर, तिथि, नक्षत्र, गोत्र)',
    subtitleHi: 'आज के जीवंत पंचांग, आपके नाम व गोत्र से तुरंत शुद्ध संस्कृत एवं हिंदी पूजा संकल्प तैयार करें',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'pooja-sankalp-generator',
    keywords: 'संकल्प sankalp sankalpa gotra गोत्र pooja पूजा vidhi sanskrit संस्कृत audio',
  },
  {
    id: 'jump-pooja-timer',
    titleHi: 'अनुष्ठान टाइमर व ध्यान ध्वनि-परिवेश (Ritual Timer & Dhyana Soundscape)',
    subtitleHi: 'दैनिक जप व ध्यान हेतु काउंटडाउन टाइमर, ॐ नाद, मंदिर घंटानाद व सरिता प्रवाह परिवेश ध्वनि सहित',
    categoryHi: 'पूजा-पाठ',
    tab: 'pooja',
    sectionId: 'bhakti-sangrah',
    keywords: 'टाइमर ritual timer countdown जप ध्यान dhyana meditation soundscape ambient om chanting ॐ नाद temple bell मंदिर घंटानाद river flow सरिता प्रवाह chime sound घंटी पूजा समय',
  },
  {
    id: 'jump-homepage-config',
    titleHi: 'होमपेज कॉन्फ़िगरेशन (ब्लॉक चयन व क्रम)',
    subtitleHi: 'अपने कस्टम होमपेज पर दिखने वाले फ़ीचर चुनें और ड्रैग-एंड-ड्रॉप से क्रम बदलें',
    categoryHi: 'सेटिंग्स',
    tab: 'settings',
    sectionId: 'homepage-configuration',
    keywords: 'होमपेज homepage config customize drag drop क्रम ब्लॉक settings सेटिंग्स',
  },
  {
    id: 'jump-astro-alerts',
    titleHi: 'गोचर व दशा परिवर्तन अलर्ट सेटिंग्स',
    subtitleHi: 'जन्म कुंडली आधारित शनि-गुरु-राहु राशि परिवर्तन एवं महादशा–अन्तर्दशा संधि सूचनाएँ',
    categoryHi: 'सेटिंग्स',
    tab: 'settings',
    sectionId: 'gochar-dasha-alerts',
    keywords: 'गोचर अलर्ट दशा अलर्ट gochar alert dasha notification transit transition सूचना साढ़ेसाती sade sati reminder',
  },
  {
    id: 'jump-datetime-place',
    titleHi: 'तिथि, समय व स्थान सेटिंग्स (Date, Time & Place)',
    subtitleHi: 'पंचांग की तारीख, संदर्भ समय (Live/कस्टम), नगर एवं अक्षांश-देशांतर चुनें',
    categoryHi: 'सेटिंग्स',
    tab: 'settings',
    sectionId: 'datetime-place-settings',
    keywords: 'तिथि समय स्थान date time place city शहर नगर location gps coordinates अक्षांश देशांतर',
  },
  {
    id: 'jump-kundali-astro-settings',
    titleHi: 'कुंडली, लाल किताब व विजेट सेटिंग्स',
    subtitleHi: 'जन्म विवरण, लाल किताब/प्राच्य ज्योतिष विकल्प, अष्टकवर्ग रिपोर्ट और डैशबोर्ड विजेट नियंत्रित करें',
    categoryHi: 'सेटिंग्स',
    tab: 'settings',
    sectionId: 'kundali-astrology-settings',
    keywords: 'कुंडली सेटिंग्स kundali settings lal kitab लाल किताब eastern astrology widgets विजेट birth profile जन्म विवरण',
  },
  {
    id: 'jump-settings',
    titleHi: 'ऑफ़लाइन सेटिंग्स, कैश व टोकन विश्लेषण',
    subtitleHi: 'ऑफ़लाइन/ऑनलाइन मोड बदलें और उपयोग विश्लेषण ग्राफ़ देखें',
    categoryHi: 'सेटिंग्स',
    tab: 'settings',
    sectionId: 'app-settings',
    keywords: 'सेटिंग्स settings offline ऑफ़लाइन online ऑनलाइन token टोकन cache कैश analytics विश्लेषण',
  },
];

const QUICK_POPULAR_CHIPS = [
  { labelHi: 'हनुमान चालीसा', query: 'चालीसा' },
  { labelHi: 'आरती संग्रह', query: 'आरती' },
  { labelHi: 'ग्रह कथाएँ', query: 'कथा' },
  { labelHi: 'राहुकाल', query: 'राहुकाल' },
  { labelHi: 'मांगलिक दोष', query: 'मांगलिक' },
  { labelHi: 'महादशा', query: 'दशा' },
];

interface QuickJumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJump: (tab: WorkspaceTabId, sectionId: string) => void;
}

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({
  isOpen,
  onClose,
  onJump,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_JUMP_DESTINATIONS;
    return QUICK_JUMP_DESTINATIONS.filter(
      (item) =>
        item.titleHi.toLowerCase().includes(q) ||
        item.subtitleHi.toLowerCase().includes(q) ||
        item.categoryHi.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (item: QuickJumpDestination) => {
    onJump(item.tab, item.sectionId);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-jump-title"
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-12 sm:pt-20 bg-[#1C1814]/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg shadow-xl overflow-hidden">
        {/* Search Input Header */}
        <div className="px-4 py-3.5 bg-[#FFFFFF] border-b border-[#E4DDD1] flex items-center gap-3">
          <Search className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            id="quick-jump-title"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered.length > 0) {
                e.preventDefault();
                handleSelect(filtered[0]);
              }
            }}
            placeholder="किसी भी विभाग पर जाएँ — जैसे राहुकाल, मांगलिक दोष, दशा, गोचर..."
            className="w-full text-sm text-[#1C1814] placeholder:text-[#645B50] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="खोज विंडो बंद करें"
            className="p-1.5 text-[#645B50] hover:text-[#1C1814] rounded transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Instant Popular Hindi Quick Chips */}
        <div className="px-4 py-2.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#645B50] mr-1">
            त्वरित खोज:
          </span>
          {QUICK_POPULAR_CHIPS.map((chip) => (
            <button
              key={chip.labelHi}
              type="button"
              onClick={() => setQuery(chip.query)}
              className="px-2.5 py-1 text-[11px] font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded transition-colors cursor-pointer"
            >
              {chip.labelHi}
            </button>
          ))}
        </div>

        {/* Scrollable Destination List */}
        <div className="max-h-[58vh] overflow-y-auto divide-y divide-[#E4DDD1]">
          {filtered.length > 0 ? (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className="w-full px-4 py-3 text-left hover:bg-[#FFFFFF] transition-colors flex items-center justify-between gap-3 cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-[#B83B1D]">
                      {item.categoryHi}
                    </span>
                    <span className="text-xs text-[#645B50]" aria-hidden="true">
                      ·
                    </span>
                    <p className="text-sm font-semibold text-[#1C1814] group-hover:text-[#B83B1D] truncate transition-colors">
                      {item.titleHi}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-[#645B50] truncate">
                    {item.subtitleHi}
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#645B50] group-hover:text-[#B83B1D] shrink-0 transition-colors"
                  aria-hidden="true"
                />
              </button>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-xs text-[#645B50]">
              “{query}” से मेल खाता कोई विभाग नहीं मिला। कृपया राहुकाल, दशा, गोचर, मंत्र या सेटिंग्स खोजें।
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface MobileBottomNavProps {
  activeTab: WorkspaceTabId;
  onNavigate: (tab: WorkspaceTabId, sectionId?: string) => void;
  onOpenQuickJump: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="मोबाइल त्वरित नेविगेशन"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF8F4]/95 dark:bg-[#14110E]/95 backdrop-blur-sm border-t border-[#E4DDD1] dark:border-[#362E26]"
    >
      <div className="grid grid-cols-5 h-[58px]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            activeTab === 'home'
              ? 'text-[#B83B1D] font-semibold'
              : 'text-[#645B50]'
          }`}
        >
          <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>होम</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('panchang')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            activeTab === 'panchang'
              ? 'text-[#B83B1D] font-semibold'
              : 'text-[#645B50]'
          }`}
        >
          <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>पंचांग</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('kundali')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            activeTab === 'kundali'
              ? 'text-[#B83B1D] font-semibold'
              : 'text-[#645B50]'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>कुंडली</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pooja')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            activeTab === 'pooja'
              ? 'text-[#B83B1D] font-semibold'
              : 'text-[#645B50]'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>पूजा-पाठ</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jyotish')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            activeTab === 'jyotish'
              ? 'text-[#B83B1D] font-semibold'
              : 'text-[#645B50]'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full px-1">ज्योतिष</span>
        </button>
      </div>
    </nav>
  );
};
