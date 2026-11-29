import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  Flame,
  HeartPulse,
  Moon,
  Wind,
} from 'lucide-react';
import {
  PanchangData,
  formatTimeShortHi,
} from '../lib/vedicPanchang';
import { RASHI_NAMES_HI } from '../lib/vedicKundali';
import { useUserProfile } from '../context/UserProfileContext';

interface LunarImpactCardProps {
  panchang: PanchangData;
}

interface TithiSpiritualProfile {
  tithiKey: number; // 1..15 (15 = Purnima), 30 = Amavasya
  groupHi: string;
  groupMeaningHi: string;
  spiritualThemeHi: string;
  spiritualDescHi: string;
  energyProfileHi: string;
  meditationMethodHi: string;
  pranayamaHi: string;
  mantraHi: string;
  mantraMeaningHi: string;
  embraceHi: string;
  releaseHi: string;
  practiceStepsHi: string[];
}

const TITHI_SPIRITUAL_PROFILES: Record<number, TithiSpiritualProfile> = {
  1: {
    tithiKey: 1,
    groupHi: 'नन्दा तिथि',
    groupMeaningHi: 'नव-आरंभ एवं प्राण-जागरण',
    spiritualThemeHi: 'संकल्प बीजारोपण एवं शुद्ध अग्नि-चेतना',
    spiritualDescHi:
      'प्रतिपदा के अधिष्ठाता अग्निदेव हैं। यह चन्द्र चक्र का प्रारंभिक द्वार है, जो भीतर स्पष्ट संकल्प बोने, आलस्य त्यागने और पवित्र अनुशासन प्रारंभ करने की ऊर्जा देता है।',
    energyProfileHi:
      'व्यक्तिगत ऊर्जा कोमल किंतु जागरूक रहती है। बाहरी कोलाहल कम कर छोटे, स्पष्ट आध्यात्मिक या जीवन-लक्ष्य तय करने से मानसिक स्थिरता प्राप्त होती है।',
    meditationMethodHi: 'संकल्प-अग्नि ध्यान (हृदय-केंद्र में शांत ज्योति का दर्शन)',
    pranayamaHi: 'नाड़ी शोधन (अनुलोम-विलोम · ९ आवृत्तियाँ)',
    mantraHi: 'ॐ अग्नये नमः · ॐ सोमाय नमः',
    mantraMeaningHi: 'तेजस्वी अग्नि और शीतल चन्द्र चेतना को प्रणाम',
    embraceHi: 'नवीन सात्त्विक दिनचर्या, मौन संकल्प एवं सरल स्वाध्याय',
    releaseHi: 'बीते चक्र की मानसिक थकान और अधूरी चिंताएँ',
    practiceStepsHi: [
      'रीढ़ सीधी रखकर शांत बैठें और ३ गहरी धीमी श्वास लें।',
      'हृदय के मध्य एक स्थिर, कोमल दीप-शिखा की कल्पना करें।',
      'इस पक्ष के लिए एक स्पष्ट, सात्त्विक संकल्प मन ही मन तीन बार दोहराएँ।',
    ],
  },
  2: {
    tithiKey: 2,
    groupHi: 'भद्रा तिथि',
    groupMeaningHi: 'स्थायित्व, सौम्यता एवं रचनात्मक निर्माण',
    spiritualThemeHi: 'ब्रह्म-सृजन एवं संतुलित मनःस्थिति',
    spiritualDescHi:
      'द्वितीया के देवता ब्रह्माजी हैं। यह तिथि शांत निर्माण, निरंतर साधना और सौम्य संबंधों के माध्यम से आत्मिक सौहार्द विकसित करने की प्रेरणा देती है।',
    energyProfileHi:
      'मन में स्थिरता और व्यावहारिक स्पष्टता बढ़ती है। भावनात्मक उतार-चढ़ाव कम रहते हैं, जिससे दीर्घकालिक कार्यों और रचनात्मक चिंतन में एकाग्रता सरल होती है।',
    meditationMethodHi: 'श्वास-सजगता (आनापानसति · प्रत्येक श्वास के स्पर्श का साक्षी भाव)',
    pranayamaHi: 'समवृत्ति प्राणायाम (४–४–४–४ लयबद्ध श्वास)',
    mantraHi: 'ॐ ब्रह्मणे नमः',
    mantraMeaningHi: 'सृजन और विवेक के मूल स्रोत को नमन',
    embraceHi: 'नियमित ध्यान अभ्यास, मधुर वाणी एवं रचनात्मक योजना',
    releaseHi: 'अधीरता और परिणाम की अनावश्यक चिंता',
    practiceStepsHi: [
      'श्वास लेते समय ४ तक और छोड़ते समय ४ तक शांत गणना करें।',
      'प्रत्येक प्रश्वास के साथ कंधों और भौंहों का तनाव शिथिल करें।',
      'अंत में २ मिनट बिना प्रयास के मौन साक्षी भाव में टिके रहें।',
    ],
  },
  3: {
    tithiKey: 3,
    groupHi: 'जया तिथि',
    groupMeaningHi: 'संकल्प-सिद्धि, साहस एवं शक्ति',
    spiritualThemeHi: 'गौरी-शक्ति एवं पोषणकारी आत्मबल',
    spiritualDescHi:
      'तृतीया माँ गौरी को समर्पित है। यह तिथि करुणा के साथ दृढ़ इच्छाशक्ति, आंतरिक शक्ति-जागरण और रचनात्मक बाधाओं पर सहज विजय का प्रतीक है।',
    energyProfileHi:
      'व्यक्तिगत प्राण-ऊर्जा सक्रिय और उत्साहवर्धक रहती है। आत्मविश्वास बढ़ता है, इसलिए कठिन ध्यान-आसन या नए सकारात्मक अभ्यास प्रारंभ करना सहज होता है।',
    meditationMethodHi: 'शक्ति-हृदय ध्यान (करुणा एवं अभय भाव का विस्तार)',
    pranayamaHi: 'उज्जायी प्राणायाम (शांत कंठ-ध्वनि सहित ७ श्वास)',
    mantraHi: 'ॐ गौर्यै नमः',
    mantraMeaningHi: 'मंगलमयी और शक्तिदायिनी माँ गौरी को नमन',
    embraceHi: 'आत्मविश्वासपूर्ण पहल, कृतज्ञता और कोमल दृढ़ता',
    releaseHi: 'संशय, संकोच और आत्म-आलोचना',
    practiceStepsHi: [
      'धीमी उज्जायी श्वास के साथ हृदय में गर्मजोशी व स्थिरता महसूस करें।',
      'मन में “मैं शांत, समर्थ और संतुलित हूँ” भाव का स्मरण करें।',
      'अपने चारों ओर सभी जीवों के लिए सौम्य शुभकामना प्रेषित करें।',
    ],
  },
  4: {
    tithiKey: 4,
    groupHi: 'रिक्ता तिथि',
    groupMeaningHi: 'विघ्न-शुद्धि एवं मानसिक भार विसर्जन',
    spiritualThemeHi: 'विघ्नहर्ता गणेश-विवेक एवं बाधा निवारण',
    spiritualDescHi:
      'चतुर्थी भगवान श्री गणेश को समर्पित रिक्ता तिथि है। आध्यात्मिक दृष्टि से रिक्ता का अर्थ “खाली करना” है — मन के अनावश्यक विचार और अहंकार का भार छोड़कर भीतर स्पष्टता लाना।',
    energyProfileHi:
      'आज बाहरी भागदौड़ में हल्का अवरोध महसूस हो सकता है, किंतु आंतरिक शुद्धि, एकाग्र अध्ययन और विघ्न-निवारक साधना के लिए यह ऊर्जा अत्यंत गहन व सहायक है।',
    meditationMethodHi: 'मूलाधार स्थिरता ध्यान (विचारों को छोड़कर पृथ्वी-तत्व में स्थिर होना)',
    pranayamaHi: 'भ्रामरी प्राणायाम (५ गुंजन आवृत्तियाँ · मन को शांत करने हेतु)',
    mantraHi: 'ॐ गं गणपतये नमः',
    mantraMeaningHi: 'विघ्नों का शमन कर सद्बुद्धि देने वाले श्री गणेश को नमन',
    embraceHi: 'मौन मनन, लंबित कार्यों का समाधान एवं बाधा-शोधन',
    releaseHi: 'मानसिक उलझन, जल्दबाज़ी और व्यर्थ तर्क-वितर्क',
    practiceStepsHi: [
      'आँखें बंद कर ५ बार धीमे स्वर में भ्रामरी गुंजन करें।',
      'रीढ़ के आधार (मूलाधार) में स्थिरता और सुरक्षा का अनुभव करें।',
      'मन में ११ बार शांत भाव से “ॐ गं गणपतये नमः” का मानसिक जप करें।',
    ],
  },
  5: {
    tithiKey: 5,
    groupHi: 'पूर्णा तिथि',
    groupMeaningHi: 'पूर्णता, औषधीय शांति एवं ज्ञान-प्रवाह',
    spiritualThemeHi: 'कुण्डलिनी-सजगता एवं निर्मल विद्या-चेतना',
    spiritualDescHi:
      'पंचमी नाग-शक्ति और सरस्वती-विवेक से जुड़ी पूर्णा तिथि है। यह सूक्ष्म प्राण-ऊर्जा, सहज अंतर्ज्ञान और आध्यात्मिक विद्या के ग्रहण के लिए अत्यंत अनुकूल है।',
    energyProfileHi:
      'व्यक्तिगत ऊर्जा में सौम्यता, मानसिक तीक्ष्णता और उपचारक संतुलन रहता है। ध्यान में विचार स्वतः शांत होकर स्पष्ट अंतर्दृष्टि प्रदान करते हैं।',
    meditationMethodHi: 'आज्ञा-चक्र (भ्रूमध्य) बिंदु ध्यान एवं शांत स्वाध्याय',
    pranayamaHi: 'नाड़ी शोधन (१२ शांत आवृत्तियाँ)',
    mantraHi: 'ॐ ऐं सरस्वत्यै नमः',
    mantraMeaningHi: 'शुद्ध ज्ञान, वाणी और विवेक की अधिष्ठात्री को नमन',
    embraceHi: 'शास्त्र-स्वाध्याय, रचनात्मक मनन एवं उपचारक विश्राम',
    releaseHi: 'विचारों का बिखराव और सतही व्यस्तता',
    practiceStepsHi: [
      'दोनों भौंहों के मध्य (आज्ञा-चक्र) हल्की और बिना तनाव की सजगता लाएँ।',
      'धीमी श्वास के साथ भीतर स्वच्छ प्रकाश के प्रवाह का अनुभव करें।',
      'ध्यान के पश्चात् किसी उत्तम ग्रंथ के दो सूत्र शांत चित्त से पढ़ें।',
    ],
  },
  6: {
    tithiKey: 6,
    groupHi: 'नन्दा तिथि',
    groupMeaningHi: 'प्राण-तेज, अनुशासन एवं उत्साह',
    spiritualThemeHi: 'कार्तिकेय-एकाग्रता एवं लक्ष्य-निष्ठा',
    spiritualDescHi:
      'षष्ठी भगवान कार्तिकेय (स्कन्द) की तिथि है। यह आध्यात्मिक अनुशासन, मानसिक स्पष्टता और साधना में एकाग्र लक्ष्य-संधान की ऊर्जा प्रदान करती है।',
    energyProfileHi:
      'शारीरिक व मानसिक स्फूर्ति में वृद्धि होती है। यह समय अवरुद्ध ऊर्जा को अनुशासित प्रयास और सक्रिय प्राणायाम द्वारा ऊर्ध्वगामी बनाने का है।',
    meditationMethodHi: 'त्राटक या एकल-लक्ष्य एकाग्रता ध्यान (५–७ मिनट)',
    pranayamaHi: 'कपालभाति (हल्की, सौम्य गति से ३ चक्र) + शांत विराम',
    mantraHi: 'ॐ शं शणमुखाय नमः',
    mantraMeaningHi: 'षड्गुण ऐश्वर्य और एकाग्रता के स्वामी स्कन्द को नमन',
    embraceHi: 'दृढ़ साधना नियम, अनुशासन एवं स्पष्ट प्राथमिकताएँ',
    releaseHi: 'टालमटोल और अनावश्यक मानसिक आलस्य',
    practiceStepsHi: [
      'घी के दीप की शांत लौ या किसी स्थिर बिंदु को पलक झपकाए बिना १ मिनट निहारें।',
      'आँखें बंद कर भीतर उस शांत ज्योति के प्रतिबिंब को देखें।',
      'सामान्य शांत श्वास पर लौटकर ५ मिनट स्थिर मौन में बैठें।',
    ],
  },
  7: {
    tithiKey: 7,
    groupHi: 'भद्रा तिथि',
    groupMeaningHi: 'सौर-चैतन्य, स्वास्थ्य एवं संतुलन',
    spiritualThemeHi: 'सूर्य-तेज एवं प्राणिक स्वास्थ्य-जागरण',
    spiritualDescHi:
      'सप्तमी के अधिष्ठाता भगवान सूर्य हैं। चन्द्रमा की शीतलता के साथ सूर्य का प्रकाश आज प्राण-शक्ति, नेत्र-तेज और सात्त्विक जीवन-ऊर्जा को पुष्ट करता है।',
    energyProfileHi:
      'व्यक्तिगत ऊर्जा में उज्ज्वलता, स्पष्टता और सकारात्मक उत्साह रहता है। प्रातःकालीन ध्यान और सूर्य-अर्घ्य मन को दिन भर हल्का व प्रफुल्लित रखते हैं।',
    meditationMethodHi: 'सविता-प्रकाश ध्यान (गायत्री एवं प्रातः सूर्य-किरण चिंतन)',
    pranayamaHi: 'सूर्य-अनुकूल समवृत्ति श्वास या प्रातः नाड़ी शोधन',
    mantraHi: 'ॐ घृणि सूर्याय नमः',
    mantraMeaningHi: 'प्राण, प्रकाश और स्वास्थ्य के दाता भगवान सूर्य को नमन',
    embraceHi: 'प्रातः सूर्य-दर्शन, सात्त्विक आहार एवं उदार दृष्टिकोण',
    releaseHi: 'निराशा, जड़ता और असंतुलित दिनचर्या',
    practiceStepsHi: [
      'प्रातः पूर्व दिशा की ओर मुख कर सहज सुखासन में बैठें।',
      'सूर्य के स्वर्णिम प्रकाश को मस्तक से संपूर्ण शरीर में फैलते हुए अनुभव करें।',
      'धीमे स्वर में ११ बार गायत्री या सूर्य मंत्र का शांत जप करें।',
    ],
  },
  8: {
    tithiKey: 8,
    groupHi: 'जया तिथि',
    groupMeaningHi: 'संतुलन बिंदु (अर्ध चन्द्र) एवं आंतरिक शक्ति',
    spiritualThemeHi: 'महाशक्ति-संतुलन · प्रकाश और छाया का समकोण',
    spiritualDescHi:
      'अष्टमी माँ दुर्गा एवं शिव-शक्ति को समर्पित अर्ध-चन्द्र तिथि है। सूर्य और चन्द्रमा के ९०°/२७०° समकोण पर होने से यह बाहरी कर्म और आंतरिक साधना के मध्य संतुलन साधने का निर्णायक पड़ाव है।',
    energyProfileHi:
      'भावनात्मक तीव्रता थोड़ी बढ़ सकती है, किंतु इसे सजग ध्यान में मोड़ने पर अद्भुत मानसिक दृढ़ता, अभय और आत्म-नियंत्रण प्राप्त होता है।',
    meditationMethodHi: 'दुर्गा-अभय एवं समभाव ध्यान (द्वंद्व से ऊपर उठना)',
    pranayamaHi: 'नाड़ी शोधन + दीर्घ निःश्वास (४ सेकंड पूरक, ८ सेकंड रेचक)',
    mantraHi: 'ॐ दुं दुर्गायै नमः',
    mantraMeaningHi: 'दुर्गतिनाशिनी एवं रक्षाकारिणी माँ दुर्गा को नमन',
    embraceHi: 'आत्म-संयम, शक्ति-उपासना एवं संतुलित निर्णय',
    releaseHi: 'क्रोध, भावनात्मक आवेग और तनावपूर्ण प्रतिक्रियाएँ',
    practiceStepsHi: [
      '४ सेकंड तक शांत श्वास लें और ८ सेकंड तक धीरे-धीरे बाहर छोड़ें।',
      'प्रत्येक लंबे प्रश्वास के साथ भय और बेचैनी को विसर्जित होता अनुभव करें।',
      'हृदय में निर्भय, शांत शक्ति की उपस्थिति में ५ मिनट मौन रहें।',
    ],
  },
  9: {
    tithiKey: 9,
    groupHi: 'रिक्ता तिथि',
    groupMeaningHi: 'तपस्या, शुद्धिकरण एवं विकार-त्याग',
    spiritualThemeHi: 'अम्बिका-तपस् एवं अनावश्यक आसक्ति का त्याग',
    spiritualDescHi:
      'नवमी माँ अम्बिका की रिक्ता तिथि है। यह बाहरी विस्तार के बजाय आंतरिक तप, आत्म-परिष्कार और मन की पुरानी ग्रंथियों को मुक्त करने की गहन आध्यात्मिक ऊर्जा देती है।',
    energyProfileHi:
      'ऊर्जा तीव्र व अंतर्मुखी रहती है। यदि इसे मौन, जप या अनुशासित साधना में लगाया जाए तो अत्यंत उच्च कोटि की मानसिक शुद्धि और शांति मिलती है।',
    meditationMethodHi: 'साक्षी-भाव ध्यान (विचारों को बिना पकड़े गुज़रते हुए देखना)',
    pranayamaHi: 'शीतली या शांत चन्द्रभेदी प्राणायाम (बाएँ स्वर से श्वास)',
    mantraHi: 'ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे',
    mantraMeaningHi: 'आंतरिक तमस को हरने वाली दिव्य शक्ति को प्रणाम',
    embraceHi: 'आत्म-शुद्धि, मौन अभ्यास एवं सरल सात्त्विक भोजन',
    releaseHi: 'अनावश्यक संघर्ष, हठ और पुरानी कड़वाहट',
    practiceStepsHi: [
      'आँखें बंद कर आती-जाती श्वास के साथ विचारों को आकाश में बादलों की तरह गुज़रते देखें।',
      'किसी भी विचार से उलझे बिना पुनः शांत श्वास पर लौट आएँ।',
      'अंत में हृदय से क्षमा और हल्केपन का अनुभव करें।',
    ],
  },
  10: {
    tithiKey: 10,
    groupHi: 'पूर्णा तिथि',
    groupMeaningHi: 'धर्म-संरक्षण, व्यवस्था एवं पूर्णता',
    spiritualThemeHi: 'धर्मराज-सत्यनिष्ठा एवं सद्कर्म अनुशासन',
    spiritualDescHi:
      'दशमी के अधिष्ठाता धर्मराज (यम) हैं। यह तिथि जीवन में सत्य, नैतिक स्पष्टता, कर्तव्य-निष्ठा और सभी दिशाओं में संतुलित कर्मयोग की प्रेरणा देती है।',
    energyProfileHi:
      'मन स्पष्ट, न्यायप्रिय और व्यवस्थित रहता है। व्यक्तिगत ऊर्जा स्थिर व केंद्रित रहती है, जिससे ध्यान और व्यावहारिक कर्तव्य दोनों में उत्तम लय बनती है।',
    meditationMethodHi: 'कृतज्ञता एवं धर्म-स्मरण ध्यान (दिन के कर्मों को ईश्वरार्पण करना)',
    pranayamaHi: 'नाड़ी शोधन (१० संतुलित आवृत्तियाँ)',
    mantraHi: 'ॐ धर्माय नमः · ॐ नमो नारायणाय',
    mantraMeaningHi: 'सत्य, धर्म और जगत-पालक नारायण को नमन',
    embraceHi: 'सत्य-संकल्प, अनुशासित सेवा एवं शांत संध्या वंदन',
    releaseHi: 'दोषारोपण, अव्यवस्था और कर्तव्य से विमुखता',
    practiceStepsHi: [
      'रीढ़ सीधी कर बैठें और आज के समस्त कर्मों को शांत भाव से साक्षी दृष्टि से देखें।',
      'मन ही मन अपने सद्कर्मों को परमात्मा को अर्पित करें।',
      'शांत “ॐ नमो नारायणाय” के मानसिक जप के साथ ५ मिनट ध्यान करें।',
    ],
  },
  11: {
    tithiKey: 11,
    groupHi: 'नन्दा तिथि (हरि-वासर)',
    groupMeaningHi: 'परम सात्त्विकता, इंद्रिय-संयम एवं भक्ति',
    spiritualThemeHi: 'विश्वेदेव एवं श्री हरि ध्यान — एकादशी चेतना',
    spiritualDescHi:
      'एकादशी वैदिक परंपरा की सर्वोच्च आध्यात्मिक तिथियों में से एक है। इस दिन चन्द्रमा का गुरुत्वाकर्षण और जल-तत्व पर प्रभाव सूक्ष्म होता है, जिससे हल्का आहार, उपवास और ध्यान अत्यंत शीघ्र एकाग्रता प्रदान करते हैं।',
    energyProfileHi:
      'मन सहज रूप से ऊर्ध्वगामी और सात्त्विक रहता है। पाचन-तंत्र को विश्राम देने व इंद्रिय-संयम रखने से प्राण-ऊर्जा मस्तिष्क और हृदय-केंद्र की ओर प्रवाहित होती है।',
    meditationMethodHi: 'भक्ति-नाद एवं अजपा जप ध्यान (प्रत्येक श्वास के साथ हरि-स्मरण)',
    pranayamaHi: 'शांत अनुलोम-विलोम + भ्रामरी (७ आवृत्तियाँ)',
    mantraHi: 'ॐ नमो भगवते वासुदेवाय',
    mantraMeaningHi: 'सर्वव्यापी भगवान श्री वासुदेव को विनम्र प्रणाम',
    embraceHi: 'सात्त्विक फलाहार/अल्पाहार, विष्णु सहस्रनाम या शांत जप',
    releaseHi: 'तामसिक भोजन, व्यर्थ वार्तालाप और इंद्रिय-असंयम',
    practiceStepsHi: [
      'शांत स्थान पर बैठकर शरीर को शिथिल करें और ७ धीमी गहरी श्वास लें।',
      'श्वास भीतर लेते समय “ॐ नमो भगवते” और छोड़ते समय “वासुदेवाय” का सूक्ष्म स्मरण करें।',
      '१०–१५ मिनट इसी सहज लय में हृदय की शांति का अनुभव करें।',
    ],
  },
  12: {
    tithiKey: 12,
    groupHi: 'भद्रा तिथि',
    groupMeaningHi: 'पोषण, करुणा एवं सेवा-कल्याण',
    spiritualThemeHi: 'श्री विष्णु-कृपा एवं पारण-संतुलन',
    spiritualDescHi:
      'द्वादशी भगवान विष्णु को समर्पित भद्रा तिथि है। एकादशी के आत्म-संयम के पश्चात् यह तिथि कृतज्ञता, अन्न-सम्मान, करुणा और सहज कल्याणकारी जीवन-लय का प्रतीक है।',
    energyProfileHi:
      'व्यक्तिगत ऊर्जा सौम्य, पोषक और संतुलित रहती है। दूसरों के प्रति सहयोग, दान और मधुर व्यवहार से आंतरिक आनंद सहज रूप से गहरा होता है।',
    meditationMethodHi: 'मैत्री एवं करुणा ध्यान (हृदय से शांति-तरंगों का प्रसार)',
    pranayamaHi: 'समवृत्ति श्वास (५–५ लय)',
    mantraHi: 'ॐ विष्णवे नमः',
    mantraMeaningHi: 'पालनकर्ता और मंगलमय श्री विष्णु को नमन',
    embraceHi: 'अन्नदान, कृतज्ञता-प्रार्थना एवं सौम्य पारिवारिक समय',
    releaseHi: 'कृपणता और अनावश्यक तनाव',
    practiceStepsHi: [
      'अपने हृदय पर ध्यान केंद्रित कर उन तीन आशीर्वादों को स्मरण करें जिनके लिए आप कृतज्ञ हैं।',
      'धीमी श्वास के साथ हृदय में शीतल, करुणामय प्रकाश का विस्तार अनुभव करें।',
      'शांत “ॐ विष्णवे नमः” का २१ बार मानसिक जप करें।',
    ],
  },
  13: {
    tithiKey: 13,
    groupHi: 'जया तिथि (प्रदोष योग)',
    groupMeaningHi: 'आनंद, सौहार्द एवं प्रदोष शिव-ध्यान',
    spiritualThemeHi: 'प्रदोष-संध्या चेतना एवं हृदय-शुद्धि',
    spiritualDescHi:
      'त्रयोदशी कामदेव (शुद्ध सौंदर्य-आनंद) तथा संध्याकालीन प्रदोष शिव-उपासना से जुड़ी जया तिथि है। सूर्यास्त के आस-पास का प्रदोष काल ध्यान व मानसिक विकारों से मुक्ति के लिए अत्यंत फलदायी माना गया है।',
    energyProfileHi:
      'मन में कोमलता, कलात्मक संवेदनशीलता और भक्ति-भाव का सुंदर मेल रहता है। संध्या समय १५ मिनट मौन ध्यान करने से दिन भर की थकान पूर्णतः दूर होती है।',
    meditationMethodHi: 'प्रदोष संध्या शिव-ध्यान (हृदय व आज्ञा-चक्र में शांत ॐकार)',
    pranayamaHi: 'नाड़ी शोधन + ॐकार दीर्घ उच्चारण (७ बार)',
    mantraHi: 'ॐ नमः शिवाय',
    mantraMeaningHi: 'मंगलमय, शांत और कल्याणकारी शिव-चेतना को नमन',
    embraceHi: 'संध्या दीपदान, प्रदोष ध्यान एवं मधुर संगीत/स्तोत्र श्रवण',
    releaseHi: 'कठोरता, थकान और संध्याकालीन व्यग्रता',
    practiceStepsHi: [
      'सूर्यास्त के समीप शुद्ध दीप प्रज्वलित कर शांत बैठें।',
      '७ बार धीमे, मधुर स्वर में “ॐ” का उच्चारण कर उसके कंपन को हृदय में अनुभव करें।',
      'मौन में “ॐ नमः शिवाय” की शांत धारा के साथ १० मिनट टिके रहें।',
    ],
  },
  14: {
    tithiKey: 14,
    groupHi: 'रिक्ता तिथि (संधि-वेला)',
    groupMeaningHi: 'गहन अंतर्मुखता एवं रुद्र-शुद्धिकरण',
    spiritualThemeHi: 'शिव-तत्त्व वैराग्य एवं तीव्र ऊर्जा का रूपांतरण',
    spiritualDescHi:
      'चतुर्दशी भगवान शिव को समर्पित गहन रिक्ता तिथि है — यह पूर्णिमा या अमावस्या के ठीक पहले की संधि-वेला है। इस समय चन्द्रमा की सूक्ष्म ऊर्जा तीव्र होती है, जिसे ध्यान और मंत्र-साधना द्वारा परम शांति में रूपांतरित किया जाता है।',
    energyProfileHi:
      'संवेदनशीलता और मानसिक गतिविधि उच्च रह सकती है। बाहरी कोलाहल व आवेगपूर्ण निर्णयों से दूर रहकर एकांत जप, प्राणायाम और शांत विश्राम करना सर्वोत्तम है।',
    meditationMethodHi: 'अंतर्मौन एवं शिव-समाधि ध्यान (तीव्र विचारों को शांत करना)',
    pranayamaHi: 'चन्द्रभेदी प्राणायाम (बाएँ नासिका से श्वास, दाएँ से प्रश्वास · ९ चक्र)',
    mantraHi: 'ॐ त्र्यम्बकं यजामहे · ॐ नमः शिवाय',
    mantraMeaningHi: 'मृत्युंजय एवं परम शांत शिव-तत्त्व का स्मरण',
    embraceHi: 'एकांत ध्यान, शांत स्वाध्याय एवं समय पर विश्राम',
    releaseHi: 'क्रोध, भावनात्मक उतावलेपन और अनावश्यक विवाद',
    practiceStepsHi: [
      'दाएँ अंगूठे से दाईं नासिका बंद कर बाईं (चन्द्र नाड़ी) से धीरे श्वास लें और दाईं से छोड़ें।',
      '९ आवृत्तियों के बाद दोनों हाथ ज्ञान-मुद्रा में रखकर भीतर की शीतलता अनुभव करें।',
      'मौन रहकर ५ मिनट केवल हृदय की शांत धड़कन और श्वास के साक्षी रहें।',
    ],
  },
  15: {
    tithiKey: 15,
    groupHi: 'पूर्णा तिथि (महापर्व)',
    groupMeaningHi: 'परम प्रकाश, अमृत-कला एवं मानसिक पूर्णता',
    spiritualThemeHi: 'षोडश-कला पूर्ण चन्द्र · सोम-अमृत एवं चैतन्य शिखर',
    spiritualDescHi:
      'पूर्णिमा के अधिष्ठाता स्वयं चन्द्रदेव (सोम) हैं। सूर्य और चन्द्रमा १८०° प्रतियुति में होने से चन्द्रमा की सभी १६ कलाएँ पूर्ण प्रकाशित रहती हैं — वैदिक परंपरा में यह ध्यान, गुरु-स्मरण, सत्यनारायण संकल्प और आध्यात्मिक पूर्णता की श्रेष्ठतम रात्रि है।',
    energyProfileHi:
      'प्राण-शक्ति और भावनात्मक संवेदनशीलता अपने सर्वोच्च शिखर पर होती है। शांत, सकारात्मक विचारों व ध्यान में यह ऊर्जा अद्भुत अंतर्दृष्टि, प्रेम और आंतरिक आनंद देती है।',
    meditationMethodHi: 'चाँदनी-सोम ध्यान (शीतल पूर्ण प्रकाश को सहस्रार व हृदय में ग्रहण करना)',
    pranayamaHi: 'शीतली / नाड़ी शोधन (१२ कोमल आवृत्तियाँ)',
    mantraHi: 'ॐ सोमाय नमः · ॐ पूर्णमदः पूर्णमिदम्',
    mantraMeaningHi: 'अमृतमय पूर्ण चन्द्र और सर्वपूर्ण परमात्मा को नमन',
    embraceHi: 'रात्रि शांत ध्यान, गुरु-स्मरण, दान एवं कृतज्ञता संकल्प',
    releaseHi: 'उत्तेजना, क्रोध और अनावश्यक मानसिक शोर',
    practiceStepsHi: [
      'संध्या या रात्रि में शांत स्थान पर बैठकर धीमी, शीतल श्वास लें।',
      'कल्पना करें कि पूर्ण चन्द्र का निर्मल श्वेत प्रकाश मस्तक से हृदय तक शांति भर रहा है।',
      '१०–१५ मिनट मौन कृतज्ञता और “ॐ सोमाय नमः” के शांत भाव में डूबे रहें।',
    ],
  },
  30: {
    tithiKey: 30,
    groupHi: 'पूर्णा तिथि (दर्श संयुति)',
    groupMeaningHi: 'परम मौन, अंतर्मुख समाधि एवं नव-चक्र बीज',
    spiritualThemeHi: 'पितृ-कृतज्ञता एवं शून्य-अवकाश में आत्म-विश्रांति',
    spiritualDescHi:
      'अमावस्या (दर्श) पितृदेवों और गहन अंतर्मुख साधना की पावन तिथि है। सूर्य व चन्द्रमा ०° संयुति में एकत्र होने से बाहरी चन्द्र-प्रकाश शांत हो जाता है, जिससे चेतना को बाहरी जगत से सिमटकर भीतर के अनंत मौन में उतरने का दुर्लभ अवसर मिलता है।',
    energyProfileHi:
      'बाहरी शारीरिक ऊर्जा थोड़ी धीमी व अंतर्मुखी रह सकती है — इसे कमज़ोरी नहीं, बल्कि विश्राम, पुराने बोझ के विसर्जन और आगामी शुक्ल पक्ष की नई ऊर्जा संचित करने का प्राकृतिक अवसर समझें।',
    meditationMethodHi: 'शून्य-मौन एवं पितृ-कृतज्ञता ध्यान (गहन आंतरिक विश्रांति)',
    pranayamaHi: 'धीमा दीर्घ निःश्वास + भ्रामरी (७ शांत आवृत्तियाँ)',
    mantraHi: 'ॐ पितृभ्यः स्वधा · ॐ शान्तिः शान्तिः शान्तिः',
    mantraMeaningHi: 'पूर्वजों के प्रति कृतज्ञता एवं त्रिविध शांति का आह्वान',
    embraceHi: 'मौन ध्यान, पूर्वजों के प्रति कृतज्ञता, तर्पण/दान एवं गहन विश्राम',
    releaseHi: 'बीते माह की थकान, भारी निर्णय और बाहरी कोलाहल',
    practiceStepsHi: [
      'शांत, कम रोशनी वाले स्वच्छ स्थान पर बैठकर ७ बार धीमी गहरी श्वास छोड़ें।',
      'अपने पूर्वजों, गुरुजनों और जीवन की सभी सीखों के प्रति मौन कृतज्ञता अर्पित करें।',
      'बिना किसी विचार या लक्ष्य के १० मिनट शांत, गहरे आंतरिक मौन में विश्राम करें।',
    ],
  },
};

function getTithiProfile(tithiNumber: number): TithiSpiritualProfile {
  if (tithiNumber === 30) return TITHI_SPIRITUAL_PROFILES[30];
  if (tithiNumber === 15) return TITHI_SPIRITUAL_PROFILES[15];
  const mapped = tithiNumber <= 15 ? tithiNumber : tithiNumber - 15;
  return TITHI_SPIRITUAL_PROFILES[mapped] ?? TITHI_SPIRITUAL_PROFILES[1];
}

export const LunarImpactCard: React.FC<LunarImpactCardProps> = ({ panchang }) => {
  const { kundali } = useUserProfile();
  const [showSteps, setShowSteps] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const tithiLimb = panchang.limbs[0];
  const profile = useMemo(
    () => getTithiProfile(panchang.tithiNumber),
    [panchang.tithiNumber]
  );

  // Personalized transit Moon house from user's Janma Rashi
  const userMoonPlanet = kundali.planets.find((p) => p.key === 'moon');
  const userRashiIdx = userMoonPlanet?.rashiIndex ?? 0;
  const todayMoonRashiIdx = Math.max(
    0,
    RASHI_NAMES_HI.indexOf(panchang.chandraRashiHi)
  );
  const gocharHouse = ((todayMoonRashiIdx - userRashiIdx + 12) % 12) + 1;
  const isFavorableGochar = [1, 3, 6, 7, 10, 11].includes(gocharHouse);
  const isIntrospectiveGochar = [4, 8, 12].includes(gocharHouse);

  const personalTransitNoteHi = isFavorableGochar
    ? `आज चन्द्रमा आपकी ${RASHI_NAMES_HI[userRashiIdx]} जन्म राशि से शुभ भाव ${gocharHouse} में हैं — ध्यान में उत्साह, स्पष्टता और सकारात्मक संकल्प शीघ्र फलित होंगे।`
    : isIntrospectiveGochar
    ? `आज चन्द्रमा आपकी ${RASHI_NAMES_HI[userRashiIdx]} जन्म राशि से अंतर्मुखी भाव ${gocharHouse} में हैं — बाहरी प्रयास कम रखकर शांत प्राणायाम व मौन ध्यान करना विशेष शांति देगा।`
    : `आज चन्द्रमा आपकी ${RASHI_NAMES_HI[userRashiIdx]} जन्म राशि से संतुलित भाव ${gocharHouse} में हैं — नियमित श्वास-ध्यान और सात्त्विक दिनचर्या से मन सहज स्थिर रहेगा।`;

  const pakshaEnergyNoteHi =
    panchang.tithiNumber === 15
      ? 'पूर्णिमा शिखर · प्राण एवं भक्ति-ऊर्जा पूर्ण प्रकाशित'
      : panchang.tithiNumber === 30
      ? 'अमावस्या संयुति · गहन अंतर्मुख मौन व नवीनीकरण'
      : panchang.isShuklaPaksha
      ? 'शुक्ल पक्ष (वर्धमान) · प्राण-विस्तार, संकल्प व सृजन के लिए अनुकूल'
      : 'कृष्ण पक्ष (क्षीयमाण) · अपान-शुद्धि, अनासक्ति व गहन अंतर्ध्यान के लिए अनुकूल';

  const brahmaMuhurat = panchang.shubhMuhurats.find((m) => m.id === 'brahma');
  const godhuliMuhurat = panchang.shubhMuhurats.find((m) => m.id === 'godhuli');

  const handleCopySummary = async () => {
    const text = [
      `चन्द्र कला प्रभाव — ${tithiLimb.nameHi} (${panchang.pakshaHi} · प्रकाश ${panchang.moonIllumination}%)`,
      `तिथि संज्ञा: ${profile.groupHi} | देवता: ${tithiLimb.deityHi}`,
      `आध्यात्मिक महत्व: ${profile.spiritualDescHi}`,
      `व्यक्तिगत ऊर्जा प्रभाव: ${profile.energyProfileHi}`,
      `ध्यान विधि: ${profile.meditationMethodHi}`,
      `प्राणायाम: ${profile.pranayamaHi}`,
      `मंत्र: ${profile.mantraHi}`,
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

  return (
    <section
      id="lunar-impact"
      aria-labelledby="lunar-impact-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Editorial Header */}
      <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              चन्द्र कला आध्यात्मिक एवं ज्योतिषीय प्रभाव · Lunar Impact
            </span>
          </p>
          <h2
            id="lunar-impact-heading"
            className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            {tithiLimb.nameHi} ({profile.groupHi}) — व्यक्तिगत ऊर्जा एवं ध्यान मार्गदर्शन
          </h2>
          <p className="mt-1 text-xs text-[#645B50]">
            अधिष्ठात्री देवता:{' '}
            <strong className="text-[#1C1814] font-medium">{tithiLimb.deityHi}</strong>{' '}
            · {pakshaEnergyNoteHi}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSteps((s) => !s)}
            aria-expanded={showSteps}
            className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              showSteps
                ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
            }`}
          >
            {showSteps ? 'ध्यान चरण छुपाएँ' : '३-चरणीय ध्यान विधि'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopySummary()}
            aria-label="चन्द्र प्रभाव सारांश कॉपी करें"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
            )}
            <span>{copied ? 'कॉपी हुआ' : 'सारांश कॉपी करें'}</span>
          </button>
        </div>
      </div>

      {/* 3-Column Editorial Significance Grid: Spiritual, Personal Energy, Meditation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD1]">
        {/* Column 1: Spiritual Significance */}
        <article className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B83B1D]">
            <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>आध्यात्मिक महत्व ({profile.groupHi})</span>
          </div>
          <h3 className="font-display text-lg text-[#1C1814] leading-snug">
            {profile.spiritualThemeHi}
          </h3>
          <p className="text-xs sm:text-sm text-[#463F37] leading-relaxed">
            {profile.spiritualDescHi}
          </p>
          <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#645B50]">
            <strong className="text-[#1C1814] font-medium">तिथि स्वभाव:</strong>{' '}
            {profile.groupMeaningHi}
          </p>
        </article>

        {/* Column 2: Astrological Impact on Personal Energy */}
        <article className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8A5A12]">
            <HeartPulse className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ज्योतिषीय एवं व्यक्तिगत ऊर्जा प्रभाव</span>
          </div>
          <h3 className="font-display text-lg text-[#1C1814] leading-snug">
            मनस्, प्राण एवं भावनात्मक लय ({panchang.moonIllumination}% प्रकाश)
          </h3>
          <p className="text-xs sm:text-sm text-[#463F37] leading-relaxed">
            {profile.energyProfileHi}
          </p>
          <p className="pt-2 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
            <strong className="text-[#1C1814] font-medium">आपकी राशि पर प्रभाव:</strong>{' '}
            {personalTransitNoteHi}
          </p>
        </article>

        {/* Column 3: Meditation & Pranayama Guidance */}
        <article className="p-5 space-y-3 bg-[#FAF8F4]/55">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1B6B46]">
            <Wind className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>आज की ध्यान एवं प्राणायाम साधना</span>
          </div>

          <div className="space-y-2 text-xs sm:text-sm">
            <div>
              <p className="text-[11px] text-[#645B50]">उपयुक्त ध्यान विधि</p>
              <p className="font-medium text-[#1C1814] mt-0.5 leading-snug">
                {profile.meditationMethodHi}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#645B50]">प्राणायाम अभ्यास</p>
              <p className="text-[#1C1814] mt-0.5 leading-snug">
                {profile.pranayamaHi}
              </p>
            </div>
          </div>

          <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">तिथि-अनुकूल ध्यान मंत्र</p>
            <p className="mt-0.5 font-display text-base text-[#B83B1D]">
              {profile.mantraHi}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50]">
              {profile.mantraMeaningHi}
            </p>
          </div>
        </article>
      </div>

      {/* Optional Expandable 3-Step Guided Meditation Practice */}
      {showSteps && (
        <div className="px-5 py-4 bg-[#F3EFE7] border-t border-[#E4DDD1] space-y-3">
          <p className="text-xs font-semibold text-[#1C1814]">
            {tithiLimb.nameHi} हेतु ३-चरणीय शांत ध्यान अभ्यास (१०–१५ मिनट)
          </p>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {profile.practiceStepsHi.map((step, idx) => (
              <li
                key={idx}
                className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-xs text-[#1C1814] leading-relaxed"
              >
                <span className="font-mono tabular-nums font-semibold text-[#B83B1D] mr-1.5">
                  ०{idx + 1}.
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Quiet Footer: Embrace vs Release + Ideal Meditation Windows */}
      <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs text-[#645B50]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong className="text-[#1B6B46] font-medium">अपनाएँ:</strong>{' '}
            {profile.embraceHi}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#B83B1D] font-medium">त्यागें:</strong>{' '}
            {profile.releaseHi}
          </span>
        </div>

        {(brahmaMuhurat || godhuliMuhurat) && (
          <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums shrink-0">
            <Compass className="w-3.5 h-3.5 text-[#8A5A12] shrink-0" aria-hidden="true" />
            <span>श्रेष्ठ ध्यान वेला:</span>
            {brahmaMuhurat && (
              <strong className="text-[#1C1814] font-medium">
                ब्रह्म {formatTimeShortHi(brahmaMuhurat.startMinutes)}–
                {formatTimeShortHi(brahmaMuhurat.endMinutes)}
              </strong>
            )}
            {brahmaMuhurat && godhuliMuhurat && <span aria-hidden="true">·</span>}
            {godhuliMuhurat && (
              <strong className="text-[#1C1814] font-medium">
                संध्या {formatTimeShortHi(godhuliMuhurat.startMinutes)}–
                {formatTimeShortHi(godhuliMuhurat.endMinutes)}
              </strong>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
