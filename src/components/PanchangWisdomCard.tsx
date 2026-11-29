import React, { useCallback, useEffect, useState } from 'react';
import { Check, HardDrive, RefreshCw, ScrollText, Settings2 } from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import { readOfflineEntry, writeOfflineEntry } from '../lib/offlineCache';
import {
  OfflinePanchangWisdomData,
  buildOfflinePanchangWisdom,
} from '../lib/offlineContentGenerators';
import { useAppSettings } from '../context/AppSettingsContext';

interface PanchangWisdomCardProps {
  panchang: PanchangData;
}

export const PanchangWisdomCard: React.FC<PanchangWisdomCardProps> = ({ panchang }) => {
  const { isOnline, settings, refreshCacheStats, trackUsageEvent, onOpenSettings } =
    useAppSettings();

  const [wisdom, setWisdom] = useState<OfflinePanchangWisdomData | null>(null);
  const [dataOrigin, setDataOrigin] = useState<'cached-online' | 'local-offline'>('local-offline');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorHi, setErrorHi] = useState<string | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);

  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];
  const karanaLimb = panchang.limbs[4];

  // Reusable Yoga+Karana cache key so identical combinations never call the API twice across dates
  const cacheKey = `${yogaLimb.nameHi}|${karanaLimb.nameHi}|${panchang.karanaSecondHi}`;

  const fetchWisdomOnline = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!isOnline) {
        return;
      }

      if (!forceRefresh) {
        const cached = readOfflineEntry<OfflinePanchangWisdomData>('panchang_wisdom', cacheKey);
        if (cached && cached.origin === 'online') {
          setWisdom(cached.data);
          setDataOrigin('cached-online');
          trackUsageEvent('panchang_wisdom', 'offline-cache', cacheKey);
          setErrorHi(null);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setErrorHi(null);

      try {
        const res = await fetch('/api/panchang-wisdom', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            dateStrHi: panchang.dateStrHi,
            weekdayHi: panchang.weekdayHi,
            yogaName: yogaLimb.nameHi,
            yogaQualityLabel: yogaLimb.qualityLabelHi,
            yogaGuidance: yogaLimb.guidanceHi,
            karanaName: karanaLimb.nameHi,
            karanaSecond: panchang.karanaSecondHi,
            karanaDeity: karanaLimb.deityHi,
            karanaNature: karanaLimb.natureHi,
            karanaQualityLabel: karanaLimb.qualityLabelHi,
            tithiName: tithiLimb.nameHi,
            nakshatraName: nakshatraLimb.nameHi,
            refresh: forceRefresh,
          }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          wisdom?: OfflinePanchangWisdomData;
          error?: string;
        };

        if (!res.ok || !payload.wisdom) {
          throw new Error(
            payload.error || 'पंचांग बोध मार्गदर्शन प्राप्त करने में त्रुटि आई। कृपया पुनः प्रयास करें।'
          );
        }

        writeOfflineEntry('panchang_wisdom', cacheKey, payload.wisdom, 'online');
        refreshCacheStats();
        trackUsageEvent('panchang_wisdom', 'api', `${cacheKey}|${forceRefresh ? Date.now() : 'fetch'}`);
        setWisdom(payload.wisdom);
        setDataOrigin('cached-online');
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Gracefully keep/fallback to local offline data so user is never blocked
        setWisdom((prev) => prev ?? buildOfflinePanchangWisdom(panchang));
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'ऑनलाइन सेवा उपलब्ध नहीं है — स्थानीय ऑफ़लाइन मार्गदर्शन दिखाया जा रहा है।';
        setErrorHi(msg);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      cacheKey,
      isOnline,
      karanaLimb.deityHi,
      karanaLimb.nameHi,
      karanaLimb.natureHi,
      karanaLimb.qualityLabelHi,
      nakshatraLimb.nameHi,
      panchang,
      refreshCacheStats,
      tithiLimb.nameHi,
      trackUsageEvent,
      yogaLimb.guidanceHi,
      yogaLimb.nameHi,
      yogaLimb.qualityLabelHi,
    ]
  );

  // Strict Offline-First Resolution:
  // 1. Always load from local machine cache first if already saved.
  // 2. If offline OR onlineManualOnly, show deterministic local Vedic data with ZERO API calls.
  // 3. Only if explicitly Online + auto allowed + not yet saved locally, fetch once and cache forever.
  useEffect(() => {
    setCheckedSteps([]);
    setErrorHi(null);

    const cached = readOfflineEntry<OfflinePanchangWisdomData>('panchang_wisdom', cacheKey);
    if (cached && cached.origin === 'online') {
      setWisdom(cached.data);
      setDataOrigin('cached-online');
      trackUsageEvent('panchang_wisdom', 'offline-cache', cacheKey);
      setLoading(false);
      return;
    }

    if (!isOnline || settings.onlineManualOnly) {
      setWisdom(buildOfflinePanchangWisdom(panchang));
      setDataOrigin('local-offline');
      trackUsageEvent('panchang_wisdom', 'local-engine', cacheKey);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    void fetchWisdomOnline(false, controller.signal);
    return () => controller.abort();
  }, [cacheKey, fetchWisdomOnline, isOnline, panchang, settings.onlineManualOnly, trackUsageEvent]);

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  return (
    <section
      id="panchang-bodh"
      aria-labelledby="panchang-bodh-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-20"
    >
      {/* Editorial Header Strip */}
      <div className="px-5 sm:px-6 py-4 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ScrollText className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
            <h2
              id="panchang-bodh-heading"
              className="text-sm font-semibold text-[#1C1814]"
            >
              पंचांग बोध
            </h2>
            <span aria-hidden="true">·</span>
            <span>योग एवं करण आधारित आध्यात्मिक मार्गदर्शन</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#1C1814] font-medium">
              {yogaLimb.nameHi} योग · {karanaLimb.nameHi} करण
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1 text-[11px] text-[#645B50]">
            <HardDrive className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
            <span>
              {dataOrigin === 'cached-online' ? 'स्थानीय सहेजा गया' : 'ऑफ़लाइन डेटा'}
            </span>
          </span>

          {isOnline ? (
            <button
              type="button"
              onClick={() => void fetchWisdomOnline(dataOrigin === 'cached-online')}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              title="ऑनलाइन सेवा से ताज़ा आध्यात्मिक मार्गदर्शन प्राप्त कर स्थानीय रूप से सहेजें"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {dataOrigin === 'cached-online' ? 'ऑनलाइन ताज़ा करें' : 'ऑनलाइन विस्तृत प्राप्त करें'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#645B50] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="ऑनलाइन सेवा चालू करने के लिए सेटिंग्स खोलें"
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
              {yogaLimb.nameHi} योग एवं {karanaLimb.nameHi} करण के लिए आध्यात्मिक मार्गदर्शन तैयार किया जा रहा है...
            </p>
            <div className="h-6 w-2/3 max-w-md bg-[#F3EFE7] rounded" />
            <div className="space-y-2 max-w-2xl">
              <div className="h-4 w-full bg-[#F3EFE7] rounded" />
              <div className="h-4 w-5/6 bg-[#F3EFE7] rounded" />
            </div>
          </div>
        ) : wisdom ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left 7 Columns: Combined Synthesis & Yoga/Karana Dual Advice */}
            <div className="lg:col-span-7">
              <p className="text-xs text-[#645B50]">
                <span className="font-medium text-[#B83B1D]">{yogaLimb.nameHi} योग</span>
                {yogaLimb.endTimeMinutes !== null && (
                  <span className="font-mono tabular-nums">
                    {' '}
                    (अंत {formatTimeShortHi(yogaLimb.endTimeMinutes)})
                  </span>
                )}
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                <span className="font-medium text-[#1C1814]">{karanaLimb.nameHi} करण</span>
                {panchang.karanaSecondHi && (
                  <span> → {panchang.karanaSecondHi}</span>
                )}
              </p>

              <h3 className="mt-1.5 font-display text-2xl sm:text-[26px] text-[#1C1814] leading-snug">
                {wisdom.headlineHi}
              </h3>

              <p className="mt-3 text-[15px] leading-[1.8] text-[#1C1814] max-w-prose">
                {wisdom.synthesisHi}
              </p>

              {/* Yoga & Karana Specific Advice Split */}
              <div className="mt-5 pt-5 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <p className="font-semibold text-[#1C1814]">{yogaLimb.nameHi} योग संदेश</p>
                    <span className="text-[#645B50]">{yogaLimb.qualityLabelHi}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#463F37]">
                    {wisdom.yogaAdviceHi}
                  </p>
                </div>

                <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <p className="font-semibold text-[#1C1814]">{karanaLimb.nameHi} करण संदेश</p>
                    <span className="text-[#645B50]">{karanaLimb.natureHi}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#463F37]">
                    {wisdom.karanaAdviceHi}
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: 3 Actionable Steps, Mindful Restraint & Closing Sutra */}
            <div className="lg:col-span-5 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-5">
              {wisdom.actionStepsHi.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#1B6B46]">
                    आज के व्यावहारिक आध्यात्मिक कदम
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {wisdom.actionStepsHi.map((step, idx) => {
                      const isDone = checkedSteps.includes(idx);
                      return (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() => toggleStep(idx)}
                            aria-pressed={isDone}
                            className="w-full text-left flex items-start gap-2.5 group cursor-pointer"
                          >
                            <span
                              className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                isDone
                                  ? 'bg-[#1B6B46] border-[#1B6B46] text-[#FAF8F4]'
                                  : 'bg-[#FFFFFF] border-[#C9C0B1] group-hover:border-[#B83B1D] text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" aria-hidden="true" />
                            </span>
                            <span
                              className={`text-sm leading-relaxed transition-colors ${
                                isDone
                                  ? 'text-[#645B50] line-through decoration-[#C9C0B1]'
                                  : 'text-[#1C1814]'
                              }`}
                            >
                              {step}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {wisdom.avoidNoteHi && (
                <div className="pt-4 border-t border-[#E4DDD1]">
                  <p className="text-xs font-semibold text-[#9A6314]">संयम संकेत</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#645B50]">
                    {wisdom.avoidNoteHi}
                  </p>
                </div>
              )}

              {wisdom.closingSutraHi && (
                <div className="pt-4 border-t border-[#E4DDD1]">
                  <p className="text-xs text-[#645B50]">दैनिक बोध सूत्र</p>
                  <blockquote className="mt-1.5 font-display italic text-lg leading-relaxed text-[#1C1814]">
                    “{wisdom.closingSutraHi}”
                  </blockquote>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
