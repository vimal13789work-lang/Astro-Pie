import React, { useMemo, useState } from 'react';
import { BookOpen, Compass, Layers, Scale } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import {
  DignityLevel,
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
} from '../lib/vedicKundali';
import { DashaPlanetMeta } from '../lib/vimshottariDasha';
import { DashaAudioCompanion } from './DashaAudioCompanion';

type EducationTabId = 'phala' | 'synergy' | 'learn';
type PhalaTone = 'uttam' | 'madhyam' | 'sanyam';

const HOUSE_PHALA_THEMES: Record<
  number,
  {
    groupHi: string;
    shortDomainHi: string;
    mahaEffectHi: string;
    antarEffectHi: string;
  }
> = {
  1: {
    groupHi: 'लग्न / केन्द्र–त्रिकोण',
    shortDomainHi: 'व्यक्तित्व, स्वास्थ्य व आत्मबल',
    mahaEffectHi:
      'लग्न (प्रथम भाव) में स्थित होने से यह महादशा सीधे आपके व्यक्तित्व, स्वास्थ्य, आत्म-पहचान और नई शुरुआत को केंद्र में रखती है। स्वयं के निर्णयों का प्रभाव दीर्घकालिक रहता है।',
    antarEffectHi:
      'लग्न में स्थित अन्तर्दशा स्वामी आत्म-विश्वास, व्यक्तिगत पहल और दैनिक ऊर्जा-स्तर में प्रत्यक्ष परिवर्तन लाता है।',
  },
  2: {
    groupHi: 'धन व कुटुंब भाव',
    shortDomainHi: 'धन-संचय, वाणी व परिवार',
    mahaEffectHi:
      'द्वितीय भाव में स्थित होने से यह महादशा आर्थिक स्थिरता, पारिवारिक उत्तरदायित्व, वाणी की प्रभावशीलता और संचित संसाधनों के विस्तार पर विशेष फल देती है।',
    antarEffectHi:
      'द्वितीय भाव की अन्तर्दशा में आय-बचत के निर्णय, पारिवारिक संवाद और खान-पान व वाणी के संयम से शुभ लाभ मिलता है।',
  },
  3: {
    groupHi: 'पराक्रम / उपचय भाव',
    shortDomainHi: 'साहस, कौशल, लेखन व संवाद',
    mahaEffectHi:
      'तृतीय (उपचय) भाव में यह महादशा निरंतर प्रयास, स्व-कौशल, संवाद, छोटी यात्राओं और साहसिक पहल से समय के साथ बढ़ती हुई सफलता दिलाती है।',
    antarEffectHi:
      'तृतीय भाव से संचालित अन्तर्दशा नए कौशल सीखने, जनसंपर्क बढ़ाने और लंबित प्रयासों को गति देने का अवसर देती है।',
  },
  4: {
    groupHi: 'सुख / केन्द्र भाव',
    shortDomainHi: 'गृह-सुख, संपत्ति, माता व मनःशांति',
    mahaEffectHi:
      'चतुर्थ केन्द्र भाव में स्थित होने से यह महादशा घर, वाहन, भूमि, माता के स्नेह, प्रारंभिक नींव और आंतरिक मानसिक शांति के विषयों को प्रमुखता देती है।',
    antarEffectHi:
      'चतुर्थ भाव की अन्तर्दशा गृह-व्यवस्था, आवास सुधार और पारिवारिक सुख-संतुलन से जुड़े निर्णय सामने लाती है।',
  },
  5: {
    groupHi: 'विद्या / त्रिकोण भाव',
    shortDomainHi: 'बुद्धि, शिक्षा, रचनात्मकता व संतान',
    mahaEffectHi:
      'पंचम त्रिकोण भाव में यह महादशा प्रज्ञा, सृजनात्मक कार्य, उच्च अध्ययन, संतान-सुख और पूर्व-पुण्य के फल को जाग्रत करती है।',
    antarEffectHi:
      'पंचम भाव की अन्तर्दशा में रचनात्मक विचार, अध्ययन, निवेश-विवेक और बौद्धिक पहचान में स्पष्ट वृद्धि होती है।',
  },
  6: {
    groupHi: 'सेवा / उपचय–त्रिक भाव',
    shortDomainHi: 'कार्य-अनुशासन, स्वास्थ्य व प्रतिस्पर्धा',
    mahaEffectHi:
      'षष्ठ (उपचय) भाव में यह महादशा नियमित दिनचर्या, सेवा-भाव, प्रतिस्पर्धा में विजय और ऋण या बाधाओं के क्रमिक समाधान की शिक्षा देती है।',
    antarEffectHi:
      'षष्ठ भाव की अन्तर्दशा दैनिक कार्यप्रणाली सुधारने, स्वास्थ्य सजगता रखने और व्यावहारिक चुनौतियों को सुलझाने पर बल देती है।',
  },
  7: {
    groupHi: 'साझेदारी / केन्द्र भाव',
    shortDomainHi: 'दांपत्य, व्यापारिक साझेदारी व जनसंपर्क',
    mahaEffectHi:
      'सप्तम केन्द्र भाव में स्थित होने से यह महादशा विवाह, जीवनसाथी, व्यापारिक साझेदारी, अनुबंध और सार्वजनिक संबंधों के माध्यम से उन्नति का मार्ग खोलती है।',
    antarEffectHi:
      'सप्तम भाव की अन्तर्दशा सहयोग, परस्पर विश्वास और नए साझेदारी प्रस्तावों में सक्रियता बढ़ाती है।',
  },
  8: {
    groupHi: 'आयु / शोध–रूपांतरण भाव',
    shortDomainHi: 'गहन शोध, रूपांतरण व संयुक्त संसाधन',
    mahaEffectHi:
      'अष्टम भाव में स्थित यह महादशा गहरे आंतरिक रूपांतरण, शोध, आध्यात्मिक परिपक्वता और अप्रत्याशित परिस्थितियों में धैर्यपूर्ण स्थिरता विकसित करती है।',
    antarEffectHi:
      'अष्टम भाव की अन्तर्दशा जल्दबाज़ी से बचकर सूक्ष्म योजना, बीमा/संयुक्त वित्त की समीक्षा और आत्म-चिंतन को लाभकारी बनाती है।',
  },
  9: {
    groupHi: 'भाग्य / परम त्रिकोण भाव',
    shortDomainHi: 'भाग्य, धर्म, उच्च ज्ञान व लंबी यात्रा',
    mahaEffectHi:
      'नवम त्रिकोण भाव में स्थित यह महादशा सौभाग्य, गुरु-मार्गदर्शन, उच्च शिक्षा, धर्मनिष्ठा और दूरगामी विस्तार के अत्यंत कल्याणकारी फल देती है।',
    antarEffectHi:
      'नवम भाव की अन्तर्दशा सही सलाह, लंबी यात्रा, नैतिक प्रतिष्ठा और भाग्य के सहज सहयोग को सक्रिय करती है।',
  },
  10: {
    groupHi: 'कर्म / प्रधान केन्द्र भाव',
    shortDomainHi: 'करियर, नेतृत्व, कर्मक्षेत्र व प्रतिष्ठा',
    mahaEffectHi:
      'दशम केन्द्र भाव में यह महादशा कार्यक्षेत्र, पद-प्रतिष्ठा, सामाजिक उत्तरदायित्व और दीर्घकालिक कर्म-उपलब्धि को जीवन के केंद्र में स्थापित करती है।',
    antarEffectHi:
      'दशम भाव की अन्तर्दशा पेशेवर निर्णय, नेतृत्व की भूमिका और कार्यस्थल पर दृश्यमान प्रगति के अवसर लाती है।',
  },
  11: {
    groupHi: 'लाभ / उपचय भाव',
    shortDomainHi: 'आय, सामाजिक नेटवर्क व इच्छा-पूर्ति',
    mahaEffectHi:
      'एकादश लाभ भाव में स्थित यह महादशा आय के नए स्रोत, मित्र-मण्डली का सहयोग, लक्ष्यों की पूर्ति और व्यापक सामाजिक लाभ प्रदान करती है।',
    antarEffectHi:
      'एकादश भाव की अन्तर्दशा किए गए परिश्रम का प्रत्यक्ष प्रतिफल, लाभ-वृद्धि और सहयोगी संबंधों का विस्तार देती है।',
  },
  12: {
    groupHi: 'व्यय / मोक्ष भाव',
    shortDomainHi: 'आध्यात्मिक शांति, विदेश संपर्क व संयमित व्यय',
    mahaEffectHi:
      'द्वादश भाव में यह महादशा ध्यान, आध्यात्मिक साधना, विदेश या दूरस्थ कार्यों से जुड़ाव तथा अनावश्यक मोह त्यागकर विवेकपूर्ण व्यय की कला सिखाती है।',
    antarEffectHi:
      'द्वादश भाव की अन्तर्दशा एकांत चिंतन, बजट संतुलन, विश्राम और दूरस्थ अवसरों के लिए उपयुक्त रहती है।',
  },
};

const DIGNITY_PHALA_NOTES: Record<
  DignityLevel,
  {
    shortHi: string;
    tone: PhalaTone;
    explanationHi: string;
  }
> = {
  exalted: {
    shortHi: 'उच्च बल (सर्वश्रेष्ठ)',
    tone: 'uttam',
    explanationHi:
      'उच्च राशि में स्थित होने से ग्रह पूर्ण आत्मबल के साथ अपने भाव और स्वामित्व के अत्यंत शुभ एवं स्पष्ट फल देता है।',
  },
  own: {
    shortHi: 'स्वराशि बल (अति शुभ)',
    tone: 'uttam',
    explanationHi:
      'अपनी ही राशि में स्थित होने से ग्रह स्थिर, आत्मनिर्भर और दीर्घकालिक लाभकारी परिणाम प्रदान करता है।',
  },
  friend: {
    shortHi: 'मित्र राशि (अनुकूल)',
    tone: 'uttam',
    explanationHi:
      'मित्र राशि में स्थित ग्रह सहज वातावरण में कार्य करता है और अपेक्षाकृत कम बाधाओं के साथ शुभ फल देता है।',
  },
  neutral: {
    shortHi: 'सम राशि (संतुलित)',
    tone: 'madhyam',
    explanationHi:
      'सम राशि में ग्रह संतुलित फल देता है — परिणाम मुख्यतः आपके नियमित परिश्रम और सही दिशा पर निर्भर करते हैं।',
  },
  enemy: {
    shortHi: 'शत्रु राशि (परिश्रम अपेक्षित)',
    tone: 'sanyam',
    explanationHi:
      'असहज राशि में स्थित होने से फल प्राप्ति के लिए अतिरिक्त धैर्य, योजना और विनम्र संवाद आवश्यक रहता है।',
  },
  debilitated: {
    shortHi: 'नीच अवस्था (धैर्य व उपाय)',
    tone: 'sanyam',
    explanationHi:
      'नीच राशि में ग्रह बाहर से सरल परिणाम न देकर भीतर से विवेक, विनम्रता और अनुशासित प्रयास की परीक्षा लेता है।',
  },
};

const PLANET_KARAKA_HI: Record<PlanetKey, string> = {
  sun: 'आत्मबल, नेतृत्व, पिता, स्वास्थ्य-तेज एवं राजकीय मान',
  moon: 'मन, भावनात्मक स्थिरता, माता, पोषण एवं जनसंपर्क',
  mars: 'साहस, संकल्प, भूमि/संपत्ति, तकनीकी कौशल एवं ऊर्जा',
  mercury: 'बुद्धि, वाणी, व्यापार, लेखन, गणना एवं संवाद',
  jupiter: 'ज्ञान, विवेक, धर्म, संतान, गुरु-कृपा एवं समृद्धि',
  venus: 'सौंदर्य, कला, दांपत्य सौहार्द, सुख-सुविधा एवं सृजन',
  saturn: 'अनुशासन, दीर्घकालिक कर्म, धैर्य, न्याय एवं सेवा',
  rahu: 'नवाचार, विस्तार, आधुनिक तकनीक, विदेश एवं अपरंपरागत मार्ग',
  ketu: 'अंतर्ज्ञान, शोध, सूक्ष्म बोध, वैराग्य एवं आध्यात्मिक स्पष्टता',
};

const RASHI_LORD_KEY_BY_INDEX: PlanetKey[] = [
  'mars',
  'venus',
  'mercury',
  'moon',
  'sun',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'saturn',
  'jupiter',
];

interface MutualAxisInfo {
  distance: number;
  codeHi: string;
  nameHi: string;
  tone: PhalaTone;
  summaryHi: string;
  guidanceHi: string;
}

function resolveMutualAxis(mahaHouse: number, antarHouse: number): MutualAxisInfo {
  const dist = ((antarHouse - mahaHouse + 12) % 12) + 1;

  if (dist === 1) {
    return {
      distance: 1,
      codeHi: '1/1 युति',
      nameHi: 'एकभाव युति समन्वय',
      tone: 'uttam',
      summaryHi:
        'महादशा व अन्तर्दशा स्वामी जन्म कुंडली के एक ही भाव में विराजमान हैं। दोनों की ऊर्जा एक ही दिशा में केंद्रित होकर इस भाव से जुड़े प्रत्यक्ष और तीव्र परिणाम देती है।',
      guidanceHi:
        'इस एक सक्रिय भाव से जुड़े मुख्य लक्ष्यों पर पूरा ध्यान केंद्रित करें — ऊर्जा बँटे बिना ठोस फल मिलेगा।',
    };
  }
  if (dist === 5 || dist === 9) {
    return {
      distance: dist,
      codeHi: '5/9 त्रिकोण',
      nameHi: 'नव-पंचम शुभ योग',
      tone: 'uttam',
      summaryHi:
        'दोनों दशा स्वामियों के मध्य 5/9 (नव-पंचम) त्रिकोण संबंध बन रहा है। पाराशरी नियम में यह सर्वाधिक सहज, सौभाग्यवर्धक और रचनात्मक विस्तार देने वाला दशा संयोग है।',
      guidanceHi:
        'नए ज्ञान, रचनात्मक योजनाओं और महत्वपूर्ण निर्णयों को आगे बढ़ाने का यह अत्यंत अनुकूल समय है।',
    };
  }
  if (dist === 4 || dist === 10) {
    return {
      distance: dist,
      codeHi: '4/10 केन्द्र',
      nameHi: 'चतुर्दशम केन्द्र योग',
      tone: 'uttam',
      summaryHi:
        'महादशा और अन्तर्दशा स्वामी परस्पर 4/10 केन्द्र स्थिति में हैं। यह व्यावहारिक निर्माण, करियर-उन्नति, गृह-स्थिरता और ठोस कर्मफल देने वाला सशक्त संयोग है।',
      guidanceHi:
        'कार्यक्षेत्र और घर के बीच व्यावहारिक अनुशासन रखकर दीर्घकालिक नींव सुदृढ़ करें।',
    };
  }
  if (dist === 3 || dist === 11) {
    return {
      distance: dist,
      codeHi: '3/11 लाभ-पराक्रम',
      nameHi: 'त्रि-एकादश प्रगति योग',
      tone: 'uttam',
      summaryHi:
        'परस्पर 3/11 की स्थिति स्व-प्रयास, संवाद, मित्र-सहयोग और आय के अवसरों को सहजता से जोड़ती है। पहल करने पर सकारात्मक प्रतिफल मिलता है।',
      guidanceHi:
        'संवाद, नेटवर्किंग और नियमित परिश्रम बनाए रखें — छोटे कदम बड़े लाभ में बदलेंगे।',
    };
  }
  if (dist === 7) {
    return {
      distance: 7,
      codeHi: '1/7 समसप्तक',
      nameHi: 'समसप्तक दृष्टि संबंध',
      tone: 'madhyam',
      summaryHi:
        'दोनों स्वामी एक-दूसरे के ठीक सामने (1/7 अक्ष) होकर पूर्ण दृष्टि से परस्पर जुड़े हैं। यह साझेदारी, संबंधों और बाहरी जगत के साथ संतुलन साधने का सक्रिय चरण है।',
      guidanceHi:
        'व्यक्तिगत अपेक्षाओं और दूसरों के दृष्टिकोण में संतुलन रखकर निर्णय लें।',
    };
  }
  if (dist === 6 || dist === 8) {
    return {
      distance: dist,
      codeHi: '6/8 षडाष्टक',
      nameHi: 'षडाष्टक अनुकूलन अक्ष',
      tone: 'sanyam',
      summaryHi:
        'महादशा और अन्तर्दशा स्वामी परस्पर 6/8 (षडाष्टक) दूरी पर हैं। शास्त्रों के अनुसार यह चरण जीवन की प्राथमिकताओं को परखने, धैर्य रखने और अनावश्यक जोखिम से बचने का संकेत देता है।',
      guidanceHi:
        'बड़े निर्णय सोच-समझकर लें, स्वास्थ्य व दिनचर्या नियमित रखें और परिवर्तन को धैर्यपूर्वक स्वीकार करें।',
    };
  }
  return {
    distance: dist,
    codeHi: '2/12 द्वि-द्वादश',
    nameHi: 'द्वि-द्वादश संसाधन अक्ष',
    tone: 'madhyam',
    summaryHi:
      'दोनों स्वामी परस्पर 2/12 (द्वि-द्वादश) स्थिति में हैं। यह संयोग संसाधनों के प्रबंधन, व्यय-नियंत्रण और कुछ पुराने अध्यायों को समेटकर नए अध्याय की तैयारी का बोध कराता है।',
    guidanceHi:
      'वित्तीय बजट स्पष्ट रखें, अनावश्यक व्यय से बचें और दीर्घकालिक तैयारी पर ध्यान दें।',
  };
}

function getToneClasses(tone: PhalaTone): { text: string; dotBg: string; labelHi: string } {
  if (tone === 'uttam') {
    return { text: 'text-[#1B6B46]', dotBg: 'bg-[#1B6B46]', labelHi: 'प्रबल सहयोग' };
  }
  if (tone === 'madhyam') {
    return { text: 'text-[#8A5A12]', dotBg: 'bg-[#8A5A12]', labelHi: 'संतुलित प्रगति' };
  }
  return { text: 'text-[#B83B1D]', dotBg: 'bg-[#B83B1D]', labelHi: 'सजगता व धैर्य' };
}

interface LordPhalaReport {
  roleHi: string;
  roleAccentHex: string;
  planetMeta: DashaPlanetMeta;
  natal: KundaliPlanetPosition;
  houseTheme: typeof HOUSE_PHALA_THEMES[number];
  dignityNote: typeof DIGNITY_PHALA_NOTES[DignityLevel];
  ruledHouseNumbers: number[];
  ruledSummaryHi: string;
  dispositorNoteHi: string | null;
  isVargottama: boolean;
  specialStatesHi: string[];
  karakaHi: string;
  phalaProseHi: string;
  overallTone: PhalaTone;
}

function buildLordPhalaReport(
  roleHi: string,
  roleAccentHex: string,
  isMahadasha: boolean,
  planetMeta: DashaPlanetMeta,
  kundali: KundaliData
): LordPhalaReport {
  const natal =
    kundali.planets.find((p) => p.key === planetMeta.key) ?? kundali.planets[0];
  const houseTheme = HOUSE_PHALA_THEMES[natal.house] ?? HOUSE_PHALA_THEMES[1];
  const dignityNote = DIGNITY_PHALA_NOTES[natal.dignity];
  const isVargottama = natal.rashiIndex === natal.navamshaRashiIndex;

  // Houses owned by this planet from the user's Lagna
  const ruledHouses = kundali.houses.filter((h) => h.lordHi === natal.nameHi);
  const ruledHouseNumbers = ruledHouses.map((h) => h.houseNumber);

  let ruledSummaryHi = '';
  let dispositorNoteHi: string | null = null;

  if (natal.key === 'rahu' || natal.key === 'ketu') {
    const dispKey = RASHI_LORD_KEY_BY_INDEX[natal.rashiIndex];
    const dispositor = kundali.planets.find((p) => p.key === dispKey);
    ruledSummaryHi = 'छाया ग्रह (राशि स्वामी के प्रतिनिधि)';
    if (dispositor) {
      dispositorNoteHi = `${natal.nameHi} छाया ग्रह होने के कारण जिस ${natal.rashiNameHi} राशि में बैठे हैं, उसके स्वामी ${dispositor.nameHi} (भाव ${dispositor.house}, ${dispositor.rashiNameHi}) के फल भी प्रमुख रूप से देते हैं।`;
    }
  } else if (ruledHouses.length > 0) {
    ruledSummaryHi = ruledHouses
      .map((h) => `भाव ${h.houseNumber} (${h.titleHi.split(' ')[0]})`)
      .join(' व ');
  } else {
    ruledSummaryHi = 'लग्न अनुसार सहायक भाव';
  }

  const specialStatesHi: string[] = [];
  if (isVargottama) {
    specialStatesHi.push('वर्गोत्तम (D1 व D9 में समान राशि — अतिरिक्त स्थिर बल)');
  }
  if (natal.isRetrograde && natal.key !== 'rahu' && natal.key !== 'ketu') {
    specialStatesHi.push('वक्री (आंतरिक पुनर्मूल्यांकन एवं प्रबल चेष्टा-बल)');
  }
  if (natal.isCombust) {
    specialStatesHi.push('सूर्य से अस्त (बाहरी प्रदर्शन के बजाय शांत, निरंतर प्रयास लाभकारी)');
  }

  const baseHouseEffect = isMahadasha
    ? houseTheme.mahaEffectHi
    : houseTheme.antarEffectHi;

  const lordshipSentence =
    dispositorNoteHi ??
    `आपके ${kundali.lagnaRashiNameHi} लग्न के लिए ${natal.nameHi} ${ruledSummaryHi} के स्वामी हैं, अतः इस अवधि में इन भावों के विषय भी स्वाभाविक रूप से सक्रिय रहते हैं।`;

  const phalaProseHi = `${baseHouseEffect} ${lordshipSentence} ${dignityNote.explanationHi}`;

  const isBeneficHouse = [1, 2, 4, 5, 7, 9, 10, 11].includes(natal.house);
  let overallTone: PhalaTone = dignityNote.tone;
  if (overallTone === 'madhyam' && (isBeneficHouse || isVargottama)) {
    overallTone = 'uttam';
  }
  if (overallTone === 'uttam' && [6, 8, 12].includes(natal.house) && !isVargottama) {
    overallTone = 'madhyam';
  }

  return {
    roleHi,
    roleAccentHex,
    planetMeta,
    natal,
    houseTheme,
    dignityNote,
    ruledHouseNumbers,
    ruledSummaryHi,
    dispositorNoteHi,
    isVargottama,
    specialStatesHi,
    karakaHi: PLANET_KARAKA_HI[natal.key],
    phalaProseHi,
    overallTone,
  };
}

export const DashaPhalaEducationCard: React.FC = () => {
  const { profile, kundali, dasha } = useUserProfile();
  const [activeTab, setActiveTab] = useState<EducationTabId>('phala');

  const { activeMahadasha, activeAntardasha } = dasha;

  const analysis = useMemo(() => {
    const mahaReport = buildLordPhalaReport(
      'महादशा स्वामी (दीर्घकालिक आधार)',
      '#B83B1D',
      true,
      activeMahadasha.planet,
      kundali
    );
    const antarReport = buildLordPhalaReport(
      'अन्तर्दशा स्वामी (वर्तमान सक्रिय फोकस)',
      '#1B6B46',
      false,
      activeAntardasha.planet,
      kundali
    );
    const mutualAxis = resolveMutualAxis(
      mahaReport.natal.house,
      antarReport.natal.house
    );

    const activeHouseSet = new Set<number>([
      mahaReport.natal.house,
      antarReport.natal.house,
      ...mahaReport.ruledHouseNumbers,
      ...antarReport.ruledHouseNumbers,
    ]);

    const evaluateDomain = (
      titleHi: string,
      targetHouses: number[],
      activeDescHi: string,
      steadyDescHi: string
    ) => {
      const matched = targetHouses.filter((h) => activeHouseSet.has(h));
      const hasHardAxis = mutualAxis.tone === 'sanyam';
      const tone: PhalaTone =
        matched.length >= 2 && !hasHardAxis
          ? 'uttam'
          : matched.length >= 1
          ? hasHardAxis
            ? 'madhyam'
            : 'uttam'
          : hasHardAxis
          ? 'sanyam'
          : 'madhyam';
      return {
        titleHi,
        tone,
        matchedHousesHi:
          matched.length > 0
            ? `सक्रिय भाव: ${matched.map((h) => `भाव ${h}`).join(', ')}`
            : 'सहायक / अप्रत्यक्ष प्रभाव',
        descHi: matched.length > 0 ? activeDescHi : steadyDescHi,
      };
    };

    const lifeDomains = [
      evaluateDomain(
        'करियर, कर्म एवं प्रतिष्ठा',
        [10, 6, 3, 1],
        `${mahaReport.natal.nameHi} व ${antarReport.natal.nameHi} का कर्म–पराक्रम भावों से प्रत्यक्ष संबंध बन रहा है — कार्यक्षेत्र में पहल और अनुशासन से स्पष्ट पहचान बनेगी।`,
        `कर्मक्षेत्र में सामान्य गति बनी रहेगी; वर्तमान दशा का मुख्य बल भाव ${mahaReport.natal.house} व भाव ${antarReport.natal.house} के विषयों को सँवारने पर है।`
      ),
      evaluateDomain(
        'धन, लाभ एवं संसाधन',
        [2, 11, 5, 9],
        `धन, लाभ या त्रिकोण भाव सक्रिय होने से आय के अवसर, बचत-योजना और विवेकपूर्ण निवेश के लिए समय सहयोगी है।`,
        `वित्तीय निर्णय धैर्य और स्पष्ट बजट के साथ लें; दीर्घकालिक स्थिरता को तात्कालिक जोखिम पर वरीयता दें।`
      ),
      evaluateDomain(
        'परिवार, गृह एवं संबंध',
        [4, 7, 2],
        `गृह-सुख और साझेदारी से जुड़े भाव सक्रिय हैं — पारिवारिक संवाद, जीवनसाथी के सहयोग और आवास-व्यवस्था में सकारात्मक प्रगति होगी।`,
        `संबंधों में सहज मधुरता बनाए रखें; व्यस्तता के बीच अपनों के साथ शांत संवाद संतुलन देगा।`
      ),
      evaluateDomain(
        'स्वास्थ्य, मन व आध्यात्मिकता',
        [1, 5, 8, 9, 12],
        `आंतरिक चेतना, अध्ययन और स्वास्थ्य-सजगता के भाव सक्रिय हैं — नियमित ध्यान, स्वाध्याय और सात्विक दिनचर्या श्रेष्ठ फल देगी।`,
        `दैनिक विश्राम, संतुलित आहार और सरल प्राणायाम से मानसिक ऊर्जा स्थिर बनाए रखें।`
      ),
    ];

    return { mahaReport, antarReport, mutualAxis, lifeDomains };
  }, [kundali, activeMahadasha.planet, activeAntardasha.planet]);

  const { mahaReport, antarReport, mutualAxis, lifeDomains } = analysis;
  const axisToneMeta = getToneClasses(mutualAxis.tone);

  const TABS: { id: EducationTabId; labelHi: string }[] = [
    { id: 'phala', labelHi: 'महादशा व अन्तर्दशा फल' },
    { id: 'synergy', labelHi: 'पारस्परिक योग व जीवन क्षेत्र' },
    { id: 'learn', labelHi: 'दशा फल कैसे पढ़ें?' },
  ];

  return (
    <article
      id="dasha-phala-education"
      aria-labelledby="dasha-phala-education-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Editorial Header + Tab Switcher */}
      <div className="px-5 sm:px-7 py-5 border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>पराशरी दशा फल शिक्षिका · लग्न कुंडली स्थिति आधारित फलकथन</span>
          </p>
          <h3
            id="dasha-phala-education-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            सक्रिय दशा फल (Phala) — {mahaReport.natal.nameHi} महादशा व {antarReport.natal.nameHi} अन्तर्दशा
          </h3>
          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
            <span>{kundali.lagnaRashiNameHi} लग्न</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>
              महादशा स्वामी:{' '}
              <strong className="text-[#1C1814] font-medium">
                {mahaReport.natal.symbol} {mahaReport.natal.nameHi} (भाव{' '}
                <span className="font-mono tabular-nums">{mahaReport.natal.house}</span>,{' '}
                {mahaReport.natal.rashiNameHi})
              </strong>
            </span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>
              अन्तर्दशा स्वामी:{' '}
              <strong className="text-[#1C1814] font-medium">
                {antarReport.natal.symbol} {antarReport.natal.nameHi} (भाव{' '}
                <span className="font-mono tabular-nums">{antarReport.natal.house}</span>,{' '}
                {antarReport.natal.rashiNameHi})
              </strong>
            </span>
          </p>
        </div>

        {/* Functional Segmented Tab Switcher */}
        <div
          role="tablist"
          aria-label="दशा फल विवरण विभाग"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {tab.labelHi}
              </button>
            );
          })}
        </div>
      </div>

      {/* Meditative Hindi Audio Companion for Active Mahadasha & Antardasha */}
      <DashaAudioCompanion
        userName={profile.name}
        lagnaRashiNameHi={kundali.lagnaRashiNameHi}
        maha={{
          nameHi: mahaReport.natal.nameHi,
          symbol: mahaReport.natal.symbol,
          house: mahaReport.natal.house,
          houseGroupHi: mahaReport.houseTheme.groupHi,
          shortDomainHi: mahaReport.houseTheme.shortDomainHi,
          rashiNameHi: mahaReport.natal.rashiNameHi,
          dignityShortHi: mahaReport.dignityNote.shortHi,
          ruledSummaryHi: mahaReport.ruledSummaryHi,
          phalaProseHi: mahaReport.phalaProseHi,
          karakaHi: mahaReport.karakaHi,
          sadhanaUpayaHi: mahaReport.planetMeta.sadhanaUpayaHi,
          mantraHi: mahaReport.planetMeta.mantraHi,
        }}
        antar={{
          nameHi: antarReport.natal.nameHi,
          symbol: antarReport.natal.symbol,
          house: antarReport.natal.house,
          houseGroupHi: antarReport.houseTheme.groupHi,
          shortDomainHi: antarReport.houseTheme.shortDomainHi,
          rashiNameHi: antarReport.natal.rashiNameHi,
          dignityShortHi: antarReport.dignityNote.shortHi,
          ruledSummaryHi: antarReport.ruledSummaryHi,
          phalaProseHi: antarReport.phalaProseHi,
          karakaHi: antarReport.karakaHi,
          sadhanaUpayaHi: antarReport.planetMeta.sadhanaUpayaHi,
          mantraHi: antarReport.planetMeta.mantraHi,
        }}
        mutualAxis={{
          codeHi: mutualAxis.codeHi,
          nameHi: mutualAxis.nameHi,
          distance: mutualAxis.distance,
          summaryHi: mutualAxis.summaryHi,
          guidanceHi: mutualAxis.guidanceHi,
        }}
      />

      {/* TAB 1: MAHADASHA & ANTARDASHA LORD PHALA BY CHART PLACEMENT */}
      {activeTab === 'phala' && (
        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {[mahaReport, antarReport].map((report) => {
              const toneMeta = getToneClasses(report.overallTone);
              return (
                <div
                  key={report.roleHi}
                  className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    {/* Role & Planet Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
                      <div>
                        <p
                          className="text-xs font-semibold"
                          style={{ color: report.roleAccentHex }}
                        >
                          {report.roleHi}
                        </p>
                        <h4 className="mt-0.5 font-display text-xl text-[#1C1814] flex items-center gap-2">
                          <span
                            className="font-mono text-base"
                            style={{ color: report.roleAccentHex }}
                            aria-hidden="true"
                          >
                            {report.natal.symbol}
                          </span>
                          <span>
                            {report.natal.nameHi} · भाव{' '}
                            <span className="font-mono tabular-nums">
                              {report.natal.house}
                            </span>
                          </span>
                        </h4>
                      </div>

                      <div className="text-right">
                        <p className={`text-xs font-semibold ${toneMeta.text}`}>
                          {toneMeta.labelHi}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#645B50]">
                          {report.dignityNote.shortHi}
                        </p>
                      </div>
                    </div>

                    {/* Structured Placement Definition Grid (Zero Pills) */}
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div>
                        <dt className="text-[11px] text-[#645B50]">कुंडली भाव व वर्ग</dt>
                        <dd className="mt-0.5 font-medium text-[#1C1814]">
                          भाव <span className="font-mono tabular-nums">{report.natal.house}</span> ·{' '}
                          {report.houseTheme.groupHi}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[#645B50]">राशि व अंश (D1 / D9)</dt>
                        <dd className="mt-0.5 font-medium text-[#1C1814]">
                          {report.natal.rashiNameHi}{' '}
                          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
                            ({report.natal.degreeFormatted})
                          </span>{' '}
                          · D9 {report.natal.navamshaRashiNameHi}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[#645B50]">
                          {kundali.lagnaRashiNameHi} लग्न से स्वामित्व
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#1C1814]">
                          {report.ruledSummaryHi}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[#645B50]">नक्षत्र स्थिति</dt>
                        <dd className="mt-0.5 font-medium text-[#1C1814]">
                          {report.natal.nakshatraNameHi} (पाद{' '}
                          <span className="font-mono tabular-nums">
                            {report.natal.nakshatraPada}
                          </span>
                          )
                        </dd>
                      </div>
                    </dl>

                    {/* Personalized Phala Prose */}
                    <div className="pt-3 border-t border-[#E4DDD1] space-y-2">
                      <p className="text-xs font-semibold text-[#1C1814]">
                        आपकी कुंडली के अनुसार जीवन प्रभाव (Phala)
                      </p>
                      <p className="text-sm leading-[1.75] text-[#352F29]">
                        {report.phalaProseHi}
                      </p>
                    </div>

                    {report.specialStatesHi.length > 0 && (
                      <div className="pt-2 border-t border-[#E4DDD1] text-xs text-[#645B50]">
                        <span className="font-semibold text-[#1C1814]">विशेष ग्रह अवस्था: </span>
                        <span>{report.specialStatesHi.join(' · ')}</span>
                      </div>
                    )}
                  </div>

                  {/* Active Domains & Natural Karaka Footer */}
                  <div className="pt-3 border-t border-[#E4DDD1] space-y-1 text-xs text-[#645B50]">
                    <p>
                      <span className="font-semibold text-[#1C1814]">सक्रिय भाव विषय:</span>{' '}
                      {report.houseTheme.shortDomainHi}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1C1814]">नैसर्गिक कारकत्व:</span>{' '}
                      {report.karakaHi}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MUTUAL MAHADASHA-ANTARDASHA SYNERGY & 4 LIFE DOMAINS */}
      {activeTab === 'synergy' && (
        <div className="p-5 sm:p-7 space-y-6">
          {/* Mutual Axis Panel */}
          <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <h4 className="font-display text-lg sm:text-xl text-[#1C1814]">
                  {mahaReport.natal.nameHi}–{antarReport.natal.nameHi} पारस्परिक अक्ष:{' '}
                  {mutualAxis.nameHi}
                </h4>
              </div>
              <span className={`text-xs font-semibold font-mono tabular-nums ${axisToneMeta.text}`}>
                {mutualAxis.codeHi} · {axisToneMeta.labelHi}
              </span>
            </div>

            <p className="text-xs text-[#645B50]">
              महादशा स्वामी ({mahaReport.natal.nameHi}, भाव{' '}
              <span className="font-mono tabular-nums">{mahaReport.natal.house}</span>) से अन्तर्दशा स्वामी (
              {antarReport.natal.nameHi}, भाव{' '}
              <span className="font-mono tabular-nums">{antarReport.natal.house}</span>) की दूरी:{' '}
              <strong className="font-mono tabular-nums text-[#1C1814]">
                {mutualAxis.distance}वाँ भाव
              </strong>
            </p>

            <p className="text-sm leading-[1.75] text-[#1C1814] max-w-prose">
              {mutualAxis.summaryHi}
            </p>

            <p className="pt-2.5 border-t border-[#E4DDD1] text-xs sm:text-sm text-[#463F37]">
              <strong className="text-[#1C1814]">व्यावहारिक सूत्र:</strong> {mutualAxis.guidanceHi}
            </p>
          </div>

          {/* 4 Life-Domain Phala Breakdown */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-[#1B6B46] shrink-0" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-[#1C1814]">
                चार प्रमुख जीवन क्षेत्रों पर वर्तमान दशा फल
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lifeDomains.map((domain) => {
                const domainTone = getToneClasses(domain.tone);
                return (
                  <div
                    key={domain.titleHi}
                    className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h5 className="text-sm font-semibold text-[#1C1814]">
                        {domain.titleHi}
                      </h5>
                      <span className={`text-xs font-semibold ${domainTone.text}`}>
                        {domainTone.labelHi}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
                      {domain.matchedHousesHi}
                    </p>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#463F37]">
                      {domain.descHi}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BEGINNER-FRIENDLY 4-STEP PARASHARI LEARNING GUIDE USING USER'S OWN CHART */}
      {activeTab === 'learn' && (
        <div className="p-5 sm:p-7 space-y-5">
          <p className="text-sm leading-relaxed text-[#463F37] max-w-3xl">
            वैदिक ज्योतिष (बृहत् पाराशर होरा शास्त्र) में किसी भी दशा का वास्तविक फल (Phala) केवल ग्रह के नाम से नहीं, बल्कि जन्म कुंडली में उसकी चार वास्तविक स्थितियों को मिलाकर समझा जाता है। नीचे आपकी अपनी कुंडली का जीवंत उदाहरण दिया गया है:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="text-xs font-semibold text-[#B83B1D]">
                01. भाव स्थिति (House Placement)
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#463F37]">
                महादशा या अन्तर्दशा स्वामी जिस भाव में विराजमान होता है, उस भाव से जुड़े जीवन-विषय सबसे पहले जाग्रत होते हैं।
              </p>
              <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#1C1814]">
                <strong className="font-semibold">आपकी कुंडली में:</strong> {mahaReport.natal.nameHi}{' '}
                भाव <span className="font-mono tabular-nums">{mahaReport.natal.house}</span> ({mahaReport.houseTheme.shortDomainHi}) में और{' '}
                {antarReport.natal.nameHi} भाव{' '}
                <span className="font-mono tabular-nums">{antarReport.natal.house}</span> ({antarReport.houseTheme.shortDomainHi}) में हैं।
              </p>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="text-xs font-semibold text-[#B83B1D]">
                02. भाव स्वामित्व (House Lordship)
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#463F37]">
                प्रत्येक ग्रह केवल अपने बैठने के स्थान का ही नहीं, बल्कि लग्न से जिन भावों का स्वामी होता है, उनके फल भी दशा में सक्रिय करता है।
              </p>
              <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#1C1814]">
                <strong className="font-semibold">आपकी कुंडली में ({kundali.lagnaRashiNameHi} लग्न):</strong>{' '}
                {mahaReport.natal.nameHi} → {mahaReport.ruledSummaryHi}; {antarReport.natal.nameHi} →{' '}
                {antarReport.ruledSummaryHi}।
              </p>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="text-xs font-semibold text-[#B83B1D]">
                03. ग्रह बल व अवस्था (Dignity & Strength)
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#463F37]">
                उच्च, स्वराशि, मित्र राशि या वर्गोत्तम ग्रह सहज व प्रचुर फल देते हैं, जबकि शत्रु/नीच या अस्त ग्रह धैर्य, परिश्रम व संयम से परिणाम दिलाते हैं।
              </p>
              <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#1C1814]">
                <strong className="font-semibold">आपकी कुंडली में:</strong> {mahaReport.natal.nameHi} ({mahaReport.dignityNote.shortHi}) तथा{' '}
                {antarReport.natal.nameHi} ({antarReport.dignityNote.shortHi})।
              </p>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="text-xs font-semibold text-[#B83B1D]">
                04. महादशा–अन्तर्दशा दूरी (Mutual Axis)
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#463F37]">
                महादशा स्वामी को मौसम और अन्तर्दशा स्वामी को उसका वर्तमान चरण मानें — दोनों के बीच 5/9, 4/10 या 3/11 की दूरी सहज गति देती है, जबकि 6/8 या 2/12 विवेकपूर्ण संतुलन सिखाती है।
              </p>
              <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#1C1814]">
                <strong className="font-semibold">आपकी कुंडली में:</strong> {mutualAxis.codeHi} ({mutualAxis.nameHi}) —{' '}
                <span className={axisToneMeta.text}>{axisToneMeta.labelHi}</span>।
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Grounded Editorial Takeaway Strip */}
      <div className="px-5 sm:px-7 py-4 bg-[#F3EFE7] border-t border-[#E4DDD1] flex items-start gap-3 text-xs sm:text-sm leading-relaxed">
        <Compass className="w-4 h-4 text-[#B83B1D] mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-[#463F37]">
          <strong className="text-[#1C1814] font-semibold">दशा फल सार:</strong>{' '}
          वर्तमान में {mahaReport.natal.nameHi} (भाव{' '}
          <span className="font-mono tabular-nums">{mahaReport.natal.house}</span>) आपके जीवन की व्यापक दिशा गढ़ रहे हैं और{' '}
          {antarReport.natal.nameHi} (भाव{' '}
          <span className="font-mono tabular-nums">{antarReport.natal.house}</span>) इस अवधि में{' '}
          {antarReport.houseTheme.shortDomainHi} से जुड़े अवसरों को केंद्र में ला रहे हैं। दशा भाग्य का बंधन नहीं, बल्कि समय की लय के साथ सजग कर्म करने का मार्गदर्शन है।
        </p>
      </div>
    </article>
  );
};
