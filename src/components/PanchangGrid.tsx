import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import {
  PanchangData,
  PanchangLimbDetail,
  QualityLevel,
  formatDegreesHi,
  formatTimeHi,
  formatTimeShortHi,
} from '../lib/vedicPanchang';

interface PanchangGridProps {
  panchang: PanchangData;
}

const LUNAR_DAY_SIGNIFICANCE_HI: Record<number, { titleHi: string; detailHi: string; focusHi: string }> = {
  1: {
    titleHi: 'शुक्ल प्रतिपदा — नवीन संकल्प एवं उषाकाल',
    detailHi: 'अमावस्या के पश्चात् चन्द्रमा की प्रथम कला का उदय होता है। यह पक्ष का आरंभिक दिवस नए विचारों, साधना संकल्प तथा आगामी पखवाड़े की रूपरेखा तय करने के लिए प्रेरक माना जाता है।',
    focusHi: 'नवीन संकल्प · अग्नि उपासना · योजना निर्माण',
  },
  2: {
    titleHi: 'शुक्ल द्वितीया — सौहार्द एवं चन्द्र दर्शन',
    detailHi: 'बाल चन्द्र के दर्शन की पावन तिथि। भद्रा श्रेणी की यह तिथि दीर्घकालिक निर्माण, यात्रा आरंभ, परिवार में सामंजस्य और मधुर संबंधों को सुदृढ़ करने हेतु श्रेष्ठ मानी गई है।',
    focusHi: 'बाल चन्द्र दर्शन · यात्रा · नींव व निर्माण',
  },
  3: {
    titleHi: 'शुक्ल तृतीया — बल, सौभाग्य एवं सिद्धि',
    detailHi: 'माँ गौरी को समर्पित यह जया तिथि अखंड सौभाग्य, रचनात्मकता, संगीत, कला और नवीन व्यवसाय प्रारंभ करने के लिए अत्यंत फलदायी मानी जाती है।',
    focusHi: 'गौरी पूजन · कला व व्यापार · मांगलिक आरंभ',
  },
  4: {
    titleHi: 'शुक्ल चतुर्थी — विनायक गणेश साधना',
    detailHi: 'विघ्नहर्ता श्री गणेश की आराधना को समर्पित तिथि। इस दिन मध्याह्न गणेश पूजन व संकल्प से कार्यों की बाधाएँ दूर होती हैं; नवीन मांगलिक अनुबंध में संयम रखा जाता है।',
    focusHi: 'विनायक गणेश पूजन · बाधा निवारण · संयम',
  },
  5: {
    titleHi: 'शुक्ल पंचमी — विद्या, बुद्धि एवं समृद्धि',
    detailHi: 'पूर्णा श्रेणी की अत्यंत शुभ तिथि। शिक्षा आरंभ, शास्त्र अध्ययन, औषधि ग्रहण, नवीन व्यापार एवं शुभ संस्कारों में उन्नति के लिए यह दिवस सर्वोत्तम माना जाता है।',
    focusHi: 'विद्या आरंभ · औषधि व स्वास्थ्य · नवीन उद्यम',
  },
  6: {
    titleHi: 'शुक्ल षष्ठी — पराक्रम एवं यश वृद्धि',
    detailHi: 'स्वामी कार्तिकेय को समर्पित नन्दा तिथि। नेतृत्व, राजकीय कार्य, गृह निर्माण और साहसपूर्ण लक्ष्य प्राप्ति के लिए इस चन्द्र दिवस की ऊर्जा अत्यंत सहायक होती है।',
    focusHi: 'कार्तिकेय स्मरण · राजकीय कार्य · गृह निर्माण',
  },
  7: {
    titleHi: 'शुक्ल सप्तमी — सूर्य तेज एवं गतिशीलता',
    detailHi: 'भगवान सूर्य से संबद्ध भद्रा तिथि। वाहन क्रय, यात्रा, संगीत, प्रशासनिक निर्णय और सार्वजनिक सम्मान से जुड़े कार्यों के लिए यह दिन अत्यंत शुभ माना गया है।',
    focusHi: 'सूर्य अर्घ्य · यात्रा व वाहन · रचनात्मक कार्य',
  },
  8: {
    titleHi: 'शुक्ल अष्टमी — अर्धचन्द्र एवं शक्ति आराधना',
    detailHi: 'सूर्य और चन्द्र के मध्य समकोण बनने से अर्धचन्द्र प्रकाशित होता है। माँ दुर्गा व शिव उपासना, आत्मबल संवर्धन, शिल्प और सुरक्षा संबंधी कार्यों हेतु विशेष दिन।',
    focusHi: 'दुर्गाष्टमी साधना · आत्मबल · शिल्प व रक्षा',
  },
  9: {
    titleHi: 'शुक्ल नवमी — माँ शक्ति एवं संकल्प पूर्ति',
    detailHi: 'माँ दुर्गा को समर्पित तिथि। आध्यात्मिक उपासना, स्तोत्र पाठ, साधना और पुराने लंबित कार्यों को दृढ़ता से पूर्ण करने हेतु यह दिवस अत्यंत प्रभावशाली है।',
    focusHi: 'शक्ति उपासना · पाठ व जप · धैर्यपूर्ण कर्म',
  },
  10: {
    titleHi: 'शुक्ल दशमी — धर्म, विजय एवं सर्वसिद्धि',
    detailHi: 'पूर्णा श्रेणी की यह तिथि धर्म और कर्तव्य की विजय का प्रतीक है। गृह प्रवेश, यात्रा, नवीन व्यापार, अनुबंध तथा मांगलिक संस्कारों के लिए यह दिन अत्यंत शुभ है।',
    focusHi: 'मांगलिक कार्य · गृह प्रवेश · धर्म व दान',
  },
  11: {
    titleHi: 'शुक्ल एकादशी — पावन उपवास एवं भक्ति',
    detailHi: 'भगवान विष्णु को समर्पित सर्वाधिक पावन चन्द्र दिवस। उपवास, संयम, हरि स्मरण, दान और सात्विक जीवनचर्या से मन और शरीर दोनों को अद्भुत संतुलन प्राप्त होता है।',
    focusHi: 'एकादशी व्रत · विष्णु उपासना · दान-पुण्य',
  },
  12: {
    titleHi: 'शुक्ल द्वादशी — पारण, सेवा एवं स्थायित्व',
    detailHi: 'एकादशी व्रत पारण और ब्राह्मण/असहाय सेवा का दिन। यह भद्रा तिथि धार्मिक अनुष्ठान, दीर्घकालिक निवेश, संपत्ति और पारिवारिक कल्याण के कार्यों हेतु शुभ है।',
    focusHi: 'व्रत पारण · अन्नदान · धार्मिक अनुष्ठान',
  },
  13: {
    titleHi: 'शुक्ल त्रयोदशी — प्रदोष एवं शिव कृपा',
    detailHi: 'संध्याकाल में भगवान शिव की आराधना (प्रदोष व्रत) हेतु अत्यंत पुण्यदायी जया तिथि। सौहार्द, यात्रा, वस्त्र-आभूषण और मंगल कार्यों में सफलता प्राप्त होती है।',
    focusHi: 'प्रदोष शिव पूजन · यात्रा · मांगलिक सौहार्द',
  },
  14: {
    titleHi: 'शुक्ल चतुर्दशी — पूर्णिमा पूर्व साधना वेला',
    detailHi: 'पूर्ण चन्द्र से ठीक पूर्व का तीव्र आध्यात्मिक दिवस। रुद्राभिषेक, मंत्र जप, आत्ममंथन तथा सेवा कार्यों हेतु श्रेष्ठ; नवीन मांगलिक आरंभ सामान्यतः पूर्णिमा हेतु रखे जाते हैं।',
    focusHi: 'शिव आराधना · मंत्र साधना · आत्मसंयम',
  },
  15: {
    titleHi: 'पूर्णिमा — पूर्ण चन्द्र एवं परिपूर्णता',
    detailHi: 'चन्द्रमा अपनी सोलह कलाओं से पूर्ण प्रकाशित होता है। पवित्र स्नान, दान, सत्यनारायण कथा, ध्यान और कृतज्ञता के लिए यह सम्पूर्ण मास का सर्वाधिक तेजस्वी व मंगलकारी दिवस है।',
    focusHi: 'पवित्र स्नान व दान · सत्यनारायण कथा · ध्यान',
  },
  16: {
    titleHi: 'कृष्ण प्रतिपदा — संतुलन एवं समीक्षा आरंभ',
    detailHi: 'पूर्णिमा के उपरांत कृष्ण पक्ष का प्रथम दिन। पिछले पखवाड़े के कार्यों की समीक्षा करने, दिनचर्या को व्यवस्थित करने और नियमित कर्म को स्थिरता देने हेतु उपयुक्त।',
    focusHi: 'कार्य समीक्षा · नियमित साधना · व्यवस्था',
  },
  17: {
    titleHi: 'कृष्ण द्वितीया — स्थिरता एवं व्यवहार कुशलता',
    detailHi: 'ब्रह्मा जी को समर्पित भद्रा तिथि। यात्रा, संपत्ति व्यवस्था, रचनात्मक संवाद और परिवार के साथ महत्वपूर्ण विषयों पर विचार-विमर्श के लिए यह दिवस शुभ माना जाता है।',
    focusHi: 'यात्रा · गृह व्यवस्था · शांत संवाद',
  },
  18: {
    titleHi: 'कृष्ण तृतीया — संकल्प एवं कला साधना',
    detailHi: 'माँ गौरी की जया तिथि। कला, संगीत, लेखन, गृह कार्य और व्यापारिक योजनाओं को सुदृढ़ बनाने के लिए यह चन्द्र दिवस अनुकूल फल प्रदान करता है।',
    focusHi: 'गौरी स्मरण · कला व शिल्प · कार्य विस्तार',
  },
  19: {
    titleHi: 'कृष्ण चतुर्थी — संकष्टी गणेश एवं विघ्नहरण',
    detailHi: 'संकष्टी श्री गणेश चतुर्थी के रूप में विख्यात। चन्द्रोदय पर अर्घ्य व गणेश पूजन से मानसिक शांति और कष्ट निवारण होता है; नए मांगलिक अनुबंध टालना श्रेष्ठ है।',
    focusHi: 'संकष्टी गणेश पूजन · चन्द्र अर्घ्य · धैर्य',
  },
  20: {
    titleHi: 'कृष्ण पंचमी — ज्ञान, चिकित्सा एवं समृद्धि',
    detailHi: 'पूर्णा तिथि होने से यह कृष्ण पक्ष का अत्यंत शुभ दिवस है। अध्ययन, स्वास्थ्य उपचार, व्यवसाय संचालन एवं परामर्श से जुड़े कार्यों में उत्तम परिणाम मिलते हैं।',
    focusHi: 'अध्ययन व शोध · स्वास्थ्य लाभ · व्यवसाय',
  },
  21: {
    titleHi: 'कृष्ण षष्ठी — परिश्रम एवं लक्ष्य सिद्धि',
    detailHi: 'नन्दा श्रेणी की यह तिथि अनुशासित परिश्रम, तकनीकी कार्य, गृह रखरखाव और प्रशासनिक प्रक्रियाओं को आगे बढ़ाने हेतु सकारात्मक मानी जाती है।',
    focusHi: 'प्रशासनिक कार्य · निर्माण · परिश्रम',
  },
  22: {
    titleHi: 'कृष्ण सप्तमी — आरोग्य एवं सूर्य उपासना',
    detailHi: 'सूर्य देव की भद्रा तिथि। आरोग्य साधना, यात्रा, वाहन संबंधी कार्य तथा आवश्यक व्यावसायिक निर्णयों के लिए यह चन्द्र दिवस अनुकूल माना गया है।',
    focusHi: 'सूर्य वन्दन · यात्रा · आरोग्य साधना',
  },
  23: {
    titleHi: 'कृष्ण अष्टमी — कालाष्टमी एवं अंतर्मुखी बल',
    detailHi: 'क्षीण होते अर्धचन्द्र का यह दिवस श्री भैरव एवं शिव स्मरण, आत्मरक्षा, अनुशासन और कठिन परिस्थितियों के धैर्यपूर्ण समाधान हेतु विशेष महत्व रखता है।',
    focusHi: 'भैरव व शिव स्मरण · आत्मअनुशासन · संरक्षण',
  },
  24: {
    titleHi: 'कृष्ण नवमी — शक्ति स्मरण एवं कार्य पूर्णता',
    detailHi: 'माँ शक्ति की आराधना और अधूरे कार्यों को पूर्ण करने का दिन। इस रिक्ता तिथि में नवीन मांगलिक आरंभ के स्थान पर अभ्यास, शुद्धि व नियमित कर्म श्रेष्ठ रहते हैं।',
    focusHi: 'शक्ति स्मरण · लंबित कार्य पूर्णता · संयम',
  },
  25: {
    titleHi: 'कृष्ण दशमी — कर्तव्य पालन एवं शुभता',
    detailHi: 'पूर्णा श्रेणी की शुभ तिथि। आवश्यक यात्रा, राजकीय संवाद, दान-धर्म और पारिवारिक उत्तरदायित्वों के निर्वहन के लिए यह दिवस शुभ माना जाता है।',
    focusHi: 'धर्म-कर्म · आवश्यक यात्रा · पारिवारिक दायित्व',
  },
  26: {
    titleHi: 'कृष्ण एकादशी — आत्मशुद्धि एवं हरि भक्ति',
    detailHi: 'कृष्ण पक्ष की एकादशी आत्मशुद्धि, उपवास, जप और अनावश्यक विचारों से मुक्ति का पावन अवसर प्रदान करती है। भगवान विष्णु का स्मरण मन को शांत करता है।',
    focusHi: 'एकादशी व्रत · जप व ध्यान · सात्विक आहार',
  },
  27: {
    titleHi: 'कृष्ण द्वादशी — पारण, क्षमा एवं दान',
    detailHi: 'एकादशी पारण, गौ-सेवा, अन्नदान और धार्मिक कर्तव्यों के निर्वाह का शुभ दिवस। पारिवारिक सद्भाव और शांत निर्णयों के लिए यह दिन अनुकूल है।',
    focusHi: 'व्रत पारण · दान-सेवा · पारिवारिक सद्भाव',
  },
  28: {
    titleHi: 'कृष्ण त्रयोदशी — प्रदोष व्रत एवं शिव अर्चना',
    detailHi: 'प्रदोष काल में भगवान शिव की पूजा हेतु अत्यंत पावन दिवस। क्षीण चन्द्र के इस समय में शिव उपासना से मानसिक स्थिरता और कल्याण प्राप्त होता है।',
    focusHi: 'प्रदोष शिव पूजन · शांति कर्म · स्तोत्र पाठ',
  },
  29: {
    titleHi: 'कृष्ण चतुर्दशी — मासिक शिवरात्रि एवं ध्यान',
    detailHi: 'अमावस्या से पूर्व का गहन साधना दिवस (मासिक शिवरात्रि)। शिव अभिषेक, रात्रि ध्यान, योग और आंतरिक शुद्धि हेतु सर्वोत्तम; मांगलिक आरंभ वर्जित।',
    focusHi: 'मासिक शिवरात्रि · रुद्राभिषेक · ध्यान',
  },
  30: {
    titleHi: 'अमावस्या — पितृ स्मरण एवं मौन शुद्धि',
    detailHi: 'सूर्य और चन्द्र का संयोग होने से आकाश में चन्द्र अदृश्य रहता है। पितृ तर्पण, पवित्र स्नान, दान, मौन साधना और पूर्वजों के प्रति कृतज्ञता व्यक्त करने का परम पुण्य दिवस।',
    focusHi: 'पितृ तर्पण · स्नान-दान · मौन व आत्मचिंतन',
  },
};

function getMoonPhaseNameHi(tithiNumber: number, isShukla: boolean): string {
  if (tithiNumber === 30) return 'अमावस्या (नवचन्द्र)';
  if (tithiNumber === 15) return 'पूर्णिमा (पूर्ण चन्द्र)';
  if (isShukla) {
    if (tithiNumber <= 6) return 'शुक्ल बाल चन्द्र (वर्धमान)';
    if (tithiNumber <= 8) return 'शुक्ल अर्धचन्द्र';
    return 'शुक्ल वर्धमान चन्द्र';
  }
  if (tithiNumber <= 21) return 'कृष्ण क्षीणमान चन्द्र';
  if (tithiNumber <= 23) return 'कृष्ण अर्धचन्द्र';
  return 'कृष्ण क्षीण चन्द्र';
}

function qualityColorClass(q: QualityLevel): string {
  switch (q) {
    case 'ati-shubh':
    case 'shubh':
      return 'text-[#1B6B46]';
    case 'samanya':
      return 'text-[#9A6314]';
    case 'ashubh':
      return 'text-[#9F2B2B]';
  }
}

/** Crisp SVG Moon Phase Disk matching exact astronomical phase angle (0=Amavasya, 180=Purnima) */
const MoonPhaseVisual: React.FC<{
  phaseAngle: number;
  illumination: number;
  size?: number;
  showOrbitRing?: boolean;
}> = ({ phaseAngle, illumination, size = 56, showOrbitRing = false }) => {
  // phaseAngle: 0..180 waxing (Shukla), 180..360 waning (Krishna)
  const vb = 100;
  const cx = 50;
  const cy = 50;
  const r = showOrbitRing ? 34 : 42;
  const isWaxing = phaseAngle <= 180;
  const cosPhase = Math.cos((phaseAngle * Math.PI) / 180);
  const rxTerm = Math.abs(cosPhase) * r;

  // Sweep flags for terminator curve
  const outerSweep = isWaxing ? 1 : 0;
  const innerSweep = isWaxing ? (phaseAngle < 90 ? 0 : 1) : phaseAngle < 270 ? 0 : 1;

  const litPath =
    illumination <= 1
      ? ''
      : illumination >= 99
      ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
      : `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r} A ${rxTerm.toFixed(
          2
        )} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${vb} ${vb}`}
      aria-label={`चन्द्र कला ${illumination}% प्रकाशित`}
      className="shrink-0"
    >
      {showOrbitRing && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={45}
            fill="none"
            stroke="#D5CCB9"
            strokeWidth="1"
            strokeDasharray="2.5 3"
          />
          <circle cx={cx} cy={5} r="2" fill="#B83B1D" />
          <circle cx={cx} cy={95} r="1.5" fill="#9A6314" />
          <circle cx={5} cy={cy} r="1.5" fill="#9A6314" />
          <circle cx={95} cy={cy} r="1.5" fill="#9A6314" />
        </>
      )}
      <circle cx={cx} cy={cy} r={r} fill="#26211C" stroke="#C8BFA9" strokeWidth="1.25" />
      {litPath && <path d={litPath} fill="#F2E8D0" />}
    </svg>
  );
};

export const PanchangGrid: React.FC<PanchangGridProps> = ({ panchang }) => {
  const [selectedKey, setSelectedKey] = useState<PanchangLimbDetail['key']>('tithi');

  const selectedLimb =
    panchang.limbs.find((l) => l.key === selectedKey) ?? panchang.limbs[0];

  const tithiLimb = panchang.limbs[0];
  const pakshaDay = panchang.isShuklaPaksha
    ? panchang.tithiNumber
    : panchang.tithiNumber - 15; // 1..15 within current Paksha
  const daysRemainingInPaksha = Math.max(0, 15 - pakshaDay);
  const phaseNameHi = getMoonPhaseNameHi(panchang.tithiNumber, panchang.isShuklaPaksha);
  const lunarDayInfo =
    LUNAR_DAY_SIGNIFICANCE_HI[panchang.tithiNumber] ?? LUNAR_DAY_SIGNIFICANCE_HI[1];

  const pakshaSignificanceHi = panchang.isShuklaPaksha
    ? 'शुक्ल पक्ष (वर्धमान चन्द्र काल) में चन्द्रमा की कलाएँ प्रतिदिन बढ़ती हैं। वैदिक परंपरा में यह पखवाड़ा नवीन आरंभ, विस्तार, संकल्प सिद्धि एवं मांगलिक ऊर्जा के संवर्धन के लिए अत्यंत अनुकूल माना गया है।'
    : 'कृष्ण पक्ष (क्षीणमान चन्द्र काल) में चन्द्रमा की कलाएँ क्रमशः घटती हैं। यह पखवाड़ा अंतर्मुखी साधना, चिंतन, शुद्धि, लंबित कार्यों की पूर्णता तथा पितृ स्मरण के लिए विशेष रूप से उपयुक्त माना जाता है।';

  // 5 visual milestone phases across the current 15-day Paksha
  const pakshaMilestones = panchang.isShuklaPaksha
    ? [
        { day: 1, label: 'प्रतिपदा', angle: 12, illum: 2 },
        { day: 4, label: 'चतुर्थी', angle: 48, illum: 17 },
        { day: 8, label: 'अष्टमी', angle: 90, illum: 50 },
        { day: 11, label: 'एकादशी', angle: 132, illum: 83 },
        { day: 15, label: 'पूर्णिमा', angle: 180, illum: 100 },
      ]
    : [
        { day: 1, label: 'प्रतिपदा', angle: 192, illum: 98 },
        { day: 4, label: 'चतुर्थी', angle: 228, illum: 83 },
        { day: 8, label: 'अष्टमी', angle: 270, illum: 50 },
        { day: 11, label: 'एकादशी', angle: 312, illum: 17 },
        { day: 15, label: 'अमावस्या', angle: 358, illum: 0 },
      ];

  return (
    <section
      id="vaidik-panchang"
      aria-labelledby="vaidik-panchang-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            04. पञ्चाङ्ग विवरण, चन्द्र कला एवं खगोलीय सारणी
          </p>
          <h2
            id="vaidik-panchang-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            सम्पूर्ण वैदिक पंचांग ({panchang.dateStrHi})
          </h2>
        </div>

        <p className="text-xs text-[#645B50]">
          लाहिड़ी चित्रपक्ष अयनांश · उदया तिथि सिद्धांत पर आधारित
        </p>
      </div>

      {/* 5 Limbs Interactive Selector Grid */}
      <div
        role="tablist"
        aria-label="पंचांग के पाँच अंग"
        className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#E4DDD1] rounded-lg overflow-hidden bg-[#FFFFFF]"
      >
        {panchang.limbs.map((limb, index) => {
          const isSelected = limb.key === selectedKey;
          return (
            <button
              key={limb.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedKey(limb.key)}
              className={`text-left p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#B83B1D] ${
                index < panchang.limbs.length - 1 ? 'border-b lg:border-b-0 lg:border-r border-[#E4DDD1]' : ''
              } ${
                isSelected
                  ? 'bg-[#F3EFE7]'
                  : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
                <span>{limb.labelHi}</span>
                <span className={`font-medium ${qualityColorClass(limb.quality)}`}>
                  {limb.qualityLabelHi}
                </span>
              </div>

              <p className="mt-2 font-display text-xl text-[#1C1814] leading-snug">
                {limb.nameHi}
              </p>

              <p className="mt-1 text-xs text-[#645B50]">{limb.subInfoHi}</p>

              <p className="mt-3 pt-2.5 border-t border-[#E4DDD1]/80 text-xs font-mono tabular-nums text-[#645B50]">
                {limb.key === 'vara'
                  ? 'अगले सूर्योदय तक'
                  : limb.endTimeMinutes !== null
                  ? `समाप्ति: ${formatTimeHi(limb.endTimeMinutes)}`
                  : 'सम्पूर्ण दिन'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Limb Detailed Vedic Guide */}
      <div
        role="tabpanel"
        className="mt-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg p-5 sm:p-6"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs text-[#645B50]">
              {selectedLimb.labelHi} विस्तृत विवेचन ·{' '}
              <span className={`font-medium ${qualityColorClass(selectedLimb.quality)}`}>
                {selectedLimb.qualityLabelHi}
              </span>
            </p>
            <h3 className="font-display text-2xl text-[#1C1814] mt-1">
              {selectedLimb.nameHi}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#1C1814]">
              {selectedLimb.guidanceHi}
            </p>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-x-8 gap-y-3 text-xs shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-[#E4DDD1]">
            <div>
              <dt className="text-[#645B50]">अधिपति देवता</dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1C1814]">{selectedLimb.deityHi}</dd>
            </div>
            <div>
              <dt className="text-[#645B50]">स्वामी / प्रकृति</dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1C1814]">{selectedLimb.lordHi}</dd>
            </div>
            <div>
              <dt className="text-[#645B50]">स्वभाव</dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1C1814]">{selectedLimb.natureHi}</dd>
            </div>
            <div>
              <dt className="text-[#645B50]">आगामी {selectedLimb.labelHi}</dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1C1814]">
                {selectedLimb.nextNameHi ?? '—'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Dedicated Moon Phase (Paksha) & Lunar Day Significance Visual Section */}
      <div
        aria-labelledby="chandra-paksha-heading"
        className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
            <h3 id="chandra-paksha-heading" className="text-sm font-semibold text-[#1C1814]">
              चन्द्र कला एवं पक्ष दर्शन
            </h3>
            <span aria-hidden="true">·</span>
            <span>{panchang.pakshaHi}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">चन्द्र दिवस {pakshaDay}/15</span>
          </div>

          <p className="text-xs font-mono tabular-nums text-[#645B50]">
            {daysRemainingInPaksha === 0
              ? panchang.isShuklaPaksha
                ? 'आज पावन पूर्णिमा है'
                : 'आज अमावस्या है'
              : panchang.isShuklaPaksha
              ? `पूर्णिमा तक शेष: ${daysRemainingInPaksha} दिन`
              : `अमावस्या तक शेष: ${daysRemainingInPaksha} दिन`}
          </p>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 Columns: Live Astronomical Moon Icon & Paksha Cycle Track */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="flex items-center gap-5">
              <MoonPhaseVisual
                phaseAngle={panchang.moonPhaseAngle}
                illumination={panchang.moonIllumination}
                size={92}
                showOrbitRing
              />
              <div>
                <p className="text-xs font-medium text-[#B83B1D]">{panchang.pakshaHi}</p>
                <p className="font-display text-2xl text-[#1C1814] mt-0.5 leading-snug">
                  {phaseNameHi}
                </p>
                <p className="mt-1.5 text-xs font-mono tabular-nums text-[#645B50]">
                  प्रकाश: {panchang.moonIllumination}% · कोण: {Math.round(panchang.moonPhaseAngle)}°
                </p>
                <p className="mt-1 text-xs text-[#645B50]">
                  चन्द्रोदय:{' '}
                  <span className="font-mono tabular-nums text-[#1C1814]">
                    {panchang.moonriseMinutes !== null
                      ? formatTimeShortHi(panchang.moonriseMinutes)
                      : 'नहीं'}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  राशि: <span className="text-[#1C1814]">{panchang.chandraRashiHi}</span>
                </p>
              </div>
            </div>

            {/* 15-Day Paksha Visual Milestone Progression */}
            <div className="pt-4 border-t border-[#E4DDD1]">
              <div className="flex items-center justify-between text-[11px] text-[#645B50] mb-2">
                <span>{panchang.isShuklaPaksha ? 'शुक्ल पक्ष यात्रा (अमावस्या → पूर्णिमा)' : 'कृष्ण पक्ष यात्रा (पूर्णिमा → अमावस्या)'}</span>
                <span className="font-mono tabular-nums text-[#1C1814] font-medium">
                  दिन {pakshaDay} / 15
                </span>
              </div>

              {/* 15-step discrete lunar progression bar */}
              <div
                className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1"
                role="img"
                aria-label={`${panchang.pakshaHi} का 15 दिवसीय चन्द्र चक्र — वर्तमान दिवस ${pakshaDay}`}
              >
                {Array.from({ length: 15 }, (_, idx) => {
                  const day = idx + 1;
                  const isCurrent = day === pakshaDay;
                  const isPast = day < pakshaDay;
                  return (
                    <div
                      key={day}
                      title={`${panchang.pakshaHi} दिन ${day}`}
                      className={`h-2 rounded-xs transition-colors ${
                        isCurrent
                          ? 'bg-[#B83B1D]'
                          : isPast
                          ? 'bg-[#1C1814]/45'
                          : 'bg-[#E4DDD1]'
                      }`}
                    />
                  );
                })}
              </div>

              {/* 5 Mini Moon Phase Milestone Icons */}
              <div className="mt-3.5 grid grid-cols-5 gap-2">
                {pakshaMilestones.map((m) => {
                  const isNearCurrent = Math.abs(pakshaDay - m.day) <= 1;
                  return (
                    <div
                      key={m.label}
                      className="flex flex-col items-center text-center"
                    >
                      <MoonPhaseVisual
                        phaseAngle={m.angle}
                        illumination={m.illum}
                        size={26}
                      />
                      <span
                        className={`mt-1 text-[11px] leading-tight ${
                          isNearCurrent
                            ? 'font-semibold text-[#B83B1D]'
                            : 'text-[#645B50]'
                        }`}
                      >
                        {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Lunar Day & Paksha Vedic Significance in Hindi */}
          <div className="lg:col-span-7 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-4">
            <div>
              <p className="text-xs text-[#645B50]">
                आज के चन्द्र दिवस का शास्त्रीय महत्व · {tithiLimb.natureHi} · देवता: {tithiLimb.deityHi}
              </p>
              <h4 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
                {lunarDayInfo.titleHi}
              </h4>
              <p className="mt-2 text-sm leading-[1.75] text-[#1C1814] max-w-prose">
                {lunarDayInfo.detailHi}
              </p>
              <p className="mt-2.5 text-xs text-[#1B6B46] font-medium">
                प्रमुख आचरण: <span className="text-[#1C1814] font-normal">{lunarDayInfo.focusHi}</span>
              </p>
            </div>

            <div className="pt-4 border-t border-[#E4DDD1]">
              <p className="text-xs font-semibold text-[#1C1814]">
                {panchang.pakshaHi} का वैदिक प्रभाव
              </p>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#645B50] max-w-prose">
                {pakshaSignificanceHi}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Ephemeris & Samvatsara Definition Table */}
      <div className="mt-8 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
          <h3 className="font-display text-xl text-[#1C1814]">
            संवत्सर, मास एवं ग्रह स्थिति सारणी
          </h3>
          <p className="text-xs sm:text-sm text-[#645B50] font-mono tabular-nums">
            निरयण स्थिति: सूर्य {formatDegreesHi(panchang.sunLongitude)} · चन्द्र{' '}
            {formatDegreesHi(panchang.moonLongitude)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 divide-y sm:divide-y-0 divide-[#E4DDD1]">
            <dl className="divide-y divide-[#E4DDD1] text-sm">
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">विक्रम संवत्</dt>
                <dd className="font-mono tabular-nums font-medium text-[#1C1814]">
                  {panchang.vikramSamvat}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">शक संवत्</dt>
                <dd className="font-mono tabular-nums font-medium text-[#1C1814]">
                  {panchang.shakaSamvat}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">पूर्णिमांत मास</dt>
                <dd className="font-medium text-[#1C1814]">{panchang.purnimantaMonthHi}</dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">अमांत मास</dt>
                <dd className="font-medium text-[#1C1814]">{panchang.amantaMonthHi}</dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">ऋतु एवं अयन</dt>
                <dd className="font-medium text-[#1C1814]">
                  {panchang.rituHi} · {panchang.ayanaHi}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">द्वितीय करण</dt>
                <dd className="font-medium text-[#1C1814] text-right">
                  {panchang.karanaSecondHi}
                  {panchang.karanaSecondEndMinutes !== null && (
                    <span className="block text-xs font-mono tabular-nums text-[#645B50] font-normal">
                      {formatTimeHi(panchang.karanaSecondEndMinutes)} तक
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <dl className="divide-y divide-[#E4DDD1] text-sm">
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">सूर्य राशि</dt>
                <dd className="font-medium text-[#1C1814]">
                  {panchang.suryaRashiHi}{' '}
                  <span className="font-mono text-xs tabular-nums text-[#645B50] font-normal">
                    ({formatDegreesHi(panchang.sunLongitude % 30)})
                  </span>
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">चन्द्र राशि</dt>
                <dd className="font-medium text-[#1C1814]">
                  {panchang.chandraRashiHi}{' '}
                  <span className="font-mono text-xs tabular-nums text-[#645B50] font-normal">
                    ({formatDegreesHi(panchang.moonLongitude % 30)})
                  </span>
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">लाहिड़ी अयनांश</dt>
                <dd className="font-mono tabular-nums font-medium text-[#1C1814]">
                  {formatDegreesHi(panchang.ayanamsa)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">चन्द्र निवास</dt>
                <dd className="font-medium text-[#1C1814]">{panchang.chandraNivasHi}</dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">अग्नि वास</dt>
                <dd className="font-medium text-[#1C1814] text-right">{panchang.agniVaasHi}</dd>
              </div>
              <div className="py-3 flex justify-between gap-3">
                <dt className="text-[#645B50]">दिशा शूल</dt>
                <dd className="font-medium text-[#9F2B2B] text-right">{panchang.dishaShoolHi}</dd>
              </div>
            </dl>
          </div>

        {/* Disha Shool Travel Remedy Line */}
        <div className="mt-4 pt-4 border-t border-[#E4DDD1] flex items-start gap-2.5 text-xs text-[#645B50]">
          <Compass className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-[#1C1814] font-medium">दिशा शूल परिहार ({panchang.weekdayHi}):</strong>{' '}
            यदि आज {panchang.dishaShoolHi} की यात्रा आवश्यक हो, तो {panchang.dishaShoolRemedyHi}।
          </p>
        </div>
      </div>
    </section>
  );
};
