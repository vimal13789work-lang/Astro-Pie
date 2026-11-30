import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BookText,
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Search,
  Sparkles,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { PoojaTimerCard, RitualTimerSnapshot } from './PoojaTimerCard';
import { SankalpGeneratorCard } from './SankalpGeneratorCard';
import {
  BhaktiAudioRecitationBar,
  BhaktiRecitationHandle,
} from './BhaktiAudioRecitationBar';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  BHAKTI_CATEGORY_TABS,
  BHAKTI_ENTRIES,
  BhaktiCategoryId,
  BhaktiEntry,
  DeityFilterId,
} from '../data/bhaktiLibrary';

const STORAGE_FAVORITES_KEY = 'surya_panchang_bhakti_favorites_v1';
const STORAGE_FONT_SIZE_KEY = 'surya_panchang_bhakti_fontsize_v1';

type ConcreteDeityGroup = Exclude<DeityFilterId, 'all'>;

const SHORT_CATEGORY_LABELS: Record<BhaktiCategoryId, string> = {
  aarti: 'आरती',
  stuti: 'स्तुति व स्तोत्र',
  chalisa: 'चालीसा',
  mantra: 'मंत्र व श्लोक',
  katha: 'कथाएँ',
  pooja: 'पूजा विधि',
};

const DEITY_ACCORDION_META: {
  id: ConcreteDeityGroup;
  titleHi: string;
  subtitleHi: string;
}[] = [
  {
    id: 'ganesh',
    titleHi: 'भगवान श्री गणेश',
    subtitleHi: 'विघ्नहर्ता · शुभ आरंभ एवं सिद्धि उपासना',
  },
  {
    id: 'shiva',
    titleHi: 'भगवान श्री शिव',
    subtitleHi: 'महादेव · रुद्र · लिङ्गाष्टकम् एवं कालभैरव',
  },
  {
    id: 'devi',
    titleHi: 'माँ दुर्गा, लक्ष्मी, सरस्वती एवं शक्ति',
    subtitleHi: 'दुर्गा · महालक्ष्मी · सरस्वती · गंगा · तुलसी एवं संतोषी माता',
  },
  {
    id: 'vishnu-ram-krishna',
    titleHi: 'भगवान विष्णु, श्रीराम एवं श्रीकृष्ण',
    subtitleHi: 'नारायण · श्रीराम · श्रीकृष्ण · सत्यनारायण · गुरु व कर्मकांड',
  },
  {
    id: 'hanuman',
    titleHi: 'श्री संकटमोचन हनुमान जी',
    subtitleHi: 'बल · बुद्धि · रक्षा एवं बाधा निवारण',
  },
  {
    id: 'navagraha',
    titleHi: 'सूर्य देव, नवग्रह एवं नक्षत्र',
    subtitleHi: 'सूर्य · शनि · बृहस्पति · नवग्रह शांति एवं खगोल कथाएँ',
  },
];

const WEEKDAY_AARTI_SCHEDULE: {
  dayIndex: number;
  dayHi: string;
  deityHi: string;
  aartis: { id: string; labelHi: string }[];
}[] = [
  {
    dayIndex: 1,
    dayHi: 'सोमवार',
    deityHi: 'भगवान शिव',
    aartis: [{ id: 'aarti-shiva', labelHi: 'ॐ जय शिव ओंकारा' }],
  },
  {
    dayIndex: 2,
    dayHi: 'मंगलवार',
    deityHi: 'हनुमान व माँ अम्बे',
    aartis: [
      { id: 'aarti-hanuman', labelHi: 'हनुमान लला की' },
      { id: 'aarti-durga', labelHi: 'जय अम्बे गौरी' },
    ],
  },
  {
    dayIndex: 3,
    dayHi: 'बुधवार',
    deityHi: 'श्री गणेश',
    aartis: [{ id: 'aarti-ganesh', labelHi: 'जय गणेश देवा' }],
  },
  {
    dayIndex: 4,
    dayHi: 'गुरुवार',
    deityHi: 'बृहस्पति / विष्णु',
    aartis: [
      { id: 'aarti-brihaspati', labelHi: 'जय बृहस्पति देवा' },
      { id: 'aarti-vishnu', labelHi: 'ॐ जय जगदीश हरे' },
    ],
  },
  {
    dayIndex: 5,
    dayHi: 'शुक्रवार',
    deityHi: 'लक्ष्मी व संतोषी माँ',
    aartis: [
      { id: 'aarti-lakshmi', labelHi: 'ॐ जय लक्ष्मी माता' },
      { id: 'aarti-santoshi', labelHi: 'जय संतोषी माता' },
    ],
  },
  {
    dayIndex: 6,
    dayHi: 'शनिवार',
    deityHi: 'हनुमान व शनि देव',
    aartis: [
      { id: 'aarti-hanuman', labelHi: 'हनुमान लला की' },
      { id: 'aarti-shani', labelHi: 'जय श्री शनिदेव' },
    ],
  },
  {
    dayIndex: 0,
    dayHi: 'रविवार',
    deityHi: 'सूर्य देव',
    aartis: [
      { id: 'aarti-surya', labelHi: 'ॐ जय सूर्य भगवान' },
      { id: 'aarti-surya-kashyap', labelHi: 'जय कश्यप नन्दन' },
    ],
  },
];

interface BhaktiPoojaSectionProps {
  panchang: PanchangData;
  activeCategory: BhaktiCategoryId;
  onChangeCategory: (category: BhaktiCategoryId) => void;
  activeEntryId?: string | null;
  onChangeEntryId?: (entryId: string | null) => void;
  sankalpTrigger?: number;
}

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES_KEY);
    if (!raw) return ['aarti-ganesh', 'chalisa-hanuman'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return ['aarti-ganesh', 'chalisa-hanuman'];
  }
}

function loadFontScale(): 'sm' | 'md' | 'lg' {
  try {
    const raw = localStorage.getItem(STORAGE_FONT_SIZE_KEY);
    if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
  } catch {
    // ignore
  }
  return 'md';
}

function buildEntryCopyText(entry: BhaktiEntry, includeMeanings: boolean): string {
  const lines: string[] = [
    `${entry.titleHi} — ${entry.deityNameHi}`,
    entry.subtitleHi,
  ];
  if (entry.sourceHi) {
    lines.push(`स्रोत / रचयिता: ${entry.sourceHi}`);
  }
  lines.push('');
  for (const s of entry.stanzas) {
    if (s.headingHi) {
      lines.push(s.headingHi);
    }
    for (const l of s.lines) {
      lines.push(l);
    }
    if (includeMeanings && s.meaningHi) {
      lines.push(`भावार्थ: ${s.meaningHi}`);
    }
    lines.push('');
  }
  if (entry.phalaShrutiHi) {
    lines.push(`फलश्रुति: ${entry.phalaShrutiHi}`);
  }
  if (entry.noteHi) {
    lines.push(`विशेष: ${entry.noteHi}`);
  }
  return lines.join('\n').trim();
}

export const BhaktiPoojaSection: React.FC<BhaktiPoojaSectionProps> = ({
  panchang,
  activeCategory,
  onChangeCategory,
  activeEntryId,
  onChangeEntryId,
  sankalpTrigger = 0,
}) => {
  const { isDarkMode, toggleThemeMode } = useAppSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showWeekdaySchedule, setShowWeekdaySchedule] = useState(false);
  const [showRitualTimer, setShowRitualTimer] = useState(false);
  const [showSankalp, setShowSankalp] = useState(false);
  const [timerSnapshot, setTimerSnapshot] = useState<RitualTimerSnapshot>({
    status: 'idle',
    formattedTime: '11:00',
    modeLabelHi: 'मंत्र जप',
  });
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>(() =>
    loadFontScale()
  );

  // Active reader entry (null = compact deity accordion card browser)
  const [internalOpenEntryId, setInternalOpenEntryId] = useState<string | null>(
    () => activeEntryId ?? null
  );
  const openEntryId =
    activeEntryId !== undefined ? activeEntryId : internalOpenEntryId;
  const setOpenEntryId = useCallback(
    (nextId: string | null) => {
      setInternalOpenEntryId(nextId);
      onChangeEntryId?.(nextId);
    },
    [onChangeEntryId]
  );
  const [expandedDeities, setExpandedDeities] = useState<ConcreteDeityGroup[]>([
    'ganesh',
  ]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [japaCount, setJapaCount] = useState<number>(0);
  const [showMeanings, setShowMeanings] = useState<boolean>(true);
  const [showLiturgicalGuide, setShowLiturgicalGuide] = useState<boolean>(false);

  // Hands-Free Auto-Scroll & Focus Mode state
  const [isAutoScrolling, setIsAutoScrolling] = useState<boolean>(false);
  const [autoScrollSpeed, setAutoScrollSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);

  const copyTimerRef = useRef<number | null>(null);
  const sectionTopRef = useRef<HTMLElement | null>(null);
  const focusScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (sankalpTrigger > 0) {
      setShowSankalp(true);
    }
  }, [sankalpTrigger]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FONT_SIZE_KEY, fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const [activeAudioLineIdx, setActiveAudioLineIdx] = useState<number | null>(
    null
  );
  const recitationHandleRef = useRef<BhaktiRecitationHandle | null>(null);
  const activeLineElRef = useRef<HTMLParagraphElement | null>(null);

  const handleRegisterRecitation = useCallback(
    (handle: BhaktiRecitationHandle) => {
      recitationHandleRef.current = handle;
    },
    []
  );

  // Gently keep the currently recited verse line comfortably in view
  useEffect(() => {
    if (activeAudioLineIdx === null) return;
    const el = activeLineElRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeAudioLineIdx]);

  // Stop auto-scroll & clear audio highlight when reader closes or switches entries
  useEffect(() => {
    setIsAutoScrolling(false);
    setActiveAudioLineIdx(null);
    if (!openEntryId) {
      setIsFocusMode(false);
    }
  }, [openEntryId]);

  // Lock body scroll & support Escape in Focus Mode
  useEffect(() => {
    if (!isFocusMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFocusMode(false);
        setIsAutoScrolling(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFocusMode]);

  // Smooth requestAnimationFrame hands-free auto-scroller
  useEffect(() => {
    if (!isAutoScrolling || !openEntryId) return;
    let rafId = 0;
    let lastTs = performance.now();
    let carry = 0;

    const pxPerSecond = 26 * autoScrollSpeed;

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      carry += pxPerSecond * dt;

      if (carry >= 1) {
        const delta = Math.floor(carry);
        carry -= delta;

        if (isFocusMode && focusScrollRef.current) {
          const el = focusScrollRef.current;
          const maxTop = el.scrollHeight - el.clientHeight;
          if (el.scrollTop >= maxTop - 2) {
            setIsAutoScrolling(false);
            return;
          }
          el.scrollTop += delta;
        } else {
          const maxDocTop =
            document.documentElement.scrollHeight - window.innerHeight;
          if (window.scrollY >= maxDocTop - 2) {
            setIsAutoScrolling(false);
            return;
          }
          window.scrollBy(0, delta);
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    const stopOnUserInterrupt = () => {
      setIsAutoScrolling(false);
    };

    rafId = window.requestAnimationFrame(step);
    window.addEventListener('wheel', stopOnUserInterrupt, { passive: true });
    window.addEventListener('touchstart', stopOnUserInterrupt, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', stopOnUserInterrupt);
      window.removeEventListener('touchstart', stopOnUserInterrupt);
    };
  }, [isAutoScrolling, autoScrollSpeed, isFocusMode, openEntryId]);

  // Category counts for clean tabular tab labels
  const countByCategory = useMemo(() => {
    const counts: Record<BhaktiCategoryId, number> = {
      aarti: 0,
      stuti: 0,
      chalisa: 0,
      mantra: 0,
      katha: 0,
      pooja: 0,
    };
    for (const e of BHAKTI_ENTRIES) {
      counts[e.category] += 1;
    }
    return counts;
  }, []);

  const todayDayIndex = panchang.date.getDay();

  // Today's primary Aarti quick-open entry
  const todayQuickEntry = useMemo(() => {
    const todaySchedule = WEEKDAY_AARTI_SCHEDULE.find(
      (row) => row.dayIndex === todayDayIndex
    );
    const firstId = todaySchedule?.aartis[0]?.id;
    return (
      BHAKTI_ENTRIES.find((e) => e.id === firstId) ??
      BHAKTI_ENTRIES.find((e) => e.weekdayIndex === todayDayIndex) ??
      BHAKTI_ENTRIES[0]
    );
  }, [todayDayIndex]);

  // Filtered entries across current category (or across all when searching / viewing favorites)
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BHAKTI_ENTRIES.filter((entry) => {
      if (showFavoritesOnly && !favorites.includes(entry.id)) {
        return false;
      }
      if (!q && !showFavoritesOnly && entry.category !== activeCategory) {
        return false;
      }
      if (q) {
        const hay = `${entry.titleHi} ${entry.subtitleHi} ${entry.deityNameHi} ${entry.keywords}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [activeCategory, searchQuery, showFavoritesOnly, favorites]);

  // Group filtered entries by deity in canonical order
  const groupedDeities = useMemo(() => {
    return DEITY_ACCORDION_META.map((meta) => ({
      ...meta,
      items: filteredEntries.filter((e) => e.deityGroup === meta.id),
    })).filter((g) => g.items.length > 0);
  }, [filteredEntries]);

  // Keep at least the first matching deity expanded when switching categories
  useEffect(() => {
    if (groupedDeities.length === 0) return;
    if (searchQuery.trim() || showFavoritesOnly) {
      setExpandedDeities(groupedDeities.map((g) => g.id));
      return;
    }
    setExpandedDeities((prev) => {
      const stillVisible = prev.filter((id) =>
        groupedDeities.some((g) => g.id === id)
      );
      return stillVisible.length > 0 ? stillVisible : [groupedDeities[0].id];
    });
  }, [activeCategory, searchQuery, showFavoritesOnly, groupedDeities]);

  const activeEntry = useMemo(() => {
    if (!openEntryId) return null;
    return BHAKTI_ENTRIES.find((e) => e.id === openEntryId) ?? null;
  }, [openEntryId]);

  // Flat ordered list matching visual accordion order for Prev / Next inside reader
  const orderedVisibleEntries = useMemo(
    () => groupedDeities.flatMap((g) => g.items),
    [groupedDeities]
  );

  const activeIndex = activeEntry
    ? orderedVisibleEntries.findIndex((e) => e.id === activeEntry.id)
    : -1;
  const isFav = activeEntry ? favorites.includes(activeEntry.id) : false;
  const activeHasMeanings = useMemo(
    () => Boolean(activeEntry?.stanzas.some((s) => Boolean(s.meaningHi))),
    [activeEntry]
  );
  const activeHasLiturgicalDetails = Boolean(
    activeEntry?.vidhiTipHi ||
      (activeEntry?.poojaSamagriHi && activeEntry.poojaSamagriHi.length > 0)
  );

  const allExpanded =
    groupedDeities.length > 0 &&
    groupedDeities.every((g) => expandedDeities.includes(g.id));

  const handleToggleDeityAccordion = (id: ConcreteDeityGroup) => {
    setExpandedDeities((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleToggleAllAccordions = () => {
    if (allExpanded) {
      setExpandedDeities([]);
    } else {
      setExpandedDeities(groupedDeities.map((g) => g.id));
    }
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectCategory = (catId: BhaktiCategoryId) => {
    setShowFavoritesOnly(false);
    setOpenEntryId(null);
    onChangeCategory(catId);
  };

  const handleOpenEntry = (entry: BhaktiEntry, switchCategory = false) => {
    if (switchCategory) {
      setShowFavoritesOnly(false);
      setSearchQuery('');
      onChangeCategory(entry.category);
    }
    setOpenEntryId(entry.id);
    setJapaCount(0);
    setShowLiturgicalGuide(false);
    setExpandedDeities((prev) =>
      prev.includes(entry.deityGroup) ? prev : [...prev, entry.deityGroup]
    );
    window.requestAnimationFrame(() => {
      sectionTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleCopyEntry = async (entry: BhaktiEntry) => {
    const text = buildEntryCopyText(entry, showMeanings);
    let copiedOk = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }
    if (!copiedOk) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore fallback failure
      }
    }
    setCopiedId(entry.id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2200);
  };

  const verseSizeClass =
    fontScale === 'lg'
      ? 'text-lg sm:text-[19px] leading-[1.95]'
      : fontScale === 'sm'
      ? 'text-sm leading-[1.8]'
      : 'text-[15px] sm:text-base leading-[1.9]';

  return (
    <section
      ref={sectionTopRef}
      id="bhakti-sangrah"
      aria-label="पूजा-पाठ संग्रह"
      className="space-y-4 scroll-mt-24"
    >
      {/* 1. Compact Unified Control Bar (Categories + Search + Quick Utilities) */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-3 sm:p-4 space-y-3">
        {/* Row 1: Category Tabs + Today / Schedule / Favorites */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E4DDD1]">
          <div
            role="tablist"
            aria-label="पूजा-पाठ श्रेणी"
            className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-full"
          >
            {BHAKTI_CATEGORY_TABS.map((cat) => {
              const isSelected = !showFavoritesOnly && activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#B83B1D] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:text-[#1C1814] hover:bg-[#FAF8F4]'
                  }`}
                >
                  <span>{SHORT_CATEGORY_LABELS[cat.id]}</span>
                  <span
                    className={`ml-1 font-mono text-[11px] tabular-nums ${
                      isSelected ? 'text-[#FAF8F4]/80' : 'text-[#645B50]/80'
                    }`}
                  >
                    {countByCategory[cat.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenEntry(todayQuickEntry, true)}
              title={`आज (${panchang.weekdayHi}) की प्रमुख आरती खोलें`}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>आज ({panchang.weekdayHi})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSankalp((prev) => !prev)}
              aria-expanded={showSankalp}
              title="आज के पंचांग, आपके नाम व गोत्र से पूजा संकल्प तैयार करें"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showSankalp
                  ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>संकल्प</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRitualTimer((prev) => !prev)}
              aria-expanded={showRitualTimer}
              title="दैनिक मंत्र जप व ध्यान टाइमर खोलें"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showRitualTimer || timerSnapshot.status === 'running'
                  ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                  : timerSnapshot.status === 'completed'
                  ? 'bg-[#EAF3EE] border-[#1B6B46]/50 text-[#1B6B46]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              <Timer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {timerSnapshot.status === 'running' || timerSnapshot.status === 'paused' ? (
                  <span className="font-mono tabular-nums">
                    {timerSnapshot.formattedTime}
                  </span>
                ) : (
                  'टाइमर'
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowWeekdaySchedule((prev) => !prev)}
              aria-expanded={showWeekdaySchedule}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showWeekdaySchedule
                  ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>वार सारणी</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly((prev) => !prev);
                setOpenEntryId(null);
              }}
              aria-pressed={showFavoritesOnly}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showFavoritesOnly
                  ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 shrink-0 ${
                  showFavoritesOnly ? 'fill-[#FAF8F4]' : ''
                }`}
                aria-hidden="true"
              />
              <span>प्रिय</span>
              <span className="font-mono text-[11px] tabular-nums">
                {favorites.length}
              </span>
            </button>
          </div>
        </div>

        {/* Row 2: Search Box + Deity Quick Jump / Expand-Collapse Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="w-3.5 h-3.5 text-[#645B50] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (openEntryId) setOpenEntryId(null);
              }}
              placeholder="खोजें — आरती, स्तोत्र, मंत्र, चालीसा, श्लोक..."
              aria-label="आरती, स्तुति, स्तोत्र, मंत्र, चालीसा या पूजा विधि खोजें"
              className="w-full pl-8 pr-8 py-1.5 min-h-[36px] text-xs sm:text-sm bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] placeholder:text-[#645B50] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="खोज साफ़ करें"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#645B50] hover:text-[#1C1814] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Right Context Controls: Expand/Collapse All (in catalog) OR Back to Catalog (in reader) */}
          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs shrink-0">
            {!activeEntry ? (
              <>
                <span className="text-[#645B50] font-mono tabular-nums">
                  {groupedDeities.length} देव वर्ग · {filteredEntries.length} पाठ
                </span>
                {groupedDeities.length > 1 && (
                  <button
                    type="button"
                    onClick={handleToggleAllAccordions}
                    className="px-2.5 py-1.5 min-h-[32px] font-medium text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {allExpanded ? 'सभी संक्षिप्त करें' : 'सभी खोलें'}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setOpenEntryId(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>देवता सूची पर लौटें</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Compact 7-Day Weekday Aarti Drawer */}
        {showWeekdaySchedule && (
          <div className="pt-3 border-t border-[#E4DDD1]">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {WEEKDAY_AARTI_SCHEDULE.map((row) => {
                const isTodayRow = row.dayIndex === todayDayIndex;
                return (
                  <div
                    key={row.dayHi}
                    className={`p-2 rounded-md border text-xs space-y-1 ${
                      isTodayRow
                        ? 'bg-[#FDF6F4] border-[#B83B1D]/50'
                        : 'bg-[#FAF8F4] border-[#E4DDD1]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span
                        className={`font-semibold ${
                          isTodayRow ? 'text-[#B83B1D]' : 'text-[#1C1814]'
                        }`}
                      >
                        {row.dayHi}
                      </span>
                      {isTodayRow && (
                        <span className="text-[10px] font-semibold text-[#B83B1D]">
                          आज
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {row.aartis.map((aartiBtn) => {
                        const targetEntry = BHAKTI_ENTRIES.find(
                          (e) => e.id === aartiBtn.id
                        );
                        if (!targetEntry) return null;
                        const isCurrent = activeEntry?.id === targetEntry.id;
                        return (
                          <button
                            key={`${row.dayHi}-${aartiBtn.id}`}
                            type="button"
                            onClick={() => {
                              handleOpenEntry(targetEntry, true);
                              setShowWeekdaySchedule(false);
                            }}
                            className={`text-left text-[11px] truncate cursor-pointer transition-colors hover:underline underline-offset-2 ${
                              isCurrent
                                ? 'text-[#B83B1D] font-semibold'
                                : 'text-[#645B50] hover:text-[#1C1814]'
                            }`}
                          >
                            {aartiBtn.labelHi}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 1A. Personalized Live Panchang Pooja Sankalp Generator */}
      <SankalpGeneratorCard
        panchang={panchang}
        isOpen={showSankalp}
        onClose={() => setShowSankalp(false)}
      />

      {/* 1B. Persistent Ritual Timer (Expands on demand or stays as slim live strip while running) */}
      <PoojaTimerCard
        selectedDate={panchang.date}
        isOpen={showRitualTimer}
        onToggleOpen={() => setShowRitualTimer((prev) => !prev)}
        onClose={() => setShowRitualTimer(false)}
        onSnapshotChange={setTimerSnapshot}
      />

      {/* 2A. FOCUSED READING CANVAS (opens cleanly on card click) */}
      {activeEntry ? (
        <article
          aria-live="polite"
          className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
        >
          {/* Compact Reader Header & Controls */}
          <div className="px-4 sm:px-6 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-2.5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-[#645B50] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="font-semibold text-[#B83B1D]">
                    {activeEntry.deityNameHi}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeEntry.bestDayHi}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeEntry.readTimeHi}</span>
                </p>
                <h2 className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug">
                  {activeEntry.titleHi}
                </h2>
                {activeEntry.sourceHi && (
                  <p className="mt-0.5 text-xs text-[#645B50]">
                    {activeEntry.sourceHi}
                  </p>
                )}
              </div>

              {/* Compact Utility Controls */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {activeHasMeanings && (
                  <button
                    type="button"
                    onClick={() => setShowMeanings((prev) => !prev)}
                    aria-pressed={showMeanings}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      showMeanings
                        ? 'bg-[#EAF3EE] border-[#1B6B46]/40 text-[#1B6B46]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D]'
                    }`}
                  >
                    <BookText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>भावार्थ</span>
                  </button>
                )}

                {activeHasLiturgicalDetails && (
                  <button
                    type="button"
                    onClick={() => setShowLiturgicalGuide((prev) => !prev)}
                    aria-expanded={showLiturgicalGuide}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      showLiturgicalGuide
                        ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>विधि</span>
                  </button>
                )}

                <div
                  role="group"
                  aria-label="अक्षर आकार"
                  className="inline-flex items-center border border-[#E4DDD1] bg-[#FFFFFF] rounded overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setFontScale((prev) => (prev === 'lg' ? 'md' : 'sm'))
                    }
                    disabled={fontScale === 'sm'}
                    aria-label="अक्षर छोटे करें"
                    className="px-2 py-1.5 min-h-[34px] text-xs text-[#1C1814] hover:bg-[#FAF8F4] disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <span className="px-1.5 text-[11px] font-medium text-[#645B50] border-x border-[#E4DDD1]">
                    अ
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFontScale((prev) => (prev === 'sm' ? 'md' : 'lg'))
                    }
                    disabled={fontScale === 'lg'}
                    aria-label="अक्षर बड़े करें"
                    className="px-2 py-1.5 min-h-[34px] text-xs text-[#1C1814] hover:bg-[#FAF8F4] disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>

                {/* Hands-Free Auto-Scroll Controls */}
                <div
                  role="group"
                  aria-label="स्वतः स्क्रॉल पाठ नियंत्रण"
                  className="inline-flex items-center border border-[#E4DDD1] bg-[#FFFFFF] rounded overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setIsAutoScrolling((prev) => !prev)}
                    aria-pressed={isAutoScrolling}
                    title={
                      isAutoScrolling
                        ? 'स्वतः स्क्रॉल रोकें'
                        : 'हैंड्स-फ़्री स्वतः स्क्रॉल प्रारंभ करें'
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isAutoScrolling
                        ? 'bg-[#B83B1D] text-[#FAF8F4]'
                        : 'text-[#1C1814] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    {isAutoScrolling ? (
                      <>
                        <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>रोकें</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>स्वतः स्क्रॉल</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAutoScrollSpeed((prev) =>
                        prev === 0.5 ? 1 : prev === 1 ? 1.5 : 0.5
                      )
                    }
                    title="स्क्रॉल गति बदलें (0.5x / 1x / 1.5x)"
                    aria-label={`स्क्रॉल गति ${autoScrollSpeed}x — बदलने के लिए क्लिक करें`}
                    className="px-2 py-1.5 min-h-[34px] text-[11px] font-mono tabular-nums font-semibold text-[#645B50] hover:text-[#1C1814] border-l border-[#E4DDD1] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    {autoScrollSpeed}x
                  </button>
                </div>

                {/* Fullscreen Focus Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setIsFocusMode(true)}
                  title="एकाग्र पाठ (फ़ुलस्क्रीन मोड) खोलें"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>एकाग्र पाठ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleFavorite(activeEntry.id)}
                  aria-pressed={isFav}
                  aria-label={isFav ? 'सहेजा गया' : 'सहेजें'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    isFav
                      ? 'bg-[#FCEEE9] border-[#B83B1D] text-[#B83B1D]'
                      : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 shrink-0 ${isFav ? 'fill-[#B83B1D]' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyEntry(activeEntry)}
                  aria-label="पाठ कॉपी करें"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedId === activeEntry.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                      <span className="text-[#1B6B46]">कॉपी</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
                      <span>कॉपी</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* On-demand Vidhi & Pooja Samagri Drawer */}
            {activeHasLiturgicalDetails && showLiturgicalGuide && (
              <div className="pt-3 border-t border-[#E4DDD1] grid grid-cols-1 md:grid-cols-12 gap-3 text-xs leading-relaxed">
                {activeEntry.vidhiTipHi && (
                  <div className="md:col-span-7 space-y-0.5">
                    <p className="font-semibold text-[#1C1814]">पाठ एवं पूजन विधि</p>
                    <p className="text-[#645B50]">{activeEntry.vidhiTipHi}</p>
                  </div>
                )}
                {activeEntry.poojaSamagriHi &&
                  activeEntry.poojaSamagriHi.length > 0 && (
                    <div
                      className={
                        activeEntry.vidhiTipHi
                          ? 'md:col-span-5 space-y-0.5'
                          : 'md:col-span-12 space-y-0.5'
                      }
                    >
                      <p className="font-semibold text-[#1C1814]">आवश्यक सामग्री</p>
                      <p className="text-[#645B50]">
                        {activeEntry.poojaSamagriHi.join(' · ')}
                      </p>
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Gemini AI Audio Recitation Bar with Synchronized Verse Highlighting */}
          <BhaktiAudioRecitationBar
            entry={activeEntry}
            onActiveLineChange={setActiveAudioLineIdx}
            onRegisterHandle={handleRegisterRecitation}
          />

          {/* Compact Inline Japa Counter (Mantra entries) */}
          {activeEntry.japaTarget && (
            <div className="px-4 sm:px-6 py-2.5 bg-[#F3EFE7]/75 border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-semibold text-[#1C1814] whitespace-nowrap">
                  जप गणना
                </span>
                <div className="w-28 sm:w-44 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1B6B46] rounded-full transition-[width] duration-200"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((japaCount / activeEntry.japaTarget) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <span className="font-mono text-xs font-bold tabular-nums text-[#1C1814]">
                  {japaCount}/{activeEntry.japaTarget}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setJapaCount((c) => c + 1)}
                  className="px-3.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  +१ जप
                </button>
                {japaCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setJapaCount(0)}
                    aria-label="जप गणना शून्य करें"
                    className="p-1.5 min-h-[34px] bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Serene Archival Reading Body with Synchronized Line Highlighting */}
          <div className="px-4 sm:px-8 py-6 space-y-5 max-w-3xl mx-auto">
            {(() => {
              let globalLineCursor = 0;
              return activeEntry.stanzas.map((stanza, idx) => {
                const stanzaStartIdx = globalLineCursor;
                globalLineCursor += stanza.lines.length;
                const stanzaHasActiveLine =
                  activeAudioLineIdx !== null &&
                  activeAudioLineIdx >= stanzaStartIdx &&
                  activeAudioLineIdx < stanzaStartIdx + stanza.lines.length;

                return (
                  <div
                    key={idx}
                    className={`${
                      idx > 0 ? 'pt-4 border-t border-[#E4DDD1]/75' : ''
                    } transition-colors ${
                      stanzaHasActiveLine ? 'rounded-md' : ''
                    }`}
                  >
                    {stanza.headingHi && (
                      <h3 className="mb-2 text-xs font-semibold text-[#B83B1D]">
                        {stanza.headingHi}
                      </h3>
                    )}

                    <div
                      className={`space-y-1 text-[#1C1814] ${
                        activeEntry.category === 'katha' ||
                        activeEntry.category === 'pooja'
                          ? `${verseSizeClass} font-normal`
                          : `${verseSizeClass} font-display tracking-wide`
                      }`}
                    >
                      {stanza.lines.map((line, lineIdx) => {
                        const thisGlobalIdx = stanzaStartIdx + lineIdx;
                        const isHighlighted = activeAudioLineIdx === thisGlobalIdx;
                        const canClickSeek =
                          recitationHandleRef.current?.isLoaded ||
                          activeAudioLineIdx !== null;
                        return (
                          <p
                            key={lineIdx}
                            ref={
                              isHighlighted && !isFocusMode
                                ? activeLineElRef
                                : undefined
                            }
                            onClick={() => {
                              if (recitationHandleRef.current?.isLoaded) {
                                recitationHandleRef.current.seekToGlobalLine(
                                  thisGlobalIdx
                                );
                              }
                            }}
                            title={
                              canClickSeek
                                ? 'इस पंक्ति से ऑडियो सुनने के लिए क्लिक करें'
                                : undefined
                            }
                            className={`rounded-r transition-all duration-200 ${
                              canClickSeek ? 'cursor-pointer hover:bg-[#FAF8F4]' : ''
                            } ${
                              isHighlighted
                                ? 'bg-[#FCEEE9] dark:bg-[#2F1E17] border-l-2 border-[#B83B1D] pl-3 -ml-3 py-1 text-[#B83B1D] dark:text-[#F5B097] font-semibold'
                                : ''
                            }`}
                          >
                            {line}
                          </p>
                        );
                      })}
                    </div>

                    {showMeanings && stanza.meaningHi && (
                      <p className="mt-2.5 pt-2 border-t border-[#E4DDD1]/60 text-xs sm:text-[13px] text-[#645B50] leading-relaxed">
                        <strong className="text-[#1C1814] font-medium">
                          भावार्थ:
                        </strong>{' '}
                        {stanza.meaningHi}
                      </p>
                    )}
                  </div>
                );
              });
            })()}

            {(activeEntry.phalaShrutiHi || activeEntry.noteHi) && (
              <div className="pt-4 border-t border-[#E4DDD1] space-y-2.5 text-xs sm:text-[13px] leading-relaxed">
                {activeEntry.phalaShrutiHi && (
                  <p className="text-[#1C1814]">
                    <strong className="text-[#B83B1D] font-semibold">
                      फलश्रुति:
                    </strong>{' '}
                    {activeEntry.phalaShrutiHi}
                  </p>
                )}
                {activeEntry.noteHi && (
                  <p className="text-[#645B50] flex items-start gap-2">
                    <BookOpen
                      className="w-3.5 h-3.5 text-[#1B6B46] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{activeEntry.noteHi}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Reader Footer: Back to Deity Cards + Prev/Next */}
          <div className="px-4 sm:px-6 py-3 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => {
                if (activeIndex > 0) {
                  handleOpenEntry(orderedVisibleEntries[activeIndex - 1], false);
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1814] hover:text-[#B83B1D] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed min-w-0"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[130px] sm:max-w-[220px]">
                {activeIndex > 0
                  ? orderedVisibleEntries[activeIndex - 1].titleHi
                  : 'पिछला'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOpenEntryId(null)}
              className="text-xs font-medium text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              सभी पाठ देखें ({orderedVisibleEntries.length})
            </button>

            <button
              type="button"
              disabled={
                activeIndex < 0 ||
                activeIndex >= orderedVisibleEntries.length - 1
              }
              onClick={() => {
                if (
                  activeIndex >= 0 &&
                  activeIndex < orderedVisibleEntries.length - 1
                ) {
                  handleOpenEntry(orderedVisibleEntries[activeIndex + 1], false);
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1814] hover:text-[#B83B1D] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed min-w-0"
            >
              <span className="truncate max-w-[130px] sm:max-w-[220px]">
                {activeIndex >= 0 &&
                activeIndex < orderedVisibleEntries.length - 1
                  ? orderedVisibleEntries[activeIndex + 1].titleHi
                  : 'अगला'}
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Fullscreen Focus Mode (एकाग्र पाठ) Overlay */}
          {isFocusMode && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`एकाग्र पाठ: ${activeEntry.titleHi}`}
              className="fixed inset-0 z-50 bg-[#FAF8F4] dark:bg-[#14110E] flex flex-col"
            >
              <div className="px-4 sm:px-6 py-3 bg-[#FFFFFF] dark:bg-[#1D1814] border-b border-[#E4DDD1] dark:border-[#362E26] flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#B83B1D] dark:text-[#E2623D] font-semibold truncate">
                    एकाग्र पाठ · {activeEntry.deityNameHi}
                  </p>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1814] dark:text-[#F4EFE6] truncate">
                    {activeEntry.titleHi}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <div className="inline-flex items-center border border-[#E4DDD1] dark:border-[#362E26] bg-[#FAF8F4] dark:bg-[#26201A] rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setIsAutoScrolling((prev) => !prev)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium cursor-pointer whitespace-nowrap ${
                        isAutoScrolling
                          ? 'bg-[#B83B1D] text-[#FAF8F4]'
                          : 'text-[#1C1814] dark:text-[#F4EFE6]'
                      }`}
                    >
                      {isAutoScrolling ? (
                        <>
                          <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>रोकें</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>स्क्रॉल</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAutoScrollSpeed((prev) =>
                          prev === 0.5 ? 1 : prev === 1 ? 1.5 : 0.5
                        )
                      }
                      className="px-2 py-1.5 min-h-[34px] text-[11px] font-mono tabular-nums font-semibold text-[#645B50] dark:text-[#B8ADA0] border-l border-[#E4DDD1] dark:border-[#362E26] cursor-pointer"
                    >
                      {autoScrollSpeed}x
                    </button>
                  </div>

                  <div className="inline-flex items-center border border-[#E4DDD1] dark:border-[#362E26] bg-[#FAF8F4] dark:bg-[#26201A] rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setFontScale((prev) => (prev === 'lg' ? 'md' : 'sm'))
                      }
                      disabled={fontScale === 'sm'}
                      aria-label="अक्षर छोटे करें"
                      className="px-2 py-1.5 min-h-[34px] text-xs text-[#1C1814] dark:text-[#F4EFE6] disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <span className="px-1.5 text-[11px] text-[#645B50] dark:text-[#B8ADA0] border-x border-[#E4DDD1] dark:border-[#362E26]">
                      अ
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFontScale((prev) => (prev === 'sm' ? 'md' : 'lg'))
                      }
                      disabled={fontScale === 'lg'}
                      aria-label="अक्षर बड़े करें"
                      className="px-2 py-1.5 min-h-[34px] text-xs text-[#1C1814] dark:text-[#F4EFE6] disabled:opacity-35 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={toggleThemeMode}
                    aria-label="संध्या / दिवस थीम बदलें"
                    className="inline-flex items-center justify-center w-[34px] h-[34px] rounded border border-[#E4DDD1] dark:border-[#362E26] bg-[#FAF8F4] dark:bg-[#26201A] text-[#1C1814] dark:text-[#F4EFE6] cursor-pointer"
                  >
                    {isDarkMode ? (
                      <Sun className="w-3.5 h-3.5 text-[#E2B04A]" aria-hidden="true" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsFocusMode(false);
                      setIsAutoScrolling(false);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#1C1814] dark:bg-[#F4EFE6] text-[#FAF8F4] dark:text-[#14110E] rounded cursor-pointer whitespace-nowrap"
                  >
                    <Minimize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>बाहर निकलें</span>
                  </button>
                </div>
              </div>

              <div
                ref={focusScrollRef}
                className="flex-1 overflow-y-auto px-5 sm:px-10 py-10"
              >
                <div className="max-w-2xl mx-auto space-y-6 pb-28">
                  {(() => {
                    let focusLineCursor = 0;
                    return activeEntry.stanzas.map((stanza, idx) => {
                      const startIdx = focusLineCursor;
                      focusLineCursor += stanza.lines.length;
                      return (
                        <div
                          key={idx}
                          className={
                            idx > 0
                              ? 'pt-5 border-t border-[#E4DDD1]/75 dark:border-[#362E26]'
                              : ''
                          }
                        >
                          {stanza.headingHi && (
                            <h4 className="mb-2 text-xs font-semibold text-[#B83B1D] dark:text-[#E2623D]">
                              {stanza.headingHi}
                            </h4>
                          )}
                          <div
                            className={`space-y-1.5 text-[#1C1814] dark:text-[#F4EFE6] ${
                              activeEntry.category === 'katha' ||
                              activeEntry.category === 'pooja'
                                ? `${verseSizeClass} font-normal`
                                : `${verseSizeClass} font-display tracking-wide`
                            }`}
                          >
                            {stanza.lines.map((line, lineIdx) => {
                              const gIdx = startIdx + lineIdx;
                              const isHighlighted = activeAudioLineIdx === gIdx;
                              return (
                                <p
                                  key={lineIdx}
                                  ref={
                                    isHighlighted && isFocusMode
                                      ? activeLineElRef
                                      : undefined
                                  }
                                  onClick={() => {
                                    if (recitationHandleRef.current?.isLoaded) {
                                      recitationHandleRef.current.seekToGlobalLine(gIdx);
                                    }
                                  }}
                                  className={`rounded-r transition-all duration-200 ${
                                    isHighlighted
                                      ? 'bg-[#FCEEE9] dark:bg-[#2F1E17] border-l-2 border-[#B83B1D] pl-3 -ml-3 py-1 text-[#B83B1D] dark:text-[#F5B097] font-semibold'
                                      : ''
                                  }`}
                                >
                                  {line}
                                </p>
                              );
                            })}
                          </div>
                          {showMeanings && stanza.meaningHi && (
                            <p className="mt-3 pt-2 border-t border-[#E4DDD1]/50 dark:border-[#362E26] text-xs sm:text-sm text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
                              <strong className="text-[#1C1814] dark:text-[#F4EFE6] font-medium">
                                भावार्थ:
                              </strong>{' '}
                              {stanza.meaningHi}
                            </p>
                          )}
                        </div>
                      );
                    });
                  })()}
                  {activeEntry.phalaShrutiHi && (
                    <p className="pt-5 border-t border-[#E4DDD1] dark:border-[#362E26] text-sm text-[#1C1814] dark:text-[#F4EFE6] leading-relaxed">
                      <strong className="text-[#B83B1D] dark:text-[#E2623D] font-semibold">
                        फलश्रुति:
                      </strong>{' '}
                      {activeEntry.phalaShrutiHi}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </article>
      ) : groupedDeities.length === 0 ? (
        /* Empty Search / Favorites State */
        <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#1C1814]">
            इस चयन में कोई पाठ उपलब्ध नहीं है
          </p>
          <p className="text-xs text-[#645B50]">
            कृपया दूसरा खोज शब्द लिखें या सभी श्रेणियाँ देखें।
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setShowFavoritesOnly(false);
            }}
            className="mt-2 inline-flex items-center px-3.5 py-1.5 min-h-[36px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md cursor-pointer"
          >
            सभी पाठ दिखाएँ
          </button>
        </div>
      ) : (
        /* 2B. COLLAPSIBLE DEITY ACCORDIONS WITH CLEAN CARD GRIDS */
        <div className="space-y-2.5">
          {groupedDeities.map((group) => {
            const isExpanded = expandedDeities.includes(group.id);
            const panelId = `deity-accordion-panel-${group.id}`;

            return (
              <div
                key={group.id}
                className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
              >
                {/* Accordion Header Button */}
                <button
                  type="button"
                  onClick={() => handleToggleDeityAccordion(group.id)}
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F4] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="font-display text-base sm:text-lg text-[#1C1814] leading-snug">
                        {group.titleHi}
                      </h3>
                      <span className="text-xs text-[#645B50] hidden sm:inline">
                        {group.subtitleHi}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-[#645B50]">
                      {group.items.length} पाठ
                    </span>
                    {isExpanded ? (
                      <ChevronUp
                        className="w-4 h-4 text-[#B83B1D] shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronDown
                        className="w-4 h-4 text-[#645B50] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>

                {/* Collapsible Card Grid */}
                {isExpanded && (
                  <div
                    id={panelId}
                    className="p-3.5 sm:p-4 bg-[#FAF8F4] border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                  >
                    {group.items.map((item) => {
                      const itemFav = favorites.includes(item.id);
                      const hasMeanings = item.stanzas.some((s) =>
                        Boolean(s.meaningHi)
                      );
                      return (
                        <div
                          key={item.id}
                          className="bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md p-3.5 flex flex-col justify-between gap-2.5 transition-colors group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEntry(item, false)}
                              className="flex-1 min-w-0 text-left cursor-pointer"
                            >
                              <h4 className="text-sm font-semibold text-[#1C1814] group-hover:text-[#B83B1D] transition-colors leading-snug line-clamp-2">
                                {item.titleHi}
                              </h4>
                              <p className="mt-1 text-xs text-[#645B50] line-clamp-2 leading-relaxed">
                                {item.subtitleHi}
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleFavorite(item.id)}
                              aria-label={
                                itemFav ? 'प्रिय से हटाएँ' : 'प्रिय में सहेजें'
                              }
                              aria-pressed={itemFav}
                              className={`p-1.5 rounded transition-colors cursor-pointer shrink-0 ${
                                itemFav
                                  ? 'text-[#B83B1D]'
                                  : 'text-[#645B50]/45 hover:text-[#1C1814]'
                              }`}
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${
                                  itemFav ? 'fill-[#B83B1D]' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <div className="pt-2 border-t border-[#E4DDD1]/70 flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#645B50] truncate">
                              <span>{item.readTimeHi}</span>
                              {hasMeanings && (
                                <>
                                  <span className="mx-1" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-[#1B6B46]">भावार्थ</span>
                                </>
                              )}
                              {item.japaTarget && (
                                <>
                                  <span className="mx-1" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    {item.japaTarget} जप
                                  </span>
                                </>
                              )}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleOpenEntry(item, false)}
                              className="font-medium text-[#B83B1D] hover:underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              पढ़ें →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
