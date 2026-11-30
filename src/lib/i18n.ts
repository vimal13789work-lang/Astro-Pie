import type { WorkspaceTabId } from '../components/VedicGlossaryModal';
import type {
  ChartSubModeId,
  KundaliSubViewId,
} from '../components/PersonalKundaliDashboard';
import type {
  JyotishSubViewId,
  PanchangSubViewId,
  SettingsSubViewId,
} from './appRouter';
import type { BhaktiCategoryId } from '../data/bhaktiLibrary';

export type AppLanguageMode = 'hi' | 'en' | 'hinglish';

export interface TrilingualText {
  hi: string;
  en: string;
  hinglish: string;
}

export const LANGUAGE_MODE_META: Record<
  AppLanguageMode,
  { shortBadge: string; label: string; nativeLabel: string; descHi: string }
> = {
  hi: {
    shortBadge: 'हिं',
    label: 'हिन्दी (शुद्ध)',
    nativeLabel: 'हिन्दी',
    descHi: 'संपूर्ण नेविगेशन और शीर्षक शुद्ध देवनागरी हिन्दी में',
  },
  en: {
    shortBadge: 'EN',
    label: 'English',
    nativeLabel: 'English',
    descHi: 'Clean English navigation, headers, and action controls',
  },
  hinglish: {
    shortBadge: 'Hi·En',
    label: 'Hinglish',
    nativeLabel: 'Hinglish',
    descHi: 'Vedic terms in Roman script (Panchang, Kundali, Pooja-Paath)',
  },
};

export function pickLang(
  lang: AppLanguageMode,
  hi: string,
  en: string,
  hinglish?: string
): string {
  if (lang === 'en') return en;
  if (lang === 'hinglish') return hinglish ?? en;
  return hi;
}

export const BRAND_TEXT: Record<AppLanguageMode, { name: string; tagline: string }> = {
  hi: {
    name: 'सूर्य पंचांग',
    tagline: 'लाहिड़ी चित्रपक्ष अयनांश पर आधारित वैदिक पंचांग, जन्म कुंडली एवं पूजा-पाठ दर्शिका।',
  },
  en: {
    name: 'Surya Panchang',
    tagline: 'Lahiri Ayanamsa Vedic Almanac, Birth Chart, Muhurat & Devotional Companion.',
  },
  hinglish: {
    name: 'Surya Panchang',
    tagline: 'Lahiri Ayanamsa par aadharit Vedic Panchang, Janam Kundali aur Pooja-Paath Guide.',
  },
};

export const WORKSPACE_TAB_LABELS: Record<
  Exclude<WorkspaceTabId, 'settings'>,
  TrilingualText
> = {
  home: { hi: 'होम', en: 'Home', hinglish: 'Home' },
  panchang: { hi: 'पंचांग', en: 'Almanac', hinglish: 'Panchang' },
  kundali: { hi: 'कुंडली', en: 'Horoscope', hinglish: 'Kundali' },
  pooja: { hi: 'पूजा-पाठ', en: 'Devotion', hinglish: 'Pooja-Paath' },
  jyotish: { hi: 'ज्योतिष ज्ञान', en: 'Vedic Study', hinglish: 'Jyotish Gyan' },
};

export const MOBILE_TAB_LABELS: Record<
  Exclude<WorkspaceTabId, 'settings'>,
  TrilingualText
> = {
  home: { hi: 'होम', en: 'Home', hinglish: 'Home' },
  panchang: { hi: 'पंचांग', en: 'Panchang', hinglish: 'Panchang' },
  kundali: { hi: 'कुंडली', en: 'Kundali', hinglish: 'Kundali' },
  pooja: { hi: 'पूजा-पाठ', en: 'Pooja', hinglish: 'Pooja' },
  jyotish: { hi: 'ज्योतिष', en: 'Study', hinglish: 'Jyotish' },
};

export const PANCHANG_SUB_I18N: Record<PanchangSubViewId, TrilingualText> = {
  summary: {
    hi: 'आज का सार व राशिफल',
    en: "Today's Summary & Rashifal",
    hinglish: 'Aaj ka Saar & Rashifal',
  },
  muhurat: {
    hi: 'मुहूर्त, चक्र व होरा',
    en: 'Muhurat, Dial & Hora',
    hinglish: 'Muhurat, Chakra & Hora',
  },
  table: {
    hi: 'संपूर्ण पंचांग तालिका',
    en: 'Full Panchang Table',
    hinglish: 'Sampurna Panchang Table',
  },
  calendar: {
    hi: 'चन्द्र, पर्व व कैलेंडर',
    en: 'Moon, Festivals & Calendar',
    hinglish: 'Chandra, Parva & Calendar',
  },
  'muhurat-calendar': {
    hi: '१२-माह शुभ मुहूर्त',
    en: '12-Month Auspicious Muhurats',
    hinglish: '12-Mahine Shubh Muhurat',
  },
};

export const KUNDALI_SUB_I18N: Record<KundaliSubViewId, TrilingualText> = {
  overview: {
    hi: 'कुंडली अवलोकन',
    en: 'Chart Overview',
    hinglish: 'Kundali Overview',
  },
  charts: {
    hi: 'लग्न, वर्ग व आकाश चक्र',
    en: 'Lagna, Varga & Sky Map',
    hinglish: 'Lagna, Varga & Sky Chakra',
  },
  'varshaphal-prashna': {
    hi: 'वर्षफल व प्रश्न कुंडली',
    en: 'Annual Solar & Horary Chart',
    hinglish: 'Varshaphal & Prashna Kundali',
  },
  'yogas-doshas': {
    hi: 'योग, दोष व उपाय',
    en: 'Yogas, Doshas & Remedies',
    hinglish: 'Yoga, Dosh & Upaya',
  },
  'gochar-dasha': {
    hi: 'गोचर व विंशोत्तरी दशा',
    en: 'Transits & Vimshottari Dasha',
    hinglish: 'Gochar & Vimshottari Dasha',
  },
  'life-events': {
    hi: 'जीवन घटना पूर्वानुमान',
    en: 'Life Events Forecast',
    hinglish: 'Jeevan Ghatna Forecast',
  },
  compatibility: {
    hi: 'कुंडली मिलान (३६-गुण)',
    en: 'Compatibility (36-Guna)',
    hinglish: 'Kundali Milan (36-Guna)',
  },
  'baby-names': {
    hi: 'नामकरण संस्कार खोजक',
    en: 'Baby Name Finder',
    hinglish: 'Namakaran Baby Names',
  },
  'acharya-qa': {
    hi: 'आचार्य ज्योतिष प्रश्नोत्तरी',
    en: 'Jyotish Acharya Q&A',
    hinglish: 'Acharya Jyotish Q&A',
  },
};

export const CHART_SUB_I18N: Record<ChartSubModeId, TrilingualText> = {
  main: {
    hi: 'लग्न-नवांश व दृष्टि',
    en: 'Lagna (D1), D9 & Aspects',
    hinglish: 'Lagna-Navamsha & Drishti',
  },
  'varga-chalit': {
    hi: 'वर्ग (D2, D7, D9, D10) व भाव चलित',
    en: 'Varga (D2, D7, D9, D10) & Chalit',
    hinglish: 'Varga (D2/D7/D9/D10) & Bhava Chalit',
  },
  south: {
    hi: 'दक्षिण भारतीय राशि चक्र',
    en: 'South Indian Chart',
    hinglish: 'Dakshin Bharatiya Rashi Chakra',
  },
  sky: {
    hi: '३६०° आकाश मानचित्र',
    en: '360° Sky Map',
    hinglish: '360° Aakash Map',
  },
  ashtakavarga: {
    hi: 'अष्टकवर्ग (३३७ बिंदु)',
    en: 'Ashtakavarga (337 Bindus)',
    hinglish: 'Ashtakavarga (337 Bindu)',
  },
};

export const JYOTISH_SUB_I18N: Record<JyotishSubViewId, TrilingualText> = {
  'chandra-science': {
    hi: 'चन्द्र गोचर व कला विज्ञान',
    en: 'Lunar Transit & Phase Science',
    hinglish: 'Chandra Gochar & Kala Vigyan',
  },
  'vedic-wisdom': {
    hi: 'पंचांग, ज्योतिष व खगोल ज्ञान',
    en: 'Almanac & Astronomy Wisdom',
    hinglish: 'Panchang, Jyotish & Khagol Gyan',
  },
  glossary: {
    hi: 'वैदिक ज्योतिष शब्दकोश',
    en: 'Vedic Astrology Glossary',
    hinglish: 'Vedic Jyotish Glossary',
  },
  'mantra-rituals': {
    hi: 'दैनिक मंत्र व अनुष्ठान',
    en: 'Daily Mantras & Rituals',
    hinglish: 'Dainik Mantra & Anushthan',
  },
  tracker: {
    hi: 'साधना प्रगति व दैनंदिनी',
    en: 'Sadhana Tracker & Journal',
    hinglish: 'Sadhana Progress & Journal',
  },
};

export const SETTINGS_SUB_I18N: Record<SettingsSubViewId, TrilingualText> = {
  homepage: {
    hi: 'होमपेज कॉन्फ़िगरेशन',
    en: 'Homepage Layout',
    hinglish: 'Homepage Config',
  },
  'datetime-place': {
    hi: 'तिथि, समय व स्थान',
    en: 'Date, Time & City',
    hinglish: 'Tithi, Samay & Sthan',
  },
  'kundali-astro': {
    hi: 'कुंडली, लाल किताब व विजेट',
    en: 'Kundali, Lal Kitab & Widgets',
    hinglish: 'Kundali, Lal Kitab & Widgets',
  },
  offline: {
    hi: 'ऑफ़लाइन, PWA व कैश',
    en: 'Offline, PWA & Cache',
    hinglish: 'Offline, PWA & Cache',
  },
  sync: {
    hi: 'बैकअप, भाषा व क्लाउड सिंक',
    en: 'Backup, Language & Cloud Sync',
    hinglish: 'Backup, Language & Cloud Sync',
  },
  notifications: {
    hi: 'सूचनाएँ व अलर्ट',
    en: 'Alerts & Notifications',
    hinglish: 'Suchnayein & Alerts',
  },
};

export const BHAKTI_CATEGORY_I18N: Record<BhaktiCategoryId, TrilingualText> = {
  aarti: { hi: 'आरती', en: 'Aarti', hinglish: 'Aarti' },
  stuti: { hi: 'स्तुति व स्तोत्र', en: 'Stuti & Stotram', hinglish: 'Stuti & Stotram' },
  chalisa: { hi: 'चालीसा', en: 'Chalisa', hinglish: 'Chalisa' },
  mantra: { hi: 'मंत्र संग्रह', en: 'Mantras', hinglish: 'Mantra Sangrah' },
  katha: { hi: 'व्रत कथा', en: 'Vrat Katha', hinglish: 'Vrat Katha' },
  pooja: { hi: 'पूजा विधि', en: 'Pooja Vidhi', hinglish: 'Pooja Vidhi' },
};
