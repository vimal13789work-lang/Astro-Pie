import React, {
  Suspense,
  lazy as reactLazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Settings,
  Share2,
} from 'lucide-react';
import { CityLocation, DEFAULT_CITY, INDIAN_CITIES } from './data/indianCities';
import { BHAKTI_ENTRIES, BhaktiCategoryId } from './data/bhaktiLibrary';
import {
  HINDI_MONTHS_GREGORIAN,
  PanchangData,
  calculateVedicPanchang,
  formatCoordsHi,
  formatTimeHi,
  formatTimeShortHi,
  resolveActiveHora,
} from './lib/vedicPanchang';
import {
  BrowserPermissionState,
  NotificationPreferences,
  PanchangNotificationPayload,
  buildAbhijitAlertPayload,
  buildDashaTransitionAlertPayload,
  buildGocharTransitionAlertPayload,
  buildMorningSummaryPayload,
  buildRahuKaalAlertPayload,
  deliverPanchangNotification,
  getBrowserPermissionState,
  getDateKey,
  getMorningTriggerMinutes,
  loadNotificationPrefs,
  registerNotificationServiceWorker,
  requestBrowserNotificationPermission,
  saveNotificationPrefs,
} from './lib/notifications';
import { scanUpcomingAstroAlerts } from './lib/astroAlerts';
import { calculateVimshottariDasha } from './lib/vimshottariDasha';
import { ShareCardMode } from './lib/visualShareCard';
import type { UpcomingVedicEvent } from './lib/vedicFestivals';
import type { AshtakootaMilanReport } from './lib/ashtakootaMilan';
import {
  AppRouteState,
  BreadcrumbSegment,
  CHART_SUB_LABELS,
  JYOTISH_SUB_LABELS,
  JyotishSubViewId,
  KUNDALI_SUB_LABELS,
  PANCHANG_SUB_LABELS,
  PanchangSubViewId,
  SETTINGS_SUB_LABELS,
  SettingsSubViewId,
  buildPathFromRoute,
  formatDateParam,
  getBhaktiCategoryLabelHi,
  parseDateParam,
  parseLocationToRoute,
} from './lib/appRouter';
import { LiveContextTone, TopBar } from './components/TopBar';
import { InAppNotificationBanner } from './components/InAppNotificationBanner';
import { WorkspaceBreadcrumbs } from './components/WorkspaceBreadcrumbs';
import { WorkspaceSuspenseFallback } from './components/DetailDisclosureUI';
import { OfflineConnectivityBanner } from './components/PWAInstallPrompt';
import { CustomHomepageView } from './components/CustomHomepageView';
import { MobileBottomNav } from './components/QuickJumpAndMobileNav';
import type { WorkspaceTabId } from './components/VedicGlossaryModal';
import type {
  ChartSubModeId,
  KundaliSubViewId,
} from './components/PersonalKundaliDashboard';
import { UserProfileProvider, useUserProfile } from './context/UserProfileContext';
import { AppSettingsProvider } from './context/AppSettingsContext';

// Resilient lazy loader: clears stale service worker runtime caches and retries once on transient chunk fetch errors
const lazy: typeof reactLazy = (factory) =>
  reactLazy(async () => {
    try {
      return await factory();
    } catch (firstError) {
      try {
        if (typeof window !== 'undefined' && 'caches' in window) {
          const keys = await window.caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith('surya-panchang-runtime-'))
              .map((k) => window.caches.delete(k))
          );
        }
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration('/panchang-sw.js');
          if (reg) await reg.update();
        }
      } catch {
        // Ignore cleanup errors and proceed with retry
      }
      await new Promise((resolve) => window.setTimeout(resolve, 250));
      try {
        return await factory();
      } catch {
        throw firstError;
      }
    }
  });

// Code-split major workspaces, D3/Recharts modules, Bhakti library, and modals via React.lazy
const DateCityModal = lazy(() =>
  import('./components/DateCityModal').then((m) => ({ default: m.DateCityModal }))
);
const VisualShareCardModal = lazy(() =>
  import('./components/VisualShareCardModal').then((m) => ({
    default: m.VisualShareCardModal,
  }))
);
const VedicGlossaryModal = lazy(() =>
  import('./components/VedicGlossaryModal').then((m) => ({
    default: m.VedicGlossaryModal,
  }))
);
const QuickJumpModal = lazy(() =>
  import('./components/QuickJumpAndMobileNav').then((m) => ({
    default: m.QuickJumpModal,
  }))
);

// Panchang Workspace lazy chunks
const DailyQuickGuide = lazy(() =>
  import('./components/DailyQuickGuide').then((m) => ({ default: m.DailyQuickGuide }))
);
const GocharRashiImpactCard = lazy(() =>
  import('./components/GocharRashiImpactCard').then((m) => ({
    default: m.GocharRashiImpactCard,
  }))
);
const DailyRashifalSection = lazy(() =>
  import('./components/DailyRashifalSection').then((m) => ({
    default: m.DailyRashifalSection,
  }))
);
const MonthlyMuhuratSearchBar = lazy(() =>
  import('./components/MonthlyMuhuratSearchBar').then((m) => ({
    default: m.MonthlyMuhuratSearchBar,
  }))
);
const SolarMuhuratDial = lazy(() =>
  import('./components/SolarMuhuratDial').then((m) => ({ default: m.SolarMuhuratDial }))
);
const MuhuratExplorer = lazy(() =>
  import('./components/MuhuratExplorer').then((m) => ({ default: m.MuhuratExplorer }))
);
const GrahaHoraSection = lazy(() =>
  import('./components/GrahaHoraSection').then((m) => ({ default: m.GrahaHoraSection }))
);
const PanchangGrid = lazy(() =>
  import('./components/PanchangGrid').then((m) => ({ default: m.PanchangGrid }))
);
const MonthlyLunarPhaseCalendar = lazy(() =>
  import('./components/MonthlyLunarPhaseCalendar').then((m) => ({
    default: m.MonthlyLunarPhaseCalendar,
  }))
);
const VedicFestivalsSection = lazy(() =>
  import('./components/VedicFestivalsSection').then((m) => ({
    default: m.VedicFestivalsSection,
  }))
);
const HindiCalendarSection = lazy(() =>
  import('./components/HindiCalendarSection').then((m) => ({
    default: m.HindiCalendarSection,
  }))
);
const VedicMuhuratCalendar = lazy(() =>
  import('./components/VedicMuhuratCalendar').then((m) => ({
    default: m.VedicMuhuratCalendar,
  }))
);

// Kundali Workspace lazy chunks
const PersonalKundaliDashboard = lazy(() =>
  import('./components/PersonalKundaliDashboard').then((m) => ({
    default: m.PersonalKundaliDashboard,
  }))
);
const KundaliAnalysisSection = lazy(() =>
  import('./components/KundaliAnalysisSection').then((m) => ({
    default: m.KundaliAnalysisSection,
  }))
);
const VargaAndChalitSection = lazy(() =>
  import('./components/VargaAndChalitSection').then((m) => ({
    default: m.VargaAndChalitSection,
  }))
);
const RashiChakraSection = lazy(() =>
  import('./components/RashiChakraSection').then((m) => ({
    default: m.RashiChakraSection,
  }))
);
const GrahaSthitiMapSection = lazy(() =>
  import('./components/GrahaSthitiMapSection').then((m) => ({
    default: m.GrahaSthitiMapSection,
  }))
);
const AshtakavargaChartSection = lazy(() =>
  import('./components/AshtakavargaChartSection').then((m) => ({
    default: m.AshtakavargaChartSection,
  }))
);
const VarshaphalPrashnaSection = lazy(() =>
  import('./components/VarshaphalPrashnaSection').then((m) => ({
    default: m.VarshaphalPrashnaSection,
  }))
);
const YogasDoshasHub = lazy(() =>
  import('./components/YogasDoshasHub').then((m) => ({ default: m.YogasDoshasHub }))
);
const GocharTransitTimelineSection = lazy(() =>
  import('./components/GocharTransitTimelineSection').then((m) => ({
    default: m.GocharTransitTimelineSection,
  }))
);
const VimshottariDashaSection = lazy(() =>
  import('./components/VimshottariDashaSection').then((m) => ({
    default: m.VimshottariDashaSection,
  }))
);
const LifeEventsPredictionSection = lazy(() =>
  import('./components/LifeEventsPredictionSection').then((m) => ({
    default: m.LifeEventsPredictionSection,
  }))
);
const KundaliCompatibilitySection = lazy(() =>
  import('./components/KundaliCompatibilitySection').then((m) => ({
    default: m.KundaliCompatibilitySection,
  }))
);
const PanchangCompatibilitySection = lazy(() =>
  import('./components/PanchangCompatibilitySection').then((m) => ({
    default: m.PanchangCompatibilitySection,
  }))
);
const BabyNameFinderSection = lazy(() =>
  import('./components/BabyNameFinderSection').then((m) => ({
    default: m.BabyNameFinderSection,
  }))
);
const JyotishAcharyaQASection = lazy(() =>
  import('./components/JyotishAcharyaQASection').then((m) => ({
    default: m.JyotishAcharyaQASection,
  }))
);

// Bhakti & Pooja Workspace lazy chunk
const BhaktiPoojaSection = lazy(() =>
  import('./components/BhaktiPoojaSection').then((m) => ({
    default: m.BhaktiPoojaSection,
  }))
);

// Jyotish Gyan Workspace lazy chunks
const MoonIlluminationGaugeCard = lazy(() =>
  import('./components/MoonIlluminationGaugeCard').then((m) => ({
    default: m.MoonIlluminationGaugeCard,
  }))
);
const LunarImpactCard = lazy(() =>
  import('./components/LunarImpactCard').then((m) => ({ default: m.LunarImpactCard }))
);
const ChandraGocharSection = lazy(() =>
  import('./components/ChandraGocharSection').then((m) => ({
    default: m.ChandraGocharSection,
  }))
);
const LunarPhaseVisualizerSection = lazy(() =>
  import('./components/LunarPhaseVisualizerSection').then((m) => ({
    default: m.LunarPhaseVisualizerSection,
  }))
);
const PanchangWisdomCard = lazy(() =>
  import('./components/PanchangWisdomCard').then((m) => ({
    default: m.PanchangWisdomCard,
  }))
);
const VedicInsightsCard = lazy(() =>
  import('./components/VedicInsightsCard').then((m) => ({
    default: m.VedicInsightsCard,
  }))
);
const AstronomyFactCard = lazy(() =>
  import('./components/AstronomyFactCard').then((m) => ({
    default: m.AstronomyFactCard,
  }))
);
const DailyVedicMantraCard = lazy(() =>
  import('./components/DailyVedicMantraCard').then((m) => ({
    default: m.DailyVedicMantraCard,
  }))
);
const DailyRitualsSection = lazy(() =>
  import('./components/DailyRitualsSection').then((m) => ({
    default: m.DailyRitualsSection,
  }))
);
const SadhanaProgressTrackerSection = lazy(() =>
  import('./components/SadhanaProgressTrackerSection').then((m) => ({
    default: m.SadhanaProgressTrackerSection,
  }))
);
const PersonalVedicJournalSection = lazy(() =>
  import('./components/PersonalVedicJournalSection').then((m) => ({
    default: m.PersonalVedicJournalSection,
  }))
);

// Settings Workspace lazy chunks
const HomepageConfigSection = lazy(() =>
  import('./components/HomepageConfigSection').then((m) => ({
    default: m.HomepageConfigSection,
  }))
);
const DateTimePlaceSettingsSection = lazy(() =>
  import('./components/DateTimePlaceSettingsSection').then((m) => ({
    default: m.DateTimePlaceSettingsSection,
  }))
);
const KundaliAndAstrologySettingsSection = lazy(() =>
  import('./components/KundaliAndAstrologySettingsSection').then((m) => ({
    default: m.KundaliAndAstrologySettingsSection,
  }))
);
const OfflineSettingsSection = lazy(() =>
  import('./components/OfflineSettingsSection').then((m) => ({
    default: m.OfflineSettingsSection,
  }))
);
const NotificationSection = lazy(() =>
  import('./components/NotificationSection').then((m) => ({
    default: m.NotificationSection,
  }))
);

const STORAGE_CITY_KEY = 'surya_panchang_city_v1';

const KNOWN_BHAKTI_IDS = new Set<string>(BHAKTI_ENTRIES.map((e) => e.id));

const CHART_SUB_MODES: { id: ChartSubModeId; labelHi: string }[] = [
  { id: 'main', labelHi: 'लग्न-नवांश व दृष्टि' },
  { id: 'varga-chalit', labelHi: 'वर्ग (D2, D7, D9, D10) व भाव चलित' },
  { id: 'south', labelHi: 'दक्षिण भारतीय राशि चक्र' },
  { id: 'sky', labelHi: '३६०° आकाश मानचित्र' },
  { id: 'ashtakavarga', labelHi: 'अष्टकवर्ग (३३७ बिंदु)' },
];

const PANCHANG_SUB_TABS: { id: PanchangSubViewId; labelHi: string }[] = [
  { id: 'summary', labelHi: 'आज का सार व राशिफल' },
  { id: 'muhurat', labelHi: 'मुहूर्त, चक्र व होरा' },
  { id: 'table', labelHi: 'संपूर्ण पंचांग तालिका' },
  { id: 'calendar', labelHi: 'चन्द्र, पर्व व कैलेंडर' },
  { id: 'muhurat-calendar', labelHi: '१२-माह शुभ मुहूर्त' },
];

const JYOTISH_SUB_TABS: { id: JyotishSubViewId; labelHi: string }[] = [
  { id: 'chandra-science', labelHi: 'चन्द्र गोचर व कला विज्ञान' },
  { id: 'vedic-wisdom', labelHi: 'पंचांग, ज्योतिष व खगोल ज्ञान' },
  { id: 'glossary', labelHi: 'वैदिक ज्योतिष शब्दकोश' },
  { id: 'mantra-rituals', labelHi: 'दैनिक मंत्र व अनुष्ठान' },
  { id: 'tracker', labelHi: 'साधना प्रगति व दैनंदिनी' },
];

const SETTINGS_SUB_TABS: { id: SettingsSubViewId; labelHi: string }[] = [
  { id: 'datetime-place', labelHi: 'तिथि, समय व स्थान' },
  { id: 'kundali-astro', labelHi: 'कुंडली, लाल किताब व विजेट' },
  { id: 'homepage', labelHi: 'होमपेज कॉन्फ़िगरेशन' },
  { id: 'offline', labelHi: 'ऑफ़लाइन, PWA व कैश' },
  { id: 'notifications', labelHi: 'सूचनाएँ व अलर्ट' },
];

function loadSavedCity(): CityLocation {
  try {
    const raw = localStorage.getItem(STORAGE_CITY_KEY);
    if (!raw) return DEFAULT_CITY;
    const parsed = JSON.parse(raw) as CityLocation;
    if (
      parsed &&
      typeof parsed.lat === 'number' &&
      typeof parsed.lon === 'number' &&
      typeof parsed.nameHi === 'string'
    ) {
      return parsed;
    }
  } catch {
    // Fallback to default city
  }
  return INDIAN_CITIES[0];
}

function getCurrentLocalMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function isSameCalendarDate(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildPanchangShareText(panchang: PanchangData): string {
  const tithi = panchang.limbs[0];
  const nakshatra = panchang.limbs[2];
  const yoga = panchang.limbs[3];
  const karana = panchang.limbs[4];

  const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const vijaya = panchang.shubhMuhurats.find((w) => w.id === 'vijaya');
  const godhuli = panchang.shubhMuhurats.find((w) => w.id === 'godhuli');
  const amrit = panchang.shubhMuhurats.find((w) => w.id === 'amrit-kaal');
  const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const lines: string[] = [
    `सूर्य पंचांग — ${panchang.dateStrHi}, ${panchang.weekdayHi}`,
    `स्थान: ${panchang.city.nameHi} | विक्रम संवत् ${panchang.vikramSamvat} | ${panchang.purnimantaMonthHi} मास (${panchang.pakshaHi})`,
  ];

  if (panchang.specialNoteHi) {
    lines.push(`विशेष पर्व: ${panchang.specialNoteHi}`);
  }

  lines.push(
    '',
    'दैनिक पंचांग:',
    `• तिथि: ${tithi.nameHi}${tithi.endTimeMinutes !== null ? ` (${formatTimeHi(tithi.endTimeMinutes)} तक)` : ''}`,
    `• नक्षत्र: ${nakshatra.nameHi}${nakshatra.endTimeMinutes !== null ? ` (${formatTimeHi(nakshatra.endTimeMinutes)} तक)` : ''}`,
    `• योग: ${yoga.nameHi} | करण: ${karana.nameHi}`,
    `• चन्द्र राशि: ${panchang.chandraRashiHi} | सूर्य राशि: ${panchang.suryaRashiHi}`,
    `• सूर्योदय: ${formatTimeShortHi(panchang.sunriseMinutes)} | सूर्यास्त: ${formatTimeShortHi(panchang.sunsetMinutes)}`,
    '',
    'प्रमुख शुभ मुहूर्त:'
  );

  if (brahma) {
    lines.push(
      `• ब्रह्म मुहूर्त: ${formatTimeShortHi(brahma.startMinutes)} — ${formatTimeShortHi(brahma.endMinutes)}`
    );
  }
  if (abhijit) {
    lines.push(
      `• अभिजित मुहूर्त: ${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`
    );
  }
  if (amrit) {
    lines.push(
      `• अमृत काल: ${formatTimeShortHi(amrit.startMinutes)} — ${formatTimeShortHi(amrit.endMinutes)}`
    );
  }
  if (vijaya) {
    lines.push(
      `• विजय मुहूर्त: ${formatTimeShortHi(vijaya.startMinutes)} — ${formatTimeShortHi(vijaya.endMinutes)}`
    );
  }
  if (godhuli) {
    lines.push(
      `• गोधूलि मुहूर्त: ${formatTimeShortHi(godhuli.startMinutes)} — ${formatTimeShortHi(godhuli.endMinutes)}`
    );
  }

  if (rahu) {
    lines.push(
      '',
      `वर्ज्य काल (राहुकाल): ${formatTimeShortHi(rahu.startMinutes)} — ${formatTimeShortHi(rahu.endMinutes)}`
    );
  }
  lines.push(`दिशा शूल: ${panchang.dishaShoolHi}`);

  return lines.join('\n');
}

interface SuryaPanchangWorkspaceProps {
  todayDate: Date;
  selectedDate: Date;
  selectedCity: CityLocation;
  onSelectDate: (date: Date) => void;
  onStepDay: (delta: number) => void;
  onSelectCity: (city: CityLocation) => void;
  liveMinute: number;
  inspectedMinute: number;
  onChangeInspectedMinute: (minute: number) => void;
}

const SuryaPanchangWorkspace: React.FC<SuryaPanchangWorkspaceProps> = ({
  todayDate,
  selectedDate,
  selectedCity,
  onSelectDate: handleSelectDate,
  onStepDay: handleStepDay,
  onSelectCity: setSelectedCity,
  liveMinute,
  inspectedMinute,
  onChangeInspectedMinute: setInspectedMinute,
}) => {
  const { profile, birthCity, kundali, dasha, setIsProfileEditorOpen } =
    useUserProfile();

  const initialRoute = useMemo(
    () =>
      parseLocationToRoute(
        window.location.pathname,
        window.location.search,
        KNOWN_BHAKTI_IDS
      ),
    []
  );

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>(
    initialRoute.activeTab
  );
  const [panchangSubView, setPanchangSubView] = useState<PanchangSubViewId>(
    initialRoute.panchangSubView
  );
  const [bhaktiCategory, setBhaktiCategory] = useState<BhaktiCategoryId>(
    initialRoute.bhaktiCategory
  );
  const [bhaktiEntryId, setBhaktiEntryId] = useState<string | null>(
    initialRoute.bhaktiEntryId
  );
  const [jyotishSubView, setJyotishSubView] = useState<JyotishSubViewId>(
    initialRoute.jyotishSubView
  );
  const [settingsSubView, setSettingsSubView] = useState<SettingsSubViewId>(
    initialRoute.settingsSubView
  );
  const [kundaliSubView, setKundaliSubView] = useState<KundaliSubViewId>(
    initialRoute.kundaliSubView
  );
  const [chartSubMode, setChartSubMode] = useState<ChartSubModeId>(
    initialRoute.chartSubMode
  );
  const [customTimeMinute, setCustomTimeMinute] = useState<number | null>(null);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isQuickJumpOpen, setIsQuickJumpOpen] = useState(false);
  const [isDateCityOpen, setIsDateCityOpen] = useState(false);
  const [shareModalState, setShareModalState] = useState<{
    open: boolean;
    mode: ShareCardMode;
    festival?: UpcomingVedicEvent | null;
    gunaMilanReport?: AshtakootaMilanReport | null;
  }>({ open: false, mode: 'panchang', festival: null, gunaMilanReport: null });
  const [sankalpTrigger, setSankalpTrigger] = useState(0);

  const isPoppingHistoryRef = useRef(false);
  const isFirstUrlSyncRef = useRef(true);

  const isToday = isSameCalendarDate(selectedDate, todayDate);

  // Sync Browser Back / Forward (`popstate`) into React workspace & date state
  useEffect(() => {
    const handlePopState = () => {
      isPoppingHistoryRef.current = true;
      const parsed = parseLocationToRoute(
        window.location.pathname,
        window.location.search,
        KNOWN_BHAKTI_IDS
      );
      setActiveTab(parsed.activeTab);
      setPanchangSubView(parsed.panchangSubView);
      setKundaliSubView(parsed.kundaliSubView);
      setChartSubMode(parsed.chartSubMode);
      setBhaktiCategory(parsed.bhaktiCategory);
      setBhaktiEntryId(parsed.bhaktiEntryId);
      setJyotishSubView(parsed.jyotishSubView);
      setSettingsSubView(parsed.settingsSubView);

      if (parsed.dateParam) {
        const parsedDate = parseDateParam(parsed.dateParam);
        if (parsedDate) {
          handleSelectDate(parsedDate);
        }
      } else {
        handleSelectDate(todayDate);
      }

      window.setTimeout(() => {
        isPoppingHistoryRef.current = false;
      }, 0);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [handleSelectDate, todayDate]);

  // Sync active workspace state + non-today date into browser URL via History API
  useEffect(() => {
    const routeState: AppRouteState = {
      activeTab,
      panchangSubView,
      kundaliSubView,
      chartSubMode,
      bhaktiCategory,
      bhaktiEntryId,
      jyotishSubView,
      settingsSubView,
      dateParam: isToday ? null : formatDateParam(selectedDate),
    };

    const nextUrl = buildPathFromRoute(
      routeState,
      isToday ? null : formatDateParam(selectedDate)
    );
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (isFirstUrlSyncRef.current) {
      isFirstUrlSyncRef.current = false;
      if (currentUrl !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
      return;
    }

    if (!isPoppingHistoryRef.current && currentUrl !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
  }, [
    activeTab,
    panchangSubView,
    kundaliSubView,
    chartSubMode,
    bhaktiCategory,
    bhaktiEntryId,
    jyotishSubView,
    settingsSubView,
    selectedDate,
    isToday,
  ]);

  // Update contextual Hindi document title for clean browser history
  useEffect(() => {
    const base = 'सूर्य पंचांग';
    if (activeTab === 'home') {
      document.title = `${base} — वैदिक ज्योतिष एवं शुभ मुहूर्त`;
    } else if (activeTab === 'panchang') {
      document.title = `${PANCHANG_SUB_LABELS[panchangSubView]} · ${base}`;
    } else if (activeTab === 'kundali') {
      document.title = `${KUNDALI_SUB_LABELS[kundaliSubView]} · ${base}`;
    } else if (activeTab === 'pooja') {
      const entry = bhaktiEntryId
        ? BHAKTI_ENTRIES.find((e) => e.id === bhaktiEntryId)
        : null;
      document.title = entry
        ? `${entry.titleHi} · पूजा-पाठ · ${base}`
        : `${getBhaktiCategoryLabelHi(bhaktiCategory)} · पूजा-पाठ · ${base}`;
    } else if (activeTab === 'jyotish') {
      document.title = `${JYOTISH_SUB_LABELS[jyotishSubView]} · ${base}`;
    } else if (activeTab === 'settings') {
      document.title = `${SETTINGS_SUB_LABELS[settingsSubView]} · सेटिंग्स · ${base}`;
    }
  }, [
    activeTab,
    panchangSubView,
    kundaliSubView,
    bhaktiCategory,
    bhaktiEntryId,
    jyotishSubView,
    settingsSubView,
  ]);

  // Browser Push Notification state
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const [permissionState, setPermissionState] = useState<BrowserPermissionState>(
    () => getBrowserPermissionState()
  );
  const [swReady, setSwReady] = useState(false);
  const [lastFeedbackHi, setLastFeedbackHi] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<{
    payload: PanchangNotificationPayload;
    noteHi: string;
  } | null>(null);
  const [recentNotifLogs, setRecentNotifLogs] = useState<
    PanchangNotificationPayload[]
  >([]);
  const toastTimerRef = useRef<number | null>(null);

  // Register PWA & notification service worker on mount
  useEffect(() => {
    registerNotificationServiceWorker().then((reg) => {
      if (reg) setSwReady(true);
    });
  }, []);

  // Global keyboard shortcut (Ctrl+K / Cmd+K) for Quick Hindi Jump
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Persist notification preferences
  useEffect(() => {
    saveNotificationPrefs(notifPrefs);
  }, [notifPrefs]);

  const panchang = useMemo(
    () => calculateVedicPanchang(selectedDate, selectedCity),
    [selectedDate, selectedCity]
  );

  const todayPanchang = useMemo(
    () => calculateVedicPanchang(todayDate, selectedCity),
    [todayDate, selectedCity]
  );

  // Live birth-chart Dasha relative to today
  const todayDasha = useMemo(() => {
    if (isToday) return dasha;
    return calculateVimshottariDasha(
      {
        birthDateStr: profile.birthDateStr,
        birthTimeStr: profile.birthTimeStr,
        cityId: birthCity.id,
        cityNameHi: birthCity.nameHi,
        tzOffset: birthCity.tzOffset,
        isDefault: Boolean(profile.isDefault),
      },
      todayDate
    );
  }, [
    isToday,
    dasha,
    profile.birthDateStr,
    profile.birthTimeStr,
    profile.isDefault,
    birthCity.id,
    birthCity.nameHi,
    birthCity.tzOffset,
    todayDate,
  ]);

  // Birth-chart personalized Gochar & Vimshottari Dasha transition alerts
  const astroAlerts = useMemo(
    () =>
      scanUpcomingAstroAlerts({
        kundali,
        dasha: todayDasha,
        city: birthCity,
        referenceDate: todayDate,
        includeGochar: notifPrefs.includeGocharAlerts,
        gocharScope: notifPrefs.gocharPlanetScope,
        gocharRefMode: notifPrefs.gocharRefMode,
        includeDasha: notifPrefs.includeDashaAlerts,
        dashaDepth: notifPrefs.dashaAlertDepth,
        leadDays: notifPrefs.astroLeadDays,
      }),
    [
      kundali,
      todayDasha,
      birthCity,
      todayDate,
      notifPrefs.includeGocharAlerts,
      notifPrefs.gocharPlanetScope,
      notifPrefs.gocharRefMode,
      notifPrefs.includeDashaAlerts,
      notifPrefs.dashaAlertDepth,
      notifPrefs.astroLeadDays,
    ]
  );

  const astroProfileLabelHi = useMemo(() => {
    const trimmed = profile.name.trim();
    return trimmed
      ? `${trimmed} (${kundali.avakahada.janmaRashiHi} राशि)`
      : `${kundali.avakahada.janmaRashiHi} राशि · ${kundali.lagnaRashiNameHi} लग्न`;
  }, [profile.name, kundali.avakahada.janmaRashiHi, kundali.lagnaRashiNameHi]);

  const handleChangeKundaliSubView = useCallback(
    (view: KundaliSubViewId, nextChartMode?: ChartSubModeId) => {
      setKundaliSubView(view);
      if (nextChartMode) {
        setChartSubMode(nextChartMode);
      }
    },
    []
  );

  const handleOpenKundaliProfile = useCallback(() => {
    setActiveTab('kundali');
    setKundaliSubView('overview');
    setIsProfileEditorOpen(true);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const target = document.getElementById('kundali-dashboard-hub');
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    });
  }, [setIsProfileEditorOpen]);

  const handleNavigateWorkspace = useCallback(
    (tab: WorkspaceTabId, sectionId?: string) => {
      setActiveTab(tab);

      if (tab === 'panchang' && sectionId) {
        if (
          sectionId === 'muhurat-month-search' ||
          sectionId === 'surya-chakra' ||
          sectionId === 'shubh-muhurat' ||
          sectionId === 'graha-hora'
        ) {
          setPanchangSubView('muhurat');
        } else if (
          sectionId === 'panchang-talika' ||
          sectionId === 'vaidik-panchang'
        ) {
          setPanchangSubView('table');
        } else if (
          sectionId === 'lunar-phase-calendar' ||
          sectionId === 'vaidik-parva' ||
          sectionId === 'hindi-calendar'
        ) {
          setPanchangSubView('calendar');
        } else if (sectionId === 'vedic-muhurat-calendar') {
          setPanchangSubView('muhurat-calendar');
        } else if (
          sectionId === 'dainik-rashifal' ||
          sectionId === 'gochar-rashi-impact' ||
          sectionId === 'workspace-tabs'
        ) {
          setPanchangSubView('summary');
        }
      }

      if (tab === 'pooja' && sectionId) {
        if (sectionId === 'bhakti-aarti') {
          setBhaktiCategory('aarti');
          setBhaktiEntryId(null);
        } else if (sectionId === 'bhakti-stuti') {
          setBhaktiCategory('stuti');
          setBhaktiEntryId(null);
        } else if (sectionId === 'bhakti-chalisa') {
          setBhaktiCategory('chalisa');
          setBhaktiEntryId(null);
        } else if (sectionId === 'bhakti-mantra') {
          setBhaktiCategory('mantra');
          setBhaktiEntryId(null);
        } else if (sectionId === 'bhakti-katha') {
          setBhaktiCategory('katha');
          setBhaktiEntryId(null);
        } else if (sectionId === 'bhakti-pooja') {
          setBhaktiCategory('pooja');
          setBhaktiEntryId(null);
        } else if (sectionId === 'pooja-sankalp-generator') {
          setSankalpTrigger((c) => c + 1);
        }
      }

      if (tab === 'jyotish' && sectionId) {
        if (
          sectionId === 'panchang-bodh' ||
          sectionId === 'vaidik-antardrishti' ||
          sectionId === 'astronomy-fact'
        ) {
          setJyotishSubView('vedic-wisdom');
        } else if (sectionId === 'jyotish-glossary') {
          setJyotishSubView('glossary');
        } else if (
          sectionId === 'vaidik-mantra' ||
          sectionId === 'dainik-sadhana'
        ) {
          setJyotishSubView('mantra-rituals');
        } else if (
          sectionId === 'sadhana-progress' ||
          sectionId === 'vaidik-journal'
        ) {
          setJyotishSubView('tracker');
        } else {
          setJyotishSubView('chandra-science');
        }
      }

      if (tab === 'settings' && sectionId) {
        if (sectionId === 'datetime-place-settings') {
          setSettingsSubView('datetime-place');
        } else if (sectionId === 'kundali-astrology-settings') {
          setSettingsSubView('kundali-astro');
        } else if (sectionId === 'app-settings') {
          setSettingsSubView('offline');
        } else if (
          sectionId === 'dainik-suchna' ||
          sectionId === 'gochar-dasha-alerts'
        ) {
          setSettingsSubView('notifications');
        } else {
          setSettingsSubView('homepage');
        }
      }

      if (tab === 'kundali' && sectionId) {
        if (
          sectionId === 'kundali-dashboard-hub' ||
          sectionId === 'ashtakavarga-recommendation' ||
          sectionId === 'ashtakavarga-detailed-report' ||
          sectionId === 'lal-kitab-eastern-analysis' ||
          sectionId === 'ashtakavarga-strength-trends' ||
          sectionId === 'ashtakavarga-performance-radar'
        ) {
          setKundaliSubView('overview');
        } else if (
          sectionId === 'janam-kundali' ||
          sectionId === 'pitra-dosh-analysis' ||
          sectionId === 'graha-power-conjunction'
        ) {
          setKundaliSubView('charts');
          setChartSubMode('main');
        } else if (sectionId === 'varga-chalit-charts') {
          setKundaliSubView('charts');
          setChartSubMode('varga-chalit');
        } else if (sectionId === 'rashi-chakra') {
          setKundaliSubView('charts');
          setChartSubMode('south');
        } else if (sectionId === 'graha-sthiti-map') {
          setKundaliSubView('charts');
          setChartSubMode('sky');
        } else if (sectionId === 'ashtakavarga-chakra') {
          setKundaliSubView('charts');
          setChartSubMode('ashtakavarga');
        } else if (sectionId === 'varshaphal-prashna') {
          setKundaliSubView('varshaphal-prashna');
        } else if (
          sectionId === 'remedies-dashboard' ||
          sectionId === 'kundali-yogas' ||
          sectionId === 'kundali-dosh' ||
          sectionId === 'graha-nakshatra-remedies' ||
          sectionId === 'dosh-remedies'
        ) {
          setKundaliSubView('yogas-doshas');
        } else if (
          sectionId === 'gochar-timeline' ||
          sectionId === 'vimshottari-dasha' ||
          sectionId === 'dasha-bhukti-behaviour-lifestyle' ||
          sectionId === 'dasha-progress-chart' ||
          sectionId === 'dasha-phala-education'
        ) {
          setKundaliSubView('gochar-dasha');
        } else if (sectionId === 'life-events-prediction') {
          setKundaliSubView('life-events');
        } else if (
          sectionId === 'kundali-milan' ||
          sectionId === 'milan-report-summary' ||
          sectionId === 'partner-power-dominance' ||
          sectionId === 'panchang-anukulta'
        ) {
          setKundaliSubView('compatibility');
        } else if (sectionId === 'baby-name-finder') {
          setKundaliSubView('baby-names');
        } else if (sectionId === 'jyotish-acharya-qa') {
          setKundaliSubView('acharya-qa');
        }
      }

      if (sectionId) {
        const resolvedScrollId = sectionId.startsWith('bhakti-')
          ? 'bhakti-sangrah'
          : sectionId;
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            const target = document.getElementById(resolvedScrollId);
            target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 80);
        });
      }
    },
    []
  );

  const handleInspectOnDial = useCallback(
    (min: number) => {
      setInspectedMinute(min);
      setActiveTab('panchang');
      setPanchangSubView('muhurat');
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          const dial = document.getElementById('surya-chakra');
          dial?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      });
    },
    [setInspectedMinute]
  );

  const dispatchAndRecordNotification = useCallback(
    async (payload: PanchangNotificationPayload) => {
      const result = await deliverPanchangNotification(payload);
      setPermissionState(getBrowserPermissionState());
      setLastFeedbackHi(result.noteHi);
      setRecentNotifLogs((prev) => [payload, ...prev].slice(0, 8));
      setActiveToast({ payload, noteHi: result.noteHi });

      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast(null);
      }, 12000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Real-time daily scheduler for Morning Summary, Abhijit Alert, Rahu Kaal Alert & Astro Alerts
  useEffect(() => {
    if (!notifPrefs.enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const todayKey = getDateKey(todayPanchang.date);

      const morningTrigger = getMorningTriggerMinutes(todayPanchang, notifPrefs);
      if (
        notifPrefs.lastMorningSentDateKey !== todayKey &&
        nowMin >= morningTrigger &&
        nowMin <= morningTrigger + 180
      ) {
        setNotifPrefs((prev) => ({ ...prev, lastMorningSentDateKey: todayKey }));
        const payload = buildMorningSummaryPayload(todayPanchang, notifPrefs);
        void dispatchAndRecordNotification(payload);
        return;
      }

      const abhijitSlot = todayPanchang.shubhMuhurats.find(
        (w) => w.id === 'abhijit'
      );
      if (notifPrefs.includeAbhijitAlert && abhijitSlot) {
        const abhijitKey = `abhijit-${todayKey}`;
        const triggerMin = Math.max(0, abhijitSlot.startMinutes - 10);
        if (
          !notifPrefs.sentSlotKeys.includes(abhijitKey) &&
          nowMin >= triggerMin &&
          nowMin <= abhijitSlot.startMinutes + 5
        ) {
          setNotifPrefs((prev) => ({
            ...prev,
            sentSlotKeys: [...prev.sentSlotKeys.slice(-20), abhijitKey],
          }));
          void dispatchAndRecordNotification(
            buildAbhijitAlertPayload(todayPanchang)
          );
          return;
        }
      }

      const rahuSlot = todayPanchang.ashubhKaals.find(
        (w) => w.id === 'rahu-kaal'
      );
      if (notifPrefs.includeRahuKaalAlert && rahuSlot) {
        const rahuKey = `rahu-${todayKey}`;
        const triggerMin = Math.max(0, rahuSlot.startMinutes - 10);
        if (
          !notifPrefs.sentSlotKeys.includes(rahuKey) &&
          nowMin >= triggerMin &&
          nowMin <= rahuSlot.startMinutes + 5
        ) {
          setNotifPrefs((prev) => ({
            ...prev,
            sentSlotKeys: [...prev.sentSlotKeys.slice(-20), rahuKey],
          }));
          void dispatchAndRecordNotification(
            buildRahuKaalAlertPayload(todayPanchang)
          );
          return;
        }
      }

      for (const astroAlert of astroAlerts.imminentAlerts) {
        const phaseKey =
          astroAlert.daysUntil === 0
            ? `day:${astroAlert.id}`
            : `lead:${notifPrefs.astroLeadDays}:${astroAlert.id}`;

        if (!notifPrefs.sentAstroEventKeys.includes(phaseKey)) {
          setNotifPrefs((prev) => ({
            ...prev,
            sentAstroEventKeys: [
              ...prev.sentAstroEventKeys.slice(-39),
              phaseKey,
            ],
          }));
          const payload =
            astroAlert.kind === 'gochar'
              ? buildGocharTransitionAlertPayload(
                  astroAlert,
                  astroProfileLabelHi
                )
              : buildDashaTransitionAlertPayload(
                  astroAlert,
                  astroProfileLabelHi
                );
          void dispatchAndRecordNotification(payload);
          return;
        }
      }
    };

    checkSchedule();
    const intervalId = window.setInterval(checkSchedule, 20000);
    return () => window.clearInterval(intervalId);
  }, [
    notifPrefs,
    todayPanchang,
    astroAlerts.imminentAlerts,
    astroProfileLabelHi,
    dispatchAndRecordNotification,
  ]);

  const handleToggleNotifications = async () => {
    if (notifPrefs.enabled) {
      setNotifPrefs((prev) => ({ ...prev, enabled: false }));
      setLastFeedbackHi('दैनिक पंचांग एवं मुहूर्त सूचना बंद कर दी गई है।');
      return;
    }

    const reg = await registerNotificationServiceWorker();
    if (reg) setSwReady(true);

    const perm = await requestBrowserNotificationPermission();
    setPermissionState(perm);
    setNotifPrefs((prev) => ({ ...prev, enabled: true }));

    if (perm === 'granted') {
      setLastFeedbackHi(
        'दैनिक ब्राउज़र पुश नोटिफिकेशन सक्रिय हो गया है। निर्धारित समय पर आपको आज का पंचांग सारांश प्राप्त होगा।'
      );
    } else if (perm === 'denied') {
      setLastFeedbackHi(
        'दैनिक सूचना सक्रिय है। ब्राउज़र अनुमति बंद होने के कारण सूचनाएँ ऐप के भीतर दिखाई देंगी।'
      );
    } else {
      setLastFeedbackHi(
        'दैनिक सूचना सक्रिय की गई है। आप नीचे परीक्षण बटन से अभी सूचना देख सकते हैं।'
      );
    }
  };

  const handleUpdateNotifPrefs = (patch: Partial<NotificationPreferences>) => {
    setNotifPrefs((prev) => ({ ...prev, ...patch }));
  };

  const handleSendTestMorning = async () => {
    if (permissionState === 'default') {
      const perm = await requestBrowserNotificationPermission();
      setPermissionState(perm);
    }
    const payload = buildMorningSummaryPayload(panchang, notifPrefs);
    await dispatchAndRecordNotification(payload);
  };

  const handleSendTestAbhijit = async () => {
    if (permissionState === 'default') {
      const perm = await requestBrowserNotificationPermission();
      setPermissionState(perm);
    }
    const payload = buildAbhijitAlertPayload(panchang);
    await dispatchAndRecordNotification(payload);
  };

  const handleSendTestGochar = async () => {
    if (!astroAlerts.nextGocharPreview) {
      setLastFeedbackHi('आगामी समय में कोई प्रमुख ग्रह गोचर संधि उपलब्ध नहीं मिली।');
      return;
    }
    if (permissionState === 'default') {
      const perm = await requestBrowserNotificationPermission();
      setPermissionState(perm);
    }
    const payload = buildGocharTransitionAlertPayload(
      astroAlerts.nextGocharPreview,
      astroProfileLabelHi
    );
    await dispatchAndRecordNotification(payload);
  };

  const handleSendTestDasha = async () => {
    if (!astroAlerts.nextDashaPreview) {
      setLastFeedbackHi('आगामी विंशोत्तरी दशा संधि उपलब्ध नहीं मिली।');
      return;
    }
    if (permissionState === 'default') {
      const perm = await requestBrowserNotificationPermission();
      setPermissionState(perm);
    }
    const payload = buildDashaTransitionAlertPayload(
      astroAlerts.nextDashaPreview,
      astroProfileLabelHi
    );
    await dispatchAndRecordNotification(payload);
  };

  const effectiveLiveMinute = customTimeMinute ?? liveMinute;

  const handleChangeCustomTimeMinute = useCallback(
    (minute: number | null) => {
      setCustomTimeMinute(minute);
      if (minute !== null) {
        setInspectedMinute(minute);
      } else {
        setInspectedMinute(getCurrentLocalMinutes());
      }
    },
    [setInspectedMinute]
  );

  const openShareModal = useCallback((mode: ShareCardMode) => {
    setShareModalState({
      open: true,
      mode,
      festival: null,
      gunaMilanReport: null,
    });
  }, []);

  const openFestivalShareModal = useCallback((festival: UpcomingVedicEvent) => {
    setShareModalState({
      open: true,
      mode: 'festival',
      festival,
      gunaMilanReport: null,
    });
  }, []);

  const openMilanShareModal = useCallback((report: AshtakootaMilanReport) => {
    setShareModalState({
      open: true,
      mode: 'guna-milan',
      festival: null,
      gunaMilanReport: report,
    });
  }, []);

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const activeHoraState = useMemo(
    () => resolveActiveHora(panchang, effectiveLiveMinute),
    [panchang, effectiveLiveMinute]
  );
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];

  const dateShortHi = useMemo(() => {
    const d = selectedDate.getDate();
    const m = HINDI_MONTHS_GREGORIAN[selectedDate.getMonth()];
    return `${d} ${m}`;
  }, [selectedDate]);

  const liveContext = useMemo<{ labelHi: string; tone: LiveContextTone }>(() => {
    const activeAshubh = panchang.ashubhKaals.find(
      (w) =>
        effectiveLiveMinute >= w.startMinutes &&
        effectiveLiveMinute < w.endMinutes
    );
    if (activeAshubh) {
      return { labelHi: activeAshubh.nameHi, tone: 'ashubh' };
    }
    const activeShubh = panchang.shubhMuhurats.find(
      (w) =>
        effectiveLiveMinute >= w.startMinutes &&
        effectiveLiveMinute < w.endMinutes
    );
    if (activeShubh) {
      return { labelHi: activeShubh.nameHi, tone: 'shubh' };
    }
    return {
      labelHi: activeHoraState.activeHora.nameHi,
      tone: 'neutral',
    };
  }, [panchang, effectiveLiveMinute, activeHoraState]);

  const plainTextPanchangSummary = useMemo(
    () => buildPanchangShareText(panchang),
    [panchang]
  );

  const handleOpenSettings = useCallback(() => {
    setActiveTab('settings');
    setSettingsSubView('homepage');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Build contextual Breadcrumbs from current URL route state
  const breadcrumbSegments = useMemo<BreadcrumbSegment[]>(() => {
    if (activeTab === 'home') return [];
    const segs: BreadcrumbSegment[] = [
      { labelHi: 'होम', onClick: () => setActiveTab('home') },
    ];

    if (activeTab === 'panchang') {
      segs.push({
        labelHi: 'पंचांग',
        onClick:
          panchangSubView !== 'summary'
            ? () => setPanchangSubView('summary')
            : undefined,
      });
      if (panchangSubView !== 'summary') {
        segs.push({ labelHi: PANCHANG_SUB_LABELS[panchangSubView] });
      }
    } else if (activeTab === 'kundali') {
      segs.push({
        labelHi: 'कुंडली',
        onClick:
          kundaliSubView !== 'overview'
            ? () => setKundaliSubView('overview')
            : undefined,
      });
      if (kundaliSubView !== 'overview') {
        segs.push({
          labelHi: KUNDALI_SUB_LABELS[kundaliSubView],
          onClick:
            kundaliSubView === 'charts' && chartSubMode !== 'main'
              ? () => setChartSubMode('main')
              : undefined,
        });
        if (kundaliSubView === 'charts' && chartSubMode !== 'main') {
          segs.push({ labelHi: CHART_SUB_LABELS[chartSubMode] });
        }
      }
    } else if (activeTab === 'pooja') {
      segs.push({
        labelHi: 'पूजा-पाठ',
        onClick: bhaktiEntryId ? () => setBhaktiEntryId(null) : undefined,
      });
      segs.push({
        labelHi: getBhaktiCategoryLabelHi(bhaktiCategory),
        onClick: bhaktiEntryId ? () => setBhaktiEntryId(null) : undefined,
      });
      if (bhaktiEntryId) {
        const entry = BHAKTI_ENTRIES.find((e) => e.id === bhaktiEntryId);
        if (entry) {
          segs.push({ labelHi: entry.titleHi });
        }
      }
    } else if (activeTab === 'jyotish') {
      segs.push({
        labelHi: 'ज्योतिष ज्ञान',
        onClick:
          jyotishSubView !== 'chandra-science'
            ? () => setJyotishSubView('chandra-science')
            : undefined,
      });
      segs.push({ labelHi: JYOTISH_SUB_LABELS[jyotishSubView] });
    } else if (activeTab === 'settings') {
      segs.push({
        labelHi: 'सेटिंग्स',
        onClick:
          settingsSubView !== 'homepage'
            ? () => setSettingsSubView('homepage')
            : undefined,
      });
      segs.push({ labelHi: SETTINGS_SUB_LABELS[settingsSubView] });
    }

    return segs;
  }, [
    activeTab,
    panchangSubView,
    kundaliSubView,
    chartSubMode,
    bhaktiCategory,
    bhaktiEntryId,
    jyotishSubView,
    settingsSubView,
  ]);

  return (
    <AppSettingsProvider onOpenSettings={handleOpenSettings}>
      <div
        id="top"
        className="min-h-screen bg-[#FAF8F4] dark:bg-[#14110E] text-[#1C1814] dark:text-[#F4EFE6] flex flex-col pb-16 md:pb-0"
      >
        <TopBar
          activeTab={activeTab}
          onNavigate={handleNavigateWorkspace}
          onOpenQuickJump={() => setIsQuickJumpOpen(true)}
          cityNameHi={selectedCity.nameHi}
          dateShortHi={dateShortHi}
          liveStatusLabelHi={liveContext.labelHi}
          liveStatusTone={liveContext.tone}
          onOpenDateCity={() => setIsDateCityOpen(true)}
        />

        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-16">
          {/* URL-Synced Breadcrumbs & Deep-Link Bar */}
          {breadcrumbSegments.length > 1 && (
            <div className="mb-4">
              <WorkspaceBreadcrumbs
                segments={breadcrumbSegments}
                dateBadgeHi={!isToday ? panchang.dateStrHi : null}
              />
            </div>
          )}

          {/* ACTIVE WORKSPACE CONTENT (CODE-SPLIT VIA REACT.LAZY + SUSPENSE) */}
          <div className="space-y-6">
            {/* TAB 1: CURATED CUSTOMIZABLE HOMEPAGE */}
            {activeTab === 'home' && (
              <CustomHomepageView
                panchang={panchang}
                selectedDate={selectedDate}
                todayDate={todayDate}
                city={selectedCity}
                isToday={isToday}
                liveMinute={effectiveLiveMinute}
                inspectedMinute={inspectedMinute}
                onChangeMinute={setInspectedMinute}
                onResetToNow={() => setInspectedMinute(getCurrentLocalMinutes())}
                onInspectOnDial={handleInspectOnDial}
                onSelectDate={handleSelectDate}
                onNavigate={handleNavigateWorkspace}
                onOpenGlossary={() => setIsGlossaryOpen(true)}
                onOpenKundaliProfile={handleOpenKundaliProfile}
                onOpenHomepageConfig={() => {
                  setActiveTab('settings');
                  setSettingsSubView('homepage');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenShareCard={openShareModal}
              />
            )}

            {/* TAB 2: पंचांग — COMPACT DATE BAR + LAZY SUB-VIEWS */}
            {activeTab === 'panchang' && (
              <div className="space-y-6">
                <section
                  aria-label="आज का पंचांग सारांश"
                  className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
                        <span>विक्रम संवत् {panchang.vikramSamvat}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          शक {panchang.shakaSamvat}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{panchang.purnimantaMonthHi} मास</span>
                        <span aria-hidden="true">·</span>
                        <span>{panchang.rituHi}</span>
                        <span aria-hidden="true">·</span>
                        <span>{panchang.ayanaHi}</span>
                      </div>
                      <h1 className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-tight">
                        {panchang.dateStrHi}, {panchang.weekdayHi}
                      </h1>
                      <p className="mt-1 text-xs sm:text-sm text-[#645B50]">
                        <strong className="text-[#1C1814] font-medium">
                          {tithiLimb.nameHi}
                        </strong>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{nakshatraLimb.nameHi} नक्षत्र</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{yogaLimb.nameHi} योग</span>
                        {panchang.specialNoteHi && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#B83B1D] font-semibold">
                              {panchang.specialNoteHi}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <div className="inline-flex items-center border border-[#E4DDD1] rounded-md bg-[#FAF8F4] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleStepDay(-1)}
                          aria-label="पिछला दिन"
                          className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[36px] text-xs font-medium text-[#1C1814] hover:bg-[#F3EFE7] border-r border-[#E4DDD1] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ChevronLeft
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          <span>पिछला</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectDate(todayDate)}
                          className={`px-3 py-2 min-h-[36px] text-xs font-medium border-r border-[#E4DDD1] transition-colors cursor-pointer whitespace-nowrap ${
                            isToday
                              ? 'bg-[#FFFFFF] text-[#B83B1D] font-semibold'
                              : 'text-[#1C1814] hover:bg-[#F3EFE7]'
                          }`}
                        >
                          आज
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepDay(1)}
                          aria-label="अगला दिन"
                          className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[36px] text-xs font-medium text-[#1C1814] hover:bg-[#F3EFE7] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>अगला</span>
                          <ChevronRight
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsDateCityOpen(true)}
                        title="तिथि और स्थान तुरंत बदलें (भारत व विश्व के 110+ शहर)"
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MapPin
                          className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{selectedCity.nameHi}</span>
                        <span className="text-[#645B50] font-mono hidden xl:inline">
                          ({formatCoordsHi(selectedCity.lat, selectedCity.lon)})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openShareModal('panchang')}
                        title="व्हाट्सऐप / चित्र कार्ड के रूप में आज का पंचांग व राशिफल साझा करें"
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Share2
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>कार्ड साझा करें</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-[#E4DDD1] grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <p className="text-[#645B50]">
                        वर्तमान होरा ·{' '}
                        <button
                          type="button"
                          onClick={() =>
                            handleNavigateWorkspace('panchang', 'graha-hora')
                          }
                          className="text-[#B83B1D] font-medium hover:underline underline-offset-4 cursor-pointer"
                        >
                          {activeHoraState.activeHora.nameHi}
                        </button>
                      </p>
                      <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                        {formatTimeShortHi(
                          activeHoraState.activeHora.startMinutes
                        )}{' '}
                        —{' '}
                        {formatTimeShortHi(
                          activeHoraState.activeHora.endMinutes
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#645B50]">
                        शुभ ·{' '}
                        <span className="text-[#1B6B46] font-medium">
                          अभिजित मुहूर्त
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                        {abhijit
                          ? `${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`
                          : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#645B50]">
                        वर्ज्य ·{' '}
                        <span className="text-[#9F2B2B] font-medium">
                          राहुकाल
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                        {rahuKaal
                          ? `${formatTimeShortHi(rahuKaal.startMinutes)} — ${formatTimeShortHi(rahuKaal.endMinutes)}`
                          : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#645B50]">सूर्य व चन्द्र राशि</p>
                      <p className="mt-0.5 font-semibold text-[#1C1814]">
                        सूर्य {panchang.suryaRashiHi} · चन्द्र{' '}
                        {panchang.chandraRashiHi}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Panchang Sub-Tabs */}
                <div
                  role="tablist"
                  aria-label="पंचांग विभाग"
                  className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg"
                >
                  {PANCHANG_SUB_TABS.map((sub) => {
                    const active = panchangSubView === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPanchangSubView(sub.id)}
                        className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#B83B1D] text-[#FAF8F4]'
                            : 'bg-[#FAF8F4] text-[#645B50] hover:text-[#1C1814] border border-[#E4DDD1]'
                        }`}
                      >
                        {sub.labelHi}
                      </button>
                    );
                  })}
                </div>

                <Suspense
                  fallback={
                    <WorkspaceSuspenseFallback labelHi="पंचांग विभाग लोड हो रहा है…" />
                  }
                >
                  {panchangSubView === 'summary' && (
                    <div className="space-y-8">
                      <DailyQuickGuide
                        panchang={panchang}
                        isToday={isToday}
                        liveMinute={effectiveLiveMinute}
                        onInspectOnDial={handleInspectOnDial}
                        onOpenGlossary={() => setIsGlossaryOpen(true)}
                      />

                      <GocharRashiImpactCard
                        panchang={panchang}
                        onOpenKundaliProfile={handleOpenKundaliProfile}
                      />

                      <DailyRashifalSection
                        panchang={panchang}
                        onOpenKundaliProfile={handleOpenKundaliProfile}
                      />
                    </div>
                  )}

                  {panchangSubView === 'muhurat' && (
                    <div className="space-y-8">
                      <MonthlyMuhuratSearchBar
                        selectedDate={selectedDate}
                        todayDate={todayDate}
                        city={selectedCity}
                        onSelectDate={(date) => {
                          handleSelectDate(date);
                        }}
                        onOpenFullCalendar={() => {
                          setPanchangSubView('muhurat-calendar');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      />

                      <SolarMuhuratDial
                        panchang={panchang}
                        inspectedMinute={inspectedMinute}
                        onChangeMinute={setInspectedMinute}
                        isToday={isToday}
                        liveMinute={effectiveLiveMinute}
                        onResetToNow={() =>
                          setInspectedMinute(getCurrentLocalMinutes())
                        }
                      />

                      <MuhuratExplorer
                        panchang={panchang}
                        isToday={isToday}
                        liveMinute={effectiveLiveMinute}
                        onInspectOnDial={handleInspectOnDial}
                      />

                      <GrahaHoraSection
                        panchang={panchang}
                        isToday={isToday}
                        liveMinute={effectiveLiveMinute}
                        onInspectOnDial={handleInspectOnDial}
                      />
                    </div>
                  )}

                  {panchangSubView === 'table' && (
                    <div id="panchang-talika" className="scroll-mt-24">
                      <PanchangGrid panchang={panchang} />
                    </div>
                  )}

                  {panchangSubView === 'calendar' && (
                    <div className="space-y-8">
                      <MonthlyLunarPhaseCalendar
                        selectedDate={selectedDate}
                        todayDate={todayDate}
                        city={selectedCity}
                        onSelectDateAndOpenPanchang={(date) => {
                          handleSelectDate(date);
                          setPanchangSubView('summary');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      />

                      <VedicFestivalsSection
                        selectedDate={selectedDate}
                        city={selectedCity}
                        onSelectDate={(date) => {
                          handleSelectDate(date);
                          setPanchangSubView('summary');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onOpenFestivalShareCard={openFestivalShareModal}
                      />

                      <HindiCalendarSection
                        selectedDate={selectedDate}
                        todayDate={todayDate}
                        city={selectedCity}
                        onSelectDate={(date) => {
                          handleSelectDate(date);
                        }}
                      />
                    </div>
                  )}

                  {panchangSubView === 'muhurat-calendar' && (
                    <VedicMuhuratCalendar
                      startDate={todayDate}
                      city={selectedCity}
                      onSelectCity={setSelectedCity}
                      onSelectDate={(date) => {
                        handleSelectDate(date);
                        setPanchangSubView('summary');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  )}
                </Suspense>
              </div>
            )}

            {/* TAB 3: कुंडली — LAZY-LOADED KUNDALI SUITE + ACCORDION HUBS */}
            {activeTab === 'kundali' && (
              <Suspense
                fallback={
                  <WorkspaceSuspenseFallback labelHi="जन्म कुंडली विश्लेषण लोड हो रहा है…" />
                }
              >
                <div className="space-y-6">
                  <PersonalKundaliDashboard
                    activeSubView={kundaliSubView}
                    onChangeSubView={handleChangeKundaliSubView}
                    onOpenAstrologySettings={() =>
                      handleNavigateWorkspace(
                        'settings',
                        'kundali-astrology-settings'
                      )
                    }
                  />

                  {kundaliSubView === 'charts' && (
                    <div className="space-y-6">
                      <div
                        role="tablist"
                        aria-label="कुंडली चक्र प्रकार चुनें"
                        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg"
                      >
                        {CHART_SUB_MODES.map((mode) => {
                          const active = chartSubMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setChartSubMode(mode.id)}
                              className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-[#B83B1D] text-[#FAF8F4]'
                                  : 'bg-[#FAF8F4] text-[#645B50] hover:text-[#1C1814] border border-[#E4DDD1]'
                              }`}
                            >
                              {mode.labelHi}
                            </button>
                          );
                        })}
                      </div>

                      {chartSubMode === 'main' && (
                        <KundaliAnalysisSection
                          onOpenRemediesDashboard={() =>
                            handleNavigateWorkspace(
                              'kundali',
                              'remedies-dashboard'
                            )
                          }
                        />
                      )}
                      {chartSubMode === 'varga-chalit' && (
                        <VargaAndChalitSection />
                      )}
                      {chartSubMode === 'south' && (
                        <RashiChakraSection kundali={kundali} />
                      )}
                      {chartSubMode === 'sky' && (
                        <GrahaSthitiMapSection
                          kundali={kundali}
                          selectedDate={selectedDate}
                        />
                      )}
                      {chartSubMode === 'ashtakavarga' && (
                        <AshtakavargaChartSection />
                      )}
                    </div>
                  )}

                  {kundaliSubView === 'varshaphal-prashna' && (
                    <VarshaphalPrashnaSection
                      activeCity={selectedCity}
                      todayDate={todayDate}
                    />
                  )}

                  {kundaliSubView === 'yogas-doshas' && (
                    <YogasDoshasHub
                      kundali={kundali}
                      panchang={panchang}
                      onOpenDashaSection={() =>
                        handleNavigateWorkspace(
                          'kundali',
                          'dasha-bhukti-behaviour-lifestyle'
                        )
                      }
                    />
                  )}

                  {kundaliSubView === 'gochar-dasha' && (
                    <div className="space-y-8">
                      <GocharTransitTimelineSection
                        onOpenAstroAlerts={() =>
                          handleNavigateWorkspace(
                            'settings',
                            'gochar-dasha-alerts'
                          )
                        }
                      />
                      <VimshottariDashaSection
                        onOpenAstroAlerts={() =>
                          handleNavigateWorkspace(
                            'settings',
                            'gochar-dasha-alerts'
                          )
                        }
                        onOpenRemediesDashboard={() =>
                          handleNavigateWorkspace(
                            'kundali',
                            'remedies-dashboard'
                          )
                        }
                      />
                    </div>
                  )}

                  {kundaliSubView === 'life-events' && (
                    <div className="space-y-8">
                      <LifeEventsPredictionSection />
                    </div>
                  )}

                  {kundaliSubView === 'compatibility' && (
                    <div className="space-y-8">
                      <KundaliCompatibilitySection
                        onOpenMilanShareCard={openMilanShareModal}
                      />
                      <PanchangCompatibilitySection
                        panchang={panchang}
                        onInspectOnDial={handleInspectOnDial}
                      />
                    </div>
                  )}

                  {kundaliSubView === 'baby-names' && <BabyNameFinderSection />}

                  {kundaliSubView === 'acharya-qa' && (
                    <JyotishAcharyaQASection
                      panchang={panchang}
                      onOpenKundaliProfile={handleOpenKundaliProfile}
                    />
                  )}
                </div>
              </Suspense>
            )}

            {/* TAB 4: पूजा-पाठ — URL DEEP-LINKED BHAKTI LIBRARY */}
            {activeTab === 'pooja' && (
              <Suspense
                fallback={
                  <WorkspaceSuspenseFallback labelHi="पूजा-पाठ एवं आरती संग्रह लोड हो रहा है…" />
                }
              >
                <div className="space-y-6">
                  <BhaktiPoojaSection
                    panchang={panchang}
                    activeCategory={bhaktiCategory}
                    onChangeCategory={(cat) => {
                      setBhaktiCategory(cat);
                      setBhaktiEntryId(null);
                    }}
                    activeEntryId={bhaktiEntryId}
                    onChangeEntryId={setBhaktiEntryId}
                    sankalpTrigger={sankalpTrigger}
                  />
                </div>
              </Suspense>
            )}

            {/* TAB 5: ज्योतिष ज्ञान */}
            {activeTab === 'jyotish' && (
              <div className="space-y-6">
                <div
                  role="tablist"
                  aria-label="ज्योतिष ज्ञान विभाग"
                  className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg"
                >
                  {JYOTISH_SUB_TABS.map((sub) => {
                    const active = jyotishSubView === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setJyotishSubView(sub.id)}
                        className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#B83B1D] text-[#FAF8F4]'
                            : 'bg-[#FAF8F4] text-[#645B50] hover:text-[#1C1814] border border-[#E4DDD1]'
                        }`}
                      >
                        {sub.labelHi}
                      </button>
                    );
                  })}
                </div>

                <Suspense
                  fallback={
                    <WorkspaceSuspenseFallback labelHi="ज्योतिष ज्ञान विभाग लोड हो रहा है…" />
                  }
                >
                  {jyotishSubView === 'chandra-science' && (
                    <div className="space-y-8">
                      <MoonIlluminationGaugeCard panchang={panchang} />
                      <LunarImpactCard panchang={panchang} />
                      <ChandraGocharSection
                        panchang={panchang}
                        isToday={isToday}
                        liveMinute={effectiveLiveMinute}
                        onInspectOnDial={handleInspectOnDial}
                      />
                      <LunarPhaseVisualizerSection panchang={panchang} />
                    </div>
                  )}

                  {jyotishSubView === 'vedic-wisdom' && (
                    <div className="space-y-8">
                      <PanchangWisdomCard panchang={panchang} />
                      <VedicInsightsCard panchang={panchang} />
                      <AstronomyFactCard panchang={panchang} />
                    </div>
                  )}

                  {jyotishSubView === 'glossary' && (
                    <section
                      id="jyotish-glossary"
                      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
                        <div>
                          <p className="text-xs text-[#645B50]">
                            ज्योतिष ज्ञान · सरल वैदिक संदर्भ
                          </p>
                          <h2 className="font-display text-2xl text-[#1C1814] mt-0.5">
                            वैदिक पंचांग एवं ज्योतिष शब्दकोश
                          </h2>
                          <p className="mt-1 text-sm text-[#645B50] max-w-2xl leading-relaxed">
                            तिथि, नक्षत्र, योग, करण, अभिजित मुहूर्त, राहुकाल, चौघड़िया, होरा, लग्न,
                            नवांश, विंशोत्तरी दशा और ताराबल की सरल हिंदी परिभाषा व व्यावहारिक उपयोग।
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsGlossaryOpen(true)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <BookOpen
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>संपूर्ण शब्दकोश खोजें</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        {[
                          {
                            title: 'पंचांग के पाँच अंग',
                            body: 'तिथि, वार, नक्षत्र, योग और करण — इन पाँच खगोलीय अंगों से प्रत्येक दिन की शुभता निर्धारित होती है।',
                            tab: 'panchang' as WorkspaceTabId,
                            sec: 'panchang-talika',
                          },
                          {
                            title: 'चन्द्र गोचर व कला चक्र',
                            body: 'शुक्ल व कृष्ण पक्ष में चन्द्रमा की ३० कलाएँ और २७ नक्षत्रों में गति मन व अनुष्ठानों का आधार है।',
                            tab: 'jyotish' as WorkspaceTabId,
                            sec: 'chandra-gochar',
                          },
                          {
                            title: 'लग्न, नवांश व दशा प्रणाली',
                            body: 'जन्म समय के पूर्वी क्षितिज से लग्न और चन्द्र नक्षत्र से १२०-वर्षीय विंशोत्तरी दशा की गणना होती है।',
                            tab: 'kundali' as WorkspaceTabId,
                            sec: 'janam-kundali',
                          },
                        ].map((card) => (
                          <div
                            key={card.title}
                            className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-3"
                          >
                            <div>
                              <h3 className="font-display text-lg text-[#1C1814]">
                                {card.title}
                              </h3>
                              <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                                {card.body}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleNavigateWorkspace(card.tab, card.sec)
                              }
                              className="self-start text-xs font-medium text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer"
                            >
                              संबंधित विभाग खोलें →
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {jyotishSubView === 'mantra-rituals' && (
                    <div className="space-y-8">
                      <DailyVedicMantraCard panchang={panchang} />
                      <DailyRitualsSection
                        panchang={panchang}
                        isToday={isToday}
                        liveMinute={effectiveLiveMinute}
                        onInspectOnDial={handleInspectOnDial}
                      />
                    </div>
                  )}

                  {jyotishSubView === 'tracker' && (
                    <div className="space-y-8">
                      <SadhanaProgressTrackerSection
                        panchang={panchang}
                        todayDate={todayDate}
                      />
                      <PersonalVedicJournalSection
                        panchang={panchang}
                        onSelectDate={handleSelectDate}
                      />
                    </div>
                  )}
                </Suspense>
              </div>
            )}

            {/* DEDICATED SETTINGS VIEW */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-[#FAF8F4] border border-[#E4DDD1] flex items-center justify-center text-[#B83B1D] shrink-0">
                      <Settings className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h1 className="font-display text-xl sm:text-2xl text-[#1C1814] leading-tight">
                        ऐप सेटिंग्स
                      </h1>
                      <p className="text-xs text-[#645B50] mt-0.5">
                        तिथि-समय-स्थान, जन्म कुंडली प्रोफ़ाइल, लाल किताब व प्राच्य ज्योतिष, होमपेज, ऑफ़लाइन/PWA और सूचनाएँ नियंत्रित करें
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNavigateWorkspace('home')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                      aria-hidden="true"
                    />
                    <span>होमपेज पर लौटें</span>
                  </button>
                </div>

                <div
                  role="tablist"
                  aria-label="सेटिंग्स श्रेणी"
                  className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg"
                >
                  {SETTINGS_SUB_TABS.map((sub) => {
                    const active = settingsSubView === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSettingsSubView(sub.id)}
                        className={`px-4 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#1C1814] text-[#FAF8F4]'
                            : 'bg-[#FAF8F4] text-[#645B50] hover:text-[#1C1814] border border-[#E4DDD1]'
                        }`}
                      >
                        {sub.labelHi}
                      </button>
                    );
                  })}
                </div>

                <Suspense
                  fallback={
                    <WorkspaceSuspenseFallback labelHi="सेटिंग्स लोड हो रही हैं…" />
                  }
                >
                  {settingsSubView === 'homepage' && (
                    <HomepageConfigSection
                      onOpenHomepage={() => {
                        setActiveTab('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  )}

                  {settingsSubView === 'datetime-place' && (
                    <DateTimePlaceSettingsSection
                      panchang={panchang}
                      selectedDate={selectedDate}
                      selectedCity={selectedCity}
                      liveMinute={liveMinute}
                      customTimeMinute={customTimeMinute}
                      onSelectDate={handleSelectDate}
                      onSelectCity={setSelectedCity}
                      onChangeCustomTimeMinute={handleChangeCustomTimeMinute}
                    />
                  )}

                  {settingsSubView === 'kundali-astro' && (
                    <KundaliAndAstrologySettingsSection
                      onOpenKundali={(secId) =>
                        handleNavigateWorkspace(
                          'kundali',
                          secId ?? 'kundali-dashboard-hub'
                        )
                      }
                    />
                  )}

                  {settingsSubView === 'offline' && <OfflineSettingsSection />}

                  {settingsSubView === 'notifications' && (
                    <NotificationSection
                      panchang={panchang}
                      prefs={notifPrefs}
                      permissionState={permissionState}
                      swReady={swReady}
                      lastFeedbackHi={lastFeedbackHi}
                      recentLogs={recentNotifLogs}
                      astroAlerts={astroAlerts}
                      onToggleEnable={handleToggleNotifications}
                      onUpdatePrefs={handleUpdateNotifPrefs}
                      onSendTestMorning={handleSendTestMorning}
                      onSendTestAbhijit={handleSendTestAbhijit}
                      onSendTestGochar={handleSendTestGochar}
                      onSendTestDasha={handleSendTestDasha}
                      onOpenKundaliProfile={handleOpenKundaliProfile}
                      onOpenGocharDashaView={(sectionId) =>
                        handleNavigateWorkspace('kundali', sectionId)
                      }
                    />
                  )}
                </Suspense>
              </div>
            )}
          </div>
        </main>

        {/* Compact Editorial Footer */}
        <footer className="border-t border-[#E4DDD1] bg-[#F3EFE7]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#645B50]">
            <div>
              <p className="font-display text-base text-[#1C1814]">
                सूर्य पंचांग
              </p>
              <p className="mt-0.5">
                लाहिड़ी चित्रपक्ष अयनांश पर आधारित वैदिक पंचांग, जन्म कुंडली एवं पूजा-पाठ दर्शिका।
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNavigateWorkspace('home')}
                className="hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                होम
              </button>
              <button
                type="button"
                onClick={() =>
                  handleNavigateWorkspace('panchang', 'shubh-muhurat')
                }
                className="hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                पंचांग
              </button>
              <button
                type="button"
                onClick={() =>
                  handleNavigateWorkspace('kundali', 'kundali-dashboard-hub')
                }
                className="hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                कुंडली
              </button>
              <button
                type="button"
                onClick={() =>
                  handleNavigateWorkspace('pooja', 'bhakti-sangrah')
                }
                className="hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                पूजा-पाठ
              </button>
              <button
                type="button"
                onClick={() =>
                  handleNavigateWorkspace('jyotish', 'chandra-gochar')
                }
                className="hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                ज्योतिष ज्ञान
              </button>
              <button
                type="button"
                onClick={() =>
                  handleNavigateWorkspace('settings', 'homepage-configuration')
                }
                className="inline-flex items-center gap-1 hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                <Settings className="w-3 h-3" aria-hidden="true" />
                <span>सेटिंग्स</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleNavigateWorkspace('settings', 'dainik-suchna')
                }
                className="inline-flex items-center gap-1 hover:text-[#1C1814] transition-colors cursor-pointer"
              >
                <Bell className="w-3 h-3" aria-hidden="true" />
                <span>सूचनाएँ</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDateCityOpen(true)}
                className="inline-flex items-center gap-1 text-[#B83B1D] hover:text-[#932D15] font-medium cursor-pointer"
              >
                <CalendarDays className="w-3 h-3" aria-hidden="true" />
                <span>तिथि व स्थान</span>
              </button>
            </div>
          </div>
        </footer>

        {/* Lazy-loaded Interactive Modals (only downloaded when opened) */}
        <Suspense fallback={null}>
          {isDateCityOpen && (
            <DateCityModal
              isOpen={isDateCityOpen}
              onClose={() => setIsDateCityOpen(false)}
              selectedDate={selectedDate}
              selectedCity={selectedCity}
              onSelectDate={handleSelectDate}
              onSelectCity={setSelectedCity}
            />
          )}

          {shareModalState.open && (
            <VisualShareCardModal
              isOpen={shareModalState.open}
              initialMode={shareModalState.mode}
              initialFestival={shareModalState.festival ?? null}
              initialGunaMilanReport={shareModalState.gunaMilanReport ?? null}
              panchang={panchang}
              plainTextSummary={plainTextPanchangSummary}
              onClose={() =>
                setShareModalState((prev) => ({ ...prev, open: false }))
              }
            />
          )}

          {isGlossaryOpen && (
            <VedicGlossaryModal
              isOpen={isGlossaryOpen}
              onClose={() => setIsGlossaryOpen(false)}
              onJumpToSection={handleNavigateWorkspace}
            />
          )}

          {isQuickJumpOpen && (
            <QuickJumpModal
              isOpen={isQuickJumpOpen}
              onClose={() => setIsQuickJumpOpen(false)}
              onJump={handleNavigateWorkspace}
            />
          )}
        </Suspense>

        {/* Sticky Mobile Bottom Navigation Bar */}
        <MobileBottomNav
          activeTab={activeTab}
          onNavigate={handleNavigateWorkspace}
          onOpenQuickJump={() => setIsQuickJumpOpen(true)}
        />

        {/* Non-Intrusive Offline Connectivity Indicator */}
        <OfflineConnectivityBanner />

        {/* In-App Notification Toast Banner */}
        <InAppNotificationBanner
          notification={activeToast?.payload ?? null}
          deliveryNoteHi={activeToast?.noteHi ?? null}
          onDismiss={() => setActiveToast(null)}
          onNavigate={handleNavigateWorkspace}
        />
      </div>
    </AppSettingsProvider>
  );
};

export default function App() {
  const [todayDate, setTodayDate] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = parseDateParam(params.get('date'));
    if (fromUrl) return fromUrl;
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });
  const [selectedCity, setSelectedCity] = useState<CityLocation>(() =>
    loadSavedCity()
  );
  const [liveMinute, setLiveMinute] = useState<number>(() =>
    getCurrentLocalMinutes()
  );
  const [inspectedMinute, setInspectedMinute] = useState<number>(() =>
    getCurrentLocalMinutes()
  );

  // Keep live time updated every 30 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      setLiveMinute(mins);
      setTodayDate((prev) => {
        const curDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        );
        return isSameCalendarDate(prev, curDay) ? prev : curDay;
      });
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist selected city
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CITY_KEY, JSON.stringify(selectedCity));
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedCity]);

  const handleSelectDate = useCallback(
    (nextDate: Date) => {
      const cleanDate = new Date(
        nextDate.getFullYear(),
        nextDate.getMonth(),
        nextDate.getDate()
      );
      setSelectedDate(cleanDate);
      if (isSameCalendarDate(cleanDate, todayDate)) {
        setInspectedMinute(getCurrentLocalMinutes());
      } else {
        const nextCalc = calculateVedicPanchang(cleanDate, selectedCity);
        setInspectedMinute(nextCalc.solarNoonMinutes);
      }
    },
    [selectedCity, todayDate]
  );

  const handleStepDay = useCallback(
    (delta: number) => {
      const next = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + delta
      );
      handleSelectDate(next);
    },
    [selectedDate, handleSelectDate]
  );

  return (
    <UserProfileProvider
      selectedDate={selectedDate}
      fallbackCity={selectedCity}
    >
      <SuryaPanchangWorkspace
        todayDate={todayDate}
        selectedDate={selectedDate}
        selectedCity={selectedCity}
        onSelectDate={handleSelectDate}
        onStepDay={handleStepDay}
        onSelectCity={setSelectedCity}
        liveMinute={liveMinute}
        inspectedMinute={inspectedMinute}
        onChangeInspectedMinute={setInspectedMinute}
      />
    </UserProfileProvider>
  );
}
