import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Settings2,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { readOfflineEntry, writeOfflineEntry } from '../lib/offlineCache';
import {
  OfflineMantraBasis,
  OfflineVedicMantraData,
  buildOfflineVedicMantra,
} from '../lib/offlineContentGenerators';
import { useAppSettings } from '../context/AppSettingsContext';

export type MantraBasis = OfflineMantraBasis;

interface DailyVedicMantraCardProps {
  panchang: PanchangData;
}

const JAPA_TARGETS = [11, 21, 108] as const;

export const DailyVedicMantraCard: React.FC<DailyVedicMantraCardProps> = ({
  panchang,
}) => {
  const { isOnline, settings, refreshCacheStats, trackUsageEvent, onOpenSettings } =
    useAppSettings();

  const [basis, setBasis] = useState<MantraBasis>('vara');
  const [mantra, setMantra] = useState<OfflineVedicMantraData | null>(null);
  const [dataOrigin, setDataOrigin] = useState<'cached-online' | 'local-offline'>(
    'local-offline'
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [errorHi, setErrorHi] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Interactive Japa Mala counter state
  const [japaCount, setJapaCount] = useState<number>(0);
  const [japaTarget, setJapaTarget] = useState<(typeof JAPA_TARGETS)[number]>(11);

  const tithiLimb = panchang.limbs[0];
  const varaLimb = panchang.limbs[1];
  const nakshatraLimb = panchang.limbs[2];

  // Reusable key per Vara or Nakshatra so saved mantras stay offline permanently across dates
  const cacheKey =
    basis === 'vara'
      ? `vara|${panchang.weekdayHi}`
      : `nakshatra|${nakshatraLimb.nameHi}`;

  const fetchMantraOnline = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!isOnline) {
        return;
      }

      if (!forceRefresh) {
        const cached = readOfflineEntry<OfflineVedicMantraData>(
          'vedic_mantra',
          cacheKey
        );
        if (cached && cached.origin === 'online') {
          setMantra(cached.data);
          setDataOrigin('cached-online');
          trackUsageEvent('vedic_mantra', 'offline-cache', cacheKey);
          setErrorHi(null);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setErrorHi(null);

      try {
        const res = await fetch('/api/vedic-mantra', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            basis,
            dateStrHi: panchang.dateStrHi,
            weekdayHi: panchang.weekdayHi,
            varaDeity: varaLimb.deityHi,
            varaLord: varaLimb.lordHi,
            nakshatraName: nakshatraLimb.nameHi,
            nakshatraDeity: nakshatraLimb.deityHi,
            nakshatraLord: nakshatraLimb.lordHi,
            tithiName: tithiLimb.nameHi,
            refresh: forceRefresh,
          }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          mantra?: OfflineVedicMantraData;
          error?: string;
        };

        if (!res.ok || !payload.mantra) {
          throw new Error(
            payload.error ||
              'दैनिक वैदिक मंत्र प्राप्त करने में त्रुटि आई। कृपया पुनः प्रयास करें।'
          );
        }

        writeOfflineEntry('vedic_mantra', cacheKey, payload.mantra, 'online');
        refreshCacheStats();
        trackUsageEvent('vedic_mantra', 'api', `${cacheKey}|${forceRefresh ? Date.now() : 'fetch'}`);
        setMantra(payload.mantra);
        setDataOrigin('cached-online');
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setMantra((prev) => prev ?? buildOfflineVedicMantra(panchang, basis));
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'ऑनलाइन सेवा उपलब्ध नहीं है — स्थानीय वैदिक मंत्र दिखाया जा रहा है।';
        setErrorHi(msg);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      basis,
      cacheKey,
      isOnline,
      nakshatraLimb.deityHi,
      nakshatraLimb.lordHi,
      nakshatraLimb.nameHi,
      panchang,
      refreshCacheStats,
      tithiLimb.nameHi,
      trackUsageEvent,
      varaLimb.deityHi,
      varaLimb.lordHi,
    ]
  );

  useEffect(() => {
    setErrorHi(null);

    const cached = readOfflineEntry<OfflineVedicMantraData>(
      'vedic_mantra',
      cacheKey
    );
    if (cached && cached.origin === 'online') {
      setMantra(cached.data);
      setDataOrigin('cached-online');
      trackUsageEvent('vedic_mantra', 'offline-cache', cacheKey);
      setLoading(false);
      return;
    }

    if (!isOnline || settings.onlineManualOnly) {
      setMantra(buildOfflineVedicMantra(panchang, basis));
      setDataOrigin('local-offline');
      trackUsageEvent('vedic_mantra', 'local-engine', cacheKey);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    void fetchMantraOnline(false, controller.signal);
    return () => controller.abort();
  }, [
    basis,
    cacheKey,
    fetchMantraOnline,
    isOnline,
    panchang,
    settings.onlineManualOnly,
    trackUsageEvent,
  ]);

  // Reset Japa counter when date or mantra basis changes
  useEffect(() => {
    setJapaCount(0);
    setCopied(false);
  }, [cacheKey, panchang.dateStrHi]);

  const handleCopyMantra = async () => {
    if (!mantra) return;
    const text = `${mantra.mantraTitleHi}\n${mantra.mantraDevanagari}\n${mantra.transliteration}\nअर्थ: ${mantra.hindiMeaning}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard may be restricted in some environments
    }
  };

  const activeContextLabel =
    basis === 'vara'
      ? `${panchang.weekdayHi} (${varaLimb.lordHi})`
      : `${nakshatraLimb.nameHi} नक्षत्र`;

  const progressPct = Math.min(100, Math.round((japaCount / japaTarget) * 100));
  const isGoalReached = japaCount >= japaTarget;

  return (
    <section
      id="vaidik-mantra"
      aria-labelledby="vaidik-mantra-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-20"
    >
      {/* Editorial Broadsheet Header Strip */}
      <div className="px-5 sm:px-6 py-4 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Flame className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
            <h2
              id="vaidik-mantra-heading"
              className="text-sm font-semibold text-[#1C1814]"
            >
              दैनिक वैदिक मंत्र
            </h2>
            <span aria-hidden="true">·</span>
            <span>शुभ स्तुति, उच्चारण एवं सरल अर्थ</span>
            <span aria-hidden="true">·</span>
            <span>{activeContextLabel}</span>
          </div>
        </div>

        {/* Basis Switcher & Offline/Online Control */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="मंत्र का आधार चुनें"
            className="inline-flex items-center p-0.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={basis === 'vara'}
              onClick={() => setBasis('vara')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                basis === 'vara'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              वार मंत्र ({panchang.weekdayHi})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={basis === 'nakshatra'}
              onClick={() => setBasis('nakshatra')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                basis === 'nakshatra'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              नक्षत्र मंत्र ({nakshatraLimb.nameHi})
            </button>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-[#645B50]">
            <HardDrive className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
            <span>
              {dataOrigin === 'cached-online' ? 'स्थानीय सहेजा गया' : 'ऑफ़लाइन मंत्र-कोश'}
            </span>
          </span>

          {isOnline ? (
            <button
              type="button"
              onClick={() => void fetchMantraOnline(dataOrigin === 'cached-online')}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              title="ऑनलाइन सेवा से अन्य प्रामाणिक शुभ मंत्र प्राप्त कर स्थानीय रूप से सहेजें"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {dataOrigin === 'cached-online' ? 'ऑनलाइन नया मंत्र' : 'ऑनलाइन मंत्र प्राप्त करें'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#645B50] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="ऑनलाइन मोड सेटिंग्स खोलें"
            >
              <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ऑनलाइन सेटिंग्स</span>
            </button>
          )}
        </div>
      </div>

      {/* Editorial Body */}
      <div className="p-5 sm:p-7">
        {errorHi && (
          <div className="mb-4 px-3.5 py-2.5 bg-[#FAF8F4] border border-[#9F2B2B]/30 rounded-md text-xs text-[#9F2B2B]">
            {errorHi}
          </div>
        )}

        {loading ? (
          <div className="space-y-4" aria-live="polite">
            <p className="text-xs font-medium text-[#645B50]">
              {activeContextLabel} के लिए शुभ वैदिक मंत्र तैयार किया जा रहा है...
            </p>
            <div className="h-24 w-full max-w-2xl bg-[#FAF8F4] border border-[#E4DDD1] rounded-md" />
            <div className="space-y-2 max-w-xl">
              <div className="h-4 w-full bg-[#F3EFE7] rounded" />
              <div className="h-4 w-4/5 bg-[#F3EFE7] rounded" />
            </div>
          </div>
        ) : mantra ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left 8 Columns: Sacred Mantra Plate, Transliteration & Hindi Meaning */}
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#B83B1D]">
                  {mantra.mantraTitleHi}
                  <span className="text-[#645B50] font-normal">
                    {' '}
                    · आराध्य देव: {mantra.deityHi}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() => void handleCopyMantra()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] text-xs font-medium text-[#645B50] hover:text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                      <span className="text-[#1B6B46]">कॉपी हो गया</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>मंत्र कॉपी करें</span>
                    </>
                  )}
                </button>
              </div>

              {/* Archival Mantra Recitation Inset */}
              <div className="mt-3 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                <p className="font-display text-2xl sm:text-[26px] leading-[1.55] text-[#1C1814] whitespace-pre-line">
                  {mantra.mantraDevanagari}
                </p>

                <div className="mt-4 pt-3.5 border-t border-[#E4DDD1]">
                  <p className="text-[11px] font-medium text-[#645B50]">
                    स्पष्ट उच्चारण (लिप्यंतरण)
                  </p>
                  <p className="mt-1 text-sm sm:text-[15px] italic text-[#463F37] leading-relaxed tracking-wide whitespace-pre-line">
                    {mantra.transliteration}
                  </p>
                </div>
              </div>

              {/* Simple Hindi Meaning */}
              <div className="mt-4">
                <p className="text-xs font-semibold text-[#1C1814]">सरल हिंदी भावार्थ</p>
                <p className="mt-1.5 text-[15px] leading-[1.8] text-[#1C1814] max-w-prose">
                  {mantra.hindiMeaning}
                </p>
              </div>
            </div>

            {/* Right 4 Columns: Chanting Guidance & Interactive Japa Counter */}
            <div className="lg:col-span-4 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-5">
              {mantra.chantingGuidanceHi && (
                <div>
                  <p className="text-xs font-semibold text-[#1B6B46]">जप विधि एवं समय</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1C1814]">
                    {mantra.chantingGuidanceHi}
                  </p>
                </div>
              )}

              {mantra.benefitHi && (
                <div className="pt-4 border-t border-[#E4DDD1]">
                  <p className="text-xs font-semibold text-[#645B50]">आध्यात्मिक प्रभाव</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#645B50]">
                    {mantra.benefitHi}
                  </p>
                </div>
              )}

              {/* Compact Interactive Japa Counter */}
              <div className="pt-4 border-t border-[#E4DDD1]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1C1814]">जप गणना (संकल्प)</p>
                  <div className="inline-flex items-center gap-1">
                    {JAPA_TARGETS.map((target) => (
                      <button
                        key={target}
                        type="button"
                        onClick={() => setJapaTarget(target)}
                        className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                          japaTarget === target
                            ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                            : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D]'
                        }`}
                      >
                        {target}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="font-mono tabular-nums">
                    <span className="text-2xl font-semibold text-[#1C1814]">{japaCount}</span>
                    <span className="text-xs text-[#645B50]"> / {japaTarget}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setJapaCount((c) => c + 1)}
                      className="px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      +1 जप
                    </button>
                    {japaCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setJapaCount(0)}
                        aria-label="जप गणना रीसेट करें"
                        title="रीसेट करें"
                        className="p-2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Hairline Progress Track */}
                <div className="mt-3 h-1.5 w-full bg-[#F3EFE7] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      isGoalReached ? 'bg-[#1B6B46]' : 'bg-[#B83B1D]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {isGoalReached && (
                  <p className="mt-2 text-xs font-medium text-[#1B6B46]">
                    आपका {japaTarget} जप का संकल्प पूर्ण हुआ। शुभमस्तु।
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
