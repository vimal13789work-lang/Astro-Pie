import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  Activity,
  Cpu,
  HardDrive,
  PieChart as PieChartIcon,
  RotateCcw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  ALL_CACHE_NAMESPACES,
  CACHE_NAMESPACE_LABELS_HI,
  formatBytesHi,
} from '../lib/offlineCache';
import { ESTIMATED_TOKENS_PER_MODULE } from '../lib/usageAnalytics';

interface PieSliceDatum {
  id: 'local-engine' | 'offline-cache' | 'api';
  name: string;
  value: number;
  color: string;
  descriptionHi: string;
  tokenImpactHi: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: PieSliceDatum;
  }>;
  totalCount: number;
}

const UsagePieTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  totalCount,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const sharePct =
    totalCount > 0 ? Math.round((item.value / totalCount) * 100) : 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md px-3.5 py-2.5 shadow-sm max-w-[240px]">
      <div className="flex items-center gap-2">
        <span
          className="w-2.5 h-2.5 rounded-xs shrink-0"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <p className="text-xs font-semibold text-[#1C1814]">{item.name}</p>
      </div>
      <p className="mt-1 font-mono text-xs tabular-nums text-[#1C1814]">
        {item.value} लोड ({sharePct}%)
      </p>
      <p className="mt-1 text-[11px] text-[#645B50] leading-relaxed">
        {item.descriptionHi}
      </p>
      <p className="mt-1 text-[11px] font-medium text-[#1B6B46]">
        {item.tokenImpactHi}
      </p>
    </div>
  );
};

export const UsageAnalyticsDashboard: React.FC = () => {
  const { isOffline, cacheStats, usageStats, resetUsageStats } = useAppSettings();
  const [confirmReset, setConfirmReset] = useState(false);

  const totalOfflineLoads =
    usageStats.totalLocalEngineServes + usageStats.totalOfflineCacheHits;
  const totalLoads = totalOfflineLoads + usageStats.totalApiCalls;

  const offlineSharePct =
    totalLoads > 0 ? Math.round((totalOfflineLoads / totalLoads) * 100) : 100;
  const apiSharePct = totalLoads > 0 ? 100 - offlineSharePct : 0;

  const pieData = useMemo<PieSliceDatum[]>(() => {
    if (totalLoads === 0) {
      return [
        {
          id: 'local-engine',
          name: 'स्थानीय ऑफ़लाइन तैयार',
          value: 1,
          color: '#1B6B46',
          descriptionHi:
            'पंचांग, कुंडली, दशा और मंत्र अभी 100% स्थानीय ऑफ़लाइन प्रणाली के लिए तैयार हैं।',
          tokenImpactHi: '0 ऑनलाइन टोकन उपयोग',
        },
      ];
    }

    const slices: PieSliceDatum[] = [];

    if (usageStats.totalLocalEngineServes > 0) {
      slices.push({
        id: 'local-engine',
        name: 'स्थानीय ऑफ़लाइन इंजन',
        value: usageStats.totalLocalEngineServes,
        color: '#1B6B46',
        descriptionHi: 'अंतर्निर्मित वैदिक गणना व ग्रंथ-कोश से सीधे लोड किया गया डेटा।',
        tokenImpactHi: '0 टोकन खर्च · 100% ऑफ़लाइन',
      });
    }

    if (usageStats.totalOfflineCacheHits > 0) {
      slices.push({
        id: 'offline-cache',
        name: 'मशीन कैश पुनः उपयोग',
        value: usageStats.totalOfflineCacheHits,
        color: '#B57B1B',
        descriptionHi:
          'पूर्व में सहेजे गए डेटा को बिना दोबारा API कॉल किए मशीन से लोड किया गया।',
        tokenImpactHi: 'दोबारा टोकन खर्च से बचाव',
      });
    }

    if (usageStats.totalApiCalls > 0) {
      slices.push({
        id: 'api',
        name: 'ऑनलाइन API अनुरोध',
        value: usageStats.totalApiCalls,
        color: '#B83B1D',
        descriptionHi:
          'ऑनलाइन मोड में नए विस्तारित मार्गदर्शन के लिए किए गए वास्तविक अनुरोध।',
        tokenImpactHi: `~${usageStats.estimatedTokensUsed.toLocaleString('en-IN')} अनुमानित टोकन`,
      });
    }

    return slices;
  }, [
    totalLoads,
    usageStats.estimatedTokensUsed,
    usageStats.totalApiCalls,
    usageStats.totalLocalEngineServes,
    usageStats.totalOfflineCacheHits,
  ]);

  const handleConfirmReset = () => {
    resetUsageStats();
    setConfirmReset(false);
  };

  return (
    <div
      id="usage-analytics"
      role="region"
      aria-labelledby="usage-analytics-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Header Bar */}
      <div className="px-5 sm:px-6 py-4 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <PieChartIcon
            className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h3
              id="usage-analytics-heading"
              className="text-sm font-semibold text-[#1C1814]"
            >
              उपयोग एवं टोकन विश्लेषण (API बनाम ऑफ़लाइन कैश)
            </h3>
            <p className="text-xs text-[#645B50] mt-0.5">
              देखें कि आपका ऐप कितने प्रतिशत स्थानीय ऑफ़लाइन डेटा का उपयोग कर रहा है और कितने टोकन बचाए गए हैं।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isOffline ? 'text-[#1B6B46]' : 'text-[#B83B1D]'
            }`}
          >
            {isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ऑफ़लाइन सुरक्षित</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ऑनलाइन सक्रिय</span>
              </>
            )}
          </span>

          {totalLoads > 0 && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>आँकड़े रीसेट</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Reset Confirmation */}
      {confirmReset && (
        <div className="px-5 sm:px-6 py-3 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-[#1C1814]">
            क्या आप उपयोग विश्लेषण के सभी गणना आँकड़े शून्य (0) करना चाहते हैं? (आपका सहेजा गया ऑफ़लाइन कैश नहीं मिटेगा।)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-3 py-1.5 font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded transition-colors cursor-pointer"
            >
              हाँ, रीसेट करें
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 font-medium bg-[#FFFFFF] border border-[#E4DDD1] text-[#1C1814] rounded transition-colors cursor-pointer"
            >
              रद्द करें
            </button>
          </div>
        </div>
      )}

      {/* Top 4 KPI Cells */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E4DDD1] border-b border-[#E4DDD1] bg-[#FAF8F4]">
        <div className="p-4 sm:p-5">
          <p className="text-[11px] font-medium text-[#645B50] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
            <span>ऑफ़लाइन दक्षता दर</span>
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1B6B46]">
            {offlineSharePct}%
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50]">
            {totalLoads === 0
              ? 'शून्य API उपयोग स्थिति'
              : `${totalOfflineLoads} / ${totalLoads} लोड स्थानीय`}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[11px] font-medium text-[#645B50] flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-[#B57B1B]" aria-hidden="true" />
            <span>स्थानीय / कैश लोड</span>
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1C1814]">
            {totalOfflineLoads}
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50]">
            इंजन {usageStats.totalLocalEngineServes} · कैश {usageStats.totalOfflineCacheHits}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[11px] font-medium text-[#645B50] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>ऑनलाइन API कॉल</span>
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#B83B1D]">
            {usageStats.totalApiCalls}
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50]">
            कुल उपयोग का {apiSharePct}% भाग
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[11px] font-medium text-[#645B50] flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-[#1C1814]" aria-hidden="true" />
            <span>बचाए गए बनाम प्रयुक्त टोकन</span>
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1B6B46]">
            {usageStats.estimatedTokensSaved.toLocaleString('en-IN')}
          </p>
          <p className="mt-0.5 text-[11px] text-[#645B50] font-mono tabular-nums">
            प्रयुक्त: ~{usageStats.estimatedTokensUsed.toLocaleString('en-IN')} टोकन
          </p>
        </div>
      </div>

      {/* Main Split: Recharts Donut Pie Chart (5 cols) + Module Breakdown Table (7 cols) */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left 5 Columns: Recharts Pie / Donut Visualization */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={94}
                  paddingAngle={pieData.length > 1 ? 3 : 0}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  isAnimationActive={true}
                  animationDuration={450}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={<UsagePieTooltip totalCount={totalLoads === 0 ? 1 : totalLoads} />}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Donut Metric Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#1C1814]">
                {offlineSharePct}%
              </span>
              <span className="text-[11px] font-medium text-[#645B50]">
                ऑफ़लाइन उपयोग
              </span>
            </div>
          </div>

          {/* Crisp Archival Legend */}
          <div className="mt-2 w-full grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2 text-[11px]">
            <div className="flex items-center justify-between sm:justify-start gap-2 px-2.5 py-1.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
              <span className="inline-flex items-center gap-1.5 text-[#1C1814]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1B6B46] shrink-0" aria-hidden="true" />
                <span>स्थानीय इंजन</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#1C1814]">
                {usageStats.totalLocalEngineServes}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2 px-2.5 py-1.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
              <span className="inline-flex items-center gap-1.5 text-[#1C1814]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#B57B1B] shrink-0" aria-hidden="true" />
                <span>कैश हिट</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#1C1814]">
                {usageStats.totalOfflineCacheHits}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2 px-2.5 py-1.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
              <span className="inline-flex items-center gap-1.5 text-[#1C1814]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>API कॉल</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                {usageStats.totalApiCalls}
              </span>
            </div>
          </div>
        </div>

        {/* Right 7 Columns: Per-Module Offline vs API Breakdown */}
        <div className="lg:col-span-7 lg:pl-6 lg:border-l border-t lg:border-t-0 pt-5 lg:pt-0 border-[#E4DDD1] space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-xs font-semibold text-[#1C1814]">
              विभागवार डेटा स्रोत वितरण
            </h4>
            <span className="text-[11px] text-[#645B50] font-mono tabular-nums">
              स्थानीय संग्रहण: {cacheStats.totalItems} सहेजे ({formatBytesHi(cacheStats.totalBytes)})
            </span>
          </div>

          <div className="space-y-3.5">
            {ALL_CACHE_NAMESPACES.map((ns) => {
              const mod = usageStats.byNamespace[ns];
              const modOffline = mod.localEngineServes + mod.offlineCacheHits;
              const modTotal = modOffline + mod.apiCalls;
              const offlineWidthPct =
                modTotal > 0 ? Math.round((modOffline / modTotal) * 100) : 100;
              const apiWidthPct = modTotal > 0 ? 100 - offlineWidthPct : 0;
              const savedTok = modOffline * ESTIMATED_TOKENS_PER_MODULE[ns];

              return (
                <div key={ns} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1C1814]">
                      {CACHE_NAMESPACE_LABELS_HI[ns]}
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                      <span className="text-[#1B6B46]">
                        ऑफ़लाइन: {modOffline}
                      </span>
                      <span className="text-[#B83B1D]">
                        API: {mod.apiCalls}
                      </span>
                      <span className="hidden sm:inline text-[#645B50]">
                        (बचत ~{savedTok.toLocaleString('en-IN')})
                      </span>
                    </div>
                  </div>

                  {/* Proportional Offline vs API Hairline Track */}
                  <div className="h-2 w-full bg-[#F3EFE7] rounded-full overflow-hidden flex">
                    {modTotal === 0 ? (
                      <div className="h-full w-full bg-[#E4DDD1]" />
                    ) : (
                      <>
                        {offlineWidthPct > 0 && (
                          <div
                            className="h-full bg-[#1B6B46] transition-all duration-300"
                            style={{ width: `${offlineWidthPct}%` }}
                          />
                        )}
                        {apiWidthPct > 0 && (
                          <div
                            className="h-full bg-[#B83B1D] transition-all duration-300"
                            style={{ width: `${apiWidthPct}%` }}
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="pt-3 border-t border-[#E4DDD1] text-[11px] text-[#645B50] leading-relaxed">
            टोकन गणना प्रत्येक विभाग के औसत संरचित हिंदी उत्तर आकार पर आधारित एक व्यावहारिक अनुमान है। ऑफ़लाइन मोड चालू रहने पर सभी पंचांग, कुंडली, मंत्र और खगोल अनुभाग 0 ऑनलाइन टोकन में चलते हैं।
          </p>
        </div>
      </div>
    </div>
  );
};
