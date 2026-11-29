import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Minus,
} from 'lucide-react';
import { HouseSavSummary, HouseStrengthTier } from '../lib/ashtakavarga';
import { useUserProfile } from '../context/UserProfileContext';

const BASELINE_SAV = 28;

type ReportFilterMode = 'all' | 'above-baseline' | 'strong' | 'balanced' | 'effort';
type ReportSortMode = 'house' | 'highest' | 'lowest';

interface HouseEditorialSpec {
  bhavaSanskritHi: string;
  categoryHi: string;
  isDusthana?: boolean;
  isLowerPreferred?: boolean; // House 12 (expense) & 8 (sudden hurdles) have classical nuance
  strongStrengthHi: string;
  balancedStrengthHi: string;
  effortStrengthHi: string;
  strongWatchpointHi: string;
  balancedWatchpointHi: string;
  effortWatchpointHi: string;
  guidanceHi: string;
}

const HOUSE_EDITORIAL_SPECS: Record<number, HouseEditorialSpec> = {
  1: {
    bhavaSanskritHi: 'तनु भाव (लग्न)',
    categoryHi: 'केंद्र · त्रिकोण',
    strongStrengthHi:
      'आत्मबल, शारीरिक स्फूर्ति और निर्णय क्षमता मानक स्तर से ऊपर है; कठिन परिस्थितियों में भी आप स्वतः नेतृत्व संभाल लेते हैं।',
    balancedStrengthHi:
      'व्यक्तित्व में स्थिरता और संतुलित आत्मविश्वास है; नियमित अनुशासन से स्वास्थ्य और प्रतिष्ठा दोनों सुदृढ़ रहते हैं।',
    effortStrengthHi:
      'स्वाभाविक रूप से अधिक संवेदनशील और विचारशील प्रवृत्ति रहती है, जो सही मार्गदर्शन मिलने पर गहन परिपक्वता में बदलती है।',
    strongWatchpointHi:
      'उच्च आत्मबल के कारण कभी-कभी दूसरों की गति धीमी लग सकती है — सहयोगियों के सुझावों को धैर्य से सुनना लाभकारी रहेगा।',
    balancedWatchpointHi:
      'असंतुलित दिनचर्या या अनियमित निद्रा ऊर्जा को शीघ्र प्रभावित कर सकती है; प्रातःकालीन नियम बनाए रखें।',
    effortWatchpointHi:
      'मानक २८ से कम बिंदु होने के कारण थकान, आत्म-संदेह या स्वास्थ्य उतार-चढ़ाव शीघ्र अनुभव हो सकते हैं; नियमित व्यायाम व प्राणायाम आवश्यक है।',
    guidanceHi:
      'सूर्योदय के समय नियमित जल-अर्पण और निश्चित दैनिक दिनचर्या प्रथम भाव के बल को स्थायी बनाती है।',
  },
  2: {
    bhavaSanskritHi: 'धन व कुटुम्ब भाव',
    categoryHi: 'अर्थ त्रिकोण',
    strongStrengthHi:
      'धन संचय, वित्तीय सुरक्षा, पारिवारिक सहयोग और प्रभावशाली वाणी में मानक से अधिक सहजता प्राप्त होती है।',
    balancedStrengthHi:
      'नियमित आय-बचत अनुशासन और सौम्य पारिवारिक संवाद से आर्थिक आधार स्थिर व भरोसेमंद बना रहता है।',
    effortStrengthHi:
      'सचेत बजट प्रबंधन और मितव्ययिता का अभ्यास करने पर आर्थिक निर्णय अधिक विवेकपूर्ण और सुरक्षित बनते हैं।',
    strongWatchpointHi:
      'समृद्धि के साथ विलासिता या अनावश्यक संग्रह की प्रवृत्ति पर संतुलन रखें और सात्त्विक आहार अपनाएँ।',
    balancedWatchpointHi:
      'वित्तीय लक्ष्यों को लिखित रूप में रखें ताकि आकस्मिक पारिवारिक खर्च बजट को असंतुलित न करें।',
    effortWatchpointHi:
      'मानक से कम बिंदु होने से बचत टिकने में विलंब या वाणी में अनजाने तीखेपन से पारिवारिक असहमति संभव है — सौम्य संवाद व स्पष्ट बचत योजना रखें।',
    guidanceHi:
      'मासिक बचत को आय आते ही अलग सुरक्षित करना और मधुर, सत्य वाणी का अभ्यास द्वितीय भाव को प्रबल करता है।',
  },
  3: {
    bhavaSanskritHi: 'सहज व पराक्रम भाव',
    categoryHi: 'उपचय · काम त्रिकोण',
    strongStrengthHi:
      'उच्च उपचय बल के कारण साहस, पहल क्षमता, लेखन-संवाद और व्यावहारिक कौशल में समय के साथ निरंतर निखार आता है।',
    balancedStrengthHi:
      'निरंतर अभ्यास, संपर्क विस्तार और व्यवस्थित प्रयास से मध्यम अवधि के लक्ष्य सुगमता से पूरे होते हैं।',
    effortStrengthHi:
      'अनावश्यक जोखिम उठाने के बजाय शांत तैयारी और गहराई से सोचने की क्षमता आपको गलतियों से बचाती है।',
    strongWatchpointHi:
      'एक साथ अनेक नए कार्य प्रारंभ करने से ऊर्जा बिखर सकती है — प्राथमिकता तय करके लक्ष्य पूर्ण करें।',
    balancedWatchpointHi:
      'छोटी-मोटी बाधाओं पर उत्साह कम न होने दें; नियमित कौशल अभ्यास निरंतर परिणाम देगा।',
    effortWatchpointHi:
      'मानक २८ से कम बिंदु होने से नई पहल प्रारंभ करने में झिझक या कार्य अधूरे छूटने की प्रवृत्ति रह सकती है — छोटे, निश्चित चरणों में आगे बढ़ें।',
    guidanceHi:
      'छोटे दैनिक लक्ष्य लिखकर पूर्ण करना और भाई-बहनों व सहकर्मियों से सकारात्मक संवाद तृतीय भाव को सशक्त करता है।',
  },
  4: {
    bhavaSanskritHi: 'सुख व मातृ भाव',
    categoryHi: 'केंद्र · मोक्ष त्रिकोण',
    strongStrengthHi:
      'गृह-सुख, अचल संपत्ति, वाहन सुविधा, माता का स्नेह और आंतरिक भावनात्मक संतोष मानक से अधिक सुदृढ़ है।',
    balancedStrengthHi:
      'घर-परिवार के वातावरण और कार्य-जीवन संतुलन को व्यवस्थित रखने पर शांत और स्थिर जीवन-आधार बना रहता है।',
    effortStrengthHi:
      'आंतरिक संतोष को बाहरी वस्तुओं के बजाय आध्यात्मिक शांति और सादगी से जोड़ना आपको विशेष मानसिक दृढ़ता देता है।',
    strongWatchpointHi:
      'सुख-सुविधाओं में अत्यधिक आराम की प्रवृत्ति से बचें और घर के ईशान कोण को स्वच्छ व प्रकाशित रखें।',
    balancedWatchpointHi:
      'कार्य का तनाव घर तक न लाएँ; परिवार के साथ शांत समय बिताने से चतुर्थ भाव का शुभ फल बढ़ता है।',
    effortWatchpointHi:
      'मानक से कम बिंदु होने पर मानसिक बेचैनी, संपत्ति संबंधी विलंब या घरेलू शांति में उतार-चढ़ाव आ सकते हैं — भूमि/गृह निर्णयों में धैर्य व जाँच रखें।',
    guidanceHi:
      'संध्या समय घर में घी का दीपक, माता-वरिष्ठों का सम्मान और रात्रि शांत श्वास-ध्यान चतुर्थ भाव को संतुलित रखता है।',
  },
  5: {
    bhavaSanskritHi: 'सुत व बुद्धि भाव',
    categoryHi: 'त्रिकोण · धर्म त्रिकोण',
    strongStrengthHi:
      'उच्च त्रिकोण बिंदु तीव्र विवेक, रचनात्मक प्रतिभा, उच्च शिक्षा, मंत्र-सिद्धि और संतान पक्ष से गौरव प्रदान करते हैं।',
    balancedStrengthHi:
      'नियमित स्वाध्याय, योजनाबद्ध अध्ययन और संयमित रचनात्मक प्रयास से बौद्धिक व शैक्षणिक प्रगति स्थिर रहती है।',
    effortStrengthHi:
      'अनुभवजन्य सीख और प्रमाणित मार्ग पर चलना आपको आवेगपूर्ण निर्णयों से सुरक्षित रखता है।',
    strongWatchpointHi:
      'अपनी बुद्धि या विचार पर अत्यधिक आग्रह न रखें; व्यावहारिक क्रियान्वयन को भी उतना ही महत्व दें।',
    balancedWatchpointHi:
      'एकाग्रता बनाए रखने के लिए एक समय में एक ही प्रमुख अध्ययन या रचनात्मक प्रोजेक्ट चुनें।',
    effortWatchpointHi:
      'मानक २८ से कम बिंदु होने के कारण सट्टा, त्वरित जोखिम वाले निवेश या एकाग्रता भंग होने से हानि संभव है — सुरक्षित व दीर्घकालिक मार्ग चुनें।',
    guidanceHi:
      'प्रतिदिन १५ मिनट शांत स्वाध्याय, इष्ट-मंत्र जप और विवेकपूर्ण दीर्घकालिक योजना पंचम भाव को उज्ज्वल बनाती है।',
  },
  6: {
    bhavaSanskritHi: 'रिपु, रोग व सेवा भाव',
    categoryHi: 'उपचय · त्रिक',
    isDusthana: true,
    strongStrengthHi:
      'षष्ठ भाव उपचय स्थान है — यहाँ मानक से अधिक बिंदु प्रतिस्पर्धा में विजय, रोग-प्रतिरोधक क्षमता और जटिल कार्य निपटाने की प्रबल शक्ति देते हैं।',
    balancedStrengthHi:
      'अनुशासित कार्यशैली, नियमित स्वास्थ्य देखभाल और व्यावहारिक समस्या-समाधान से दैनिक बाधाएँ नियंत्रण में रहती हैं।',
    effortStrengthHi:
      'शांतिप्रिय कार्यशैली और अनावश्यक टकराव से दूरी रखने की प्रवृत्ति आपका समय व मानसिक ऊर्जा सुरक्षित रखती है।',
    strongWatchpointHi:
      'हर बात को प्रतिस्पर्धा या बहस का रूप न दें; सेवा-भाव और विनम्रता से उच्च षष्ठ बल सर्वोत्तम फल देता है।',
    balancedWatchpointHi:
      'लंबित कागज़ी काम, ऋण किश्तों और स्वास्थ्य जांच को समय पर पूर्ण करते रहें।',
    effortWatchpointHi:
      'मानक से कम बिंदु होने पर कार्यस्थल का दबाव, थकान या पुराने ऋण/विवाद अधिक भारी लग सकते हैं — नया ऋण टालें और नियमित स्वास्थ्य अनुशासन रखें।',
    guidanceHi:
      'संतुलित आहार, समयबद्ध कार्य-सूची और ज़रूरतमंदों की सेवा षष्ठ भाव की चुनौतियों को शक्ति में बदलती है।',
  },
  7: {
    bhavaSanskritHi: 'कलत्र व साझेदारी भाव',
    categoryHi: 'केंद्र · काम त्रिकोण',
    strongStrengthHi:
      'दांपत्य सौहार्द, विश्वसनीय व्यापारिक साझेदारी, जन-संपर्क और सामाजिक आकर्षण मानक स्तर से उल्लेखनीय रूप से प्रबल है।',
    balancedStrengthHi:
      'पारदर्शी संवाद, परस्पर सम्मान और स्पष्ट समझौतों के साथ वैवाहिक व व्यावसायिक संबंध संतुलित रहते हैं।',
    effortStrengthHi:
      'आत्मनिर्भर कार्यशैली और संबंधों में स्पष्ट सीमाएँ तय करना आपको अनावश्यक निर्भरता से बचाता है।',
    strongWatchpointHi:
      'दूसरों की अपेक्षाओं को पूरा करते समय अपने मूल सिद्धांतों और समय-सीमा का भी ध्यान रखें।',
    balancedWatchpointHi:
      'छोटी गलतफहमियों को तुरंत शांत संवाद से सुलझा लें ताकि संबंधों में सहजता बनी रहे।',
    effortWatchpointHi:
      'मानक २८ से कम बिंदु होने से साझेदारी में मतभेद, अपेक्षाओं का असंतुलन या वैवाहिक संवाद में धैर्य की कमी अनुभव हो सकती है — लिखित अनुबंध व विनम्र संवाद अपनाएँ।',
    guidanceHi:
      'जीवनसाथी व सहयोगियों के प्रति कृतज्ञता, स्पष्ट समझौते और धैर्यपूर्ण श्रवण सप्तम भाव को सुदृढ़ करते हैं।',
  },
  8: {
    bhavaSanskritHi: 'आयु व परिवर्तन भाव',
    categoryHi: 'त्रिक · मोक्ष त्रिकोण',
    isDusthana: true,
    isLowerPreferred: true,
    strongStrengthHi:
      'अष्टम भाव में उच्च बिंदु गहन शोध, गूढ़ विद्या, पैतृक/बीमा सहयोग और जीवन के बड़े परिवर्तनों से उबरने की असाधारण क्षमता देते हैं।',
    balancedStrengthHi:
      'आकस्मिक बदलावों के बीच मानसिक संतुलन और दीर्घकालिक सुरक्षा नियोजन स्थिर बना रहता है।',
    effortStrengthHi:
      'शास्त्रीय अष्टकवर्ग में अष्टम भाव में कम बिंदु प्रायः शुभ माने जाते हैं — यह अनावश्यक आकस्मिक उलझनों और दीर्घ संकटों की तीव्रता को सीमित रखते हैं।',
    strongWatchpointHi:
      'अष्टम में अत्यधिक बिंदु (३०+) होने पर जीवन में तीव्र रूपांतरण या गोपनीय तनाव बढ़ सकते हैं — कर, बीमा, स्वास्थ्य व वाहन सुरक्षा में सदैव सतर्क रहें।',
    balancedWatchpointHi:
      'अचानक निर्णय लेने से बचें और आपातकालीन वित्तीय निधि व स्वास्थ्य सुरक्षा व्यवस्थित रखें।',
    effortWatchpointHi:
      'कम बिंदु सामान्यतः बाधाओं को घटाते हैं, फिर भी विरासत, कर या संयुक्त वित्त से जुड़े दस्तावेज़ स्पष्ट व अद्यतन रखें।',
    guidanceHi:
      'महामृत्युंजय स्मरण, शांत ध्यान और आपातकालीन सुरक्षा नियोजन अष्टम भाव को सदैव अनुकूल रखता है।',
  },
  9: {
    bhavaSanskritHi: 'भाग्य व धर्म भाव',
    categoryHi: 'त्रिकोण · धर्म त्रिकोण',
    strongStrengthHi:
      'अत्यंत शुभ भाग्योदय, गुरु व पिता का मार्गदर्शन, उच्च अध्ययन, तीर्थ-यात्रा और नैतिक कार्यों में सहज दैवीय सहयोग प्राप्त होता है।',
    balancedStrengthHi:
      'सही समय पर उचित अवसर, सिद्धांतनिष्ठ आचरण और निरंतर सीखने की प्रवृत्ति से भाग्य क्रमिक रूप से साथ देता है।',
    effortStrengthHi:
      'स्व-परिश्रम और व्यावहारिक कर्मयोग पर भरोसा रखकर आप किसी भी परिस्थिति में अपना मार्ग स्वयं निर्मित करने की क्षमता विकसित करते हैं।',
    strongWatchpointHi:
      'सहज सफलता मिलने पर भी विनम्रता और नियमित प्रयास न छोड़ें; गुरु-जनों का सम्मान बनाए रखें।',
    balancedWatchpointHi:
      'अवसर मिलने पर निर्णय में अत्यधिक विलंब न करें और अनुभवी मार्गदर्शकों से सीखते रहें।',
    effortWatchpointHi:
      'मानक २८ से कम बिंदु होने पर कार्य अंतिम चरण में अटक सकते हैं या भाग्य का सहयोग विलंब से मिलता है — ठोस तैयारी, धैर्य व गुरु-परामर्श अपनाएँ।',
    guidanceHi:
      'पिता-गुरु का आदर, धर्मसम्मत आचरण और नियमित स्वाध्याय नवम भाव के भाग्य-बल को जागृत करता है।',
  },
  10: {
    bhavaSanskritHi: 'कर्म व प्रतिष्ठा भाव',
    categoryHi: 'केंद्र · उपचय · अर्थ त्रिकोण',
    strongStrengthHi:
      'केंद्र और उपचय दोनों होने से उच्च बिंदु करियर उत्थान, प्रशासनिक दक्षता, सार्वजनिक सम्मान और दीर्घकालिक व्यावसायिक सफलता का प्रबल आधार बनाते हैं।',
    balancedStrengthHi:
      'निरंतर कर्मठता, समय-पालन और विश्वसनीय कार्यशैली से कार्यक्षेत्र में स्थायी सम्मान और क्रमिक पदोन्नति मिलती है।',
    effortStrengthHi:
      'स्वतंत्र विशेषज्ञता और शांत पृष्ठभूमि में गुणवत्तापूर्ण कार्य करने से आप अपनी विशिष्ट पहचान बना सकते हैं।',
    strongWatchpointHi:
      'कार्य की व्यस्तता के बीच परिवार और स्वास्थ्य की उपेक्षा न हो — सप्ताह में एक निश्चित विश्राम समय तय रखें।',
    balancedWatchpointHi:
      'अपने कार्य की दृश्यता और कौशल-उन्नयन पर नियमित ध्यान देने से प्रगति की गति बढ़ेगी।',
    effortWatchpointHi:
      'मानक से कम बिंदु होने से करियर में मान्यता मिलने में अतिरिक्त परिश्रम या दिशा बदलने की आवश्यकता महसूस हो सकती है — दीर्घकालिक कौशल निर्माण पर टिके रहें।',
    guidanceHi:
      'कार्यस्थल पर अनुशासन, ईमानदारी और प्रतिदिन प्रातः कर्म-संकल्प दशम भाव की प्रतिष्ठा को ऊँचाई देता है।',
  },
  11: {
    bhavaSanskritHi: 'लाभ व सिद्धि भाव',
    categoryHi: 'उपचय · काम त्रिकोण',
    strongStrengthHi:
      'एकादश भाव में उच्च बिंदु आय के एकाधिक स्रोत, लक्ष्यों की पूर्ति, प्रभावशाली मित्र-मंडली और वित्तीय समृद्धि का श्रेष्ठ संकेत हैं।',
    balancedStrengthHi:
      'नियमित आय प्रवाह, उपयोगी सामाजिक संपर्क और संतुलित महत्वाकांक्षा से जीवन की आवश्यकताएँ सहज पूर्ण होती हैं।',
    effortStrengthHi:
      'सीमित लेकिन विश्वसनीय आय स्रोतों और स्पष्ट प्राथमिकताओं पर केंद्रित रहने से वित्तीय शांति बनी रहती है।',
    strongWatchpointHi:
      'लाभ का एक छोटा अंश परोपकार व दीर्घकालिक बचत में लगाना समृद्धि को स्थायी बनाता है।',
    balancedWatchpointHi:
      'मित्र-संपर्क और पेशेवर नेटवर्क को जीवंत रखें — अनेक अवसर सही संवाद से प्राप्त होते हैं।',
    effortWatchpointHi:
      'मानक २८ से कम बिंदु होने पर आय वृद्धि धीमी लग सकती है या अपेक्षा के अनुरूप प्रतिफल मिलने में समय लग सकता है — व्यय नियंत्रण व एकाग्र लक्ष्य रखें।',
    guidanceHi:
      'स्पष्ट मासिक आय-लक्ष्य, सार्थक नेटवर्किंग और नियमित दान-भाव एकादश भाव के लाभ प्रवाह को बढ़ाता है।',
  },
  12: {
    bhavaSanskritHi: 'व्यय व मोक्ष भाव',
    categoryHi: 'त्रिक · मोक्ष त्रिकोण',
    isDusthana: true,
    isLowerPreferred: true,
    strongStrengthHi:
      'द्वादश भाव में अधिक बिंदु विदेश संपर्क, अंतर्राष्ट्रीय कार्य, उच्च आध्यात्मिक एकांत, ध्यान और परोपकार में व्यापक विस्तार देते हैं।',
    balancedStrengthHi:
      'आय-व्यय में संतुलन, शांत निद्रा और सार्थक यात्रा या दान-कार्य जीवन में सहज समरसता बनाए रखते हैं।',
    effortStrengthHi:
      'शास्त्रीय अष्टकवर्ग में द्वादश भाव में मानक २८ से कम बिंदु अत्यंत अनुकूल माने जाते हैं — यह अनावश्यक खर्च, हानि और ऊर्जा क्षय को स्वतः नियंत्रित रखते हैं।',
    strongWatchpointHi:
      'मानक २८ से अधिक बिंदु होने पर खर्च, यात्रा व्यय या दान-विस्तार शीघ्र बढ़ सकता है — विशेषकर यदि यह ११वें भाव से अधिक हो तो सख्त बजट अनुशासन आवश्यक है।',
    balancedWatchpointHi:
      'रात्रि समय स्क्रीन व चिंता से दूरी रखें ताकि निद्रा और मानसिक विश्राम उत्तम बना रहे।',
    effortWatchpointHi:
      'कम बिंदु बचत के लिए शुभ हैं; बस विदेश यात्रा या बड़े निवेश से पहले सभी नियम व खर्च पूर्व से स्पष्ट कर लें।',
    guidanceHi:
      'सुनियोजित बजट, सात्त्विक दान और नियमित रात्रि ध्यान द्वादश भाव की ऊर्जा को मोक्ष व शांति में रूपांतरित करता है।',
  },
};

function getDeltaDisplay(delta: number): {
  signedText: string;
  colorClass: string;
  direction: 'up' | 'down' | 'flat';
} {
  if (delta > 0) {
    return {
      signedText: `+${delta}`,
      colorClass: 'text-[#1B6B46]',
      direction: 'up',
    };
  }
  if (delta < 0) {
    return {
      signedText: `${delta}`,
      colorClass: delta <= -4 ? 'text-[#9F2B2B]' : 'text-[#8A5A12]',
      direction: 'down',
    };
  }
  return {
    signedText: '0',
    colorClass: 'text-[#8A5A12]',
    direction: 'flat',
  };
}

function getBarHex(tier: HouseStrengthTier): string {
  if (tier === 'strong') return '#1B6B46';
  if (tier === 'balanced') return '#B57B1B';
  return '#B83B1D';
}

function getTierTextColor(tier: HouseStrengthTier): string {
  if (tier === 'strong') return 'text-[#1B6B46]';
  if (tier === 'balanced') return 'text-[#8A5A12]';
  return 'text-[#9F2B2B]';
}

function getBaselineStatusLabel(house: HouseSavSummary, spec: HouseEditorialSpec): string {
  const delta = house.savBindus - BASELINE_SAV;
  if (spec.isLowerPreferred) {
    if (delta <= -3) return 'मानक से कम · शास्त्रीय दृष्टि से अनुकूल नियंत्रण';
    if (delta >= 2) return 'मानक से ऊपर · विस्तार/व्यय पर सचेत संतुलन आवश्यक';
    return 'मानक के निकट · संतुलित प्रभाव';
  }
  if (house.savBindus >= 30) return 'मानक (२८) से ऊपर · प्रबल कुंडली शक्ति';
  if (house.savBindus >= 28) return 'मानक (२८) के बराबर/ऊपर · सुदृढ़ संतुलन';
  if (house.savBindus >= 25) return 'मानक से हल्का नीचे · स्थिर संतुलन';
  return 'मानक (२८) से कम · विशेष ध्यान व प्रयास क्षेत्र';
}

interface AshtakavargaDetailedReportProps {
  /** 'standalone' renders full museum editorial card; 'embedded' adjusts heading spacing when paired below AshtakavargaChartSection */
  variant?: 'standalone' | 'embedded';
  onSelectHouse?: (houseNumber: number) => void;
}

export const AshtakavargaDetailedReport: React.FC<
  AshtakavargaDetailedReportProps
> = ({ variant = 'standalone', onSelectHouse }) => {
  const { kundali, ashtakavargaReport: report } = useUserProfile();

  const [filterMode, setFilterMode] = useState<ReportFilterMode>('all');
  const [sortMode, setSortMode] = useState<ReportSortMode>('house');
  const [expandedHouses, setExpandedHouses] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const summaryStats = useMemo(() => {
    const aboveOrEqualBaseline = report.houses.filter(
      (h) => h.savBindus >= BASELINE_SAV
    );
    const belowBaseline = report.houses.filter((h) => h.savBindus < BASELINE_SAV);

    const sortedDesc = [...report.houses].sort(
      (a, b) => b.savBindus - a.savBindus || a.houseNumber - b.houseNumber
    );
    const highestHouse = sortedDesc[0];
    const lowestHouse = sortedDesc[sortedDesc.length - 1];

    // Upachaya (3, 6, 10, 11) & Dusthana (6, 8, 12) averages
    const upachayaAvg =
      Math.round(
        ((report.houses[2].savBindus +
          report.houses[5].savBindus +
          report.houses[9].savBindus +
          report.houses[10].savBindus) /
          4) *
          10
      ) / 10;

    const dusthanaAvg =
      Math.round(
        ((report.houses[5].savBindus +
          report.houses[7].savBindus +
          report.houses[11].savBindus) /
          3) *
          10
      ) / 10;

    const h10 = report.houses[9].savBindus;
    const h11 = report.houses[10].savBindus;
    const h12 = report.houses[11].savBindus;

    const careerToGainHi =
      h11 >= h10
        ? `लाभ भाव (${h11}) कर्म भाव (${h10}) के समकक्ष या उससे अधिक है — परिश्रम का प्रत्यक्ष वित्तीय प्रतिफल सहज प्राप्त होता है।`
        : `कर्म भाव (${h10}) लाभ भाव (${h11}) से अधिक सबल है — आपकी प्रतिष्ठा व कार्य-प्रभाव ऊँचा रहेगा; आय-अनुबंध स्पष्ट रखने से आर्थिक प्रतिफल और सुधरेगा।`;

    const maxSav = Math.max(42, ...report.houses.map((h) => h.savBindus));

    return {
      aboveOrEqualBaseline,
      belowBaseline,
      highestHouse,
      lowestHouse,
      upachayaAvg,
      dusthanaAvg,
      careerToGainHi,
      h10,
      h11,
      h12,
      maxSav,
    };
  }, [report]);

  const filteredAndSortedHouses = useMemo(() => {
    const filtered = report.houses.filter((h) => {
      if (filterMode === 'above-baseline') return h.savBindus >= BASELINE_SAV;
      if (filterMode === 'strong') return h.tier === 'strong';
      if (filterMode === 'balanced') return h.tier === 'balanced';
      if (filterMode === 'effort') return h.tier === 'effort';
      return true;
    });

    const list = [...filtered];
    if (sortMode === 'highest') {
      list.sort(
        (a, b) => b.savBindus - a.savBindus || a.houseNumber - b.houseNumber
      );
    } else if (sortMode === 'lowest') {
      list.sort(
        (a, b) => a.savBindus - b.savBindus || a.houseNumber - b.houseNumber
      );
    } else {
      list.sort((a, b) => a.houseNumber - b.houseNumber);
    }
    return list;
  }, [report.houses, filterMode, sortMode]);

  const allExpanded =
    filteredAndSortedHouses.length > 0 &&
    filteredAndSortedHouses.every((h) => Boolean(expandedHouses[h.houseNumber]));

  const toggleHouseExpand = (houseNumber: number) => {
    setExpandedHouses((prev) => ({
      ...prev,
      [houseNumber]: !prev[houseNumber],
    }));
  };

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedHouses({});
    } else {
      const next: Record<number, boolean> = {};
      for (const h of filteredAndSortedHouses) {
        next[h.houseNumber] = true;
      }
      setExpandedHouses(next);
    }
  };

  const handleCopyFullReport = async () => {
    const owner = kundali.name?.trim()
      ? `${kundali.name.trim()} (${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.janmaRashiHi} राशि)`
      : `${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.janmaRashiHi} राशि`;

    const lines: string[] = [
      `अष्टकवर्ग विस्तृत रिपोर्ट (Sarvashtakavarga Detailed Report) — ${owner}`,
      `कुल बिंदु: ${report.totalSavBindus} · मानक औसत: ${BASELINE_SAV} बिंदु/भाव`,
      `मानक (28+) से ऊपर भाव: ${summaryStats.aboveOrEqualBaseline.length}/12 · अति सबल (≥30): ${report.strongHouses.length} · श्रमसाध्य (≤24): ${report.effortHouses.length}`,
      `केंद्र औसत: ${report.kendraAvg} · त्रिकोण औसत: ${report.trikonaAvg} · उपचय औसत: ${summaryStats.upachayaAvg}`,
      `आर्थिक संतुलन: ${report.incomeVsExpenseHi}`,
      '',
    ];

    for (const h of report.houses) {
      const spec = HOUSE_EDITORIAL_SPECS[h.houseNumber];
      const delta = h.savBindus - BASELINE_SAV;
      const deltaStr = delta > 0 ? `+${delta}` : `${delta}`;
      const strengthText =
        h.tier === 'strong'
          ? spec.strongStrengthHi
          : h.tier === 'balanced'
          ? spec.balancedStrengthHi
          : spec.effortStrengthHi;
      const watchText =
        h.tier === 'strong'
          ? spec.strongWatchpointHi
          : h.tier === 'balanced'
          ? spec.balancedWatchpointHi
          : spec.effortWatchpointHi;

      lines.push(
        `भाव ${h.houseNumber} (${spec.bhavaSanskritHi} · ${h.rashiNameHi}) — ${h.savBindus} बिंदु (मानक ${BASELINE_SAV} से ${deltaStr}) [${h.tierLabelHi}]`
      );
      lines.push(`  विश्लेषण: ${h.outcomeHi}`);
      lines.push(`  सबल पक्ष: ${strengthText}`);
      lines.push(`  सावधानी / सुधार: ${watchText}`);
      if (h.strongPlanetsHi.length > 0) {
        lines.push(`  प्रबल सहायक ग्रह: ${h.strongPlanetsHi.join(', ')}`);
      }
      if (h.weakPlanetsHi.length > 0) {
        lines.push(`  अल्प समर्थन ग्रह: ${h.weakPlanetsHi.join(', ')}`);
      }
      lines.push('');
    }

    const text = lines.join('\n');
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

  return (
    <section
      id={
        variant === 'standalone'
          ? 'ashtakavarga-detailed-report'
          : 'ashtakavarga-detailed-report-full'
      }
      aria-labelledby="ashtakavarga-detailed-report-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Editorial Report Header */}
      <div className="px-5 py-6 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
              <span className="font-semibold text-[#B83B1D]">
                अष्टकवर्ग विस्तृत रिपोर्ट (Ashtakavarga Detailed Report)
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {kundali.lagnaRashiNameHi} लग्न / {kundali.avakahada.janmaRashiHi} राशि
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                कुल {report.totalSavBindus} बिंदु · मानक {BASELINE_SAV}/भाव
              </span>
            </div>

            <h2
              id="ashtakavarga-detailed-report-heading"
              className="mt-1.5 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug text-balance"
            >
              द्वादश भाव सर्वाष्टकवर्ग विश्लेषण — मानक तुलना, शक्तियाँ एवं सुधार क्षेत्र
            </h2>

            <p className="mt-2 text-sm text-[#645B50] leading-relaxed">
              बृहत्पाराशर अष्टकवर्ग के अनुसार प्रत्येक भाव का मानक औसत{' '}
              <strong className="font-mono tabular-nums text-[#1C1814] font-semibold">
                {BASELINE_SAV} बिंदु
              </strong>{' '}
              होता है। नीचे आपकी कुंडली के सभी १२ भावों का मानक से अंतर, प्रमुख सबल पक्ष, संवेदनशील क्षेत्र और सप्तग्रहों का बिंदु योगदान स्पष्ट हिंदी व्याख्या सहित प्रस्तुत है।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyFullReport()}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#8BE0B2]" aria-hidden="true" />
                  <span>रिपोर्ट कॉपी हुई</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>संपूर्ण रिपोर्ट कॉपी करें</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4-Column Quantitative Baseline Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">मानक (२८+) के बराबर या ऊपर</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1B6B46]">
              {summaryStats.aboveOrEqualBaseline.length}
              <span className="text-sm font-normal text-[#645B50]"> / 12 भाव</span>
            </p>
            <p className="mt-1 text-[11px] text-[#645B50] font-mono tabular-nums">
              शिखर: भाव {summaryStats.highestHouse.houseNumber} ({summaryStats.highestHouse.savBindus} बिंदु)
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">मानक (२८) से कम भाव</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#9F2B2B]">
              {summaryStats.belowBaseline.length}
              <span className="text-sm font-normal text-[#645B50]"> / 12 भाव</span>
            </p>
            <p className="mt-1 text-[11px] text-[#645B50] font-mono tabular-nums">
              न्यूनतम: भाव {summaryStats.lowestHouse.houseNumber} ({summaryStats.lowestHouse.savBindus} बिंदु)
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">केंद्र व त्रिकोण औसत (बनाम 28)</p>
            <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#1C1814]">
              {report.kendraAvg}
              <span className="text-xs font-normal text-[#645B50]"> केंद्र · </span>
              {report.trikonaAvg}
              <span className="text-xs font-normal text-[#645B50]"> त्रिकोण</span>
            </p>
            <p className="mt-1 text-[11px] text-[#645B50]">
              {report.kendraAvg >= BASELINE_SAV && report.trikonaAvg >= BASELINE_SAV
                ? 'केंद्र व त्रिकोण दोनों मानक से ऊपर'
                : report.trikonaAvg >= report.kendraAvg
                ? 'त्रिकोण (भाग्य-बुद्धि) अधिक सशक्त'
                : 'केंद्र (कर्म-आधार) अधिक सशक्त'}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">उपचय (3,6,10,11) · त्रिक (6,8,12)</p>
            <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#1C1814]">
              {summaryStats.upachayaAvg}
              <span className="text-xs font-normal text-[#645B50]"> उपचय · </span>
              {summaryStats.dusthanaAvg}
              <span className="text-xs font-normal text-[#645B50]"> त्रिक</span>
            </p>
            <p className="mt-1 text-[11px] text-[#645B50]">
              {summaryStats.upachayaAvg >= BASELINE_SAV
                ? 'प्रयास से निरंतर उत्थान का शुभ योग'
                : 'योजनाबद्ध कर्म से क्रमिक वृद्धि'}
            </p>
          </div>
        </div>

        {/* Executive Prose Synthesis (Strengths & Classical Ratios) */}
        <div className="pt-4 border-t border-[#E4DDD1] grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs leading-relaxed">
          <div className="space-y-1">
            <p className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>कुंडली का समग्र अष्टकवर्ग निष्कर्ष</span>
            </p>
            <p className="text-[#645B50]">
              आपकी कुंडली में सर्वाधिक प्रबल आधार{' '}
              <strong className="text-[#1B6B46] font-medium">
                {report.topThreeHouses
                  .map(
                    (h) =>
                      `भाव ${h.houseNumber} (${HOUSE_EDITORIAL_SPECS[h.houseNumber].bhavaSanskritHi} · ${h.savBindus} बिंदु)`
                  )
                  .join(', ')}
              </strong>{' '}
              में केंद्रित है।{' '}
              {report.effortHouses.length > 0 ? (
                <>
                  वहीं{' '}
                  <strong className="text-[#9F2B2B] font-medium">
                    {report.effortHouses
                      .map((h) => `भाव ${h.houseNumber} (${h.savBindus} बिंदु)`)
                      .join(', ')}
                  </strong>{' '}
                  मानक २४ से नीचे हैं, जहाँ सचेत रणनीति और धैर्य से उत्कृष्ट संतुलन साधा जा सकता है।
                </>
              ) : (
                'आपकी कुंडली में कोई भी भाव अत्यंत न्यून (≤24) श्रेणी में नहीं है — यह समग्र जीवन संतुलन का श्रेष्ठ संकेत है।'
              )}
            </p>
          </div>

          <div className="space-y-1 lg:border-l lg:border-[#E4DDD1] lg:pl-4">
            <p className="font-semibold text-[#1C1814]">
              शास्त्रीय कर्म–लाभ–व्यय अनुपात (भाव 10 · 11 · 12)
            </p>
            <p className="text-[#645B50]">
              {report.incomeVsExpenseHi} {summaryStats.careerToGainHi}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Filter, Sort & Expand Toolbar */}
      <div className="px-5 py-3.5 sm:px-7 bg-[#FFFFFF] border-b border-[#E4DDD1] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="भाव शक्ति फ़िल्टर"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: 'all', label: `सभी भाव (${report.houses.length})` },
              {
                id: 'above-baseline',
                label: `मानक 28+ (${summaryStats.aboveOrEqualBaseline.length})`,
              },
              {
                id: 'strong',
                label: `अति सबल ≥30 (${report.strongHouses.length})`,
              },
              {
                id: 'balanced',
                label: `संतुलित 25–29 (${report.balancedHouses.length})`,
              },
              {
                id: 'effort',
                label: `श्रमसाध्य ≤24 (${report.effortHouses.length})`,
              },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              aria-pressed={filterMode === btn.id}
              onClick={() => setFilterMode(btn.id)}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filterMode === btn.id
                  ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                  : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="क्रम चुनें"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            {(
              [
                { id: 'house', label: 'भाव १–१२' },
                { id: 'highest', label: 'अधिकतम पहले' },
                { id: 'lowest', label: 'न्यूनतम पहले' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={sortMode === opt.id}
                onClick={() => setSortMode(opt.id)}
                className={`px-2.5 py-1 min-h-[30px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  sortMode === opt.id
                    ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleExpandAll}
            className="px-3 py-1.5 min-h-[34px] text-xs font-medium text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {allExpanded ? 'सप्तग्रह तालिका समेटें' : 'सभी सप्तग्रह योगदान खोलें'}
          </button>
        </div>
      </div>

      {/* 12-House Comprehensive Editorial Breakdown */}
      {filteredAndSortedHouses.length === 0 ? (
        <div className="p-8 text-center space-y-2.5 bg-[#FAF8F4]">
          <p className="text-sm font-medium text-[#1C1814]">
            इस श्रेणी में आपकी कुंडली का कोई भाव नहीं आता है।
          </p>
          <p className="text-xs text-[#645B50]">
            सभी १२ भावों का मानक विश्लेषण देखने के लिए फ़िल्टर रीसेट करें।
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="px-4 py-2 min-h-[36px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] transition-colors cursor-pointer"
          >
            सभी १२ भाव दिखाएँ
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#E4DDD1]">
          {filteredAndSortedHouses.map((house) => {
            const spec = HOUSE_EDITORIAL_SPECS[house.houseNumber];
            const delta = house.savBindus - BASELINE_SAV;
            const deltaInfo = getDeltaDisplay(delta);
            const baselineStatusHi = getBaselineStatusLabel(house, spec);
            const isExpanded = Boolean(expandedHouses[house.houseNumber]);
            const barWidthPct = Math.min(
              100,
              Math.max(8, Math.round((house.savBindus / summaryStats.maxSav) * 100))
            );
            const baselineMarkerPct = Math.round(
              (BASELINE_SAV / summaryStats.maxSav) * 100
            );

            const strengthText =
              house.tier === 'strong'
                ? spec.strongStrengthHi
                : house.tier === 'balanced'
                ? spec.balancedStrengthHi
                : spec.effortStrengthHi;

            const watchpointText =
              house.tier === 'strong'
                ? spec.strongWatchpointHi
                : house.tier === 'balanced'
                ? spec.balancedWatchpointHi
                : spec.effortWatchpointHi;

            return (
              <article
                key={house.houseNumber}
                className="px-5 py-5 sm:px-7 hover:bg-[#FAF8F4]/50 transition-colors"
              >
                {/* Row Header: House Identity + Baseline Comparison Metrics */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
                      <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                        भाव {String(house.houseNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1C1814]">
                        {house.rashiNameHi} राशि
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{spec.categoryHi}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${getTierTextColor(house.tier)}`}>
                        {baselineStatusHi}
                      </span>
                    </div>

                    <h3 className="mt-1 font-display text-lg sm:text-xl text-[#1C1814] leading-snug">
                      {spec.bhavaSanskritHi}{' '}
                      <span className="font-sans text-xs sm:text-sm font-normal text-[#645B50]">
                        — {house.domainHi}
                      </span>
                    </h3>
                  </div>

                  {/* Right Quantitative Score vs 28-Bindu Baseline */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
                    <div className="w-40 sm:w-44">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#645B50] mb-1">
                        <span>प्राप्त: {house.savBindus}</span>
                        <span>मानक: {BASELINE_SAV}</span>
                      </div>
                      <div className="relative h-2 bg-[#EFE9DD] rounded-xs overflow-visible">
                        <div
                          className="h-full rounded-xs"
                          style={{
                            width: `${barWidthPct}%`,
                            backgroundColor: getBarHex(house.tier),
                          }}
                        />
                        {/* 28-Bindu Baseline Vertical Reference Tick */}
                        <div
                          aria-hidden="true"
                          title={`मानक औसत ${BASELINE_SAV} बिंदु`}
                          className="absolute -top-1 -bottom-1 w-[2px] bg-[#1C1814]/70"
                          style={{ left: `${baselineMarkerPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-right min-w-[78px]">
                      <p className="font-mono tabular-nums text-xl font-bold text-[#1C1814] leading-none">
                        {house.savBindus}
                        <span className="text-[11px] font-normal text-[#645B50]">
                          {' '}
                          बिंदु
                        </span>
                      </p>
                      <p
                        className={`mt-1 inline-flex items-center justify-end gap-0.5 font-mono tabular-nums text-xs font-semibold ${deltaInfo.colorClass}`}
                      >
                        {deltaInfo.direction === 'up' && (
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {deltaInfo.direction === 'down' && (
                          <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {deltaInfo.direction === 'flat' && (
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{deltaInfo.signedText} मानक से</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Main House Outcome Explanation */}
                <p className="mt-3 text-sm text-[#1C1814] leading-relaxed max-w-4xl">
                  {house.outcomeHi}
                </p>

                {/* Two-Column Text-Based Strengths vs Weaknesses/Watchpoints */}
                <div className="mt-3.5 pt-3.5 border-t border-[#E4DDD1]/80 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <div>
                    <p className="font-semibold text-[#1B6B46]">
                      चिन्हित सबल पक्ष (Strengths)
                    </p>
                    <p className="mt-1 text-[#1C1814]">{strengthText}</p>
                    {house.strongPlanetsHi.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-[#645B50]">
                        उच्च बिंदु दाता (5+):{' '}
                        <span className="font-medium text-[#1B6B46]">
                          {house.strongPlanetsHi.join(' · ')}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="md:border-l md:border-[#E4DDD1] md:pl-4">
                    <p className="font-semibold text-[#9F2B2B]">
                      संवेदनशील पक्ष व सावधानी (Weaknesses & Focus)
                    </p>
                    <p className="mt-1 text-[#1C1814]">{watchpointText}</p>
                    {house.weakPlanetsHi.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-[#645B50]">
                        न्यून सहयोग ग्रह (0–2):{' '}
                        <span className="font-medium text-[#9F2B2B]">
                          {house.weakPlanetsHi.join(' · ')}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Practical Guidance & Interactive Planetary BAV Toggle */}
                <div className="mt-3 pt-2.5 border-t border-[#E4DDD1]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <p className="text-[#645B50]">
                    <strong className="font-medium text-[#1C1814]">व्यावहारिक सूत्र:</strong>{' '}
                    {spec.guidanceHi}
                  </p>

                  <div className="flex items-center gap-3 shrink-0">
                    {onSelectHouse && (
                      <button
                        type="button"
                        onClick={() => onSelectHouse(house.houseNumber)}
                        className="text-[#B83B1D] font-medium hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        चक्र में देखें
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleHouseExpand(house.houseNumber)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 text-[#1C1814] font-medium hover:text-[#B83B1D] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>सप्तग्रह योगदान (७ ग्रह)</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable 7-Planet Bhinnashtakavarga Breakdown for This House */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-[#E4DDD1] bg-[#FAF8F4] -mx-1 px-3.5 py-3 rounded-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50] mb-2.5">
                      <span className="font-semibold text-[#1C1814]">
                        भाव {house.houseNumber} ({house.rashiNameHi}) में सप्तग्रहों के भिन्नाष्टकवर्ग बिंदु (प्रत्येक ग्रह अधिकतम 8)
                      </span>
                      <span className="font-mono tabular-nums">
                        कुल योग = {house.savBindus} बिंदु
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {house.planetScores.map((ps) => {
                        const scoreColor =
                          ps.bindus >= 5
                            ? 'text-[#1B6B46]'
                            : ps.bindus === 4
                            ? 'text-[#8A5A12]'
                            : 'text-[#9F2B2B]';
                        return (
                          <div
                            key={ps.key}
                            className="px-2.5 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-xs text-xs"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-medium text-[#1C1814] truncate">
                                <span
                                  className="text-[#645B50] mr-1 font-mono"
                                  aria-hidden="true"
                                >
                                  {ps.symbol}
                                </span>
                                {ps.nameHi}
                              </span>
                              <span
                                className={`font-mono tabular-nums font-bold ${scoreColor}`}
                              >
                                {ps.bindus}/8
                              </span>
                            </div>
                            <p className={`mt-0.5 text-[10px] ${scoreColor}`}>
                              {ps.supportLabelHi}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Archival Footnote */}
      <div className="px-5 py-3.5 sm:px-7 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#645B50]">
        <span>
          शास्त्रीय आधार: बृहत्पाराशर होरा शास्त्र (३३७ बिंदु सर्वाष्टकवर्ग) · मानक तुलना रेखा = २८ बिंदु/भाव।
        </span>
        <span className="font-mono tabular-nums">
          प्रदर्शित: {filteredAndSortedHouses.length} / 12 भाव
        </span>
      </div>
    </section>
  );
};
