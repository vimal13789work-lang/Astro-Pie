import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  HeartHandshake,
  Info,
  LayoutGrid,
  RefreshCw,
  Scale,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import { CityLocation, INDIAN_CITIES } from '../data/indianCities';
import {
  AshtakootaItem,
  AshtakootaMilanReport,
  KootaStatus,
  calculateAshtakootaMilan,
} from '../lib/ashtakootaMilan';
import { useUserProfile } from '../context/UserProfileContext';
import { KootaRadarChart } from './KootaRadarChart';
import { MilanSummary } from './MilanSummary';
import { MilanReportSummary } from './MilanReportSummary';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';
import { PartnerPowerDominanceCard } from './PartnerPowerDominanceCard';
import { RelationshipDynamicsCard } from './RelationshipDynamicsCard';

interface StoredPersonForm {
  name: string;
  birthDateStr: string;
  birthTimeStr: string;
  cityId: string;
}

interface StoredMilanState {
  person1: StoredPersonForm;
  person2: StoredPersonForm;
}

const STORAGE_MILAN_KEY = 'surya_panchang_guna_milan_v1';

const DEFAULT_MILAN_STATE: StoredMilanState = {
  person1: {
    name: 'आरव शर्मा',
    birthDateStr: '1994-05-12',
    birthTimeStr: '07:45',
    cityId: 'varanasi',
  },
  person2: {
    name: 'अनन्या वर्मा',
    birthDateStr: '1996-11-21',
    birthTimeStr: '10:20',
    cityId: 'jaipur',
  },
};

function loadSavedMilanState(fallbackCityId: string): StoredMilanState {
  try {
    const raw = localStorage.getItem(STORAGE_MILAN_KEY);
    if (!raw) {
      return {
        ...DEFAULT_MILAN_STATE,
        person1: {
          ...DEFAULT_MILAN_STATE.person1,
          cityId: fallbackCityId || DEFAULT_MILAN_STATE.person1.cityId,
        },
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredMilanState>;
    const p1 = parsed.person1;
    const p2 = parsed.person2;
    return {
      person1: {
        name:
          typeof p1?.name === 'string'
            ? p1.name
            : DEFAULT_MILAN_STATE.person1.name,
        birthDateStr:
          typeof p1?.birthDateStr === 'string' && p1.birthDateStr
            ? p1.birthDateStr
            : DEFAULT_MILAN_STATE.person1.birthDateStr,
        birthTimeStr:
          typeof p1?.birthTimeStr === 'string' && p1.birthTimeStr
            ? p1.birthTimeStr
            : DEFAULT_MILAN_STATE.person1.birthTimeStr,
        cityId:
          typeof p1?.cityId === 'string' && p1.cityId
            ? p1.cityId
            : fallbackCityId || DEFAULT_MILAN_STATE.person1.cityId,
      },
      person2: {
        name:
          typeof p2?.name === 'string'
            ? p2.name
            : DEFAULT_MILAN_STATE.person2.name,
        birthDateStr:
          typeof p2?.birthDateStr === 'string' && p2.birthDateStr
            ? p2.birthDateStr
            : DEFAULT_MILAN_STATE.person2.birthDateStr,
        birthTimeStr:
          typeof p2?.birthTimeStr === 'string' && p2.birthTimeStr
            ? p2.birthTimeStr
            : DEFAULT_MILAN_STATE.person2.birthTimeStr,
        cityId:
          typeof p2?.cityId === 'string' && p2.cityId
            ? p2.cityId
            : DEFAULT_MILAN_STATE.person2.cityId,
      },
    };
  } catch {
    return DEFAULT_MILAN_STATE;
  }
}

function resolveCity(cityId: string): CityLocation {
  return INDIAN_CITIES.find((c) => c.id === cityId) ?? INDIAN_CITIES[0];
}

function getKootaStatusStyle(status: KootaStatus): {
  textClass: string;
  barHex: string;
  borderClass: string;
} {
  if (status === 'uttam') {
    return {
      textClass: 'text-[#1B6B46]',
      barHex: '#1B6B46',
      borderClass: 'border-[#E4DDD1]',
    };
  }
  if (status === 'madhyam' || status === 'parihar') {
    return {
      textClass: 'text-[#8A5A12]',
      barHex: '#B57B1B',
      borderClass: 'border-[#DEC9A2]',
    };
  }
  return {
    textClass: 'text-[#9F2B2B]',
    barHex: '#9F2B2B',
    borderClass: 'border-[#D9ABA4]',
  };
}

function formatScoreNum(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function buildMilanShareSummary(report: AshtakootaMilanReport): string {
  const lines: string[] = [
    'सूर्य पंचांग — अष्टकूट कुंडली गुण मिलान सारांश',
    `व्यक्ति १: ${report.person1.name} (${report.person1.avakahada.janmaRashiHi} राशि · ${report.person1.avakahada.janmaNakshatraHi} नक्षत्र, चरण ${report.person1.avakahada.janmaPada})`,
    `व्यक्ति २: ${report.person2.name} (${report.person2.avakahada.janmaRashiHi} राशि · ${report.person2.avakahada.janmaNakshatraHi} नक्षत्र, चरण ${report.person2.avakahada.janmaPada})`,
    '',
    `कुल अष्टकूट स्कोर: ${formatScoreNum(report.totalObtained)} / 36 गुण (${report.percentage}%)`,
    `निष्कर्ष: ${report.verdictTitleHi}`,
    `मंगल मिलान: ${report.manglikComparison.verdictTitleHi}`,
    '',
    'कूट-वार विवरण:',
  ];

  for (const k of report.kootas) {
    lines.push(
      `• ${k.nameHi}: ${formatScoreNum(k.obtained)}/${k.maxPoints} (${k.statusLabelHi}) — ${k.person1ValueHi} ↔ ${k.person2ValueHi}`
    );
  }

  return lines.join('\n');
}

type KootaFilter = 'all' | 'uttam' | 'attention';
type CompatibilityView = 'full' | 'ashtakoota' | 'graha-power';

export const KundaliCompatibilitySection: React.FC = () => {
  const {
    profile,
    birthCity,
    selectedDate,
    setIsProfileEditorOpen,
    milanCouple,
    updateMilanCouple,
  } = useUserProfile();

  const [formState, setFormState] = useState<StoredMilanState>(() => ({
    person1: { ...milanCouple.person1 },
    person2: { ...milanCouple.person2 },
  }));
  const [useCustomPerson1, setUseCustomPerson1] = useState(
    milanCouple.useCustomPerson1
  );
  const [compatibilityView, setCompatibilityView] =
    useState<CompatibilityView>('full');
  const [kootaFilter, setKootaFilter] = useState<KootaFilter>('all');
  const [highlightedKootaId, setHighlightedKootaId] = useState<
    AshtakootaItem['id'] | null
  >(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const copyTimerRef = useRef<number | null>(null);
  const processTimerRef = useRef<number | null>(null);
  const refreshBadgeTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const activePerson1Form: StoredPersonForm = useMemo(() => {
    if (useCustomPerson1) return formState.person1;
    return {
      name: profile.name.trim() || 'व्यक्ति १ (आप)',
      birthDateStr: profile.birthDateStr,
      birthTimeStr: profile.birthTimeStr,
      cityId: profile.cityId,
    };
  }, [useCustomPerson1, formState.person1, profile]);

  const [processedInputs, setProcessedInputs] = useState<StoredMilanState>(() => ({
    person1: milanCouple.useCustomPerson1
      ? { ...milanCouple.person1 }
      : {
          name: profile.name.trim() || 'व्यक्ति १ (आप)',
          birthDateStr: profile.birthDateStr,
          birthTimeStr: profile.birthTimeStr,
          cityId: profile.cityId,
        },
    person2: { ...milanCouple.person2 },
  }));
  const [isProcessing, setIsProcessing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);
  const [lastProcessedAt, setLastProcessedAt] = useState<string>(() =>
    new Date().toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );

  // Keep synced Person 1 automatically reflected when user updates their central profile
  useEffect(() => {
    if (!useCustomPerson1) {
      setProcessedInputs((prev) => {
        const same =
          prev.person1.name === activePerson1Form.name &&
          prev.person1.birthDateStr === activePerson1Form.birthDateStr &&
          prev.person1.birthTimeStr === activePerson1Form.birthTimeStr &&
          prev.person1.cityId === activePerson1Form.cityId;
        return same ? prev : { ...prev, person1: activePerson1Form };
      });
    }
  }, [useCustomPerson1, activePerson1Form]);

  // Keep shared UserProfileContext couple state automatically updated so Panchang Compatibility never asks for DOBs again
  useEffect(() => {
    updateMilanCouple({
      person1: formState.person1,
      person2: formState.person2,
      useCustomPerson1,
    });
  }, [formState, useCustomPerson1, updateMilanCouple]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (processTimerRef.current !== null) {
        window.clearTimeout(processTimerRef.current);
      }
      if (refreshBadgeTimerRef.current !== null) {
        window.clearTimeout(refreshBadgeTimerRef.current);
      }
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const hasPendingChanges = useMemo(() => {
    const p1 = activePerson1Form;
    const p2 = formState.person2;
    const c1 = processedInputs.person1;
    const c2 = processedInputs.person2;
    return (
      p1.name !== c1.name ||
      p1.birthDateStr !== c1.birthDateStr ||
      p1.birthTimeStr !== c1.birthTimeStr ||
      p1.cityId !== c1.cityId ||
      p2.name !== c2.name ||
      p2.birthDateStr !== c2.birthDateStr ||
      p2.birthTimeStr !== c2.birthTimeStr ||
      p2.cityId !== c2.cityId
    );
  }, [activePerson1Form, formState.person2, processedInputs]);

  const report = useMemo(() => {
    return calculateAshtakootaMilan(
      {
        name: processedInputs.person1.name,
        birthDateStr: processedInputs.person1.birthDateStr,
        birthTimeStr: processedInputs.person1.birthTimeStr,
        city: resolveCity(processedInputs.person1.cityId),
      },
      {
        name: processedInputs.person2.name,
        birthDateStr: processedInputs.person2.birthDateStr,
        birthTimeStr: processedInputs.person2.birthTimeStr,
        city: resolveCity(processedInputs.person2.cityId),
      },
      selectedDate
    );
  }, [processedInputs, selectedDate]);

  const handleProcessMatch = () => {
    setIsProcessing(true);
    setJustRefreshed(false);
    if (processTimerRef.current !== null) {
      window.clearTimeout(processTimerRef.current);
    }
    if (refreshBadgeTimerRef.current !== null) {
      window.clearTimeout(refreshBadgeTimerRef.current);
    }

    const nextInputs: StoredMilanState = {
      person1: { ...activePerson1Form },
      person2: { ...formState.person2 },
    };

    processTimerRef.current = window.setTimeout(() => {
      setProcessedInputs(nextInputs);
      setIsProcessing(false);
      setJustRefreshed(true);
      setLastProcessedAt(
        new Date().toLocaleTimeString('hi-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );

      const panel = document.getElementById('milan-result-panel');
      panel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      refreshBadgeTimerRef.current = window.setTimeout(() => {
        setJustRefreshed(false);
      }, 4500);
    }, 260);
  };

  const filteredKootas = useMemo(() => {
    if (kootaFilter === 'uttam') {
      return report.kootas.filter((k) => k.status === 'uttam');
    }
    if (kootaFilter === 'attention') {
      return report.kootas.filter((k) => k.status !== 'uttam');
    }
    return report.kootas;
  }, [report.kootas, kootaFilter]);

  const updatePerson = (
    which: 'person1' | 'person2',
    patch: Partial<StoredPersonForm>
  ) => {
    setFormState((prev) => ({
      ...prev,
      [which]: { ...prev[which], ...patch },
    }));
  };

  const handleTogglePerson1Sync = () => {
    if (useCustomPerson1) {
      setUseCustomPerson1(false);
    } else {
      setFormState((prev) => ({
        ...prev,
        person1: {
          name: profile.name.trim() || prev.person1.name,
          birthDateStr: profile.birthDateStr,
          birthTimeStr: profile.birthTimeStr,
          cityId: profile.cityId,
        },
      }));
      setUseCustomPerson1(true);
    }
  };

  const handleOpenCentralProfileEditor = () => {
    setIsProfileEditorOpen(true);
    const hub = document.getElementById('kundali-dashboard-hub');
    hub?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSwapPersons = () => {
    const currentP1 = activePerson1Form;
    const swapped: StoredMilanState = {
      person1: { ...formState.person2 },
      person2: { ...currentP1 },
    };
    setUseCustomPerson1(true);
    setFormState(swapped);
    setProcessedInputs(swapped);
    setJustRefreshed(true);
    setLastProcessedAt(
      new Date().toLocaleTimeString('hi-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    if (refreshBadgeTimerRef.current !== null) {
      window.clearTimeout(refreshBadgeTimerRef.current);
    }
    refreshBadgeTimerRef.current = window.setTimeout(() => {
      setJustRefreshed(false);
    }, 3500);
  };

  const handleCopySummary = async () => {
    const text = buildMilanShareSummary(report);
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopyStatus('copied');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 2800);
    }
  };

  const handleSelectKoota = (kootaId: AshtakootaItem['id']) => {
    const needsViewSwitch = compatibilityView === 'graha-power';
    if (needsViewSwitch) {
      setCompatibilityView('full');
    }
    setKootaFilter('all');
    setHighlightedKootaId(kootaId);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    const scrollToTarget = () => {
      const target = document.getElementById(`koota-card-${kootaId}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    if (needsViewSwitch) {
      window.setTimeout(scrollToTarget, 60);
    } else {
      window.requestAnimationFrame(scrollToTarget);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedKootaId(null);
    }, 2600);
  };

  const uttamCount = report.kootas.filter((k) => k.status === 'uttam').length;
  const attentionCount = report.kootas.length - uttamCount;

  const renderStatusIcon = (status: KootaStatus) => {
    if (status === 'uttam') {
      return (
        <CheckCircle2
          className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
          aria-hidden="true"
        />
      );
    }
    if (status === 'madhyam' || status === 'parihar') {
      return (
        <Info
          className="w-3.5 h-3.5 text-[#8A5A12] shrink-0"
          aria-hidden="true"
        />
      );
    }
    return (
      <AlertTriangle
        className="w-3.5 h-3.5 text-[#9F2B2B] shrink-0"
        aria-hidden="true"
      />
    );
  };

  return (
    <section
      id="kundali-milan"
      aria-labelledby="kundali-milan-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            08. वैवाहिक कुंडली मिलान · ३६ अंक अष्टकूट गुण मिलान, मंगल परीक्षण एवं ग्रह शक्ति विश्लेषण (षड्बल व अष्टकवर्ग)
          </p>
          <h2
            id="kundali-milan-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            कुंडली अनुकूलता एवं ग्रह शक्ति विश्लेषण
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            दो व्यक्तियों की जन्म तिथि, समय व स्थान के आधार पर ८-कूट अष्टकूट मिलान, मंगल दोष तथा षड्बल व अष्टकवर्ग तुलना से घरेलू व पेशेवर क्षेत्रों में ग्रह-प्रभाव का संपूर्ण विश्लेषण।
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePerson1Sync}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>
              {useCustomPerson1 ? 'अपनी प्रोफ़ाइल जोड़ें' : 'अन्य व्यक्ति १ दर्ज करें'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleSwapPersons}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>वर ↔ वधू बदलें</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              copyStatus === 'copied'
                ? 'bg-[#F3EFE7] border-[#1B6B46] text-[#1B6B46]'
                : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
            }`}
          >
            {copyStatus === 'copied' ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>सारांश कॉपी हुआ</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>सारांश कॉपी करें</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Two-Column Birth Detail Cards (Person 1 auto-synced by default; Person 2 editable) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* PERSON 1: Central Profile Synced OR Custom Editable */}
        <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <h3 className="text-sm font-semibold text-[#1C1814]">
                {useCustomPerson1
                  ? 'व्यक्ति १ · वर पक्ष (कस्टम)'
                  : 'व्यक्ति १ · आपकी केंद्रीय प्रोफ़ाइल (स्वतः सिंक)'}
              </h3>
              <span className="text-xs text-[#645B50]">
                {report.person1.lagnaRashiNameHi} लग्न ·{' '}
                <strong className="text-[#1C1814] font-medium">
                  {report.person1.avakahada.janmaRashiHi} राशि
                </strong>
              </span>
            </div>

            {!useCustomPerson1 ? (
              <div className="mt-4 space-y-4">
                <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-display text-lg text-[#1C1814]">
                      {profile.name.trim() || 'व्यक्ति १ (आपकी जन्म कुंडली)'}
                    </p>
                    <span className="text-xs font-semibold text-[#1B6B46]">
                      प्रोफ़ाइल से जुड़ा
                    </span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E4DDD1] text-xs">
                    <div>
                      <dt className="text-[#645B50]">जन्म तिथि व समय</dt>
                      <dd className="mt-0.5 font-mono tabular-nums font-medium text-[#1C1814]">
                        {profile.birthDateStr} · {profile.birthTimeStr}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#645B50]">जन्म स्थान</dt>
                      <dd className="mt-0.5 font-medium text-[#1C1814]">
                        {birthCity.nameHi} ({birthCity.stateHi})
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
                  <span>
                    केंद्रीय जन्म विवरण बदलने पर मिलान स्वतः अद्यतन हो जाता है।
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenCentralProfileEditor}
                    className="inline-flex items-center gap-1.5 text-[#B83B1D] hover:text-[#932D15] font-medium cursor-pointer whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>जन्म विवरण बदलें</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="person1-name"
                    className="block text-xs font-medium text-[#645B50] mb-1"
                  >
                    नाम
                  </label>
                  <input
                    id="person1-name"
                    type="text"
                    value={formState.person1.name}
                    onChange={(e) =>
                      updatePerson('person1', { name: e.target.value })
                    }
                    placeholder="पूरा नाम दर्ज करें"
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="person1-date"
                    className="block text-xs font-medium text-[#645B50] mb-1"
                  >
                    जन्म तिथि
                  </label>
                  <input
                    id="person1-date"
                    type="date"
                    value={formState.person1.birthDateStr}
                    onChange={(e) => {
                      if (e.target.value) {
                        updatePerson('person1', { birthDateStr: e.target.value });
                      }
                    }}
                    className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="person1-time"
                    className="block text-xs font-medium text-[#645B50] mb-1"
                  >
                    जन्म समय
                  </label>
                  <input
                    id="person1-time"
                    type="time"
                    value={formState.person1.birthTimeStr}
                    onChange={(e) => {
                      if (e.target.value) {
                        updatePerson('person1', { birthTimeStr: e.target.value });
                      }
                    }}
                    className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="person1-city"
                    className="block text-xs font-medium text-[#645B50] mb-1"
                  >
                    जन्म स्थान (शहर)
                  </label>
                  <select
                    id="person1-city"
                    value={formState.person1.cityId}
                    onChange={(e) =>
                      updatePerson('person1', { cityId: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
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
          </div>

          {/* Person 1 Computed Quiet Unboxed Astrological Birth Snapshot */}
          <div className="mt-4 pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#645B50]">
            <span>
              नक्षत्र:{' '}
              <strong className="text-[#1C1814] font-medium">
                {report.person1.avakahada.janmaNakshatraHi} (चरण{' '}
                {report.person1.avakahada.janmaPada})
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              गण:{' '}
              <strong className="text-[#1C1814] font-medium">
                {report.person1Meta.ganaHi}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              नाड़ी:{' '}
              <strong className="text-[#1C1814] font-medium">
                {report.person1Meta.nadiHi}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                report.person1.manglik.present
                  ? 'text-[#9F2B2B] font-medium'
                  : 'text-[#1B6B46] font-medium'
              }
            >
              {report.person1.manglik.present ? 'मांगलिक योग' : 'मंगल दोष मुक्त'}
            </span>
          </div>
        </div>

        {/* PERSON 2: Partner Birth Form */}
        <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <h3 className="text-sm font-semibold text-[#1C1814]">
                व्यक्ति २ · साथी / वधू पक्ष का विवरण
              </h3>
              <span className="text-xs text-[#645B50]">
                {report.person2.lagnaRashiNameHi} लग्न ·{' '}
                <strong className="text-[#1C1814] font-medium">
                  {report.person2.avakahada.janmaRashiHi} राशि
                </strong>
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="person2-name"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  नाम
                </label>
                <input
                  id="person2-name"
                  type="text"
                  value={formState.person2.name}
                  onChange={(e) =>
                    updatePerson('person2', { name: e.target.value })
                  }
                  placeholder="पूरा नाम दर्ज करें"
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                />
              </div>

              <div>
                <label
                  htmlFor="person2-date"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  जन्म तिथि
                </label>
                <input
                  id="person2-date"
                  type="date"
                  value={formState.person2.birthDateStr}
                  onChange={(e) => {
                    if (e.target.value) {
                      updatePerson('person2', { birthDateStr: e.target.value });
                    }
                  }}
                  className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                />
              </div>

              <div>
                <label
                  htmlFor="person2-time"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  जन्म समय
                </label>
                <input
                  id="person2-time"
                  type="time"
                  value={formState.person2.birthTimeStr}
                  onChange={(e) => {
                    if (e.target.value) {
                      updatePerson('person2', { birthTimeStr: e.target.value });
                    }
                  }}
                  className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="person2-city"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  जन्म स्थान (शहर)
                </label>
                <select
                  id="person2-city"
                  value={formState.person2.cityId}
                  onChange={(e) =>
                    updatePerson('person2', { cityId: e.target.value })
                  }
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-[#1C1814] focus:outline-none focus:border-[#B83B1D]"
                >
                  {INDIAN_CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.nameHi} ({city.stateHi})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Person 2 Computed Quiet Unboxed Astrological Birth Snapshot */}
          <div className="mt-4 pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#645B50]">
            <span>
              नक्षत्र:{' '}
              <strong className="text-[#1C1814] font-medium">
                {report.person2.avakahada.janmaNakshatraHi} (चरण{' '}
                {report.person2.avakahada.janmaPada})
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              गण:{' '}
              <strong className="text-[#1C1814] font-medium">
                {report.person2Meta.ganaHi}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              नाड़ी:{' '}
              <strong className="text-[#1C1814] font-medium">
                {report.person2Meta.nadiHi}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                report.person2.manglik.present
                  ? 'text-[#9F2B2B] font-medium'
                  : 'text-[#1B6B46] font-medium'
              }
            >
              {report.person2.manglik.present ? 'मांगलिक योग' : 'मंगल दोष मुक्त'}
            </span>
          </div>
        </div>
      </div>

      {/* Explicit Process / Refresh Action Bar after Boy & Girl Details */}
      <div
        className={`mt-5 p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
          hasPendingChanges
            ? 'bg-[#FAF5EB] border-[#B83B1D]/50'
            : justRefreshed
            ? 'bg-[#F2F7F4] border-[#1B6B46]/50'
            : 'bg-[#FAF8F4] border-[#E4DDD1]'
        }`}
      >
        <div className="space-y-0.5 text-xs">
          {hasPendingChanges ? (
            <>
              <p className="font-semibold text-[#B83B1D]">
                लड़का / लड़की के विवरण में नया बदलाव दर्ज है — परिणाम अपडेट करने के लिए “मिलान प्रक्रिया करें” दबाएँ।
              </p>
              <p className="text-[#645B50]">
                बटन दबाने पर दोनों कुंडलियों का ३६-गुण, नाड़ी, भकूट व मंगल मिलान ताज़ा गणना के साथ रिफ्रेश होगा।
              </p>
            </>
          ) : justRefreshed ? (
            <>
              <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  विवरण सफलतापूर्वक प्रोसेस व रिफ्रेश हो गया ({report.person1.name} ×{' '}
                  {report.person2.name} · {formatScoreNum(report.totalObtained)}/36 गुण)
                </span>
              </p>
              <p className="text-[#645B50] font-mono tabular-nums">
                ताज़ा गणना समय: {lastProcessedAt}
              </p>
            </>
          ) : (
            <>
              <p className="font-medium text-[#1C1814]">
                प्रोसेस किया गया मिलान:{' '}
                <strong className="font-semibold">{report.person1.name}</strong> ×{' '}
                <strong className="font-semibold">{report.person2.name}</strong>
              </p>
              <p className="text-[#645B50] font-mono tabular-nums">
                अंतिम रिफ्रेश: {lastProcessedAt} · विवरण बदलने के बाद पुनः प्रोसेस करें
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleProcessMatch}
          disabled={isProcessing}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            hasPendingChanges
              ? 'bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4]'
              : 'bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4]'
          } disabled:opacity-60`}
        >
          <RefreshCw
            className={`w-4 h-4 shrink-0 ${isProcessing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {isProcessing
              ? 'प्रोसेस हो रहा है...'
              : hasPendingChanges
              ? 'मिलान प्रक्रिया करें (अपडेट करें)'
              : 'मिलान पुनः प्रोसेस करें'}
          </span>
        </button>
      </div>

      {/* Quick Milan Summary: Total Percentage Ring & Top 3 Compatible Gunas */}
      <MilanSummary report={report} onSelectKoota={handleSelectKoota} />

      {/* Compatibility View Switcher: Full Report | Ashtakoota 36-Guna | Graha Power Analysis (Shadbala & Ashtakavarga) */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div
          role="tablist"
          aria-label="कुंडली अनुकूलता दृश्य चयन"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start"
        >
          {(
            [
              {
                id: 'full' as const,
                label: 'संपूर्ण रिपोर्ट (Full)',
                icon: LayoutGrid,
              },
              {
                id: 'ashtakoota' as const,
                label: 'अष्टकूट ३६-गुण मिलान',
                icon: HeartHandshake,
              },
              {
                id: 'graha-power' as const,
                label: 'ग्रह शक्ति विश्लेषण (Shadbala & Ashtakavarga)',
                icon: Scale,
              },
            ] as const
          ).map((viewTab) => {
            const active = compatibilityView === viewTab.id;
            const Icon = viewTab.icon;
            return (
              <button
                key={viewTab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCompatibilityView(viewTab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{viewTab.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#645B50]">
          {compatibilityView === 'graha-power'
            ? 'षड्बल रूपा व ३३७-बिंदु अष्टकवर्ग से घरेलू व पेशेवर नेतृत्व का केंद्रित विश्लेषण'
            : compatibilityView === 'ashtakoota'
            ? '३६-गुण अष्टकूट, रडार ग्राफ़, मंगल मिलान व अवकहड़ा तुलना'
            : '३६-गुण अष्टकूट मिलान और षड्बल–अष्टकवर्ग ग्रह शक्ति तुलना एक साथ'}
        </p>
      </div>

      {/* Executive Milan Report Summary & Strengths/Watch Points (Full or Ashtakoota View) */}
      {compatibilityView !== 'graha-power' && (
        <>
          <MilanReportSummary
            report={report}
            lastProcessedAt={lastProcessedAt}
            justRefreshed={justRefreshed}
            copyStatus={copyStatus}
            onCopySummary={() => void handleCopySummary()}
            onSelectKoota={handleSelectKoota}
          />

          {/* Strengths & Watch Points Editorial Split */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
              <h4 className="text-sm font-semibold text-[#1B6B46]">
                सबल एवं शुभ पक्ष ({report.strengthsHi.length})
              </h4>
              {report.strengthsHi.length > 0 ? (
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#1C1814] leading-relaxed">
                  {report.strengthsHi.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#1B6B46] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#645B50]">
                  इस संयोग में अधिकांश कूट मध्यम या विचारणीय श्रेणी में हैं।
                </p>
              )}
            </div>

            <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
              <h4 className="text-sm font-semibold text-[#8A5A12]">
                ध्यान देने योग्य बिंदु एवं परिहार ({report.watchPointsHi.length})
              </h4>
              {report.watchPointsHi.length > 0 ? (
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#1C1814] leading-relaxed">
                  {report.watchPointsHi.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Info
                        className="w-3.5 h-3.5 text-[#8A5A12] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#1B6B46]">
                  कोई प्रमुख कूट या मंगल दोष नहीं पाया गया है — सभी प्रमुख बिंदु संतुलित हैं।
                </p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Graha Power Analysis View (Shadbala & Ashtakavarga Partner Comparison) + Relationship Dynamics */}
      {compatibilityView !== 'ashtakoota' && (
        <>
          <PartnerPowerDominanceCard
            person1={report.person1}
            person2={report.person2}
            standaloneMode={compatibilityView === 'graha-power'}
          />
          <RelationshipDynamicsCard
            person1={report.person1}
            person2={report.person2}
          />
        </>
      )}

      {/* 8-Koota Radar, Detailed Koota Cards & Avakahada Table (Full or Ashtakoota View) */}
      {compatibilityView !== 'graha-power' && (
        <>
          <KootaRadarChart
            kootas={report.kootas}
            totalObtained={report.totalObtained}
            percentage={report.percentage}
            person1Name={report.person1.name}
            person2Name={report.person2.name}
          />

          {/* 8-Koota Detailed Breakdown Section Header + Filter Controls */}
          <div className="mt-8 pt-6 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl text-[#1C1814]">
                अष्टकूट गुण विवरण (सभी ८ कूट)
              </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            प्रत्येक कूट का शास्त्रीय आधार, प्राप्त अंक और सरल हिंदी व्याख्या
          </p>
        </div>

        <div
          role="group"
          aria-label="कूट फ़िल्टर"
          className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start"
        >
          {(
            [
              { id: 'all' as const, label: `सभी (8)` },
              { id: 'uttam' as const, label: `उत्तम (${uttamCount})` },
              { id: 'attention' as const, label: `मध्यम / दोष (${attentionCount})` },
            ] as const
          ).map((tab) => {
            const active = kootaFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKootaFilter(tab.id)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8-Koota Grid */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredKootas.map((item: AshtakootaItem) => {
          const style = getKootaStatusStyle(item.status);
          const pct = Math.round((item.obtained / item.maxPoints) * 100);

          const isHighlighted = highlightedKootaId === item.id;

          return (
            <article
              key={item.id}
              id={`koota-card-${item.id}`}
              className={`p-5 bg-[#FFFFFF] border rounded-lg flex flex-col justify-between scroll-mt-24 transition-colors ${
                isHighlighted
                  ? 'border-[#B83B1D] bg-[#FDF8F5]'
                  : style.borderClass
              }`}
            >
              <div>
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#645B50] font-mono tabular-nums">
                      0{item.order}. {item.domainHi}
                    </p>
                    <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
                      {item.nameHi}
                    </h4>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono text-base font-bold tabular-nums text-[#1C1814]">
                      {formatScoreNum(item.obtained)}
                      <span className="text-xs font-normal text-[#645B50]">
                        {' '}
                        / {item.maxPoints}
                      </span>
                    </p>
                    <div
                      className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${style.textClass}`}
                    >
                      {renderStatusIcon(item.status)}
                      <span>{item.statusLabelHi}</span>
                    </div>
                  </div>
                </div>

                {/* Proportional Score Bar */}
                <div className="mt-3 w-full h-1.5 bg-[#F3EFE7] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: style.barHex,
                    }}
                  />
                </div>

                {/* Person 1 vs Person 2 Attribute Pair */}
                <div className="mt-3 py-2 px-3 bg-[#FAF8F4] border border-[#E4DDD1] rounded text-xs text-[#1C1814] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="text-[#645B50]">{report.person1.name}:</span>{' '}
                    <strong className="font-medium">{item.person1ValueHi}</strong>
                  </span>
                  <span className="text-[#645B50]" aria-hidden="true">
                    ↔
                  </span>
                  <span>
                    <span className="text-[#645B50]">{report.person2.name}:</span>{' '}
                    <strong className="font-medium">{item.person2ValueHi}</strong>
                  </span>
                </div>

                {/* Plain-Hindi Explanation */}
                <p className="mt-3 text-xs sm:text-sm text-[#645B50] leading-relaxed">
                  {item.explanationHi}
                </p>

                {/* Classical Parihar / Cancellation Note if present */}
                {item.pariharNoteHi && (
                  <p className="mt-2.5 pt-2.5 border-t border-[#E4DDD1] text-xs text-[#1B6B46] leading-relaxed">
                    {item.pariharNoteHi}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {filteredKootas.length === 0 && (
        <p className="mt-4 text-sm text-[#645B50] text-center py-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          चयनित फ़िल्टर में कोई कूट उपलब्ध नहीं है।
        </p>
      )}

      {/* Side-by-Side Avakahada & Kundali Comparison Table */}
      <div className="mt-8 pt-6 border-t border-[#E4DDD1]">
        <h3 className="font-display text-xl text-[#1C1814]">
          अवकहड़ा एवं जन्म विवरण तुलना तालिका
        </h3>
        <p className="mt-0.5 text-xs text-[#645B50]">
          दोनों व्यक्तियों की लग्न, चन्द्र राशि, नक्षत्र और अष्टकूट घटकों का सीधा तुलनात्मक विवरण
        </p>

        <div className="mt-4 overflow-x-auto border border-[#E4DDD1] rounded-lg">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-[#645B50]">
                <th className="py-3 px-4 font-semibold">ज्योतिषीय घटक</th>
                <th className="py-3 px-4 font-semibold text-[#1C1814]">
                  {report.person1.name} (वर)
                </th>
                <th className="py-3 px-4 font-semibold text-[#1C1814]">
                  {report.person2.name} (वधू)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD1] bg-[#FFFFFF]">
              {[
                {
                  label: 'जन्म लग्न',
                  v1: `${report.person1.lagnaRashiNameHi} (${report.person1.avakahada.lagnaLordHi})`,
                  v2: `${report.person2.lagnaRashiNameHi} (${report.person2.avakahada.lagnaLordHi})`,
                },
                {
                  label: 'चन्द्र राशि (राशि स्वामी)',
                  v1: `${report.person1.avakahada.janmaRashiHi} (${report.person1Meta.rashiLordHi})`,
                  v2: `${report.person2.avakahada.janmaRashiHi} (${report.person2Meta.rashiLordHi})`,
                },
                {
                  label: 'जन्म नक्षत्र व चरण',
                  v1: `${report.person1.avakahada.janmaNakshatraHi} · चरण ${report.person1.avakahada.janmaPada}`,
                  v2: `${report.person2.avakahada.janmaNakshatraHi} · चरण ${report.person2.avakahada.janmaPada}`,
                },
                {
                  label: 'वर्ण / वश्य',
                  v1: `${report.person1Meta.varnaHi} · ${report.person1Meta.vashyaHi}`,
                  v2: `${report.person2Meta.varnaHi} · ${report.person2Meta.vashyaHi}`,
                },
                {
                  label: 'योनि / गण',
                  v1: `${report.person1Meta.yoniHi} · ${report.person1Meta.ganaHi} गण`,
                  v2: `${report.person2Meta.yoniHi} · ${report.person2Meta.ganaHi} गण`,
                },
                {
                  label: 'नाड़ी',
                  v1: report.person1Meta.nadiHi,
                  v2: report.person2Meta.nadiHi,
                },
                {
                  label: 'मंगल स्थिति',
                  v1: report.manglikComparison.person1StatusHi,
                  v2: report.manglikComparison.person2StatusHi,
                },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-[#FAF8F4] transition-colors">
                  <td className="py-2.5 px-4 font-medium text-[#645B50]">
                    {row.label}
                  </td>
                  <td className="py-2.5 px-4 text-[#1C1814]">{row.v1}</td>
                  <td className="py-2.5 px-4 text-[#1C1814]">{row.v2}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      <VedicSectionDeepAnalysis sectionId="kundali-milan" variant="embedded" />
    </section>
  );
};
