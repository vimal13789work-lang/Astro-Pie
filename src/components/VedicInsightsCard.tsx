import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, HardDrive, RefreshCw, Settings2 } from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { readOfflineEntry, writeOfflineEntry } from '../lib/offlineCache';
import {
  OfflineVedicInsightData,
  buildOfflineVedicInsight,
} from '../lib/offlineContentGenerators';
import { useAppSettings } from '../context/AppSettingsContext';

export type InsightFocus = 'tithi' | 'nakshatra';

interface VedicInsightsCardProps {
  panchang: PanchangData;
}

export const VedicInsightsCard: React.FC<VedicInsightsCardProps> = ({ panchang }) => {
  const { isOnline, settings, refreshCacheStats, trackUsageEvent, onOpenSettings } =
    useAppSettings();

  const [focus, setFocus] = useState<InsightFocus>('tithi');
  const [insight, setInsight] = useState<OfflineVedicInsightData | null>(null);
  const [dataOrigin, setDataOrigin] = useState<'cached-online' | 'local-offline'>('local-offline');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorHi, setErrorHi] = useState<string | null>(null);

  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];

  // Reusable subject key so Tithi or Nakshatra insights are permanently cached once saved
  const cacheKey =
    focus === 'tithi'
      ? `tithi|${tithiLimb.nameHi}|${panchang.pakshaHi}`
      : `nakshatra|${nakshatraLimb.nameHi}`;

  const fetchInsightOnline = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!isOnline) {
        return;
      }

      if (!forceRefresh) {
        const cached = readOfflineEntry<OfflineVedicInsightData>('vedic_insight', cacheKey);
        if (cached && cached.origin === 'online') {
          setInsight(cached.data);
          setDataOrigin('cached-online');
          trackUsageEvent('vedic_insight', 'offline-cache', cacheKey);
          setErrorHi(null);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setErrorHi(null);

      try {
        const res = await fetch('/api/vedic-insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            focus,
            dateStrHi: panchang.dateStrHi,
            weekdayHi: panchang.weekdayHi,
            tithiName: tithiLimb.nameHi,
            tithiDeity: tithiLimb.deityHi,
            tithiGroup: tithiLimb.natureHi,
            nakshatraName: nakshatraLimb.nameHi,
            nakshatraDeity: nakshatraLimb.deityHi,
            nakshatraLord: nakshatraLimb.lordHi,
            pakshaHi: panchang.pakshaHi,
            monthHi: panchang.purnimantaMonthHi,
            yogaName: yogaLimb.nameHi,
            refresh: forceRefresh,
          }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          insight?: OfflineVedicInsightData;
          error?: string;
        };

        if (!res.ok || !payload.insight) {
          throw new Error(
            payload.error || 'वैदिक अंतर्दृष्टि प्राप्त करने में त्रुटि आई। कृपया पुनः प्रयास करें।'
          );
        }

        writeOfflineEntry('vedic_insight', cacheKey, payload.insight, 'online');
        refreshCacheStats();
        trackUsageEvent('vedic_insight', 'api', `${cacheKey}|${forceRefresh ? Date.now() : 'fetch'}`);
        setInsight(payload.insight);
        setDataOrigin('cached-online');
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setInsight((prev) => prev ?? buildOfflineVedicInsight(panchang, focus));
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'ऑनलाइन सेवा उपलब्ध नहीं है — स्थानीय शास्त्रीय विवेचन दिखाया जा रहा है।';
        setErrorHi(msg);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      cacheKey,
      focus,
      isOnline,
      nakshatraLimb.deityHi,
      nakshatraLimb.lordHi,
      nakshatraLimb.nameHi,
      panchang,
      refreshCacheStats,
      tithiLimb.deityHi,
      tithiLimb.nameHi,
      tithiLimb.natureHi,
      trackUsageEvent,
      yogaLimb.nameHi,
    ]
  );

  useEffect(() => {
    setErrorHi(null);

    const cached = readOfflineEntry<OfflineVedicInsightData>('vedic_insight', cacheKey);
    if (cached && cached.origin === 'online') {
      setInsight(cached.data);
      setDataOrigin('cached-online');
      trackUsageEvent('vedic_insight', 'offline-cache', cacheKey);
      setLoading(false);
      return;
    }

    if (!isOnline || settings.onlineManualOnly) {
      setInsight(buildOfflineVedicInsight(panchang, focus));
      setDataOrigin('local-offline');
      trackUsageEvent('vedic_insight', 'local-engine', cacheKey);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    void fetchInsightOnline(false, controller.signal);
    return () => controller.abort();
  }, [cacheKey, fetchInsightOnline, focus, isOnline, panchang, settings.onlineManualOnly, trackUsageEvent]);

  const activeSubjectName =
    focus === 'tithi' ? tithiLimb.nameHi : `${nakshatraLimb.nameHi} नक्षत्र`;
  const activeDeity = focus === 'tithi' ? tithiLimb.deityHi : nakshatraLimb.deityHi;

  return (
    <section
      id="vaidik-antardrishti"
      aria-labelledby="vaidik-antardrishti-heading"
      className="mt-10 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Editorial Broadsheet Header Strip */}
      <div className="px-5 sm:px-6 py-4 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
            <h2
              id="vaidik-antardrishti-heading"
              className="text-sm font-semibold text-[#1C1814]"
            >
              वैदिक अंतर्दृष्टि
            </h2>
            <span aria-hidden="true">·</span>
            <span>दैनिक शास्त्रीय विवेचन</span>
            <span aria-hidden="true">·</span>
            <span>{activeSubjectName}</span>
          </div>
        </div>

        {/* Interactive Focus Switcher & Offline/Online Control */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="विवेचन विषय चुनें"
            className="inline-flex items-center p-0.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={focus === 'tithi'}
              onClick={() => setFocus('tithi')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                focus === 'tithi'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              तिथि का महत्व
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={focus === 'nakshatra'}
              onClick={() => setFocus('nakshatra')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                focus === 'nakshatra'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              नक्षत्र का महत्व
            </button>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-[#645B50]">
            <HardDrive className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
            <span>
              {dataOrigin === 'cached-online' ? 'स्थानीय सहेजा गया' : 'ऑफ़लाइन डेटा'}
            </span>
          </span>

          {isOnline ? (
            <button
              type="button"
              onClick={() => void fetchInsightOnline(dataOrigin === 'cached-online')}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              title="ऑनलाइन सेवा से नया शास्त्रीय विवेचन प्राप्त कर स्थानीय रूप से सहेजें"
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
              {activeSubjectName} का शास्त्रीय विवेचन तैयार किया जा रहा है...
            </p>
            <div className="h-6 w-2/3 max-w-md bg-[#F3EFE7] rounded" />
            <div className="space-y-2 max-w-2xl">
              <div className="h-4 w-full bg-[#F3EFE7] rounded" />
              <div className="h-4 w-11/12 bg-[#F3EFE7] rounded" />
              <div className="h-4 w-4/5 bg-[#F3EFE7] rounded" />
            </div>
          </div>
        ) : insight ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left 8 Columns: Main Editorial Prose */}
            <div className="lg:col-span-8">
              <p className="text-xs font-medium text-[#B83B1D]">
                {insight.kickerHi}
                <span className="text-[#645B50] font-normal">
                  {' '}
                  · अधिपति देवता: {activeDeity}
                </span>
              </p>

              <h3 className="mt-1.5 font-display text-2xl sm:text-[28px] text-[#1C1814] leading-snug">
                {insight.titleHi}
              </h3>

              <p className="mt-3 text-[15px] leading-[1.8] text-[#1C1814] max-w-prose">
                {insight.significanceHi}
              </p>

              {insight.traditionHi && (
                <p className="mt-3 text-sm leading-[1.75] text-[#645B50] max-w-prose">
                  {insight.traditionHi}
                </p>
              )}
            </div>

            {/* Right 4 Columns: Daily Practice & Contemplative Maxim */}
            <div className="lg:col-span-4 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-5">
              {insight.dailyPracticeHi && (
                <div>
                  <p className="text-xs font-semibold text-[#1B6B46]">
                    आज का सकारात्मक आचरण
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1C1814]">
                    {insight.dailyPracticeHi}
                  </p>
                </div>
              )}

              {insight.reflectionQuoteHi && (
                <div className="pt-4 border-t border-[#E4DDD1]">
                  <p className="text-xs text-[#645B50]">दैनिक चिंतन सूत्र</p>
                  <blockquote className="mt-1.5 font-display italic text-lg leading-relaxed text-[#1C1814]">
                    “{insight.reflectionQuoteHi}”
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
