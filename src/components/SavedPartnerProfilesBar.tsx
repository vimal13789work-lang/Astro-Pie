import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  BookmarkPlus,
  Briefcase,
  Check,
  Clock,
  HeartHandshake,
  History,
  Palette,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/indianCities';
import { MilanPersonProfile } from '../context/UserProfileContext';
import {
  MilanVerdictLevel,
  calculateAshtakootaMilan,
} from '../lib/ashtakootaMilan';
import {
  PartnerAvatarConfig,
  createDefaultAvatarForName,
  generateRandomAvatarConfig,
  isValidAvatarConfig,
} from '../lib/partnerAvatarGenerator';
import { PartnerAvatar } from './PartnerAvatar';
import { PartnerAvatarPickerModal } from './PartnerAvatarPickerModal';

export type SavedPartnerCategory = 'partner' | 'business' | 'family';
type SortOption = 'guna-desc' | 'guna-asc' | 'last-viewed' | 'name-asc';
type ScoreBandFilter = 'all' | 'uttam' | 'standard' | 'attention';

export interface SavedPartnerProfile extends MilanPersonProfile {
  id: string;
  category: SavedPartnerCategory;
  noteHi?: string;
  lastViewedAt?: number; // Unix timestamp in ms
  avatar?: PartnerAvatarConfig;
}

export interface RecentComparisonPair {
  id: string;
  person1: MilanPersonProfile;
  person2: MilanPersonProfile;
  totalObtained: number;
  percentage: number;
  verdictLevel: MilanVerdictLevel;
  verdictTitleHi?: string;
  manglikCompatible?: boolean;
  person1RashiHi?: string;
  person2RashiHi?: string;
  comparedAt: number;
}

interface SavedPartnerProfilesBarProps {
  currentPerson1: MilanPersonProfile;
  currentPerson2: MilanPersonProfile;
  referenceDate: Date;
  onOneTapCompare: (profile: SavedPartnerProfile) => void;
  recentPairs: RecentComparisonPair[];
  onRestoreRecentPair: (pair: RecentComparisonPair) => void;
  onClearRecentPairs?: () => void;
}

const STORAGE_SAVED_PARTNERS_KEY = 'surya_panchang_saved_partners_v1';

const CATEGORY_LABEL_HI: Record<SavedPartnerCategory, string> = {
  partner: 'जीवनसाथी / विवाह',
  business: 'व्यापारिक साझेदार',
  family: 'परिवार / मित्र',
};

function createDefaultSavedPartners(): SavedPartnerProfile[] {
  const now = Date.now();
  return [
    {
      id: 'preset-ananya',
      name: 'अनन्या वर्मा',
      birthDateStr: '1997-04-22',
      birthTimeStr: '10:15',
      cityId: 'jaipur',
      category: 'partner',
      noteHi: 'विवाह प्रस्ताव प्रोफ़ाइल',
      lastViewedAt: now - 1000 * 60 * 15, // 15 mins ago
      avatar: {
        mode: 'emblem',
        paletteId: 'vermilion',
        emblemId: 'lotus',
      },
    },
    {
      id: 'preset-rohan',
      name: 'रोहन मेहता',
      birthDateStr: '1993-11-08',
      birthTimeStr: '14:40',
      cityId: 'mumbai',
      category: 'business',
      noteHi: 'व्यापारिक साझेदार',
      lastViewedAt: now - 1000 * 60 * 60 * 5, // 5 hours ago
      avatar: {
        mode: 'emblem',
        paletteId: 'indigo',
        emblemId: 'surya',
      },
    },
    {
      id: 'preset-kavya',
      name: 'काव्या जोशी',
      birthDateStr: '1996-02-14',
      birthTimeStr: '06:20',
      cityId: 'pune',
      category: 'business',
      noteHi: 'वित्तीय सलाहकार / सह-संस्थापक',
      lastViewedAt: now - 1000 * 60 * 60 * 28, // yesterday
      avatar: {
        mode: 'generated',
        paletteId: 'emerald',
        seed: 205,
      },
    },
  ];
}

function loadSavedPartners(): SavedPartnerProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_PARTNERS_KEY);
    if (!raw) return createDefaultSavedPartners();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createDefaultSavedPartners();
    }
    const fallbackNow = Date.now();
    return parsed
      .filter(
        (item): item is SavedPartnerProfile =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.name === 'string' &&
              typeof item.birthDateStr === 'string' &&
              typeof item.birthTimeStr === 'string' &&
              typeof item.cityId === 'string'
          )
      )
      .map((item, idx) => ({
        ...item,
        lastViewedAt:
          typeof item.lastViewedAt === 'number' &&
          Number.isFinite(item.lastViewedAt)
            ? item.lastViewedAt
            : fallbackNow - (idx + 1) * 3600 * 1000,
        avatar: isValidAvatarConfig(item.avatar)
          ? item.avatar
          : createDefaultAvatarForName(item.name, idx),
      }));
  } catch {
    return createDefaultSavedPartners();
  }
}

function getCityNameHi(cityId: string): string {
  return INDIAN_CITIES.find((c) => c.id === cityId)?.nameHi ?? 'दिल्ली';
}

function formatLastViewedHi(ts?: number): string {
  if (!ts) return 'अभी तक नहीं देखा';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'अभी देखा गया';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} मि. पहले`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} घं. पहले`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} दिन पहले`;
  return new Date(ts).toLocaleDateString('hi-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export const SavedPartnerProfilesBar: React.FC<SavedPartnerProfilesBarProps> = ({
  currentPerson1,
  currentPerson2,
  referenceDate,
  onOneTapCompare,
  recentPairs,
  onRestoreRecentPair,
  onClearRecentPairs,
}) => {
  const [savedProfiles, setSavedProfiles] = useState<SavedPartnerProfile[]>(() =>
    loadSavedPartners()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | SavedPartnerCategory
  >('all');
  const [scoreFilter, setScoreFilter] = useState<ScoreBandFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('guna-desc');
  const [saveCategory, setSaveCategory] =
    useState<SavedPartnerCategory>('partner');
  const [draftSaveAvatar, setDraftSaveAvatar] =
    useState<PartnerAvatarConfig | null>(null);
  const [avatarEditorTarget, setAvatarEditorTarget] = useState<
    | { type: 'draft' }
    | {
        type: 'profile';
        profileId: string;
        name: string;
        avatar?: PartnerAvatarConfig;
      }
    | null
  >(null);
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
  const [lastComparedId, setLastComparedId] = useState<string | null>(null);

  const effectiveDraftAvatar = useMemo(
    () =>
      draftSaveAvatar ??
      createDefaultAvatarForName(currentPerson2.name || 'नया साथी'),
    [draftSaveAvatar, currentPerson2.name]
  );

  // Reset draft custom avatar override when switching to a different Person 2 name/DOB
  useEffect(() => {
    setDraftSaveAvatar(null);
  }, [currentPerson2.name, currentPerson2.birthDateStr]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SAVED_PARTNERS_KEY,
        JSON.stringify(savedProfiles)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProfiles]);

  const resolveCity = (cityId: string) =>
    INDIAN_CITIES.find((c) => c.id === cityId) ?? INDIAN_CITIES[0];

  // Compute quick live preview Guna Milan score against Person 1 for every saved profile
  const profilesWithScores = useMemo(() => {
    const p1City = resolveCity(currentPerson1.cityId);
    return savedProfiles.map((sp) => {
      const quickReport = calculateAshtakootaMilan(
        {
          name: currentPerson1.name,
          birthDateStr: currentPerson1.birthDateStr,
          birthTimeStr: currentPerson1.birthTimeStr,
          city: p1City,
        },
        {
          name: sp.name,
          birthDateStr: sp.birthDateStr,
          birthTimeStr: sp.birthTimeStr,
          city: resolveCity(sp.cityId),
        },
        referenceDate
      );
      const isCurrentlyActive =
        sp.name.trim() === currentPerson2.name.trim() &&
        sp.birthDateStr === currentPerson2.birthDateStr &&
        sp.birthTimeStr === currentPerson2.birthTimeStr &&
        sp.cityId === currentPerson2.cityId;

      return {
        profile: sp,
        totalObtained: quickReport.totalObtained,
        percentage: quickReport.percentage,
        verdictLevel: quickReport.verdictLevel,
        isCurrentlyActive,
      };
    });
  }, [savedProfiles, currentPerson1, currentPerson2, referenceDate]);

  const filteredAndSortedProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = profilesWithScores.filter(({ profile, totalObtained }) => {
      if (categoryFilter !== 'all' && profile.category !== categoryFilter) {
        return false;
      }
      if (scoreFilter === 'uttam' && totalObtained < 24) return false;
      if (scoreFilter === 'standard' && totalObtained < 18) return false;
      if (scoreFilter === 'attention' && totalObtained >= 18) return false;
      if (!q) return true;
      const cityName = getCityNameHi(profile.cityId).toLowerCase();
      const catLabel = CATEGORY_LABEL_HI[profile.category].toLowerCase();
      return (
        profile.name.toLowerCase().includes(q) ||
        profile.birthDateStr.includes(q) ||
        cityName.includes(q) ||
        catLabel.includes(q) ||
        (profile.noteHi?.toLowerCase().includes(q) ?? false)
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'guna-desc') {
        if (b.totalObtained !== a.totalObtained) {
          return b.totalObtained - a.totalObtained;
        }
        return (b.profile.lastViewedAt ?? 0) - (a.profile.lastViewedAt ?? 0);
      }
      if (sortBy === 'guna-asc') {
        if (a.totalObtained !== b.totalObtained) {
          return a.totalObtained - b.totalObtained;
        }
        return (b.profile.lastViewedAt ?? 0) - (a.profile.lastViewedAt ?? 0);
      }
      if (sortBy === 'last-viewed') {
        const diff =
          (b.profile.lastViewedAt ?? 0) - (a.profile.lastViewedAt ?? 0);
        if (diff !== 0) return diff;
        return b.totalObtained - a.totalObtained;
      }
      return a.profile.name.localeCompare(b.profile.name, 'hi');
    });

    return sorted;
  }, [profilesWithScores, searchQuery, categoryFilter, scoreFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    categoryFilter !== 'all' ||
    scoreFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setScoreFilter('all');
  };

  const handleSaveCurrentPerson2 = () => {
    const cleanName = currentPerson2.name.trim() || 'नया साथी';
    const now = Date.now();
    const existing = savedProfiles.find(
      (p) =>
        p.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        p.birthDateStr === currentPerson2.birthDateStr
    );
    if (existing) {
      setSavedProfiles((prev) =>
        prev.map((p) =>
          p.id === existing.id
            ? {
                ...p,
                birthTimeStr: currentPerson2.birthTimeStr,
                cityId: currentPerson2.cityId,
                category: saveCategory,
                lastViewedAt: now,
                avatar: draftSaveAvatar ?? p.avatar ?? effectiveDraftAvatar,
              }
            : p
        )
      );
      setJustSavedId(existing.id);
    } else {
      const newProfile: SavedPartnerProfile = {
        id: `saved-${now}`,
        name: cleanName,
        birthDateStr: currentPerson2.birthDateStr,
        birthTimeStr: currentPerson2.birthTimeStr,
        cityId: currentPerson2.cityId,
        category: saveCategory,
        lastViewedAt: now,
        avatar: effectiveDraftAvatar,
      };
      setSavedProfiles((prev) => [newProfile, ...prev]);
      setJustSavedId(newProfile.id);
    }
    window.setTimeout(() => setJustSavedId(null), 2400);
  };

  const handleUpdateProfileAvatar = (
    profileId: string,
    nextAvatar: PartnerAvatarConfig
  ) => {
    setSavedProfiles((prev) =>
      prev.map((p) => (p.id === profileId ? { ...p, avatar: nextAvatar } : p))
    );
  };

  const handleQuickGenerateAvatar = (profile: SavedPartnerProfile) => {
    const nextAvatar = generateRandomAvatarConfig(profile.avatar);
    handleUpdateProfileAvatar(profile.id, nextAvatar);
  };

  const findSavedAvatarForPerson = (
    person: MilanPersonProfile
  ): PartnerAvatarConfig | undefined => {
    const match = savedProfiles.find(
      (sp) =>
        sp.name.trim().toLowerCase() === person.name.trim().toLowerCase() &&
        sp.birthDateStr === person.birthDateStr
    );
    return match?.avatar;
  };

  const handleDeleteProfile = (id: string) => {
    setSavedProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleOneTap = (sp: SavedPartnerProfile) => {
    const now = Date.now();
    const updated: SavedPartnerProfile = { ...sp, lastViewedAt: now };
    setSavedProfiles((prev) =>
      prev.map((p) => (p.id === sp.id ? updated : p))
    );
    setLastComparedId(sp.id);
    onOneTapCompare(updated);
    window.setTimeout(() => setLastComparedId(null), 1800);
  };

  return (
    <div
      id="saved-partner-profiles"
      className="mt-6 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-4 scroll-mt-24"
    >
      {/* Top Row: Title + Quick Save Current Partner 2 Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-semibold text-[#B83B1D] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>सहेजी गई साथी एवं साझेदार प्रोफ़ाइल · One-Tap Compatibility Compare</span>
          </p>
          <p className="mt-0.5 text-xs text-[#645B50]">
            सामान्य जीवनसाथी प्रस्तावों या व्यापारिक साझेदारों को खोजें, गुण स्कोर या अंतिम देखे जाने के क्रम में क्रमबद्ध करें और १-टैप में तुलना करें।
          </p>
        </div>

        {/* Quick Save Current Partner 2 */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAvatarEditorTarget({ type: 'draft' })}
            title="सहेजने से पहले अवतार चुनें या जनरेट करें"
            aria-label="नए साथी का अवतार चुनें या जनरेट करें"
            className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 min-h-[38px] bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md text-xs text-[#1C1814] transition-colors cursor-pointer whitespace-nowrap"
          >
            <PartnerAvatar
              name={currentPerson2.name || 'व्यक्ति २'}
              avatar={effectiveDraftAvatar}
              size="sm"
            />
            <span className="text-[11px] font-medium text-[#645B50]">
              अवतार
            </span>
          </button>

          <select
            aria-label="सहेजने की श्रेणी चुनें"
            value={saveCategory}
            onChange={(e) =>
              setSaveCategory(e.target.value as SavedPartnerCategory)
            }
            className="px-2.5 py-2 min-h-[38px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814]"
          >
            <option value="partner">श्रेणी: जीवनसाथी / विवाह</option>
            <option value="business">श्रेणी: व्यापारिक साझेदार</option>
            <option value="family">श्रेणी: परिवार / मित्र</option>
          </select>

          <button
            type="button"
            onClick={handleSaveCurrentPerson2}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              justSavedId
                ? 'bg-[#1B6B46] text-[#FAF8F4]'
                : 'bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4]'
            }`}
          >
            {justSavedId ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>प्रोफ़ाइल सहेजी गई</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>“{currentPerson2.name.trim() || 'व्यक्ति २'}” सहेजें</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Search + Sort + Score & Category Filter System */}
      <div className="space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              className="w-3.5 h-3.5 text-[#645B50] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="नाम, शहर, जन्म तिथि या श्रेणी से खोजें..."
              aria-label="सहेजी गई साथी प्रोफ़ाइल खोजें"
              className="w-full pl-9 pr-3 py-2 min-h-[38px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814] placeholder:text-[#8C8175]"
            />
          </div>

          {/* Sort By & Score Band Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Sort By Dropdown */}
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-xs text-[#645B50]">
              <ArrowUpDown
                className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">क्रम:</span>
              <select
                aria-label="सहेजी गई प्रोफ़ाइल क्रमबद्ध करें"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent text-xs font-semibold text-[#1C1814] focus:outline-none cursor-pointer"
              >
                <option value="guna-desc">गुण स्कोर (उच्चतम पहले)</option>
                <option value="guna-asc">गुण स्कोर (न्यूनतम पहले)</option>
                <option value="last-viewed">अंतिम बार देखा गया (नवीनतम)</option>
                <option value="name-asc">नाम के अनुसार (अ–ज्ञ)</option>
              </select>
            </label>

            {/* Score Band Filter Dropdown */}
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-xs text-[#645B50]">
              <SlidersHorizontal
                className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">स्कोर:</span>
              <select
                aria-label="गुण स्कोर सीमा फ़िल्टर"
                value={scoreFilter}
                onChange={(e) =>
                  setScoreFilter(e.target.value as ScoreBandFilter)
                }
                className="bg-transparent text-xs font-semibold text-[#1C1814] focus:outline-none cursor-pointer"
              >
                <option value="all">सभी गुण स्कोर</option>
                <option value="uttam">उत्तम (≥ 24 गुण)</option>
                <option value="standard">मानक (≥ 18 गुण)</option>
                <option value="attention">विचारणीय (&lt; 18 गुण)</option>
              </select>
            </label>
          </div>
        </div>

        {/* Recent Compatibility Comparisons (Last 5 Searched Partner Pairs) */}
        <div
          id="recent-compatibility-comparisons"
          className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <History
                className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                aria-hidden="true"
              />
              <span>
                हाल की अनुकूलता तुलनाएँ · Recent Compatibility Comparisons
              </span>
              <span className="font-mono tabular-nums text-[#645B50] font-normal">
                ({Math.min(recentPairs.length, 5)}/5)
              </span>
            </p>
            {recentPairs.length > 0 && onClearRecentPairs && (
              <button
                type="button"
                onClick={onClearRecentPairs}
                className="text-[11px] font-medium text-[#645B50] hover:text-[#9F2B2B] transition-colors cursor-pointer whitespace-nowrap"
              >
                इतिहास साफ़ करें
              </button>
            )}
          </div>

          {recentPairs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2">
              {recentPairs.slice(0, 5).map((pair) => {
                const isActivePair =
                  pair.person1.name.trim() === currentPerson1.name.trim() &&
                  pair.person1.birthDateStr === currentPerson1.birthDateStr &&
                  pair.person1.birthTimeStr === currentPerson1.birthTimeStr &&
                  pair.person1.cityId === currentPerson1.cityId &&
                  pair.person2.name.trim() === currentPerson2.name.trim() &&
                  pair.person2.birthDateStr === currentPerson2.birthDateStr &&
                  pair.person2.birthTimeStr === currentPerson2.birthTimeStr &&
                  pair.person2.cityId === currentPerson2.cityId;

                const pairScoreColor =
                  pair.verdictLevel === 'ati-uttam' ||
                  pair.verdictLevel === 'uttam'
                    ? 'text-[#1B6B46]'
                    : pair.verdictLevel === 'madhyam'
                    ? 'text-[#8A5A12]'
                    : 'text-[#9F2B2B]';

                return (
                  <button
                    key={pair.id}
                    type="button"
                    onClick={() => onRestoreRecentPair(pair)}
                    className={`w-full text-left p-2.5 rounded border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isActivePair
                        ? 'bg-[#F2F7F4] border-[#1B6B46]'
                        : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <PartnerAvatar
                        name={pair.person2.name.trim() || 'व्यक्ति २'}
                        avatar={findSavedAvatarForPerson(pair.person2)}
                        size="xs"
                      />
                      <div className="flex items-center justify-between gap-1 min-w-0 flex-1">
                        <span className="text-xs font-semibold text-[#1C1814] truncate">
                          {pair.person1.name.trim() || 'व्यक्ति १'}
                        </span>
                        <ArrowLeftRight
                          className="w-3 h-3 text-[#B83B1D] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold text-[#1C1814] truncate">
                          {pair.person2.name.trim() || 'व्यक्ति २'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 text-[10px]">
                      <span
                        className={`font-mono font-bold tabular-nums ${pairScoreColor}`}
                      >
                        {Number.isInteger(pair.totalObtained)
                          ? pair.totalObtained
                          : pair.totalObtained.toFixed(1)}
                        /36 · {pair.percentage}%
                      </span>
                      <span className="text-[#645B50] truncate">
                        {isActivePair
                          ? 'सक्रिय जोड़ी'
                          : formatLastViewedHi(pair.comparedAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-[#645B50]">
              किसी भी साथी जोड़ी की तुलना करने पर अंतिम ५ खोजे गए मिलान यहाँ १-टैप पुनः प्राप्ति के लिए दिखाई देंगे।
            </p>
          )}
        </div>

        {/* Category Tabs + Active Result Count / Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="सहेजी गई प्रोफ़ाइल श्रेणी फ़िल्टर"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            {(
              [
                { id: 'all' as const, label: `सभी (${savedProfiles.length})` },
                { id: 'partner' as const, label: 'जीवनसाथी' },
                { id: 'business' as const, label: 'व्यापारिक' },
                { id: 'family' as const, label: 'परिवार' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategoryFilter(f.id)}
                className={`px-2.5 py-1 min-h-[30px] text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === f.id
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#645B50]">
            <span className="font-mono tabular-nums">
              दर्शित: <strong className="text-[#1C1814]">{filteredAndSortedProfiles.length}</strong> / {savedProfiles.length}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 font-medium text-[#B83B1D] hover:underline cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>फ़िल्टर रीसेट</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Saved Profiles One-Tap Grid */}
      {filteredAndSortedProfiles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredAndSortedProfiles.map(
            ({
              profile,
              totalObtained,
              percentage,
              verdictLevel,
              isCurrentlyActive,
            }) => {
              const scoreColor =
                verdictLevel === 'ati-uttam' || verdictLevel === 'uttam'
                  ? 'text-[#1B6B46]'
                  : verdictLevel === 'madhyam'
                  ? 'text-[#8A5A12]'
                  : 'text-[#9F2B2B]';
              const CatIcon =
                profile.category === 'business'
                  ? Briefcase
                  : profile.category === 'partner'
                  ? HeartHandshake
                  : Users;

              return (
                <div
                  key={profile.id}
                  className={`p-3.5 bg-[#FFFFFF] border rounded-md flex flex-col justify-between space-y-2.5 transition-colors ${
                    isCurrentlyActive
                      ? 'border-[#1B6B46]'
                      : 'border-[#E4DDD1] hover:border-[#B83B1D]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          setAvatarEditorTarget({
                            type: 'profile',
                            profileId: profile.id,
                            name: profile.name,
                            avatar: profile.avatar,
                          })
                        }
                        title={`${profile.name} का अवतार बदलें या जनरेट करें`}
                        aria-label={`${profile.name} का अवतार बदलें या जनरेट करें`}
                        className="group relative rounded-full focus:outline-none focus:ring-2 focus:ring-[#B83B1D] cursor-pointer shrink-0 mt-0.5"
                      >
                        <PartnerAvatar
                          name={profile.name}
                          avatar={profile.avatar}
                          size="md"
                          className="transition-transform group-hover:scale-105"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FFFFFF] border border-[#E4DDD1] group-hover:border-[#B83B1D] flex items-center justify-center text-[#645B50] group-hover:text-[#B83B1D]"
                        >
                          <Palette className="w-2.5 h-2.5" />
                        </span>
                      </button>

                      <div className="min-w-0">
                        <p className="text-[11px] text-[#645B50] inline-flex items-center gap-1">
                          <CatIcon
                            className="w-3 h-3 text-[#B83B1D] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{CATEGORY_LABEL_HI[profile.category]}</span>
                        </p>
                        <h4 className="text-sm font-semibold text-[#1C1814] truncate mt-0.5">
                          {profile.name}
                        </h4>
                        <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
                          {profile.birthDateStr} · {profile.birthTimeStr} ·{' '}
                          <span className="font-sans">
                            {getCityNameHi(profile.cityId)}
                          </span>
                        </p>
                        <p className="mt-1 text-[10px] text-[#8C8175] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>अंतिम दृश्य: {formatLastViewedHi(profile.lastViewedAt)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-sm font-bold tabular-nums ${scoreColor}`}
                      >
                        {percentage}%
                      </p>
                      <p className="font-mono text-[10px] tabular-nums text-[#645B50]">
                        {totalObtained}/36 गुण
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E4DDD1] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOneTap(profile)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                        isCurrentlyActive || lastComparedId === profile.id
                          ? 'bg-[#F2F7F4] text-[#1B6B46] border border-[#1B6B46]/35'
                          : 'bg-[#FAF8F4] hover:bg-[#B83B1D] text-[#1C1814] hover:text-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D]'
                      }`}
                    >
                      <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {isCurrentlyActive ? 'वर्तमान में सक्रिय' : '१-टैप तुलना करें'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleQuickGenerateAvatar(profile)}
                        title="नया अवतार जनरेट करें"
                        aria-label={`${profile.name} के लिए नया अवतार जनरेट करें`}
                        className="p-1.5 text-[#645B50] hover:text-[#B83B1D] hover:bg-[#FAF8F4] rounded transition-colors cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setAvatarEditorTarget({
                            type: 'profile',
                            profileId: profile.id,
                            name: profile.name,
                            avatar: profile.avatar,
                          })
                        }
                        title="अवतार चुनें या फ़ोटो अपलोड करें"
                        aria-label={`${profile.name} का अवतार चुनें`}
                        className="p-1.5 text-[#645B50] hover:text-[#B83B1D] hover:bg-[#FAF8F4] rounded transition-colors cursor-pointer"
                      >
                        <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteProfile(profile.id)}
                        aria-label={`${profile.name} को हटाएँ`}
                        className="p-1.5 text-[#8C8175] hover:text-[#9F2B2B] hover:bg-[#FAF8F4] rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      ) : (
        <p className="text-xs text-[#645B50] py-4 text-center bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
          चयनित फ़िल्टर या खोज के अनुरूप कोई सहेजी गई प्रोफ़ाइल नहीं मिली।
        </p>
      )}

      {/* Avatar Assignment & Generation Modal */}
      {avatarEditorTarget && (
        <PartnerAvatarPickerModal
          key={
            avatarEditorTarget.type === 'draft'
              ? `draft-${currentPerson2.name}`
              : `profile-${avatarEditorTarget.profileId}`
          }
          isOpen={true}
          partnerName={
            avatarEditorTarget.type === 'draft'
              ? currentPerson2.name || 'व्यक्ति २'
              : avatarEditorTarget.name
          }
          initialAvatar={
            avatarEditorTarget.type === 'draft'
              ? effectiveDraftAvatar
              : avatarEditorTarget.avatar
          }
          onSave={(nextAvatar) => {
            if (avatarEditorTarget.type === 'draft') {
              setDraftSaveAvatar(nextAvatar);
            } else {
              handleUpdateProfileAvatar(
                avatarEditorTarget.profileId,
                nextAvatar
              );
            }
          }}
          onClose={() => setAvatarEditorTarget(null)}
        />
      )}
    </div>
  );
};
