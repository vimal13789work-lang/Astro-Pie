import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Download,
  HeartHandshake,
  Image as ImageIcon,
  Moon,
  Share2,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/indianCities';
import { PanchangData } from '../lib/vedicPanchang';
import { computeDailyRashifal } from '../lib/dailyRashifal';
import {
  UpcomingVedicEvent,
  getUpcomingVedicFestivals,
} from '../lib/vedicFestivals';
import {
  AshtakootaMilanReport,
  calculateAshtakootaMilan,
} from '../lib/ashtakootaMilan';
import {
  ShareCardMode,
  ShareCardTheme,
  buildFestivalGreetingText,
  buildGunaMilanCardText,
  isEkadashiEvent,
  renderVisualShareCardDataUrl,
} from '../lib/visualShareCard';
import { useUserProfile } from '../context/UserProfileContext';

interface VisualShareCardModalProps {
  isOpen: boolean;
  initialMode?: ShareCardMode;
  initialFestival?: UpcomingVedicEvent | null;
  initialGunaMilanReport?: AshtakootaMilanReport | null;
  panchang: PanchangData;
  plainTextSummary: string;
  onClose: () => void;
}

const MODE_OPTIONS: {
  id: ShareCardMode;
  labelHi: string;
}[] = [
  { id: 'panchang', labelHi: 'आज का पंचांग' },
  { id: 'rashifal', labelHi: 'दैनिक राशिफल' },
  { id: 'festival', labelHi: 'एकादशी / पर्व' },
  { id: 'guna-milan', labelHi: 'गुण मिलान' },
];

export const VisualShareCardModal: React.FC<VisualShareCardModalProps> = ({
  isOpen,
  initialMode = 'panchang',
  initialFestival = null,
  initialGunaMilanReport = null,
  panchang,
  plainTextSummary,
  onClose,
}) => {
  const {
    profile,
    kundali,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
  } = useUserProfile();

  const [mode, setMode] = useState<ShareCardMode>(initialMode);
  const [theme, setTheme] = useState<ShareCardTheme>('parchment');
  const [festivalFilter, setFestivalFilter] = useState<'all' | 'ekadashi'>('all');
  const [selectedFestivalId, setSelectedFestivalId] = useState<string>('');
  const [senderName, setSenderName] = useState<string>(profile.name.trim());
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [feedbackHi, setFeedbackHi] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Upcoming 90 days of festivals & Ekadashis for Greeting Card mode
  const upcomingFestivals = useMemo(() => {
    const computed = getUpcomingVedicFestivals(panchang.date, panchang.city, 90);
    if (
      initialFestival &&
      !computed.some((item) => item.id === initialFestival.id)
    ) {
      return [initialFestival, ...computed];
    }
    return computed;
  }, [panchang.date, panchang.city, initialFestival]);

  const filteredFestivals = useMemo(() => {
    if (festivalFilter === 'ekadashi') {
      return upcomingFestivals.filter(isEkadashiEvent);
    }
    return upcomingFestivals;
  }, [upcomingFestivals, festivalFilter]);

  const activeFestival = useMemo<UpcomingVedicEvent | null>(() => {
    if (filteredFestivals.length === 0) return upcomingFestivals[0] ?? null;
    const found = filteredFestivals.find((ev) => ev.id === selectedFestivalId);
    return found ?? filteredFestivals[0];
  }, [filteredFestivals, upcomingFestivals, selectedFestivalId]);

  // Guna Milan Report (uses explicitly passed report when opened from KundaliCompatibilitySection, else computes from active couple)
  const computedGunaMilanReport = useMemo<AshtakootaMilanReport>(() => {
    if (initialGunaMilanReport) return initialGunaMilanReport;
    const city1 =
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson1.cityId) ??
      INDIAN_CITIES[0];
    const city2 =
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson2.cityId) ??
      INDIAN_CITIES[0];
    return calculateAshtakootaMilan(
      {
        name: effectiveMilanPerson1.name,
        birthDateStr: effectiveMilanPerson1.birthDateStr,
        birthTimeStr: effectiveMilanPerson1.birthTimeStr,
        city: city1,
      },
      {
        name: effectiveMilanPerson2.name,
        birthDateStr: effectiveMilanPerson2.birthDateStr,
        birthTimeStr: effectiveMilanPerson2.birthTimeStr,
        city: city2,
      },
      panchang.date
    );
  }, [
    initialGunaMilanReport,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
    panchang.date,
  ]);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setFeedbackHi(null);
      setCopiedText(false);
      setSenderName(profile.name.trim());
      if (initialFestival) {
        setFestivalFilter('all');
        setSelectedFestivalId(initialFestival.id);
      } else {
        setFestivalFilter('all');
        setSelectedFestivalId(upcomingFestivals[0]?.id ?? '');
      }
    }
  }, [isOpen, initialMode, initialFestival, profile.name, upcomingFestivals]);

  const userMoonPlanet = kundali.planets.find((p) => p.key === 'moon');
  const rashifal = useMemo(
    () =>
      computeDailyRashifal(
        panchang,
        userMoonPlanet?.rashiIndex ?? 0,
        userMoonPlanet?.nakshatraIndex ?? null
      ),
    [panchang, userMoonPlanet?.rashiIndex, userMoonPlanet?.nakshatraIndex]
  );

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsRendering(true);
    renderVisualShareCardDataUrl({
      mode,
      theme,
      panchang,
      rashifal,
      festival: activeFestival,
      festivalSenderName: senderName.trim() || undefined,
      gunaMilan: computedGunaMilanReport,
      profileName: profile.name.trim() || undefined,
    })
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
          setIsRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    mode,
    theme,
    panchang,
    rashifal,
    activeFestival,
    senderName,
    computedGunaMilanReport,
    profile.name,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isoDate = panchang.date.toISOString().slice(0, 10);
  const fileSlug = (() => {
    if (mode === 'panchang') return `surya-panchang-${isoDate}.png`;
    if (mode === 'rashifal') {
      return `dainik-rashifal-${rashifal.rashiMeta.rashiIndex + 1}-${isoDate}.png`;
    }
    if (mode === 'festival') {
      const evSlug = (activeFestival?.id ?? 'parva')
        .replace(/[^a-zA-Z0-9-_]/g, '-')
        .slice(0, 36);
      return `parva-shubhkamna-${evSlug}.png`;
    }
    const scoreSlug = String(computedGunaMilanReport.totalObtained).replace('.', '-');
    return `guna-milan-${scoreSlug}-36-${isoDate}.png`;
  })();

  const shareMeta = (() => {
    if (mode === 'panchang') {
      return {
        title: `सूर्य पंचांग — ${panchang.dateStrHi}`,
        text: `${panchang.dateStrHi}, ${panchang.weekdayHi} का शुद्ध वैदिक पंचांग व शुभ मुहूर्त`,
      };
    }
    if (mode === 'rashifal') {
      return {
        title: `${rashifal.rashiMeta.nameHi} राशि — दैनिक राशिफल`,
        text: `${rashifal.rashiMeta.nameHi} राशि का दैनिक राशिफल (${panchang.dateStrHi})`,
      };
    }
    if (mode === 'festival' && activeFestival) {
      return {
        title: `${activeFestival.titleHi} — शुभकामना कार्ड`,
        text: `${activeFestival.titleHi} (${activeFestival.dateStrHi}) की हार्दिक शुभकामनाएँ`,
      };
    }
    return {
      title: `कुंडली गुण मिलान — ${computedGunaMilanReport.totalObtained}/36 गुण`,
      text: `${computedGunaMilanReport.person1.name} × ${computedGunaMilanReport.person2.name} अष्टकूट मिलान (${computedGunaMilanReport.verdictTitleHi})`,
    };
  })();

  const handleDownloadPng = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = fileSlug;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setFeedbackHi(
      'कार्ड PNG छवि के रूप में सहेजा गया। आप इसे सीधे WhatsApp या Instagram पर साझा कर सकते हैं।'
    );
  };

  const handleNativeShare = async () => {
    if (!previewUrl) return;
    try {
      const response = await fetch(previewUrl);
      const blob = await response.blob();
      const file = new File([blob], fileSlug, { type: 'image/png' });

      if (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: shareMeta.title,
          text: shareMeta.text,
        });
        setFeedbackHi('कार्ड सफलतापूर्वक साझा किया गया।');
        return;
      }
    } catch {
      // Fall through to instant download fallback
    }
    handleDownloadPng();
  };

  const handleCopyPlainText = async () => {
    let textToCopy = plainTextSummary;
    if (mode === 'rashifal') {
      textToCopy = `${rashifal.rashiMeta.nameHi} राशिफल — ${panchang.dateStrHi} (${panchang.weekdayHi})\n${rashifal.forecast.toneHi} · चन्द्र गोचर: भाव ${rashifal.gocharHouse}\n\n${rashifal.forecast.summaryHi}\n• करियर: ${rashifal.forecast.careerHi}\n• आर्थिक: ${rashifal.forecast.financeHi}\n• परिवार: ${rashifal.forecast.familyHi}\n• स्वास्थ्य: ${rashifal.forecast.healthHi}\n• दैनिक उपाय: ${rashifal.rashiMeta.dailyUpayaHi}`;
    } else if (mode === 'festival' && activeFestival) {
      textToCopy = buildFestivalGreetingText(
        activeFestival,
        panchang.city.nameHi,
        senderName
      );
    } else if (mode === 'guna-milan') {
      textToCopy = buildGunaMilanCardText(computedGunaMilanReport);
    }

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedText(true);
      setFeedbackHi('सारांश टेक्स्ट क्लिपबोर्ड पर कॉपी हो गया।');
      window.setTimeout(() => setCopiedText(false), 2600);
    } catch {
      setFeedbackHi('टेक्स्ट कॉपी करने में अस्थायी समस्या आई।');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="visual-share-card-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1814]/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg shadow-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 px-5 py-4 bg-[#FFFFFF] dark:bg-[#1D1814] border-b border-[#E4DDD1] dark:border-[#362E26] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="visual-share-card-title"
              className="font-display text-xl sm:text-2xl text-[#1C1814] dark:text-[#F4EFE6]"
            >
              WhatsApp व Instagram शेयर कार्ड
            </h2>
            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0] mt-0.5">
              उच्च-गुणवत्ता (1080×1350) पंचांग, राशिफल, एकादशी/पर्व व गुण मिलान छवि तुरंत साझा करें
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E4DDD1] dark:border-[#362E26] bg-[#FAF8F4] dark:bg-[#26201A] text-[#1C1814] dark:text-[#F4EFE6] hover:border-[#B83B1D] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="md:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#645B50] dark:text-[#B8ADA0] mb-2">
                १. कार्ड प्रकार चुनें
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3EFE7] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md">
                {MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setMode(opt.id);
                      setFeedbackHi(null);
                    }}
                    className={`px-2.5 py-2 min-h-[38px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      mode === opt.id
                        ? 'bg-[#B83B1D] text-[#FAF8F4]'
                        : 'text-[#645B50] dark:text-[#B8ADA0] hover:text-[#1C1814] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {opt.labelHi}
                  </button>
                ))}
              </div>
            </div>

            {/* Contextual Controls for Ekadashi / Festival Mode */}
            {mode === 'festival' && (
              <div className="p-3.5 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                    <span>पर्व / एकादशी चुनें</span>
                  </span>
                  <div className="inline-flex rounded border border-[#E4DDD1] dark:border-[#362E26] overflow-hidden text-[11px]">
                    <button
                      type="button"
                      onClick={() => setFestivalFilter('all')}
                      className={`px-2 py-1 font-medium cursor-pointer transition-colors ${
                        festivalFilter === 'all'
                          ? 'bg-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:text-[#14110E]'
                          : 'bg-[#FAF8F4] dark:bg-[#26201A] text-[#645B50] dark:text-[#B8ADA0]'
                      }`}
                    >
                      सभी
                    </button>
                    <button
                      type="button"
                      onClick={() => setFestivalFilter('ekadashi')}
                      className={`px-2 py-1 font-medium cursor-pointer transition-colors ${
                        festivalFilter === 'ekadashi'
                          ? 'bg-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:text-[#14110E]'
                          : 'bg-[#FAF8F4] dark:bg-[#26201A] text-[#645B50] dark:text-[#B8ADA0]'
                      }`}
                    >
                      एकादशी
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="share-festival-select" className="sr-only">
                    आगामी पर्व या एकादशी चुनें
                  </label>
                  <select
                    id="share-festival-select"
                    value={activeFestival?.id ?? ''}
                    onChange={(e) => setSelectedFestivalId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-md border border-[#E4DDD1] dark:border-[#362E26] bg-[#FAF8F4] dark:bg-[#26201A] text-[#1C1814] dark:text-[#F4EFE6] focus:outline-none focus:border-[#B83B1D]"
                  >
                    {filteredFestivals.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.dayNum} {ev.monthShortHi} · {ev.titleHi}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="share-festival-sender"
                    className="block text-[11px] font-medium text-[#645B50] dark:text-[#B8ADA0] mb-1"
                  >
                    शुभकामना प्रेषक (वैकल्पिक)
                  </label>
                  <input
                    id="share-festival-sender"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="उदा. शर्मा परिवार"
                    maxLength={42}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#E4DDD1] dark:border-[#362E26] bg-[#FAF8F4] dark:bg-[#26201A] text-[#1C1814] dark:text-[#F4EFE6] placeholder:text-[#9A8F82] focus:outline-none focus:border-[#B83B1D]"
                  />
                </div>
              </div>
            )}

            {/* Contextual Summary for Guna Milan Mode */}
            {mode === 'guna-milan' && (
              <div className="p-3.5 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                    <HeartHandshake
                      className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                      aria-hidden="true"
                    />
                    <span>सक्रिय गुण मिलान युगल</span>
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1B6B46] dark:text-[#48C789]">
                    {computedGunaMilanReport.totalObtained} / 36 गुण
                  </span>
                </div>
                <p className="text-xs font-medium text-[#1C1814] dark:text-[#F4EFE6]">
                  {computedGunaMilanReport.person1.name} ×{' '}
                  {computedGunaMilanReport.person2.name}
                </p>
                <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
                  {computedGunaMilanReport.verdictTitleHi} ·{' '}
                  {computedGunaMilanReport.manglikComparison.verdictTitleHi}
                </p>
                <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0] flex items-center gap-1 pt-0.5">
                  <Calendar className="w-3 h-3 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>युगल बदलने हेतु कुंडली मिलान अनुभाग का उपयोग करें।</span>
                </p>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-[#645B50] dark:text-[#B8ADA0] mb-2">
                २. कार्ड शैली चुनें
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme('parchment')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    theme === 'parchment'
                      ? 'bg-[#FFFFFF] dark:bg-[#26201A] border-[#B83B1D] text-[#B83B1D]'
                      : 'bg-[#FAF8F4] dark:bg-[#1D1814] border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] dark:text-[#B8ADA0]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>स्वर्ण पत्रा</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('sandhya')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    theme === 'sandhya'
                      ? 'bg-[#1C1814] border-[#E2623D] text-[#FAF8F4]'
                      : 'bg-[#FAF8F4] dark:bg-[#1D1814] border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] dark:text-[#B8ADA0]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>संध्या दीप</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E4DDD1] dark:border-[#362E26] space-y-2.5">
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                disabled={!previewUrl || isRendering}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp / Instagram साझा करें</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!previewUrl || isRendering}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>PNG छवि डाउनलोड करें</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyPlainText()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[38px] text-xs font-medium bg-[#F3EFE7] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedText ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                    <span className="text-[#1B6B46]">सारांश कॉपी हो गया</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
                    <span>टेक्स्ट सारांश कॉपी करें</span>
                  </>
                )}
              </button>
            </div>

            {feedbackHi && (
              <p className="text-xs text-[#1B6B46] dark:text-[#45C486] leading-relaxed">
                {feedbackHi}
              </p>
            )}
          </div>

          {/* Right Live Preview */}
          <div className="md:col-span-7">
            <div className="bg-[#F3EFE7] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-3 flex items-center justify-center min-h-[380px]">
              {isRendering || !previewUrl ? (
                <div className="flex flex-col items-center gap-2 text-xs text-[#645B50] dark:text-[#B8ADA0]">
                  <ImageIcon className="w-6 h-6 text-[#B83B1D]" aria-hidden="true" />
                  <span>उच्च-गुणवत्ता कार्ड तैयार हो रहा है...</span>
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt="सूर्य पंचांग शेयर कार्ड पूर्वावलोकन"
                  className="w-full max-w-[360px] h-auto rounded border border-[#E4DDD1] dark:border-[#362E26] shadow-sm"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

