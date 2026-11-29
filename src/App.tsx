import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Settings,
  Share2,
} from 'lucide-react';
import { CityLocation, DEFAULT_CITY, INDIAN_CITIES } from './data/indianCities';
import {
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
import { TopBar } from './components/TopBar';
import { DailyQuickGuide } from './components/DailyQuickGuide';
import { SolarMuhuratDial } from './components/SolarMuhuratDial';
import { GrahaHoraSection } from './components/GrahaHoraSection';
import { MuhuratExplorer } from './components/MuhuratExplorer';
import { MonthlyMuhuratSearchBar } from './components/MonthlyMuhuratSearchBar';
import { PanchangGrid } from './components/PanchangGrid';
import { PanchangWisdomCard } from './components/PanchangWisdomCard';
import { HindiCalendarSection } from './components/HindiCalendarSection';
import { NotificationSection } from './components/NotificationSection';
import { InAppNotificationBanner } from './components/InAppNotificationBanner';
import { VedicInsightsCard } from './components/VedicInsightsCard';
import { DailyVedicMantraCard } from './components/DailyVedicMantraCard';
import { ChandraGocharSection } from './components/ChandraGocharSection';
import { LunarPhaseVisualizerSection } from './components/LunarPhaseVisualizerSection';
import { MoonIlluminationGaugeCard } from './components/MoonIlluminationGaugeCard';
import { LunarImpactCard } from './components/LunarImpactCard';
import { GocharRashiImpactCard } from './components/GocharRashiImpactCard';
import { MonthlyLunarPhaseCalendar } from './components/MonthlyLunarPhaseCalendar';
import { DailyRitualsSection } from './components/DailyRitualsSection';
import { SadhanaProgressTrackerSection } from './components/SadhanaProgressTrackerSection';
import { PersonalVedicJournalSection } from './components/PersonalVedicJournalSection';
import { VedicFestivalsSection } from './components/VedicFestivalsSection';
import { VimshottariDashaSection } from './components/VimshottariDashaSection';
import { PanchangCompatibilitySection } from './components/PanchangCompatibilitySection';
import { KundaliAnalysisSection } from './components/KundaliAnalysisSection';
import { KundaliDoshAnalysisSection } from './components/KundaliDoshAnalysisSection';
import { DoshRemediesSection } from './components/DoshRemediesSection';
import { GrahaNakshatraRemediesSection } from './components/GrahaNakshatraRemediesSection';
import { RemediesDashboard } from './components/RemediesDashboard';
import { RashiChakraSection } from './components/RashiChakraSection';
import { GrahaSthitiMapSection } from './components/GrahaSthitiMapSection';
import { AshtakavargaChartSection } from './components/AshtakavargaChartSection';
import { KundaliYogasSection } from './components/KundaliYogasSection';
import { KundaliCompatibilitySection } from './components/KundaliCompatibilitySection';
import { DailyRashifalSection } from './components/DailyRashifalSection';
import { GocharTransitTimelineSection } from './components/GocharTransitTimelineSection';
import {
  ChartSubModeId,
  KundaliSubViewId,
  PersonalKundaliDashboard,
} from './components/PersonalKundaliDashboard';
import { UserProfileProvider, useUserProfile } from './context/UserProfileContext';
import { AppSettingsProvider } from './context/AppSettingsContext';
import { OfflineSettingsSection } from './components/OfflineSettingsSection';
import { AstronomyFactCard } from './components/AstronomyFactCard';
import { VedicGlossaryModal, WorkspaceTabId } from './components/VedicGlossaryModal';
import { MobileBottomNav, QuickJumpModal } from './components/QuickJumpAndMobileNav';
import { BhaktiPoojaSection } from './components/BhaktiPoojaSection';
import { BhaktiCategoryId } from './data/bhaktiLibrary';
import { VedicMuhuratCalendar } from './components/VedicMuhuratCalendar';
import { CustomHomepageView } from './components/CustomHomepageView';
import { HomepageConfigSection } from './components/HomepageConfigSection';
import { DateTimePlaceSettingsSection } from './components/DateTimePlaceSettingsSection';
import { KundaliAndAstrologySettingsSection } from './components/KundaliAndAstrologySettingsSection';

const STORAGE_CITY_KEY = 'surya_panchang_city_v1';

const CHART_SUB_MODES: { id: ChartSubModeId; labelHi: string }[] = [
  { id: 'main', labelHi: 'लग्न-नवांश व दृष्टि' },
  { id: 'south', labelHi: 'दक्षिण भारतीय राशि चक्र' },
  { id: 'sky', labelHi: '३६०° आकाश मानचित्र' },
  { id: 'ashtakavarga', labelHi: 'अष्टकवर्ग (३३७ बिंदु)' },
];

type PanchangSubViewId = 'summary' | 'muhurat' | 'table' | 'calendar' | 'muhurat-calendar';
type JyotishSubViewId =
  | 'chandra-science'
  | 'vedic-wisdom'
  | 'glossary'
  | 'mantra-rituals'
  | 'tracker';
type SettingsSubViewId =
  | 'homepage'
  | 'datetime-place'
  | 'kundali-astro'
  | 'offline'
  | 'notifications';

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
  { id: 'offline', labelHi: 'ऑफ़लाइन व कैश' },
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
    lines.push(`• ब्रह्म मुहूर्त: ${formatTimeShortHi(brahma.startMinutes)} — ${formatTimeShortHi(brahma.endMinutes)}`);
  }
  if (abhijit) {
    lines.push(`• अभिजित मुहूर्त: ${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`);
  }
  if (amrit) {
    lines.push(`• अमृत काल: ${formatTimeShortHi(amrit.startMinutes)} — ${formatTimeShortHi(amrit.endMinutes)}`);
  }
  if (vijaya) {
    lines.push(`• विजय मुहूर्त: ${formatTimeShortHi(vijaya.startMinutes)} — ${formatTimeShortHi(vijaya.endMinutes)}`);
  }
  if (godhuli) {
    lines.push(`• गोधूलि मुहूर्त: ${formatTimeShortHi(godhuli.startMinutes)} — ${formatTimeShortHi(godhuli.endMinutes)}`);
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
  const { profile, birthCity, kundali, dasha, setIsProfileEditorOpen } = useUserProfile();

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('home');
  const [panchangSubView, setPanchangSubView] = useState<PanchangSubViewId>('summary');
  const [bhaktiCategory, setBhaktiCategory] = useState<BhaktiCategoryId>('aarti');
  const [jyotishSubView, setJyotishSubView] = useState<JyotishSubViewId>('chandra-science');
  const [settingsSubView, setSettingsSubView] = useState<SettingsSubViewId>('homepage');
  const [kundaliSubView, setKundaliSubView] = useState<KundaliSubViewId>('overview');
  const [chartSubMode, setChartSubMode] = useState<ChartSubModeId>('main');
  const [customTimeMinute, setCustomTimeMinute] = useState<number | null>(null);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isQuickJumpOpen, setIsQuickJumpOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const shareTimerRef = useRef<number | null>(null);

  // Browser Push Notification state
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const [permissionState, setPermissionState] = useState<BrowserPermissionState>(() =>
    getBrowserPermissionState()
  );
  const [swReady, setSwReady] = useState(false);
  const [lastFeedbackHi, setLastFeedbackHi] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<{
    payload: PanchangNotificationPayload;
    noteHi: string;
  } | null>(null);
  const [recentNotifLogs, setRecentNotifLogs] = useState<PanchangNotificationPayload[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  // Register notification service worker on mount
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

  const isToday = isSameCalendarDate(selectedDate, todayDate);

  // Live birth-chart Dasha relative to today (so browsing other Panchang dates doesn't skew live alert scheduling)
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
      }, 40);
    });
  }, [setIsProfileEditorOpen]);

  const handleNavigateWorkspace = useCallback((tab: WorkspaceTabId, sectionId?: string) => {
    setActiveTab(tab);

    if (tab === 'panchang' && sectionId) {
      if (
        sectionId === 'muhurat-month-search' ||
        sectionId === 'surya-chakra' ||
        sectionId === 'shubh-muhurat' ||
        sectionId === 'graha-hora'
      ) {
        setPanchangSubView('muhurat');
      } else if (sectionId === 'panchang-talika' || sectionId === 'vaidik-panchang') {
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
      if (sectionId === 'bhakti-aarti') setBhaktiCategory('aarti');
      else if (sectionId === 'bhakti-stuti') setBhaktiCategory('stuti');
      else if (sectionId === 'bhakti-chalisa') setBhaktiCategory('chalisa');
      else if (sectionId === 'bhakti-mantra') setBhaktiCategory('mantra');
      else if (sectionId === 'bhakti-katha') setBhaktiCategory('katha');
      else if (sectionId === 'bhakti-pooja') setBhaktiCategory('pooja');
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
      } else if (sectionId === 'vaidik-mantra' || sectionId === 'dainik-sadhana') {
        setJyotishSubView('mantra-rituals');
      } else if (sectionId === 'sadhana-progress' || sectionId === 'vaidik-journal') {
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
      } else if (sectionId === 'dainik-suchna' || sectionId === 'gochar-dasha-alerts') {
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
      } else if (sectionId === 'rashi-chakra') {
        setKundaliSubView('charts');
        setChartSubMode('south');
      } else if (sectionId === 'graha-sthiti-map') {
        setKundaliSubView('charts');
        setChartSubMode('sky');
      } else if (sectionId === 'ashtakavarga-chakra') {
        setKundaliSubView('charts');
        setChartSubMode('ashtakavarga');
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
      } else if (
        sectionId === 'kundali-milan' ||
        sectionId === 'milan-report-summary' ||
        sectionId === 'partner-power-dominance' ||
        sectionId === 'panchang-anukulta'
      ) {
        setKundaliSubView('compatibility');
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
        }, 50);
      });
    }
  }, []);

  const handleInspectOnDial = useCallback((min: number) => {
    setInspectedMinute(min);
    setActiveTab('panchang');
    setPanchangSubView('muhurat');
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const dial = document.getElementById('surya-chakra');
        dial?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    });
  }, []);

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
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  // Real-time daily scheduler for Morning Summary, Abhijit Alert (-10 min), & Rahu Kaal Alert (-10 min)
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

      const abhijitSlot = todayPanchang.shubhMuhurats.find((w) => w.id === 'abhijit');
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
          void dispatchAndRecordNotification(buildAbhijitAlertPayload(todayPanchang));
          return;
        }
      }

      const rahuSlot = todayPanchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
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
          void dispatchAndRecordNotification(buildRahuKaalAlertPayload(todayPanchang));
          return;
        }
      }

      // Birth-chart Gochar & Dasha transition alerts within configured lead window
      for (const astroAlert of astroAlerts.imminentAlerts) {
        const phaseKey =
          astroAlert.daysUntil === 0
            ? `day:${astroAlert.id}`
            : `lead:${notifPrefs.astroLeadDays}:${astroAlert.id}`;

        if (!notifPrefs.sentAstroEventKeys.includes(phaseKey)) {
          setNotifPrefs((prev) => ({
            ...prev,
            sentAstroEventKeys: [...prev.sentAstroEventKeys.slice(-39), phaseKey],
          }));
          const payload =
            astroAlert.kind === 'gochar'
              ? buildGocharTransitionAlertPayload(astroAlert, astroProfileLabelHi)
              : buildDashaTransitionAlertPayload(astroAlert, astroProfileLabelHi);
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

  const handleSharePanchang = async () => {
    const summaryText = buildPanchangShareText(panchang);
    let copiedOk = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(summaryText);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = summaryText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.select();
        copiedOk = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copiedOk = false;
      }
    }

    setShareStatus(copiedOk ? 'copied' : 'error');
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = window.setTimeout(() => {
      setShareStatus('idle');
    }, 3000);
  };

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const activeHoraState = useMemo(
    () => resolveActiveHora(panchang, effectiveLiveMinute),
    [panchang, effectiveLiveMinute]
  );
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];

  const handleOpenSettings = useCallback(() => {
    setActiveTab('settings');
    setSettingsSubView('homepage');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <AppSettingsProvider onOpenSettings={handleOpenSettings}>
    <div id="top" className="min-h-screen bg-[#FAF8F4] text-[#1C1814] flex flex-col pb-16 md:pb-0">
      <TopBar
        activeTab={activeTab}
        onNavigate={handleNavigateWorkspace}
        onOpenQuickJump={() => setIsQuickJumpOpen(true)}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-16">
        {/* ACTIVE WORKSPACE CONTENT */}
        <div className="space-y-6">
          {/* TAB 1: CUSTOMIZABLE HOMEPAGE (EMPTY BY DEFAULT UNTIL CONFIGURED IN SETTINGS) */}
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
            />
          )}

          {/* TAB 2: पंचांग — COMPACT DATE BAR + DAILY SUMMARY, MUHURAT/HORA, TABLE, CALENDARS */}
          {activeTab === 'panchang' && (
            <div className="space-y-6">
              {/* Compact Panchang Date, City & Highlights Header */}
              <section
                aria-label="आज का पंचांग सारांश"
                className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
                      <span>विक्रम संवत् {panchang.vikramSamvat}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">शक {panchang.shakaSamvat}</span>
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
                      <strong className="text-[#1C1814] font-medium">{tithiLimb.nameHi}</strong>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{nakshatraLimb.nameHi} नक्षत्र</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{yogaLimb.nameHi} योग</span>
                      {panchang.specialNoteHi && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#B83B1D] font-semibold">
                            {panchang.specialNoteHi}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Compact Date Stepper, City & Share Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center border border-[#E4DDD1] rounded-md bg-[#FAF8F4] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleStepDay(-1)}
                        aria-label="पिछला दिन"
                        className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[36px] text-xs font-medium text-[#1C1814] hover:bg-[#F3EFE7] border-r border-[#E4DDD1] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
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
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleNavigateWorkspace('settings', 'datetime-place-settings')
                      }
                      title="सेटिंग्स में तिथि, समय और स्थान बदलें"
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                      <span>{selectedCity.nameHi}</span>
                      <span className="text-[#645B50] font-mono hidden xl:inline">
                        ({formatCoordsHi(selectedCity.lat, selectedCity.lon)})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSharePanchang()}
                      aria-live="polite"
                      title="आज के पंचांग व शुभ मुहूर्त का सारांश कॉपी करें"
                      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        shareStatus === 'copied'
                          ? 'bg-[#F3EFE7] border-[#1B6B46] text-[#1B6B46]'
                          : shareStatus === 'error'
                          ? 'bg-[#FFFFFF] border-[#9F2B2B] text-[#9F2B2B]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
                      }`}
                    >
                      {shareStatus === 'copied' ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>कॉपी हुआ</span>
                        </>
                      ) : shareStatus === 'error' ? (
                        <>
                          <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>त्रुटि</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                          <span>साझा करें</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Compact 4-Column Live Strip */}
                <div className="pt-3.5 border-t border-[#E4DDD1] grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-[#645B50]">
                      वर्तमान होरा ·{' '}
                      <button
                        type="button"
                        onClick={() => handleNavigateWorkspace('panchang', 'graha-hora')}
                        className="text-[#B83B1D] font-medium hover:underline underline-offset-4 cursor-pointer"
                      >
                        {activeHoraState.activeHora.nameHi}
                      </button>
                    </p>
                    <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                      {formatTimeShortHi(activeHoraState.activeHora.startMinutes)} —{' '}
                      {formatTimeShortHi(activeHoraState.activeHora.endMinutes)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#645B50]">
                      शुभ · <span className="text-[#1B6B46] font-medium">अभिजित मुहूर्त</span>
                    </p>
                    <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
                      {abhijit
                        ? `${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#645B50]">
                      वर्ज्य · <span className="text-[#9F2B2B] font-medium">राहुकाल</span>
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
                      सूर्य {panchang.suryaRashiHi} · चन्द्र {panchang.chandraRashiHi}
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
                    onResetToNow={() => setInspectedMinute(getCurrentLocalMinutes())}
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
            </div>
          )}

          {/* TAB 3: जन्म कुंडली — PERSONAL KUNDALI DASHBOARD & FULL ASTROLOGY SUITE */}
          {activeTab === 'kundali' && (
            <div className="space-y-6">
              <PersonalKundaliDashboard
                activeSubView={kundaliSubView}
                onChangeSubView={handleChangeKundaliSubView}
                onOpenAstrologySettings={() =>
                  handleNavigateWorkspace('settings', 'kundali-astrology-settings')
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
                        handleNavigateWorkspace('kundali', 'remedies-dashboard')
                      }
                    />
                  )}
                  {chartSubMode === 'south' && <RashiChakraSection kundali={kundali} />}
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

              {kundaliSubView === 'yogas-doshas' && (
                <div className="space-y-8">
                  <RemediesDashboard
                    panchang={panchang}
                    onOpenDashaSection={() =>
                      handleNavigateWorkspace('kundali', 'dasha-bhukti-behaviour-lifestyle')
                    }
                  />
                  <KundaliYogasSection kundali={kundali} />
                  <KundaliDoshAnalysisSection kundali={kundali} />
                  <GrahaNakshatraRemediesSection />
                  <DoshRemediesSection kundali={kundali} />
                </div>
              )}

              {kundaliSubView === 'gochar-dasha' && (
                <div className="space-y-8">
                  <GocharTransitTimelineSection
                    onOpenAstroAlerts={() =>
                      handleNavigateWorkspace('settings', 'gochar-dasha-alerts')
                    }
                  />
                  <VimshottariDashaSection
                    onOpenAstroAlerts={() =>
                      handleNavigateWorkspace('settings', 'gochar-dasha-alerts')
                    }
                    onOpenRemediesDashboard={() =>
                      handleNavigateWorkspace('kundali', 'remedies-dashboard')
                    }
                  />
                </div>
              )}

              {kundaliSubView === 'compatibility' && (
                <div className="space-y-8">
                  <KundaliCompatibilitySection />
                  <PanchangCompatibilitySection
                    panchang={panchang}
                    onInspectOnDial={handleInspectOnDial}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 4: पूजा-पाठ — AARTI, STUTI, STOTRAM, CHALISA, MANTRA, KATHA & POOJA VIDHI */}
          {activeTab === 'pooja' && (
            <div className="space-y-6">
              <BhaktiPoojaSection
                panchang={panchang}
                activeCategory={bhaktiCategory}
                onChangeCategory={setBhaktiCategory}
              />
            </div>
          )}

          {/* TAB 5: JYOTISH GYAN — CHANDRA GOCHAR, WISDOM, GLOSSARY, DAILY MANTRA/RITUALS & TRACKER */}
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
                      <p className="text-xs text-[#645B50]">Jyotish Gyan · सरल वैदिक संदर्भ</p>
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
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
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
                          <h3 className="font-display text-lg text-[#1C1814]">{card.title}</h3>
                          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                            {card.body}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleNavigateWorkspace(card.tab, card.sec)}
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
            </div>
          )}

          {/* DEDICATED SETTINGS VIEW (OPENED VIA SETTINGS ICON RIGHT OF OFFLINE BUTTON) */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              {/* Settings View Header */}
              <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-md bg-[#FAF8F4] border border-[#E4DDD1] flex items-center justify-center text-[#B83B1D] shrink-0">
                    <Settings className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h1 className="font-display text-xl sm:text-2xl text-[#1C1814] leading-tight">
                      ऐप सेटिंग्स (App Settings)
                    </h1>
                    <p className="text-xs text-[#645B50] mt-0.5">
                      तिथि-समय-स्थान, जन्म कुंडली प्रोफ़ाइल, लाल किताब व प्राच्य ज्योतिष, डैशबोर्ड विजेट, होमपेज, ऑफ़लाइन मोड और सूचनाएँ नियंत्रित करें
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleNavigateWorkspace('home')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>होमपेज पर लौटें</span>
                </button>
              </div>

              {/* Settings Sub-Tabs */}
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
                    handleNavigateWorkspace('kundali', secId ?? 'kundali-dashboard-hub')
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
            </div>
          )}
        </div>
      </main>

      {/* Compact Editorial Footer */}
      <footer className="border-t border-[#E4DDD1] bg-[#F3EFE7]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#645B50]">
          <div>
            <p className="font-display text-base text-[#1C1814]">सूर्य पंचांग</p>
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
              Homepage
            </button>
            <button
              type="button"
              onClick={() => handleNavigateWorkspace('panchang', 'shubh-muhurat')}
              className="hover:text-[#1C1814] transition-colors cursor-pointer"
            >
              पंचांग
            </button>
            <button
              type="button"
              onClick={() => handleNavigateWorkspace('kundali', 'kundali-dashboard-hub')}
              className="hover:text-[#1C1814] transition-colors cursor-pointer"
            >
              जन्म कुंडली
            </button>
            <button
              type="button"
              onClick={() => handleNavigateWorkspace('pooja', 'bhakti-sangrah')}
              className="hover:text-[#1C1814] transition-colors cursor-pointer"
            >
              पूजा-पाठ
            </button>
            <button
              type="button"
              onClick={() => handleNavigateWorkspace('jyotish', 'chandra-gochar')}
              className="hover:text-[#1C1814] transition-colors cursor-pointer"
            >
              Jyotish Gyan
            </button>
            <button
              type="button"
              onClick={() => handleNavigateWorkspace('settings', 'homepage-configuration')}
              className="inline-flex items-center gap-1 hover:text-[#1C1814] transition-colors cursor-pointer"
            >
              <Settings className="w-3 h-3" aria-hidden="true" />
              <span>सेटिंग्स</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigateWorkspace('settings', 'dainik-suchna')}
              className="inline-flex items-center gap-1 hover:text-[#1C1814] transition-colors cursor-pointer"
            >
              <Bell className="w-3 h-3" aria-hidden="true" />
              <span>सूचनाएँ</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleNavigateWorkspace('settings', 'datetime-place-settings')
              }
              className="inline-flex items-center gap-1 text-[#B83B1D] hover:text-[#932D15] font-medium cursor-pointer"
            >
              <CalendarDays className="w-3 h-3" aria-hidden="true" />
              <span>तिथि, समय व स्थान</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Easy-to-Understand Vedic Glossary Modal */}
      <VedicGlossaryModal
        isOpen={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
        onJumpToSection={handleNavigateWorkspace}
      />

      {/* Quick Hindi Jump / Search Modal */}
      <QuickJumpModal
        isOpen={isQuickJumpOpen}
        onClose={() => setIsQuickJumpOpen(false)}
        onJump={handleNavigateWorkspace}
      />

      {/* Sticky Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onNavigate={handleNavigateWorkspace}
        onOpenQuickJump={() => setIsQuickJumpOpen(true)}
      />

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
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });
  const [selectedCity, setSelectedCity] = useState<CityLocation>(() => loadSavedCity());
  const [liveMinute, setLiveMinute] = useState<number>(() => getCurrentLocalMinutes());
  const [inspectedMinute, setInspectedMinute] = useState<number>(() => getCurrentLocalMinutes());

  // Keep live time updated every 30 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      setLiveMinute(mins);
      setTodayDate((prev) => {
        const curDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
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
    <UserProfileProvider selectedDate={selectedDate} fallbackCity={selectedCity}>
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
