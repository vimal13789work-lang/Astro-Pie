import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CityLocation, INDIAN_CITIES } from '../data/indianCities';
import {
  KundaliData,
  KundaliDoshReport,
  calculateKundaliDoshas,
  calculateVedicKundali,
} from '../lib/vedicKundali';
import {
  KundaliYogasReport,
  analyzeKundaliYogas,
} from '../lib/kundaliYogas';
import {
  AshtakavargaReport,
  calculateAshtakavarga,
} from '../lib/ashtakavarga';
import {
  DashaPlanetKey,
  VimshottariResult,
  calculateVimshottariDasha,
} from '../lib/vimshottariDasha';
import {
  DashboardWidgetId,
  DashboardWidgetVisibility,
  loadDashboardWidgetVisibility,
  saveDashboardWidgetVisibility,
} from '../components/DashboardSettingsPanel';

export const STORAGE_USER_PROFILE_KEY = 'surya_panchang_kundali_v1';
export const STORAGE_FAMILY_PROFILES_KEY = 'surya_panchang_family_profiles_v1';
export const STORAGE_ACTIVE_FAMILY_ID_KEY = 'surya_panchang_active_family_id_v1';
export const STORAGE_MILAN_COUPLE_KEY = 'surya_panchang_guna_milan_v1';
export const STORAGE_ASTROLOGY_PREFS_KEY = 'surya_panchang_astrology_prefs_v1';
export const STORAGE_PINNED_DASHA_REMEDIES_KEY =
  'surya_panchang_pinned_dasha_remedies_v1';
export const STORAGE_REMEDIES_DONE_KEY =
  'surya_panchang_remedies_dashboard_done_v1';

export type FamilyRelationHi =
  | 'स्वयं'
  | 'जीवनसाथी'
  | 'संतान'
  | 'माता'
  | 'पिता'
  | 'परिवारजन';

export interface SavedFamilyProfile {
  id: string;
  name: string;
  relationHi: FamilyRelationHi;
  birthDateStr: string;
  birthTimeStr: string;
  cityId: string;
  gotra?: string;
  isDefault?: boolean;
}

function loadCompletedRemedyIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_REMEDIES_DONE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export interface PinnedDashaBhuktiPair {
  mahaKey: DashaPlanetKey;
  antarKey: DashaPlanetKey;
}

export type RemediesSourceFilterIntent =
  | 'all'
  | 'graha'
  | 'nakshatra'
  | 'dosh'
  | 'dasha'
  | null;

function loadPinnedDashaPairs(): PinnedDashaBhuktiPair[] {
  try {
    const raw = localStorage.getItem(STORAGE_PINNED_DASHA_REMEDIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is PinnedDashaBhuktiPair =>
        Boolean(
          x &&
            typeof x === 'object' &&
            typeof x.mahaKey === 'string' &&
            typeof x.antarKey === 'string'
        )
    );
  } catch {
    return [];
  }
}

export interface AstrologyPreferences {
  showLalKitabInKundali: boolean;
  showEasternAstrology: boolean;
  showAshtakavargaDetailedReport: boolean;
  showHomeRemediesChecklist: boolean;
  remedyFocusMode: 'weak-first' | 'all';
}

export const DEFAULT_ASTROLOGY_PREFERENCES: AstrologyPreferences = {
  showLalKitabInKundali: true,
  showEasternAstrology: true,
  showAshtakavargaDetailedReport: true,
  showHomeRemediesChecklist: true,
  remedyFocusMode: 'weak-first',
};

function loadInitialAstrologyPrefs(): AstrologyPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_ASTROLOGY_PREFS_KEY);
    if (!raw) return DEFAULT_ASTROLOGY_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AstrologyPreferences>;
    return {
      showLalKitabInKundali:
        typeof parsed.showLalKitabInKundali === 'boolean'
          ? parsed.showLalKitabInKundali
          : DEFAULT_ASTROLOGY_PREFERENCES.showLalKitabInKundali,
      showEasternAstrology:
        typeof parsed.showEasternAstrology === 'boolean'
          ? parsed.showEasternAstrology
          : DEFAULT_ASTROLOGY_PREFERENCES.showEasternAstrology,
      showAshtakavargaDetailedReport:
        typeof parsed.showAshtakavargaDetailedReport === 'boolean'
          ? parsed.showAshtakavargaDetailedReport
          : DEFAULT_ASTROLOGY_PREFERENCES.showAshtakavargaDetailedReport,
      showHomeRemediesChecklist:
        typeof parsed.showHomeRemediesChecklist === 'boolean'
          ? parsed.showHomeRemediesChecklist
          : DEFAULT_ASTROLOGY_PREFERENCES.showHomeRemediesChecklist,
      remedyFocusMode:
        parsed.remedyFocusMode === 'all' || parsed.remedyFocusMode === 'weak-first'
          ? parsed.remedyFocusMode
          : DEFAULT_ASTROLOGY_PREFERENCES.remedyFocusMode,
    };
  } catch {
    return DEFAULT_ASTROLOGY_PREFERENCES;
  }
}

export interface UserBirthProfile {
  name: string;
  birthDateStr: string; // YYYY-MM-DD
  birthTimeStr: string; // HH:MM
  cityId: string;
  gotra?: string;
  isDefault?: boolean;
}

export interface MilanPersonProfile {
  name: string;
  birthDateStr: string; // YYYY-MM-DD
  birthTimeStr: string; // HH:MM
  cityId: string;
}

export interface SharedMilanCoupleState {
  person1: MilanPersonProfile;
  person2: MilanPersonProfile;
  useCustomPerson1: boolean;
}

const DEFAULT_USER_PROFILE: UserBirthProfile = {
  name: '',
  birthDateStr: '1995-08-15',
  birthTimeStr: '07:30',
  cityId: 'delhi',
  gotra: '',
  isDefault: true,
};

const DEFAULT_MILAN_COUPLE: SharedMilanCoupleState = {
  person1: {
    name: 'आरव शर्मा',
    birthDateStr: '1995-08-15',
    birthTimeStr: '07:30',
    cityId: 'delhi',
  },
  person2: {
    name: 'अनन्या वर्मा',
    birthDateStr: '1997-04-22',
    birthTimeStr: '10:15',
    cityId: 'jaipur',
  },
  useCustomPerson1: false,
};

function loadInitialMilanCouple(fallbackCityId: string): SharedMilanCoupleState {
  try {
    const raw = localStorage.getItem(STORAGE_MILAN_COUPLE_KEY);
    if (!raw) {
      return {
        person1: {
          ...DEFAULT_MILAN_COUPLE.person1,
          cityId: fallbackCityId || DEFAULT_MILAN_COUPLE.person1.cityId,
        },
        person2: { ...DEFAULT_MILAN_COUPLE.person2 },
        useCustomPerson1: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SharedMilanCoupleState>;
    const cleanPerson = (
      candidate: Partial<MilanPersonProfile> | undefined,
      fallback: MilanPersonProfile
    ): MilanPersonProfile => ({
      name:
        typeof candidate?.name === 'string' && candidate.name.trim()
          ? candidate.name
          : fallback.name,
      birthDateStr:
        typeof candidate?.birthDateStr === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(candidate.birthDateStr)
          ? candidate.birthDateStr
          : fallback.birthDateStr,
      birthTimeStr:
        typeof candidate?.birthTimeStr === 'string' &&
        /^\d{2}:\d{2}$/.test(candidate.birthTimeStr)
          ? candidate.birthTimeStr
          : fallback.birthTimeStr,
      cityId:
        typeof candidate?.cityId === 'string' &&
        INDIAN_CITIES.some((c) => c.id === candidate.cityId)
          ? candidate.cityId
          : fallback.cityId,
    });
    return {
      person1: cleanPerson(parsed.person1, {
        ...DEFAULT_MILAN_COUPLE.person1,
        cityId: fallbackCityId || DEFAULT_MILAN_COUPLE.person1.cityId,
      }),
      person2: cleanPerson(parsed.person2, DEFAULT_MILAN_COUPLE.person2),
      useCustomPerson1: Boolean(parsed.useCustomPerson1),
    };
  } catch {
    return {
      person1: {
        ...DEFAULT_MILAN_COUPLE.person1,
        cityId: fallbackCityId || DEFAULT_MILAN_COUPLE.person1.cityId,
      },
      person2: { ...DEFAULT_MILAN_COUPLE.person2 },
      useCustomPerson1: false,
    };
  }
}

function loadInitialUserProfile(fallbackCityId: string): UserBirthProfile {
  try {
    const raw = localStorage.getItem(STORAGE_USER_PROFILE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_USER_PROFILE,
        cityId: fallbackCityId || DEFAULT_USER_PROFILE.cityId,
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserBirthProfile>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      birthDateStr:
        typeof parsed.birthDateStr === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.birthDateStr)
          ? parsed.birthDateStr
          : DEFAULT_USER_PROFILE.birthDateStr,
      birthTimeStr:
        typeof parsed.birthTimeStr === 'string' &&
        /^\d{2}:\d{2}$/.test(parsed.birthTimeStr)
          ? parsed.birthTimeStr
          : DEFAULT_USER_PROFILE.birthTimeStr,
      cityId:
        typeof parsed.cityId === 'string' &&
        INDIAN_CITIES.some((c) => c.id === parsed.cityId)
          ? parsed.cityId
          : fallbackCityId || DEFAULT_USER_PROFILE.cityId,
      gotra: typeof parsed.gotra === 'string' ? parsed.gotra : '',
      isDefault: Boolean(parsed.isDefault),
    };
  } catch {
    return {
      ...DEFAULT_USER_PROFILE,
      cityId: fallbackCityId || DEFAULT_USER_PROFILE.cityId,
    };
  }
}

function loadInitialFamilyProfiles(
  initialPrimary: UserBirthProfile
): { profiles: SavedFamilyProfile[]; activeId: string } {
  const defaultSelf: SavedFamilyProfile = {
    id: 'profile-self',
    name: initialPrimary.name || 'मेरी कुंडली',
    relationHi: 'स्वयं',
    birthDateStr: initialPrimary.birthDateStr,
    birthTimeStr: initialPrimary.birthTimeStr,
    cityId: initialPrimary.cityId,
    gotra: initialPrimary.gotra || '',
    isDefault: initialPrimary.isDefault,
  };

  try {
    const raw = localStorage.getItem(STORAGE_FAMILY_PROFILES_KEY);
    if (!raw) {
      return { profiles: [defaultSelf], activeId: defaultSelf.id };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { profiles: [defaultSelf], activeId: defaultSelf.id };
    }
    const valid: SavedFamilyProfile[] = parsed
      .filter(
        (p): p is SavedFamilyProfile =>
          Boolean(
            p &&
              typeof p === 'object' &&
              typeof p.id === 'string' &&
              typeof p.birthDateStr === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(p.birthDateStr) &&
              typeof p.birthTimeStr === 'string' &&
              /^\d{2}:\d{2}$/.test(p.birthTimeStr)
          )
      )
      .map((p) => ({
        id: p.id,
        name: typeof p.name === 'string' ? p.name : 'प्रोफ़ाइल',
        relationHi: (p.relationHi as FamilyRelationHi) || 'परिवारजन',
        birthDateStr: p.birthDateStr,
        birthTimeStr: p.birthTimeStr,
        cityId: INDIAN_CITIES.some((c) => c.id === p.cityId)
          ? p.cityId
          : initialPrimary.cityId,
        gotra: typeof p.gotra === 'string' ? p.gotra : '',
        isDefault: Boolean(p.isDefault),
      }));

    if (valid.length === 0) {
      return { profiles: [defaultSelf], activeId: defaultSelf.id };
    }

    const savedActiveId = localStorage.getItem(STORAGE_ACTIVE_FAMILY_ID_KEY);
    const activeId =
      savedActiveId && valid.some((p) => p.id === savedActiveId)
        ? savedActiveId
        : valid[0].id;
    return { profiles: valid, activeId };
  } catch {
    return { profiles: [defaultSelf], activeId: defaultSelf.id };
  }
}

export interface UserProfileContextValue {
  profile: UserBirthProfile;
  savedProfiles: SavedFamilyProfile[];
  activeProfileId: string;
  selectFamilyProfile: (id: string) => void;
  addFamilyProfile: (
    entry: Omit<SavedFamilyProfile, 'id'>
  ) => SavedFamilyProfile;
  deleteFamilyProfile: (id: string) => void;
  birthCity: CityLocation;
  selectedDate: Date;
  kundali: KundaliData;
  transitKundali: KundaliData;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
  dasha: VimshottariResult;
  isProfileEditorOpen: boolean;
  setIsProfileEditorOpen: (open: boolean) => void;
  updateProfile: (patch: Partial<UserBirthProfile>) => void;
  resetProfile: () => void;
  astrologyPrefs: AstrologyPreferences;
  updateAstrologyPrefs: (patch: Partial<AstrologyPreferences>) => void;
  resetAstrologyPrefs: () => void;
  dashboardWidgets: DashboardWidgetVisibility;
  toggleDashboardWidget: (id: DashboardWidgetId) => void;
  applyDashboardWidgetsPreset: (preset: DashboardWidgetVisibility) => void;
  pinnedDashaBhuktis: PinnedDashaBhuktiPair[];
  togglePinnedDashaBhukti: (mahaKey: DashaPlanetKey, antarKey: DashaPlanetKey) => void;
  pendingRemediesFilter: RemediesSourceFilterIntent;
  setPendingRemediesFilter: (intent: RemediesSourceFilterIntent) => void;
  completedRemedyIds: string[];
  toggleCompletedRemedyId: (id: string) => void;
  resetCompletedRemedyIds: () => void;
  milanCouple: SharedMilanCoupleState;
  effectiveMilanPerson1: MilanPersonProfile;
  effectiveMilanPerson2: MilanPersonProfile;
  updateMilanCouple: (
    patch:
      | Partial<SharedMilanCoupleState>
      | ((prev: SharedMilanCoupleState) => SharedMilanCoupleState)
  ) => void;
}

const UserProfileContext = createContext<UserProfileContextValue | null>(null);

interface UserProfileProviderProps {
  selectedDate: Date;
  fallbackCity: CityLocation;
  children: React.ReactNode;
}

export const UserProfileProvider: React.FC<UserProfileProviderProps> = ({
  selectedDate,
  fallbackCity,
  children,
}) => {
  const initialPrimary = useMemo(
    () => loadInitialUserProfile(fallbackCity.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialFamily = useMemo(
    () => loadInitialFamilyProfiles(initialPrimary),
    [initialPrimary]
  );

  const [savedProfiles, setSavedProfiles] = useState<SavedFamilyProfile[]>(
    initialFamily.profiles
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(
    initialFamily.activeId
  );

  const activeSaved = useMemo(
    () =>
      savedProfiles.find((p) => p.id === activeProfileId) ?? savedProfiles[0],
    [savedProfiles, activeProfileId]
  );

  const profile = useMemo<UserBirthProfile>(
    () => ({
      name: activeSaved.name === 'मेरी कुंडली' && activeSaved.isDefault ? '' : activeSaved.name,
      birthDateStr: activeSaved.birthDateStr,
      birthTimeStr: activeSaved.birthTimeStr,
      cityId: activeSaved.cityId,
      gotra: activeSaved.gotra || '',
      isDefault: activeSaved.isDefault,
    }),
    [activeSaved]
  );

  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);
  const [astrologyPrefs, setAstrologyPrefs] = useState<AstrologyPreferences>(
    () => loadInitialAstrologyPrefs()
  );
  const [dashboardWidgets, setDashboardWidgets] =
    useState<DashboardWidgetVisibility>(() => loadDashboardWidgetVisibility());
  const [pinnedDashaBhuktis, setPinnedDashaBhuktis] = useState<
    PinnedDashaBhuktiPair[]
  >(() => loadPinnedDashaPairs());
  const [pendingRemediesFilter, setPendingRemediesFilter] =
    useState<RemediesSourceFilterIntent>(null);
  const [completedRemedyIds, setCompletedRemedyIds] = useState<string[]>(() =>
    loadCompletedRemedyIds()
  );
  const [milanCouple, setMilanCouple] = useState<SharedMilanCoupleState>(() =>
    loadInitialMilanCouple(fallbackCity.id)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USER_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_FAMILY_PROFILES_KEY,
        JSON.stringify(savedProfiles)
      );
      localStorage.setItem(STORAGE_ACTIVE_FAMILY_ID_KEY, activeProfileId);
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProfiles, activeProfileId]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_ASTROLOGY_PREFS_KEY,
        JSON.stringify(astrologyPrefs)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [astrologyPrefs]);

  useEffect(() => {
    saveDashboardWidgetVisibility(dashboardWidgets);
  }, [dashboardWidgets]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PINNED_DASHA_REMEDIES_KEY,
        JSON.stringify(pinnedDashaBhuktis)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [pinnedDashaBhuktis]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_REMEDIES_DONE_KEY,
        JSON.stringify(completedRemedyIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [completedRemedyIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_MILAN_COUPLE_KEY,
        JSON.stringify(milanCouple)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [milanCouple]);

  const selectFamilyProfile = useCallback((id: string) => {
    setActiveProfileId(id);
  }, []);

  const addFamilyProfile = useCallback(
    (entry: Omit<SavedFamilyProfile, 'id'>): SavedFamilyProfile => {
      const created: SavedFamilyProfile = {
        ...entry,
        id: `family-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: entry.name.trim() || 'नया सदस्य',
        isDefault: false,
      };
      setSavedProfiles((prev) => [...prev.slice(0, 11), created]);
      setActiveProfileId(created.id);
      return created;
    },
    []
  );

  const deleteFamilyProfile = useCallback(
    (id: string) => {
      setSavedProfiles((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((p) => p.id !== id);
        if (activeProfileId === id && filtered.length > 0) {
          setActiveProfileId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeProfileId]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserBirthProfile>) => {
      setSavedProfiles((prev) =>
        prev.map((item) =>
          item.id === activeProfileId
            ? {
                ...item,
                ...patch,
                name:
                  patch.name !== undefined
                    ? patch.name
                    : item.name,
                isDefault: false,
              }
            : item
        )
      );
    },
    [activeProfileId]
  );

  const resetProfile = useCallback(() => {
    setSavedProfiles((prev) =>
      prev.map((item) =>
        item.id === activeProfileId
          ? {
              ...item,
              name: '',
              birthDateStr: DEFAULT_USER_PROFILE.birthDateStr,
              birthTimeStr: DEFAULT_USER_PROFILE.birthTimeStr,
              cityId: fallbackCity.id || 'delhi',
              gotra: '',
              isDefault: true,
            }
          : item
      )
    );
  }, [activeProfileId, fallbackCity.id]);

  const updateMilanCouple = useCallback(
    (
      patch:
        | Partial<SharedMilanCoupleState>
        | ((prev: SharedMilanCoupleState) => SharedMilanCoupleState)
    ) => {
      setMilanCouple((prev) =>
        typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
      );
    },
    []
  );

  const effectiveMilanPerson1 = useMemo<MilanPersonProfile>(() => {
    if (milanCouple.useCustomPerson1) return milanCouple.person1;
    return {
      name: profile.name.trim() || 'व्यक्ति १ (आप)',
      birthDateStr: profile.birthDateStr,
      birthTimeStr: profile.birthTimeStr,
      cityId: profile.cityId,
    };
  }, [milanCouple.useCustomPerson1, milanCouple.person1, profile]);

  const effectiveMilanPerson2 = milanCouple.person2;

  const toggleCompletedRemedyId = useCallback((id: string) => {
    setCompletedRemedyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const resetCompletedRemedyIds = useCallback(() => {
    setCompletedRemedyIds([]);
  }, []);

  const togglePinnedDashaBhukti = useCallback(
    (mahaKey: DashaPlanetKey, antarKey: DashaPlanetKey) => {
      setPinnedDashaBhuktis((prev) => {
        const exists = prev.some(
          (p) => p.mahaKey === mahaKey && p.antarKey === antarKey
        );
        if (exists) {
          return prev.filter(
            (p) => !(p.mahaKey === mahaKey && p.antarKey === antarKey)
          );
        }
        return [...prev, { mahaKey, antarKey }];
      });
    },
    []
  );

  const updateAstrologyPrefs = useCallback(
    (patch: Partial<AstrologyPreferences>) => {
      setAstrologyPrefs((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const resetAstrologyPrefs = useCallback(() => {
    setAstrologyPrefs(DEFAULT_ASTROLOGY_PREFERENCES);
  }, []);

  const toggleDashboardWidget = useCallback((id: DashboardWidgetId) => {
    setDashboardWidgets((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const applyDashboardWidgetsPreset = useCallback(
    (preset: DashboardWidgetVisibility) => {
      setDashboardWidgets(preset);
    },
    []
  );

  const birthCity = useMemo(
    () =>
      INDIAN_CITIES.find((c) => c.id === profile.cityId) ??
      fallbackCity ??
      INDIAN_CITIES[0],
    [profile.cityId, fallbackCity]
  );

  // Single authoritative Natal Kundali calculation
  const kundali = useMemo(
    () =>
      calculateVedicKundali({
        name: profile.name,
        birthDateStr: profile.birthDateStr,
        birthTimeStr: profile.birthTimeStr,
        city: birthCity,
        referenceDate: selectedDate,
      }),
    [
      profile.name,
      profile.birthDateStr,
      profile.birthTimeStr,
      birthCity,
      selectedDate,
    ]
  );

  // Single authoritative Live Transit (Gochar) sky snapshot for selectedDate
  const transitKundali = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return calculateVedicKundali({
      name: 'वर्तमान गोचर',
      birthDateStr: `${y}-${m}-${d}`,
      birthTimeStr: '12:00',
      city: birthCity,
      referenceDate: selectedDate,
    });
  }, [selectedDate, birthCity]);

  const doshReport = useMemo(() => calculateKundaliDoshas(kundali), [kundali]);
  const yogasReport = useMemo(() => analyzeKundaliYogas(kundali), [kundali]);
  const ashtakavargaReport = useMemo(
    () => calculateAshtakavarga(kundali),
    [kundali]
  );

  const dasha = useMemo(
    () =>
      calculateVimshottariDasha(
        {
          birthDateStr: profile.birthDateStr,
          birthTimeStr: profile.birthTimeStr,
          cityId: birthCity.id,
          cityNameHi: birthCity.nameHi,
          tzOffset: birthCity.tzOffset,
          isDefault: Boolean(profile.isDefault),
        },
        selectedDate
      ),
    [
      profile.birthDateStr,
      profile.birthTimeStr,
      profile.isDefault,
      birthCity.id,
      birthCity.nameHi,
      birthCity.tzOffset,
      selectedDate,
    ]
  );

  const value = useMemo<UserProfileContextValue>(
    () => ({
      profile,
      savedProfiles,
      activeProfileId,
      selectFamilyProfile,
      addFamilyProfile,
      deleteFamilyProfile,
      birthCity,
      selectedDate,
      kundali,
      transitKundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
      isProfileEditorOpen,
      setIsProfileEditorOpen,
      updateProfile,
      resetProfile,
      astrologyPrefs,
      updateAstrologyPrefs,
      resetAstrologyPrefs,
      dashboardWidgets,
      toggleDashboardWidget,
      applyDashboardWidgetsPreset,
      pinnedDashaBhuktis,
      togglePinnedDashaBhukti,
      pendingRemediesFilter,
      setPendingRemediesFilter,
      completedRemedyIds,
      toggleCompletedRemedyId,
      resetCompletedRemedyIds,
      milanCouple,
      effectiveMilanPerson1,
      effectiveMilanPerson2,
      updateMilanCouple,
    }),
    [
      profile,
      savedProfiles,
      activeProfileId,
      selectFamilyProfile,
      addFamilyProfile,
      deleteFamilyProfile,
      birthCity,
      selectedDate,
      kundali,
      transitKundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
      isProfileEditorOpen,
      updateProfile,
      resetProfile,
      astrologyPrefs,
      updateAstrologyPrefs,
      resetAstrologyPrefs,
      dashboardWidgets,
      toggleDashboardWidget,
      applyDashboardWidgetsPreset,
      pinnedDashaBhuktis,
      togglePinnedDashaBhukti,
      pendingRemediesFilter,
      completedRemedyIds,
      toggleCompletedRemedyId,
      resetCompletedRemedyIds,
      milanCouple,
      effectiveMilanPerson1,
      effectiveMilanPerson2,
      updateMilanCouple,
    ]
  );

  return (
    <UserProfileContext.Provider value={value}>
      {children}
    </UserProfileContext.Provider>
  );
};

export function useUserProfile(): UserProfileContextValue {
  const ctx = useContext(UserProfileContext);
  if (!ctx) {
    throw new Error('useUserProfile must be used inside UserProfileProvider');
  }
  return ctx;
}
