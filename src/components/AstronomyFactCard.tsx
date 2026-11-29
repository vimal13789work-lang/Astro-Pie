import React, { useCallback, useEffect, useState } from 'react';
import { HardDrive, Orbit, RefreshCw, Settings2 } from 'lucide-react';
import { PanchangData, formatDegreesHi } from '../lib/vedicPanchang';
import { readOfflineEntry, writeOfflineEntry } from '../lib/offlineCache';
import {
  OfflineAstronomyFactData,
  OfflineAstronomyTopic,
  buildOfflineAstronomyFact,
} from '../lib/offlineContentGenerators';
import { useAppSettings } from '../context/AppSettingsContext';

export type AstronomyTopic = OfflineAstronomyTopic;

interface AstronomyFactCardProps {
  panchang: PanchangData;
}

const TOPIC_TABS: { id: AstronomyTopic; labelHi: string }[] = [
  { id: 'auto', labelHi: 'आज का विषय' },
  { id: 'solstice', labelHi: 'अयन (संक्रांति)' },
  { id: 'equinox', labelHi: 'विषुव' },
  { id: 'eclipse', labelHi: 'ग्रहण विज्ञान' },
  { id: 'ayanamsa', labelHi: 'अयनांश' },
];

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export const AstronomyFactCard: React.FC<AstronomyFactCardProps> = ({ panchang }) => {
  const { isOnline, settings, refreshCacheStats, trackUsageEvent, onOpenSettings } =
    useAppSettings();

  const [topic, setTopic] = useState<AstronomyTopic>('auto');
  const [fact, setFact] = useState<OfflineAstronomyFactData | null>(null);
  const [dataOrigin, setDataOrigin] = useState<'cached-online' | 'local-offline'>(
    'local-offline'
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [errorHi, setErrorHi] = useState<string | null>(null);

  const dayOfYear = getDayOfYear(panchang.date);
  const ayanamsaStrHi = formatDegreesHi(panchang.ayanamsa);

  // Reusable topic + season key so cached facts stay offline permanently
  const resolvedTopicForKey: Exclude<AstronomyTopic, 'auto'> =
    topic === 'auto'
      ? (['ayanamsa', 'solstice', 'equinox', 'eclipse'] as const)[dayOfYear % 4]
      : topic;
  const cacheKey = `${resolvedTopicForKey}|${panchang.ayanaHi}|${panchang.rituHi}`;

  const fetchAstronomyFactOnline = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!isOnline) {
        return;
      }

      if (!forceRefresh) {
        const cached = readOfflineEntry<OfflineAstronomyFactData>(
          'astronomy_fact',
          cacheKey
        );
        if (cached && cached.origin === 'online') {
          setFact(cached.data);
          setDataOrigin('cached-online');
          trackUsageEvent('astronomy_fact', 'offline-cache', cacheKey);
          setErrorHi(null);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setErrorHi(null);

      try {
        const res = await fetch('/api/astronomy-fact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            topic,
            dateStrHi: panchang.dateStrHi,
            dayOfYear,
            ayanaHi: panchang.ayanaHi,
            rituHi: panchang.rituHi,
            suryaRashiHi: panchang.suryaRashiHi,
            chandraRashiHi: panchang.chandraRashiHi,
            pakshaHi: panchang.pakshaHi,
            ayanamsaStrHi,
            moonIllumination: panchang.moonIllumination,
            refresh: forceRefresh,
          }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          fact?: OfflineAstronomyFactData;
          error?: string;
        };

        if (!res.ok || !payload.fact) {
          throw new Error(
            payload.error || 'खगोल तथ्य प्राप्त करने में त्रुटि आई। कृपया पुनः प्रयास करें।'
          );
        }

        writeOfflineEntry('astronomy_fact', cacheKey, payload.fact, 'online');
        refreshCacheStats();
        trackUsageEvent('astronomy_fact', 'api', `${cacheKey}|${forceRefresh ? Date.now() : 'fetch'}`);
        setFact(payload.fact);
        setDataOrigin('cached-online');
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setFact((prev) => prev ?? buildOfflineAstronomyFact(panchang, topic));
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'ऑनलाइन सेवा उपलब्ध नहीं है — स्थानीय खगोल विवरण दिखाया जा रहा है।';
        setErrorHi(msg);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      ayanamsaStrHi,
      cacheKey,
      dayOfYear,
      isOnline,
      panchang,
      refreshCacheStats,
      topic,
      trackUsageEvent,
    ]
  );

  useEffect(() => {
    setErrorHi(null);

    const cached = readOfflineEntry<OfflineAstronomyFactData>(
      'astronomy_fact',
      cacheKey
    );
    if (cached && cached.origin === 'online') {
      setFact(cached.data);
      setDataOrigin('cached-online');
      trackUsageEvent('astronomy_fact', 'offline-cache', cacheKey);
      setLoading(false);
      return;
    }

    if (!isOnline || settings.onlineManualOnly) {
      setFact(buildOfflineAstronomyFact(panchang, topic));
      setDataOrigin('local-offline');
      trackUsageEvent('astronomy_fact', 'local-engine', cacheKey);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    void fetchAstronomyFactOnline(false, controller.signal);
    return () => controller.abort();
  }, [
    cacheKey,
    fetchAstronomyFactOnline,
    isOnline,
    panchang,
    settings.onlineManualOnly,
    topic,
    trackUsageEvent,
  ]);

  return (
    <section
      id="khagol-gyan"
      aria-labelledby="khagol-gyan-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            12. दैनिक वैदिक खगोल विज्ञान एवं आकाशीय घटनाएँ
          </p>
          <h2
            id="khagol-gyan-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            दैनिक खगोल तथ्य — अयन, विषुव एवं ग्रहण विज्ञान
          </h2>
        </div>

        <p className="text-xs text-[#645B50] font-mono tabular-nums">
          {panchang.ayanaHi} · {panchang.rituHi} · अयनांश {ayanamsaStrHi}
        </p>
      </div>

      {/* Archival Educational Card */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        {/* Topic Filter & Offline/Online Control Bar */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="खगोलीय विषय चुनें"
            className="flex flex-wrap items-center gap-1"
          >
            {TOPIC_TABS.map((tab) => {
              const isSelected = topic === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setTopic(tab.id)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    isSelected
                      ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                      : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                  }`}
                >
                  {tab.labelHi}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
            <span className="inline-flex items-center gap-1 text-[11px] text-[#645B50]">
              <HardDrive className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
              <span>
                {dataOrigin === 'cached-online' ? 'स्थानीय सहेजा गया' : 'ऑफ़लाइन खगोल-कोश'}
              </span>
            </span>

            {isOnline ? (
              <button
                type="button"
                onClick={() =>
                  void fetchAstronomyFactOnline(dataOrigin === 'cached-online')
                }
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {dataOrigin === 'cached-online' ? 'ऑनलाइन नया तथ्य' : 'ऑनलाइन विस्तृत तथ्य'}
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

        {/* Educational Card Content */}
        <div className="p-5 sm:p-7">
          {errorHi && (
            <div className="mb-4 px-3.5 py-2.5 bg-[#FAF8F4] border border-[#9F2B2B]/30 rounded-md text-xs text-[#9F2B2B]">
              {errorHi}
            </div>
          )}

          {loading ? (
            <div className="space-y-4" aria-live="polite">
              <p className="text-xs font-medium text-[#645B50]">
                वैदिक खगोल तथ्य तैयार किया जा रहा है...
              </p>
              <div className="h-6 w-2/3 max-w-md bg-[#F3EFE7] rounded" />
              <div className="space-y-2 max-w-2xl">
                <div className="h-4 w-full bg-[#F3EFE7] rounded" />
                <div className="h-4 w-11/12 bg-[#F3EFE7] rounded" />
                <div className="h-4 w-4/5 bg-[#F3EFE7] rounded" />
              </div>
            </div>
          ) : fact ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left 8 Columns: Main Educational Explanation */}
              <div className="lg:col-span-8">
                <div className="flex items-center gap-2 text-xs text-[#B83B1D] font-medium">
                  <Orbit className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{fact.topicLabelHi}</span>
                  <span className="text-[#645B50] font-normal" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#645B50] font-normal">{panchang.dateStrHi}</span>
                </div>

                <h3 className="mt-2 font-display text-2xl sm:text-[28px] text-[#1C1814] leading-snug">
                  {fact.headlineHi}
                </h3>

                <p className="mt-3 text-[15px] leading-[1.8] text-[#1C1814] max-w-prose">
                  {fact.factBodyHi}
                </p>

                {fact.vedicConnectionHi && (
                  <div className="mt-4 pt-4 border-t border-[#E4DDD1]">
                    <p className="text-xs font-semibold text-[#1C1814]">
                      वैदिक खगोल एवं पंचांग परंपरा से संबंध
                    </p>
                    <p className="mt-1 text-sm leading-[1.75] text-[#645B50] max-w-prose">
                      {fact.vedicConnectionHi}
                    </p>
                  </div>
                )}
              </div>

              {/* Right 4 Columns: Key Astronomical Figure & Sky Observation Note */}
              <div className="lg:col-span-4 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-5">
                <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <p className="text-xs text-[#645B50]">{fact.keyMetricLabelHi}</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#1C1814]">
                    {fact.keyMetricValueHi}
                  </p>
                </div>

                {fact.observeTipHi && (
                  <div>
                    <p className="text-xs font-semibold text-[#1B6B46]">
                      आज का आकाश एवं पंचांग अवलोकन
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#1C1814]">
                      {fact.observeTipHi}
                    </p>
                  </div>
                )}

                <dl className="pt-4 border-t border-[#E4DDD1] space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#645B50]">वर्तमान अयन</dt>
                    <dd className="font-medium text-[#1C1814]">{panchang.ayanaHi}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#645B50]">सूर्य निरयण राशि</dt>
                    <dd className="font-medium text-[#1C1814]">{panchang.suryaRashiHi}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#645B50]">लाहिड़ी अयनांश</dt>
                    <dd className="font-mono tabular-nums font-medium text-[#1C1814]">
                      {ayanamsaStrHi}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
};
