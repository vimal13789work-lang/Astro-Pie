import React, { useEffect, useState } from 'react';
import { Bell, Check, Compass, Download, SlidersHorizontal } from 'lucide-react';
import { formatDegreesHi } from '../lib/vedicPanchang';
import { DashaPlanetKey } from '../lib/vimshottariDasha';
import {
  buildDashaTransitionsIcsContent,
  downloadIcsFile,
} from '../lib/icsExporter';
import { DashaTimeline } from './DashaTimeline';
import { DashaPlanetaryAlignmentCard } from './DashaPlanetaryAlignmentCard';
import { DashaFuturePathCard } from './DashaFuturePathCard';
import { VimshottariDashaProgress } from './VimshottariDashaProgress';
import { DashaProgressChart } from './DashaProgressChart';
import { DashaPhalaEducationCard } from './DashaPhalaEducationCard';
import { DashaBehavioralImpactCard } from './DashaBehavioralImpactCard';
import { useUserProfile } from '../context/UserProfileContext';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface VimshottariDashaSectionProps {
  onOpenAstroAlerts?: () => void;
  onOpenRemediesDashboard?: () => void;
}

export const VimshottariDashaSection: React.FC<VimshottariDashaSectionProps> = ({
  onOpenAstroAlerts,
  onOpenRemediesDashboard,
}) => {
  const {
    profile,
    birthCity,
    dasha,
    selectedDate,
    setIsProfileEditorOpen,
  } = useUserProfile();

  const [inspectedMahaKey, setInspectedMahaKey] = useState<DashaPlanetKey>(
    dasha.activeMahadasha.planet.key
  );
  const [inspectedAntarKey, setInspectedAntarKey] = useState<DashaPlanetKey>(
    dasha.activeAntardasha.planet.key
  );
  const [exportedIcs, setExportedIcs] = useState(false);

  const handleExportDashaIcs = () => {
    const ics = buildDashaTransitionsIcsContent(
      dasha,
      profile.name.trim() || undefined
    );
    downloadIcsFile(ics, 'surya-panchang-vimshottari-dasha.ics');
    setExportedIcs(true);
    window.setTimeout(() => setExportedIcs(false), 2400);
  };

  // Sync inspected Mahadasha & Antardasha when central birth profile or active cycle changes
  useEffect(() => {
    setInspectedMahaKey(dasha.activeMahadasha.planet.key);
    setInspectedAntarKey(dasha.activeAntardasha.planet.key);
  }, [
    dasha.activeMahadasha.planet.key,
    dasha.activeAntardasha.planet.key,
    profile.birthDateStr,
    profile.birthTimeStr,
  ]);

  const handleSelectMahadasha = (mahaKey: DashaPlanetKey) => {
    setInspectedMahaKey(mahaKey);
    const targetMaha = dasha.mahadashas.find((m) => m.planet.key === mahaKey);
    if (targetMaha) {
      const activeSub = targetMaha.antardashas.find((a) => a.isActive);
      setInspectedAntarKey(
        activeSub?.planet.key ??
          targetMaha.antardashas[0]?.planet.key ??
          mahaKey
      );
    }
  };

  const handleOpenCentralProfileEditor = () => {
    setIsProfileEditorOpen(true);
    const hub = document.getElementById('kundali-dashboard-hub');
    hub?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const inspectedMahadasha =
    dasha.mahadashas.find((m) => m.planet.key === inspectedMahaKey) ?? dasha.activeMahadasha;

  const inspectedAntardasha =
    inspectedMahadasha.antardashas.find((a) => a.planet.key === inspectedAntarKey) ??
    inspectedMahadasha.antardashas.find((a) => a.isActive) ??
    inspectedMahadasha.antardashas[0];

  const { activeMahadasha, activeAntardasha, activePratyantardasha, birthMoon } = dasha;

  const handleResetToActiveCycle = () => {
    setInspectedMahaKey(activeMahadasha.planet.key);
    setInspectedAntarKey(activeAntardasha.planet.key);
  };

  return (
    <section
      id="vimshottari-dasha"
      aria-labelledby="vimshottari-dasha-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            पराशरी 120-वर्षीय विंशोत्तरी दशा गणना एवं आध्यात्मिक प्रभाव
          </p>
          <h2
            id="vimshottari-dasha-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            विंशोत्तरी दशा — महादशा एवं अन्तर्दशा चक्र
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportDashaIcs}
            title="आगामी महादशा, अन्तर्दशा व प्रत्यन्तर्दशा परिवर्तन तिथियों को कैलेंडर (.ics) में जोड़ें"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportedIcs ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>दशा .ics डाउनलोड हुआ</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>दशा कैलेंडर (.ics)</span>
              </>
            )}
          </button>
          {onOpenAstroAlerts && (
            <button
              type="button"
              onClick={onOpenAstroAlerts}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>दशा अलर्ट सेट करें</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenCentralProfileEditor}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>जन्म विवरण बदलें</span>
          </button>
        </div>
      </div>

      {/* Synced Dasha Birth Astronomical Reference Strip */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="px-5 sm:px-6 py-3.5 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#645B50]">
            <span className="font-semibold text-[#1C1814]">
              {profile.name.trim() ? `${profile.name.trim()} (केंद्रीय प्रोफ़ाइल)` : 'केंद्रीय जन्म प्रोफ़ाइल'}:
            </span>
            <span className="font-mono tabular-nums text-[#1C1814]">
              {profile.birthDateStr} · {profile.birthTimeStr}
            </span>
            <span aria-hidden="true">·</span>
            <span>{birthCity.nameHi}</span>
            <span aria-hidden="true">·</span>
            <span>
              जन्म नक्षत्र:{' '}
              <strong className="text-[#B83B1D] font-semibold">
                {birthMoon.nakshatraNameHi} (पाद {birthMoon.nakshatraPada})
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              जन्म राशि: <strong className="text-[#1C1814] font-medium">{birthMoon.rashiNameHi}</strong>
            </span>
          </div>

          <p className="text-[#645B50] font-mono tabular-nums shrink-0">
            निरयण चन्द्र: {formatDegreesHi(birthMoon.moonLongitude)} · जन्म शेष: {dasha.birthBalanceLabelHi}
          </p>
        </div>

        {/* Horizontal Proportional Mahadasha Timeline */}
        <DashaTimeline
          mahadashas={dasha.mahadashas}
          activeMahadasha={activeMahadasha}
          inspectedMahadasha={inspectedMahadasha}
          selectedDate={selectedDate}
          remainingMahaHi={dasha.remainingMahaHi}
          referenceDateStrHi={dasha.referenceDateStrHi}
          onSelectMahadasha={handleSelectMahadasha}
        />

        {/* Main 12-Column Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD1]">
          {/* Left 7 Columns: Active Mahadasha & Antardasha Spotlight + Spiritual Impact */}
          <div className="lg:col-span-7 p-5 sm:p-7 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#B83B1D]">
                सक्रिय दशा चरण · संदर्भ तिथि: {dasha.referenceDateStrHi}
              </p>
              <h3 className="mt-1.5 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug">
                {activeMahadasha.planet.nameHi} महादशा · {activeAntardasha.planet.nameHi} अन्तर्दशा
              </h3>
              <p className="mt-1 text-xs text-[#645B50]">
                प्रत्यन्तर्दशा:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {activePratyantardasha.planet.nameHi}
                </strong>{' '}
                <span className="font-mono tabular-nums">
                  ({activePratyantardasha.startStrHi} — {activePratyantardasha.endStrHi})
                </span>
              </p>
            </div>

            {/* Smooth Animated Vimshottari Dasha Progress Component */}
            <VimshottariDashaProgress />

            {/* Spiritual Impact Prose */}
            <div className="pt-5 border-t border-[#E4DDD1] space-y-4">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <h4 className="text-sm font-semibold text-[#1C1814]">
                  वर्तमान दशा का आध्यात्मिक प्रभाव एवं दिशा
                </h4>
              </div>

              <p className="text-[15px] leading-[1.8] text-[#1C1814] max-w-prose">
                {dasha.spiritualSynthesisHi}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <p className="text-xs font-semibold text-[#1C1814]">
                    {activeMahadasha.planet.nameHi} महादशा प्रभाव
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#645B50]">
                    {activeMahadasha.planet.mahadashaImpactHi}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1C1814]">
                    {activeAntardasha.planet.nameHi} अन्तर्दशा प्रभाव
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#645B50]">
                    {activeAntardasha.planet.antardashaNuanceHi}
                  </p>
                </div>
              </div>

              {/* Sadhana & Mantra Box */}
              <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5">
                <div>
                  <p className="text-xs font-semibold text-[#1B6B46]">
                    इस दशा हेतु सात्विक साधना एवं संतुलन उपाय
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#1C1814]">
                    {activeAntardasha.planet.sadhanaUpayaHi}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-[#E4DDD1] flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs text-[#645B50]">
                    {activeAntardasha.planet.nameHi} शांति मंत्र ({activeAntardasha.planet.deityHi}):
                  </span>
                  <span className="font-display text-base text-[#1C1814]">
                    {activeAntardasha.planet.mantraHi}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Interactive 120-Year Mahadasha & Antardasha Schedule */}
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col gap-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#1C1814]">
                  120-वर्षीय महादशा क्रम
                </h4>
                <span className="text-[11px] text-[#645B50]">अन्तर्दशा देखने हेतु चुनें</span>
              </div>

              <div className="mt-3 divide-y divide-[#E4DDD1] border border-[#E4DDD1] rounded-md overflow-hidden">
                {dasha.mahadashas.map((maha) => {
                  const isInspected = maha.planet.key === inspectedMahadasha.planet.key;
                  return (
                    <button
                      key={maha.planet.key}
                      type="button"
                      onClick={() => handleSelectMahadasha(maha.planet.key)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isInspected
                          ? 'bg-[#F3EFE7]'
                          : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-sm text-[#645B50] w-4 text-center shrink-0" aria-hidden="true">
                          {maha.planet.symbol}
                        </span>
                        <span className="text-sm font-medium text-[#1C1814] truncate">
                          {maha.planet.nameHi}
                        </span>
                        {maha.isActive && (
                          <span className="text-[11px] font-semibold text-[#B83B1D] shrink-0">
                            · वर्तमान
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#645B50] shrink-0">
                        {maha.startDate.getFullYear()} — {maha.endDate.getFullYear()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Antardasha (Bhukti) Selector for Selected Mahadasha */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#1C1814]">
                  {inspectedMahadasha.planet.nameHi} महादशा की भुक्तियाँ (अन्तर्दशा)
                </h4>
                <span className="text-[11px] text-[#645B50]">
                  व्यवहार व सुझाव हेतु चुनें
                </span>
              </div>

              <div className="mt-2.5 divide-y divide-[#E4DDD1] border border-[#E4DDD1] rounded-md overflow-hidden">
                {inspectedMahadasha.antardashas.map((antar) => {
                  const isSelectedBhukti =
                    antar.planet.key === inspectedAntardasha.planet.key;
                  return (
                    <button
                      key={antar.planet.key}
                      type="button"
                      onClick={() => setInspectedAntarKey(antar.planet.key)}
                      aria-pressed={isSelectedBhukti}
                      className={`w-full px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        isSelectedBhukti
                          ? 'bg-[#F3EFE7]'
                          : antar.isActive
                          ? 'bg-[#FAF8F4] hover:bg-[#F3EFE7]'
                          : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[#645B50] w-4 text-center shrink-0" aria-hidden="true">
                            {antar.planet.symbol}
                          </span>
                          <span
                            className={`truncate ${
                              isSelectedBhukti
                                ? 'font-semibold text-[#B83B1D]'
                                : antar.isActive
                                ? 'font-semibold text-[#1B6B46]'
                                : 'font-medium text-[#1C1814]'
                            }`}
                          >
                            {inspectedMahadasha.planet.nameHi} – {antar.planet.nameHi}
                          </span>
                          {antar.isActive && (
                            <span className="text-[11px] font-semibold font-mono tabular-nums text-[#1B6B46] shrink-0">
                              · सक्रिय ({dasha.antarElapsed.elapsedPctExact.toFixed(1)}%)
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-[#645B50] shrink-0">
                          {antar.startStrHi} — {antar.endStrHi}
                        </span>
                      </div>
                      {antar.isActive && (
                        <div
                          aria-hidden="true"
                          className="mt-1.5 h-1 w-full bg-[#E4DDD1] rounded-xs overflow-hidden"
                        >
                          <div
                            className="h-full bg-[#1B6B46]"
                            style={{ width: `${Math.min(100, Math.max(0, dasha.antarElapsed.elapsedPctExact))}%` }}
                          />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Dasha Behavioral Impact Card: Behavioral Shifts, Emotional Tendencies, Professional Outlook & Remedies Cross-Reference */}
      <DashaBehavioralImpactCard
        inspectedMahadasha={inspectedMahadasha}
        inspectedAntardasha={inspectedAntardasha}
        onSelectAntardasha={setInspectedAntarKey}
        onResetToActive={handleResetToActiveCycle}
        onOpenRemediesDashboard={onOpenRemediesDashboard}
      />

      {/* Visual Recharts Dasha Progress & Timeline Distribution Chart */}
      <div className="mt-6">
        <DashaProgressChart
          inspectedMahadasha={inspectedMahadasha}
          onSelectMahadasha={handleSelectMahadasha}
        />
      </div>

      {/* Educational Dasha Phala Card: Chart-Placement Life Influence of Active Mahadasha & Antardasha Lords */}
      <div className="mt-6">
        <DashaPhalaEducationCard />
      </div>

      {/* Dasha-Future Path: Segmented Arrow-Flow Visualization for Next 3 Mahadashas */}
      <div className="mt-6">
        <DashaFuturePathCard onSelectMahadasha={handleSelectMahadasha} />
      </div>

      {/* Alignment Context Card: Cross-referencing Mahadasha Lord with Natal Rashi, Nakshatra & Spiritual Impact */}
      <div className="mt-6">
        <DashaPlanetaryAlignmentCard mode="dasha-context" />
      </div>

      <VedicSectionDeepAnalysis sectionId="vimshottari-dasha" variant="embedded" />
    </section>
  );
};
