import { BhaktiCategoryId, BHAKTI_CATEGORY_TABS } from '../data/bhaktiLibrary';
import { WorkspaceTabId } from '../components/VedicGlossaryModal';
import {
  ChartSubModeId,
  KundaliSubViewId,
} from '../components/PersonalKundaliDashboard';

export type PanchangSubViewId =
  | 'summary'
  | 'muhurat'
  | 'table'
  | 'calendar'
  | 'muhurat-calendar';

export type JyotishSubViewId =
  | 'chandra-science'
  | 'vedic-wisdom'
  | 'glossary'
  | 'mantra-rituals'
  | 'tracker';

export type SettingsSubViewId =
  | 'homepage'
  | 'datetime-place'
  | 'kundali-astro'
  | 'offline'
  | 'sync'
  | 'notifications';

export interface AppRouteState {
  activeTab: WorkspaceTabId;
  panchangSubView: PanchangSubViewId;
  kundaliSubView: KundaliSubViewId;
  chartSubMode: ChartSubModeId;
  bhaktiCategory: BhaktiCategoryId;
  bhaktiEntryId: string | null;
  jyotishSubView: JyotishSubViewId;
  settingsSubView: SettingsSubViewId;
  dateParam: string | null; // YYYY-MM-DD when explicitly set in URL
}

export const DEFAULT_ROUTE_STATE: AppRouteState = {
  activeTab: 'home',
  panchangSubView: 'summary',
  kundaliSubView: 'overview',
  chartSubMode: 'main',
  bhaktiCategory: 'aarti',
  bhaktiEntryId: null,
  jyotishSubView: 'chandra-science',
  settingsSubView: 'homepage',
  dateParam: null,
};

const PANCHANG_SLUG_TO_ID: Record<string, PanchangSubViewId> = {
  summary: 'summary',
  muhurat: 'muhurat',
  table: 'table',
  calendar: 'calendar',
  'muhurat-calendar': 'muhurat-calendar',
};

const KUNDALI_SLUG_TO_ID: Record<string, KundaliSubViewId> = {
  overview: 'overview',
  charts: 'charts',
  varshaphal: 'varshaphal-prashna',
  'varshaphal-prashna': 'varshaphal-prashna',
  yogas: 'yogas-doshas',
  'yogas-doshas': 'yogas-doshas',
  dasha: 'gochar-dasha',
  'gochar-dasha': 'gochar-dasha',
  'life-events': 'life-events',
  compatibility: 'compatibility',
  milan: 'compatibility',
  'baby-names': 'baby-names',
  acharya: 'acharya-qa',
  'acharya-qa': 'acharya-qa',
};

const KUNDALI_ID_TO_SLUG: Record<KundaliSubViewId, string> = {
  overview: 'overview',
  charts: 'charts',
  'varshaphal-prashna': 'varshaphal',
  'yogas-doshas': 'yogas',
  'gochar-dasha': 'dasha',
  'life-events': 'life-events',
  compatibility: 'compatibility',
  'baby-names': 'baby-names',
  'acharya-qa': 'acharya',
};

const CHART_SLUG_TO_ID: Record<string, ChartSubModeId> = {
  main: 'main',
  varga: 'varga-chalit',
  'varga-chalit': 'varga-chalit',
  south: 'south',
  sky: 'sky',
  ashtakavarga: 'ashtakavarga',
};

const CHART_ID_TO_SLUG: Record<ChartSubModeId, string> = {
  main: 'main',
  'varga-chalit': 'varga',
  south: 'south',
  sky: 'sky',
  ashtakavarga: 'ashtakavarga',
};

const BHAKTI_VALID_CATS = new Set<BhaktiCategoryId>([
  'aarti',
  'stuti',
  'chalisa',
  'mantra',
  'katha',
  'pooja',
]);

const JYOTISH_SLUG_TO_ID: Record<string, JyotishSubViewId> = {
  chandra: 'chandra-science',
  'chandra-science': 'chandra-science',
  wisdom: 'vedic-wisdom',
  'vedic-wisdom': 'vedic-wisdom',
  glossary: 'glossary',
  rituals: 'mantra-rituals',
  'mantra-rituals': 'mantra-rituals',
  tracker: 'tracker',
};

const JYOTISH_ID_TO_SLUG: Record<JyotishSubViewId, string> = {
  'chandra-science': 'chandra',
  'vedic-wisdom': 'wisdom',
  glossary: 'glossary',
  'mantra-rituals': 'rituals',
  tracker: 'tracker',
};

const SETTINGS_SLUG_TO_ID: Record<string, SettingsSubViewId> = {
  homepage: 'homepage',
  datetime: 'datetime-place',
  'datetime-place': 'datetime-place',
  kundali: 'kundali-astro',
  'kundali-astro': 'kundali-astro',
  offline: 'offline',
  sync: 'sync',
  backup: 'sync',
  notifications: 'notifications',
};

const SETTINGS_ID_TO_SLUG: Record<SettingsSubViewId, string> = {
  homepage: 'homepage',
  'datetime-place': 'datetime',
  'kundali-astro': 'kundali',
  offline: 'offline',
  sync: 'sync',
  notifications: 'notifications',
};

export function formatDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateParam(raw: string | null): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [y, m, d] = raw.split('-').map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

/**
 * Resolve friendly Bhakti URL slug like `/pooja/chalisa/hanuman` to entry ID `chalisa-hanuman`
 * or direct entry IDs like `stuti-shiv-tandav`.
 */
export function resolveBhaktiEntrySlug(
  category: BhaktiCategoryId,
  rawSlug: string | undefined,
  knownEntryIds: Set<string>
): string | null {
  if (!rawSlug) return null;
  const decoded = decodeURIComponent(rawSlug).trim().toLowerCase();
  if (!decoded) return null;
  if (knownEntryIds.has(decoded)) return decoded;
  const prefixed = `${category}-${decoded}`;
  if (knownEntryIds.has(prefixed)) return prefixed;
  return null;
}

export function toFriendlyBhaktiSlug(
  category: BhaktiCategoryId,
  entryId: string
): string {
  const prefix = `${category}-`;
  return entryId.startsWith(prefix) ? entryId.slice(prefix.length) : entryId;
}

export function parseLocationToRoute(
  pathname: string,
  search: string,
  knownBhaktiIds?: Set<string>
): AppRouteState {
  const state: AppRouteState = { ...DEFAULT_ROUTE_STATE };

  const params = new URLSearchParams(search);
  const rawDate = params.get('date');
  if (rawDate && parseDateParam(rawDate)) {
    state.dateParam = rawDate;
  }

  const segments = pathname
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map((s) => s.toLowerCase());

  if (segments.length === 0 || segments[0] === 'home') {
    state.activeTab = 'home';
    return state;
  }

  const [root, sub, third] = segments;

  if (root === 'panchang') {
    state.activeTab = 'panchang';
    if (sub && PANCHANG_SLUG_TO_ID[sub]) {
      state.panchangSubView = PANCHANG_SLUG_TO_ID[sub];
    }
    return state;
  }

  if (root === 'kundali') {
    state.activeTab = 'kundali';
    if (sub && KUNDALI_SLUG_TO_ID[sub]) {
      state.kundaliSubView = KUNDALI_SLUG_TO_ID[sub];
    }
    if (state.kundaliSubView === 'charts' && third && CHART_SLUG_TO_ID[third]) {
      state.chartSubMode = CHART_SLUG_TO_ID[third];
    }
    return state;
  }

  if (root === 'pooja' || root === 'bhakti') {
    state.activeTab = 'pooja';
    if (sub && BHAKTI_VALID_CATS.has(sub as BhaktiCategoryId)) {
      state.bhaktiCategory = sub as BhaktiCategoryId;
      if (third) {
        state.bhaktiEntryId = knownBhaktiIds
          ? resolveBhaktiEntrySlug(state.bhaktiCategory, third, knownBhaktiIds)
          : `${state.bhaktiCategory}-${decodeURIComponent(third)}`;
      }
    }
    return state;
  }

  if (root === 'jyotish') {
    state.activeTab = 'jyotish';
    if (sub && JYOTISH_SLUG_TO_ID[sub]) {
      state.jyotishSubView = JYOTISH_SLUG_TO_ID[sub];
    }
    return state;
  }

  if (root === 'settings') {
    state.activeTab = 'settings';
    if (sub && SETTINGS_SLUG_TO_ID[sub]) {
      state.settingsSubView = SETTINGS_SLUG_TO_ID[sub];
    }
    return state;
  }

  return state;
}

export function buildPathFromRoute(
  state: AppRouteState,
  includeDateParam: string | null
): string {
  let path = '/';

  if (state.activeTab === 'panchang') {
    path =
      state.panchangSubView === 'summary'
        ? '/panchang'
        : `/panchang/${state.panchangSubView}`;
  } else if (state.activeTab === 'kundali') {
    if (state.kundaliSubView === 'overview') {
      path = '/kundali';
    } else if (state.kundaliSubView === 'charts') {
      path =
        state.chartSubMode === 'main'
          ? '/kundali/charts'
          : `/kundali/charts/${CHART_ID_TO_SLUG[state.chartSubMode]}`;
    } else {
      path = `/kundali/${KUNDALI_ID_TO_SLUG[state.kundaliSubView]}`;
    }
  } else if (state.activeTab === 'pooja') {
    path = `/pooja/${state.bhaktiCategory}`;
    if (state.bhaktiEntryId) {
      const slug = toFriendlyBhaktiSlug(
        state.bhaktiCategory,
        state.bhaktiEntryId
      );
      path = `${path}/${encodeURIComponent(slug)}`;
    }
  } else if (state.activeTab === 'jyotish') {
    path = `/jyotish/${JYOTISH_ID_TO_SLUG[state.jyotishSubView]}`;
  } else if (state.activeTab === 'settings') {
    path = `/settings/${SETTINGS_ID_TO_SLUG[state.settingsSubView]}`;
  }

  if (includeDateParam) {
    return `${path}?date=${includeDateParam}`;
  }
  return path;
}

export interface BreadcrumbSegment {
  labelHi: string;
  onClick?: () => void;
}

export const PANCHANG_SUB_LABELS: Record<PanchangSubViewId, string> = {
  summary: 'आज का सार व राशिफल',
  muhurat: 'मुहूर्त, चक्र व होरा',
  table: 'संपूर्ण पंचांग तालिका',
  calendar: 'चन्द्र, पर्व व कैलेंडर',
  'muhurat-calendar': '१२-माह शुभ मुहूर्त',
};

export const KUNDALI_SUB_LABELS: Record<KundaliSubViewId, string> = {
  overview: 'कुंडली अवलोकन',
  charts: 'लग्न, वर्ग व आकाश चक्र',
  'varshaphal-prashna': 'वर्षफल व प्रश्न कुंडली',
  'yogas-doshas': 'योग, दोष व उपाय',
  'gochar-dasha': 'गोचर व विंशोत्तरी दशा',
  'life-events': 'जीवन घटना पूर्वानुमान',
  compatibility: 'कुंडली मिलान (३६-गुण)',
  'baby-names': 'नामकरण संस्कार खोजक',
  'acharya-qa': 'आचार्य ज्योतिष प्रश्नोत्तरी',
};

export const CHART_SUB_LABELS: Record<ChartSubModeId, string> = {
  main: 'लग्न-नवांश व दृष्टि',
  'varga-chalit': 'वर्ग (D2, D7, D9, D10) व भाव चलित',
  south: 'दक्षिण भारतीय राशि चक्र',
  sky: '३६०° आकाश मानचित्र',
  ashtakavarga: 'अष्टकवर्ग (३३७ बिंदु)',
};

export const JYOTISH_SUB_LABELS: Record<JyotishSubViewId, string> = {
  'chandra-science': 'चन्द्र गोचर व कला विज्ञान',
  'vedic-wisdom': 'पंचांग, ज्योतिष व खगोल ज्ञान',
  glossary: 'वैदिक ज्योतिष शब्दकोश',
  'mantra-rituals': 'दैनिक मंत्र व अनुष्ठान',
  tracker: 'साधना प्रगति व दैनंदिनी',
};

export const SETTINGS_SUB_LABELS: Record<SettingsSubViewId, string> = {
  homepage: 'होमपेज कॉन्फ़िगरेशन',
  'datetime-place': 'तिथि, समय व स्थान',
  'kundali-astro': 'कुंडली, लाल किताब व विजेट',
  offline: 'ऑफ़लाइन, PWA व कैश',
  sync: 'बैकअप, भाषा व क्लाउड सिंक',
  notifications: 'सूचनाएँ व अलर्ट',
};

export function getBhaktiCategoryLabelHi(category: BhaktiCategoryId): string {
  const found = BHAKTI_CATEGORY_TABS.find((c) => c.id === category);
  return found?.labelHi ?? category;
}
