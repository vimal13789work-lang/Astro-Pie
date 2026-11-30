import React, { useEffect, useMemo, useState } from 'react';
import {
  Baby,
  Bookmark,
  Check,
  Copy,
  RotateCcw,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/indianCities';
import { useUserProfile } from '../context/UserProfileContext';
import { calculateVedicKundali } from '../lib/vedicKundali';
import {
  BabyGender,
  NAKSHATRA_NAMING_LIST,
  VEDIC_BABY_NAMES,
  VedicBabyName,
} from '../data/vedicBabyNames';

const SHORTLIST_STORAGE_KEY = 'surya_panchang_baby_name_shortlist_v1';

type FilterScope = 'exact-pada' | 'full-nakshatra' | 'all-nakshatras';

function loadShortlist(): string[] {
  try {
    const raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export const BabyNameFinderSection: React.FC = () => {
  const { kundali, birthCity, savedProfiles, activeProfileId, selectFamilyProfile } =
    useUserProfile();

  // Optional custom newborn birth input (defaults to active Kundali profile)
  const [useCustomNewborn, setUseCustomNewborn] = useState(false);
  const [newbornDate, setNewbornDate] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [newbornTime, setNewbornTime] = useState('08:30');
  const [newbornCityId, setNewbornCityId] = useState(birthCity.id);

  // Compute target Kundali (either active profile or quick newborn entry)
  const targetKundali = useMemo(() => {
    if (!useCustomNewborn) return kundali;
    const cityObj =
      INDIAN_CITIES.find((c) => c.id === newbornCityId) ?? birthCity;
    return calculateVedicKundali({
      name: 'नवजात शिशु',
      birthDateStr: newbornDate,
      birthTimeStr: newbornTime,
      city: cityObj,
    });
  }, [useCustomNewborn, kundali, newbornDate, newbornTime, newbornCityId, birthCity]);

  // Resolve Nakshatra index (0..26) and Pada (1..4) from targetKundali
  const detectedNakshatraIdx = useMemo(() => {
    const moon = targetKundali.planets.find((p) => p.key === 'moon');
    if (moon) {
      return Math.floor(moon.siderealLon / (360 / 27)) % 27;
    }
    const found = NAKSHATRA_NAMING_LIST.findIndex(
      (n) => n.nameHi === targetKundali.avakahada.janmaNakshatraHi
    );
    return found >= 0 ? found : 0;
  }, [targetKundali]);

  const detectedPada = (
    targetKundali.avakahada.janmaPada >= 1 && targetKundali.avakahada.janmaPada <= 4
      ? targetKundali.avakahada.janmaPada
      : 1
  ) as 1 | 2 | 3 | 4;

  const detectedSyllableHi =
    targetKundali.avakahada.nameSyllableHi ||
    NAKSHATRA_NAMING_LIST[detectedNakshatraIdx].syllables[detectedPada - 1];

  // Filter controls
  const [scope, setScope] = useState<FilterScope>('exact-pada');
  const [manualNakshatraIdx, setManualNakshatraIdx] = useState<number | null>(null);
  const [manualPada, setManualPada] = useState<1 | 2 | 3 | 4 | null>(null);
  const [genderFilter, setGenderFilter] = useState<'all' | BabyGender>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showShortlistOnly, setShowShortlistOnly] = useState(false);

  const [shortlistIds, setShortlistIds] = useState<string[]>(() => loadShortlist());
  const [copiedShortlist, setCopiedShortlist] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [shortlistIds]);

  const activeNakshatraIdx = manualNakshatraIdx ?? detectedNakshatraIdx;
  const activePada = manualPada ?? detectedPada;
  const activeNakshatraMeta = NAKSHATRA_NAMING_LIST[activeNakshatraIdx];
  const activeSyllableHi = activeNakshatraMeta.syllables[activePada - 1];

  const isManualOverride = manualNakshatraIdx !== null || manualPada !== null;

  const toggleShortlist = (id: string) => {
    setShortlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredNames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return VEDIC_BABY_NAMES.filter((entry) => {
      if (showShortlistOnly && !shortlistIds.includes(entry.id)) {
        return false;
      }

      if (!showShortlistOnly) {
        if (scope === 'exact-pada') {
          if (
            entry.nakshatraIndex !== activeNakshatraIdx ||
            entry.pada !== activePada
          ) {
            return false;
          }
        } else if (scope === 'full-nakshatra') {
          if (entry.nakshatraIndex !== activeNakshatraIdx) {
            return false;
          }
        }
      }

      if (genderFilter !== 'all') {
        if (genderFilter === 'unisex') {
          if (entry.gender !== 'unisex') return false;
        } else {
          // Include unisex names alongside boy/girl selections for richer results
          if (entry.gender !== genderFilter && entry.gender !== 'unisex') {
            return false;
          }
        }
      }

      if (q) {
        const nakName = NAKSHATRA_NAMING_LIST[entry.nakshatraIndex]?.nameHi ?? '';
        const haystack =
          `${entry.nameHi} ${entry.nameEn} ${entry.syllableHi} ${entry.themeHi} ${entry.meaningHi} ${nakName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    showShortlistOnly,
    shortlistIds,
    scope,
    activeNakshatraIdx,
    activePada,
    genderFilter,
    searchQuery,
  ]);

  const shortlistedEntries = useMemo(
    () => VEDIC_BABY_NAMES.filter((n) => shortlistIds.includes(n.id)),
    [shortlistIds]
  );

  const handleCopyShortlist = async () => {
    if (shortlistedEntries.length === 0) return;
    const lines = [
      `सूर्य पंचांग — वैदिक नामकरण संस्कार (पसंदीदा नाम सूची)`,
      `जन्म नक्षत्र: ${activeNakshatraMeta.nameHi} · चरण ${activePada} · शुभ नामाक्षर: “${activeSyllableHi}”`,
      '',
      ...shortlistedEntries.map(
        (n, idx) =>
          `${idx + 1}. ${n.nameHi} (${n.nameEn}) [${n.syllableHi}] — ${n.meaningHi}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedShortlist(true);
      window.setTimeout(() => setCopiedShortlist(false), 2600);
    } catch {
      // fallback ignored gracefully
    }
  };

  const genderLabelHi = (g: BabyGender) =>
    g === 'boy' ? 'बालक' : g === 'girl' ? 'बालिका' : 'दोनों (Unisex)';

  return (
    <section
      id="baby-name-finder"
      aria-labelledby="baby-name-finder-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8 space-y-6"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-semibold text-[#B83B1D] flex items-center gap-1.5">
            <Baby className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>वैदिक नामकरण संस्कार · २७ नक्षत्र एवं १०८ चरण नामाक्षर कोष</span>
          </p>
          <h2
            id="baby-name-finder-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            वैदिक शिशु नाम खोजक (नामकरण संस्कार)
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            जन्म कुंडली के सटीक जन्म नक्षत्र व चरण (पाद) से प्राप्त शुभ नामाक्षर के अनुसार अर्थपूर्ण संस्कृत व हिंदी नाम खोजें और परिवार हेतु पसंदीदा सूची सहेजें।
          </p>
        </div>

        {/* Source Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setUseCustomNewborn(false);
              setManualNakshatraIdx(null);
              setManualPada(null);
            }}
            className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              !useCustomNewborn
                ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            सक्रिय कुंडली प्रोफ़ाइल से
          </button>
          <button
            type="button"
            onClick={() => {
              setUseCustomNewborn(true);
              setManualNakshatraIdx(null);
              setManualPada(null);
            }}
            className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              useCustomNewborn
                ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
            }`}
          >
            नवजात शिशु का नया जन्म समय दर्ज करें
          </button>
        </div>
      </div>

      {/* Quick Family Profile Switcher (if multiple family profiles exist and not in custom newborn mode) */}
      {!useCustomNewborn && savedProfiles.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#645B50] font-medium inline-flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>परिवार प्रोफ़ाइल:</span>
          </span>
          {savedProfiles.map((member) => {
            const active = member.id === activeProfileId;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  selectFamilyProfile(member.id);
                  setManualNakshatraIdx(null);
                  setManualPada(null);
                }}
                className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4] font-semibold'
                    : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {member.name} ({member.relationHi})
              </button>
            );
          })}
        </div>
      )}

      {/* Optional Custom Newborn Birth Date/Time/City Input Bar */}
      {useCustomNewborn && (
        <div className="p-4 bg-[#FAF8F4] border border-[#D9C7B4] rounded-md grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="newborn-birth-date"
              className="block text-xs font-medium text-[#645B50] mb-1"
            >
              शिशु की जन्म तिथि
            </label>
            <input
              id="newborn-birth-date"
              type="date"
              value={newbornDate}
              onChange={(e) => setNewbornDate(e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="newborn-birth-time"
              className="block text-xs font-medium text-[#645B50] mb-1"
            >
              शिशु का जन्म समय
            </label>
            <input
              id="newborn-birth-time"
              type="time"
              value={newbornTime}
              onChange={(e) => setNewbornTime(e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="newborn-birth-city"
              className="block text-xs font-medium text-[#645B50] mb-1"
            >
              जन्म स्थान
            </label>
            <select
              id="newborn-birth-city"
              value={newbornCityId}
              onChange={(e) => setNewbornCityId(e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none"
            >
              {INDIAN_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.nameHi} ({city.stateHi})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* AUTO-DETECTED NAKSHATRA & SYLLABLE SPOTLIGHT CARD */}
      <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-lg bg-[#B83B1D] text-[#FAF8F4] flex flex-col items-center justify-center shrink-0">
            <span className="text-[10px] opacity-85">नामाक्षर</span>
            <span className="font-display text-3xl leading-none mt-0.5">
              {activeSyllableHi}
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#B83B1D]">
              {isManualOverride
                ? 'चयनित नक्षत्र एवं चरण'
                : `${useCustomNewborn ? 'नवजात शिशु' : targetKundali.name} का जन्म नक्षत्र (स्वतः गणना)`}
            </p>
            <h3 className="font-display text-xl sm:text-2xl text-[#1C1814]">
              {activeNakshatraMeta.nameHi} नक्षत्र · चरण {activePada}
            </h3>
            <p className="text-xs text-[#645B50]">
              अधिष्ठाता देव: <strong className="text-[#1C1814]">{activeNakshatraMeta.deityHi}</strong>{' '}
              · राशि: <strong className="text-[#1C1814]">{activeNakshatraMeta.rashiHintHi}</strong>
            </p>
          </div>
        </div>

        {/* 4 Pada Syllable Quick-Switchers */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#645B50]">
              {activeNakshatraMeta.nameHi} के चारों चरणों के अक्षर:
            </span>
            {isManualOverride && (
              <button
                type="button"
                onClick={() => {
                  setManualNakshatraIdx(null);
                  setManualPada(null);
                  setScope('exact-pada');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B83B1D] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>जन्म अक्षर पर लौटें ({detectedSyllableHi})</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeNakshatraMeta.syllables.map((syl, pIdx) => {
              const pNum = (pIdx + 1) as 1 | 2 | 3 | 4;
              const isCurrent = activePada === pNum && scope === 'exact-pada';
              return (
                <button
                  key={`${activeNakshatraMeta.index}-${pNum}`}
                  type="button"
                  onClick={() => {
                    setManualNakshatraIdx(activeNakshatraIdx);
                    setManualPada(pNum);
                    setScope('exact-pada');
                    setShowShortlistOnly(false);
                  }}
                  className={`px-3 py-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4] font-semibold'
                      : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                  }`}
                >
                  चरण {pNum}: <strong className="text-sm">{syl}</strong>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="md:col-span-4 relative">
          <Search
            className="w-4 h-4 text-[#8A7E70] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="नाम, अक्षर, अर्थ या भाव (जैसे शिव, ज्ञान) खोजें..."
            className="w-full min-h-[40px] pl-9 pr-8 py-2 text-xs bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="खोज साफ़ करें"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A7E70] hover:text-[#1C1814] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Scope Selector */}
        <div className="md:col-span-4 flex flex-wrap items-center gap-1.5">
          {[
            { id: 'exact-pada' as FilterScope, labelHi: `केवल “${activeSyllableHi}”` },
            { id: 'full-nakshatra' as FilterScope, labelHi: 'पूरा नक्षत्र (४ अक्षर)' },
            { id: 'all-nakshatras' as FilterScope, labelHi: 'सभी २७ नक्षत्र' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setScope(opt.id);
                setShowShortlistOnly(false);
              }}
              className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                !showShortlistOnly && scope === opt.id
                  ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              {opt.labelHi}
            </button>
          ))}
        </div>

        {/* Gender + Nakshatra Dropdown */}
        <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-2">
          <div className="inline-flex items-center p-0.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
            {(
              [
                { id: 'all', label: 'सभी' },
                { id: 'boy', label: 'बालक' },
                { id: 'girl', label: 'बालिका' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGenderFilter(g.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  genderFilter === g.id
                    ? 'bg-[#B83B1D] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <select
            aria-label="अन्य नक्षत्र चुनें"
            value={activeNakshatraIdx}
            onChange={(e) => {
              const idx = Number(e.target.value);
              setManualNakshatraIdx(idx);
              setManualPada(1);
              setScope('full-nakshatra');
              setShowShortlistOnly(false);
            }}
            className="px-2.5 py-2 min-h-[36px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none cursor-pointer"
          >
            {NAKSHATRA_NAMING_LIST.map((nak) => (
              <option key={nak.index} value={nak.index}>
                {nak.index + 1}. {nak.nameHi} ({nak.syllables.join(', ')})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SHORTLIST STATUS BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-[#E4DDD1]">
        <span className="text-[#645B50]">
          प्रदर्शित नाम:{' '}
          <strong className="font-mono text-[#1C1814]">{filteredNames.length}</strong>{' '}
          {showShortlistOnly && '(पसंदीदा सूची)'}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowShortlistOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-medium transition-colors cursor-pointer ${
              showShortlistOnly
                ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>पसंदीदा नाम ({shortlistIds.length})</span>
          </button>

          {shortlistedEntries.length > 0 && (
            <button
              type="button"
              onClick={() => void handleCopyShortlist()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] font-medium transition-colors cursor-pointer"
            >
              {copiedShortlist ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                  <span className="text-[#1B6B46]">सूची कॉपी हुई</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>पसंदीदा सूची कॉपी करें</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* NAMES GRID */}
      {filteredNames.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNames.map((entry: VedicBabyName) => {
            const isSaved = shortlistIds.includes(entry.id);
            const nakMeta = NAKSHATRA_NAMING_LIST[entry.nakshatraIndex];
            return (
              <article
                key={entry.id}
                className={`p-4 rounded-lg border flex flex-col justify-between gap-3 transition-colors ${
                  isSaved
                    ? 'bg-[#FDF5EC] border-[#B83B1D]'
                    : 'bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#C9BFA9]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-xl text-[#1C1814] leading-snug">
                        {entry.nameHi}
                      </h4>
                      <p className="text-xs font-medium text-[#645B50]">
                        {entry.nameEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleShortlist(entry.id)}
                      aria-label={
                        isSaved
                          ? `${entry.nameHi} को पसंदीदा से हटाएँ`
                          : `${entry.nameHi} को पसंदीदा में जोड़ें`
                      }
                      className={`p-2 rounded-md border transition-colors cursor-pointer shrink-0 ${
                        isSaved
                          ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#B83B1D]'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={isSaved ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-xs text-[#4A433B] leading-relaxed">
                    {entry.meaningHi}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
                  <span>
                    अक्षर <strong className="text-[#B83B1D]">“{entry.syllableHi}”</strong> ·{' '}
                    {nakMeta?.nameHi} (च.{entry.pada})
                  </span>
                  <span className="font-medium text-[#1C1814]">
                    {genderLabelHi(entry.gender)} · {entry.themeHi}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-3">
          <Sparkles className="w-6 h-6 text-[#B83B1D] mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-[#1C1814]">
            इस फ़िल्टर संयोजन में कोई नाम नहीं मिला।
          </p>
          <p className="text-xs text-[#645B50]">
            अधिक विकल्प देखने के लिए ‘पूरा नक्षत्र (४ अक्षर)’ या ‘सभी २७ नक्षत्र’ चुनें अथवा खोज शब्द बदलें।
          </p>
          <button
            type="button"
            onClick={() => {
              setScope('full-nakshatra');
              setGenderFilter('all');
              setSearchQuery('');
              setShowShortlistOnly(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#B83B1D] text-[#FAF8F4] rounded-md cursor-pointer"
          >
            <span>पूरे नक्षत्र के नाम देखें</span>
          </button>
        </div>
      )}
    </section>
  );
};
