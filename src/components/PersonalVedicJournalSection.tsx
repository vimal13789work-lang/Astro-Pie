import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookHeart,
  Check,
  Edit3,
  Feather,
  Search,
  Trash2,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';

export type JournalMoodKey = 'shant' | 'prasanna' | 'ekagra' | 'kritagya' | 'chanchal';

export interface VedicJournalEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  dateStrHi: string;
  weekdayHi: string;
  tithiNameHi: string;
  nakshatraNameHi: string;
  pakshaHi: string;
  chandraRashiHi: string;
  moodKey: JournalMoodKey;
  titleHi: string;
  observationHi: string;
  gratitudeHi: string;
  updatedAt: number;
}

interface PersonalVedicJournalSectionProps {
  panchang: PanchangData;
  onSelectDate: (date: Date) => void;
}

const STORAGE_JOURNAL_KEY = 'surya_panchang_vedic_journal_v1';

const MOOD_OPTIONS: {
  key: JournalMoodKey;
  labelHi: string;
  shortHi: string;
  accentClass: string;
}[] = [
  { key: 'shant', labelHi: 'शांत एवं स्थिर', shortHi: 'शांत', accentClass: 'text-[#1B6B46]' },
  { key: 'prasanna', labelHi: 'प्रसन्न एवं उत्साहित', shortHi: 'प्रसन्न', accentClass: 'text-[#B83B1D]' },
  { key: 'ekagra', labelHi: 'एकाग्र एवं चिंतनशील', shortHi: 'एकाग्र', accentClass: 'text-[#1C1814]' },
  { key: 'kritagya', labelHi: 'कृतज्ञ एवं भक्तिमय', shortHi: 'कृतज्ञ', accentClass: 'text-[#9A6314]' },
  { key: 'chanchal', labelHi: 'विचारशील / विश्राम अपेक्षित', shortHi: 'विचारशील', accentClass: 'text-[#645B50]' },
];

type ArchiveFilter = 'all' | 'same-nakshatra' | 'same-tithi';

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function loadJournalEntries(): VedicJournalEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is VedicJournalEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.dateKey === 'string' &&
          typeof item.observationHi === 'string'
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function saveJournalEntries(entries: VedicJournalEntry[]): void {
  try {
    localStorage.setItem(STORAGE_JOURNAL_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

function getMoodMeta(key: JournalMoodKey) {
  return MOOD_OPTIONS.find((m) => m.key === key) ?? MOOD_OPTIONS[0];
}

export const PersonalVedicJournalSection: React.FC<PersonalVedicJournalSectionProps> = ({
  panchang,
  onSelectDate,
}) => {
  const [entries, setEntries] = useState<VedicJournalEntry[]>(() => loadJournalEntries());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [moodKey, setMoodKey] = useState<JournalMoodKey>('shant');
  const [titleHi, setTitleHi] = useState<string>('');
  const [observationHi, setObservationHi] = useState<string>('');
  const [gratitudeHi, setGratitudeHi] = useState<string>('');
  const [savedNoticeHi, setSavedNoticeHi] = useState<string | null>(null);
  const [validationErrorHi, setValidationErrorHi] = useState<string | null>(null);

  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currentDateKey = getDateKey(panchang.date);
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];

  // Clear edit state if user changes selected date
  useEffect(() => {
    setEditingId(null);
    setValidationErrorHi(null);
    setConfirmDeleteId(null);
  }, [currentDateKey]);

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanObs = observationHi.trim();
    if (!cleanObs) {
      setValidationErrorHi('कृपया सहेजने से पहले अपना आध्यात्मिक अनुभव या मनोभाव नोट लिखें।');
      return;
    }

    setValidationErrorHi(null);
    const nowTs = Date.now();

    let nextEntries: VedicJournalEntry[];
    if (editingId) {
      nextEntries = entries
        .map((item) =>
          item.id === editingId
            ? {
                ...item,
                moodKey,
                titleHi: titleHi.trim(),
                observationHi: cleanObs,
                gratitudeHi: gratitudeHi.trim(),
                updatedAt: nowTs,
              }
            : item
        )
        .sort((a, b) => b.updatedAt - a.updatedAt);
      setSavedNoticeHi('आपकी दैनंदिनी प्रविष्टि सफलतापूर्वक अद्यतन कर दी गई है।');
    } else {
      const newEntry: VedicJournalEntry = {
        id: `journal-${currentDateKey}-${nowTs}`,
        dateKey: currentDateKey,
        dateStrHi: panchang.dateStrHi,
        weekdayHi: panchang.weekdayHi,
        tithiNameHi: tithiLimb.nameHi,
        nakshatraNameHi: nakshatraLimb.nameHi,
        pakshaHi: panchang.pakshaHi,
        chandraRashiHi: panchang.chandraRashiHi,
        moodKey,
        titleHi: titleHi.trim(),
        observationHi: cleanObs,
        gratitudeHi: gratitudeHi.trim(),
        updatedAt: nowTs,
      };
      nextEntries = [newEntry, ...entries];
      setSavedNoticeHi(`${panchang.dateStrHi} (${tithiLimb.nameHi} · ${nakshatraLimb.nameHi}) के लिए प्रविष्टि सुरक्षित हो गई।`);
    }

    setEntries(nextEntries);
    saveJournalEntries(nextEntries);
    setEditingId(null);
    setTitleHi('');
    setObservationHi('');
    setGratitudeHi('');
    setMoodKey('shant');

    window.setTimeout(() => {
      setSavedNoticeHi(null);
    }, 4000);
  };

  const handleStartEdit = (entry: VedicJournalEntry) => {
    setEditingId(entry.id);
    setMoodKey(entry.moodKey);
    setTitleHi(entry.titleHi);
    setObservationHi(entry.observationHi);
    setGratitudeHi(entry.gratitudeHi);
    setValidationErrorHi(null);
    setSavedNoticeHi(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitleHi('');
    setObservationHi('');
    setGratitudeHi('');
    setMoodKey('shant');
    setValidationErrorHi(null);
  };

  const handleDeleteEntry = (id: string) => {
    const nextEntries = entries.filter((item) => item.id !== id);
    setEntries(nextEntries);
    saveJournalEntries(nextEntries);
    setConfirmDeleteId(null);
    if (editingId === id) {
      handleCancelEdit();
    }
  };

  const handleJumpToEntryDate = (dateKey: string) => {
    onSelectDate(parseDateKey(dateKey));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (archiveFilter === 'same-nakshatra' && item.nakshatraNameHi !== nakshatraLimb.nameHi) {
        return false;
      }
      if (archiveFilter === 'same-tithi' && item.tithiNameHi !== tithiLimb.nameHi) {
        return false;
      }
      if (!q) return true;
      const haystack = `${item.titleHi} ${item.observationHi} ${item.gratitudeHi} ${item.tithiNameHi} ${item.nakshatraNameHi} ${item.dateStrHi}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, archiveFilter, searchQuery, nakshatraLimb.nameHi, tithiLimb.nameHi]);

  const sameNakshatraCount = useMemo(
    () => entries.filter((e) => e.nakshatraNameHi === nakshatraLimb.nameHi).length,
    [entries, nakshatraLimb.nameHi]
  );

  const sameTithiCount = useMemo(
    () => entries.filter((e) => e.tithiNameHi === tithiLimb.nameHi).length,
    [entries, tithiLimb.nameHi]
  );

  const reflectionPromptHi = panchang.isShuklaPaksha
    ? `आज ${tithiLimb.nameHi} एवं ${nakshatraLimb.nameHi} नक्षत्र के वर्धमान प्रकाश में आप किस शुभ संकल्प या विचार को पोषित करना चाहते हैं?`
    : `आज ${tithiLimb.nameHi} एवं ${nakshatraLimb.nameHi} नक्षत्र की शांत ऊर्जा में आपने भीतर किस अनुभव, सीख या अनासक्ति को महसूस किया?`;

  return (
    <section
      id="vaidik-dainandini"
      aria-labelledby="vaidik-dainandini-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            08. तिथि एवं नक्षत्र से जुड़ी निजी आध्यात्मिक डायरी
          </p>
          <h2
            id="vaidik-dainandini-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            व्यक्तिगत वैदिक दैनंदिनी — साधना एवं मनोभाव अभिलेख
          </h2>
        </div>

        <p className="text-xs text-[#645B50]">
          स्थानीय ब्राउज़र संग्रहण ·{' '}
          <strong className="font-mono tabular-nums text-[#1C1814] font-semibold">
            {entries.length}
          </strong>{' '}
          सुरक्षित प्रविष्टियाँ
        </p>
      </div>

      {/* Main 12-Column Split: Composer (7) + Saved Archive (5) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Daily Entry Composer */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
          <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#1C1814] font-semibold">
              <Feather className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>{editingId ? 'प्रविष्टि संपादित करें' : 'आज का आध्यात्मिक अनुभव लिखें'}</span>
            </div>
            <p className="text-[#645B50]">
              {panchang.dateStrHi} · <strong className="text-[#1C1814] font-medium">{tithiLimb.nameHi}</strong> ·{' '}
              <strong className="text-[#B83B1D] font-medium">{nakshatraLimb.nameHi} नक्षत्र</strong>
            </p>
          </div>

          <form onSubmit={handleSaveEntry} className="p-5 sm:p-6 space-y-5">
            {/* Contextual Reflection Prompt */}
            <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <p className="text-[11px] font-semibold text-[#B83B1D]">आज का चिंतन सूत्र</p>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#463F37]">
                {reflectionPromptHi}
              </p>
            </div>

            {/* Mood Selector */}
            <div>
              <p className="text-xs font-semibold text-[#1C1814]">आज का प्रमुख मनोभाव चुनें</p>
              <div
                role="radiogroup"
                aria-label="आज का मनोभाव"
                className="mt-2 flex flex-wrap gap-2"
              >
                {MOOD_OPTIONS.map((opt) => {
                  const isSelected = moodKey === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setMoodKey(opt.key)}
                      className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                          : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                      }`}
                    >
                      {opt.labelHi}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Entry Title */}
            <div>
              <label htmlFor="journal-title" className="block text-xs font-semibold text-[#1C1814]">
                संक्षिप्त शीर्षक <span className="text-[#645B50] font-normal">(वैकल्पिक)</span>
              </label>
              <input
                id="journal-title"
                type="text"
                maxLength={80}
                value={titleHi}
                onChange={(e) => setTitleHi(e.target.value)}
                placeholder="जैसे: प्रातः ध्यान की शांति, एकादशी अनुभव..."
                className="mt-1.5 w-full px-3.5 py-2 min-h-[40px] text-sm bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] focus:bg-[#FFFFFF] focus:outline-none rounded-md text-[#1C1814] placeholder:text-[#8E8477]"
              />
            </div>

            {/* Main Observation Textarea */}
            <div>
              <label
                htmlFor="journal-observation"
                className="block text-xs font-semibold text-[#1C1814]"
              >
                आध्यात्मिक अवलोकन, ध्यान अनुभव या मनोभाव नोट
              </label>
              <textarea
                id="journal-observation"
                rows={4}
                maxLength={1200}
                value={observationHi}
                onChange={(e) => {
                  setObservationHi(e.target.value);
                  if (validationErrorHi) setValidationErrorHi(null);
                }}
                placeholder="आज की साधना, मन की स्थिति, स्वप्न, विचार या किसी विशेष पंचांग संयोग के प्रति अपनी अनुभूति यहाँ लिखें..."
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] focus:bg-[#FFFFFF] focus:outline-none rounded-md text-[#1C1814] placeholder:text-[#8E8477] resize-y"
              />
            </div>

            {/* Optional Gratitude / Sankalpa */}
            <div>
              <label
                htmlFor="journal-gratitude"
                className="block text-xs font-semibold text-[#1C1814]"
              >
                कृतज्ञता या शुभ संकल्प <span className="text-[#645B50] font-normal">(वैकल्पिक)</span>
              </label>
              <input
                id="journal-gratitude"
                type="text"
                maxLength={180}
                value={gratitudeHi}
                onChange={(e) => setGratitudeHi(e.target.value)}
                placeholder="आज मैं किस बात के लिए कृतज्ञ हूँ..."
                className="mt-1.5 w-full px-3.5 py-2 min-h-[40px] text-sm bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] focus:bg-[#FFFFFF] focus:outline-none rounded-md text-[#1C1814] placeholder:text-[#8E8477]"
              />
            </div>

            {/* Validation / Success Notice */}
            {validationErrorHi && (
              <p className="text-xs font-medium text-[#9F2B2B]" role="alert">
                {validationErrorHi}
              </p>
            )}
            {savedNoticeHi && (
              <p className="text-xs font-medium text-[#1B6B46] flex items-center gap-1.5" role="status">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{savedNoticeHi}</span>
              </p>
            )}

            {/* Submit Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#645B50]">
                यह प्रविष्टि स्वतः <strong className="text-[#1C1814] font-medium">{tithiLimb.nameHi}</strong> और{' '}
                <strong className="text-[#1C1814] font-medium">{nakshatraLimb.nameHi} नक्षत्र</strong> से जुड़कर केवल आपके डिवाइस में सहेजी जाएगी।
              </p>

              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer"
                  >
                    रद्द करें
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {editingId ? 'परिवर्तन सहेजें' : 'दैनिंदिनी में सहेजें'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Right 5 Columns: Saved Entries Archive & Tithi/Nakshatra Pattern Filter */}
        <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookHeart className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#1C1814]">सुरक्षित प्रविष्टियाँ</h3>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#645B50]">
                {filteredEntries.length} / {entries.length}
              </span>
            </div>

            {/* Pattern Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="प्रविष्टि फ़िल्टर">
              <button
                type="button"
                role="tab"
                aria-selected={archiveFilter === 'all'}
                onClick={() => setArchiveFilter('all')}
                className={`px-2.5 py-1 min-h-[30px] text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  archiveFilter === 'all'
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                सभी ({entries.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={archiveFilter === 'same-nakshatra'}
                onClick={() => setArchiveFilter('same-nakshatra')}
                className={`px-2.5 py-1 min-h-[30px] text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  archiveFilter === 'same-nakshatra'
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                {nakshatraLimb.nameHi} नक्षत्र ({sameNakshatraCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={archiveFilter === 'same-tithi'}
                onClick={() => setArchiveFilter('same-tithi')}
                className={`px-2.5 py-1 min-h-[30px] text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  archiveFilter === 'same-tithi'
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                समान तिथि ({sameTithiCount})
              </button>
            </div>

            {/* Compact Search */}
            {entries.length > 0 && (
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#645B50] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="तिथि, नक्षत्र या शब्द खोजें..."
                  className="w-full pl-8 pr-3 py-1.5 min-h-[34px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814] placeholder:text-[#8E8477]"
                />
              </div>
            )}
          </div>

          {/* Entries List */}
          <div className="max-h-[540px] overflow-y-auto divide-y divide-[#E4DDD1]">
            {filteredEntries.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-sm font-medium text-[#1C1814]">
                  {entries.length === 0
                    ? 'अभी कोई प्रविष्टि दर्ज नहीं है'
                    : 'इस फ़िल्टर के लिए कोई प्रविष्टि नहीं मिली'}
                </p>
                <p className="text-xs leading-relaxed text-[#645B50]">
                  {entries.length === 0
                    ? 'बाईं ओर से आज का आध्यात्मिक अनुभव या मनोभाव लिखकर सहेजें — समय के साथ आप विभिन्न तिथियों और नक्षत्रों में अपने मन की लय समझ सकेंगे।'
                    : 'कृपया “सभी” विकल्प चुनें या खोज शब्द बदलकर देखें।'}
                </p>
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const moodMeta = getMoodMeta(entry.moodKey);
                const isConfirming = confirmDeleteId === entry.id;
                return (
                  <article key={entry.id} className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-mono tabular-nums font-medium text-[#1C1814]">
                          {entry.dateStrHi} · {entry.weekdayHi}
                        </p>
                        <p className="text-[11px] text-[#645B50]">
                          <span>{entry.tithiNameHi}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#B83B1D] font-medium">{entry.nakshatraNameHi} नक्षत्र</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className={`font-semibold ${moodMeta.accentClass}`}>
                            {moodMeta.shortHi}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(entry)}
                          title="संपादित करें"
                          aria-label="प्रविष्टि संपादित करें"
                          className="p-1.5 text-[#645B50] hover:text-[#1C1814] rounded hover:bg-[#F3EFE7] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry.id)}
                              className="px-2 py-1 text-[11px] font-medium bg-[#9F2B2B] text-[#FAF8F4] rounded cursor-pointer"
                            >
                              हटाएँ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-1 text-[11px] text-[#645B50] hover:text-[#1C1814] cursor-pointer"
                            >
                              रद्द
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(entry.id)}
                            title="हटाएँ"
                            aria-label="प्रविष्टि हटाएँ"
                            className="p-1.5 text-[#645B50] hover:text-[#9F2B2B] rounded hover:bg-[#F3EFE7] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {entry.titleHi && (
                      <h4 className="font-display text-base text-[#1C1814] leading-snug">
                        {entry.titleHi}
                      </h4>
                    )}

                    <p className="text-sm leading-relaxed text-[#463F37] whitespace-pre-line">
                      {entry.observationHi}
                    </p>

                    {entry.gratitudeHi && (
                      <p className="text-xs leading-relaxed text-[#1B6B46]">
                        <span className="font-semibold">कृतज्ञता:</span> {entry.gratitudeHi}
                      </p>
                    )}

                    {entry.dateKey !== currentDateKey && (
                      <button
                        type="button"
                        onClick={() => handleJumpToEntryDate(entry.dateKey)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#645B50] hover:text-[#B83B1D] transition-colors cursor-pointer"
                      >
                        <span>उस दिन का पंचांग देखें</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
