import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Globe,
  Loader2,
  MessageSquareText,
  Pause,
  RotateCcw,
  Send,
  User,
  Volume2,
  Wifi,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { useUserProfile } from '../context/UserProfileContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { computeVargaChart } from '../lib/vargaAndChalit';
import { fetchGeminiTtsAudioUrl } from '../lib/bhaktiAudioEngine';

interface JyotishQaStructuredAnswer {
  directAnswerHi: string;
  chartFactorsHi: string[];
  timingGuidanceHi: string;
  practicalUpayaHi: string[];
  followUpSuggestionsHi: string[];
}

interface QaThreadItem {
  id: string;
  question: string;
  answer: JyotishQaStructuredAnswer;
}

type AcharyaLangMode = 'auto' | 'hi' | 'en';

const STARTER_QUESTIONS_HI: string[] = [
  'क्या अगला महीना नया व्यापार या बड़ा कार्य शुरू करने के लिए शुभ है?',
  'मेरी कुंडली में शनि (Saturn) की स्थिति और जीवन पर प्रभाव सरल भाषा में समझाइए।',
  'मेरी वर्तमान महादशा–अन्तर्दशा और D9 नवांश करियर व विवाह के बारे में क्या कहते हैं?',
  'मेरे अष्टकवर्ग के सबसे सबल और कमज़ोर भाव कौन से हैं और उनका लाभ कैसे उठाऊँ?',
  'वर्तमान गुरु व शनि गोचर अगले ६ महीनों में मेरे लिए क्या अवसर व सावधानियाँ ला रहे हैं?',
];

const STARTER_QUESTIONS_EN: string[] = [
  'Is next month good for starting a business or launching a major new project?',
  'Explain my Saturn placement in simple terms, including its D9 Navamsha strength.',
  'How are my active Mahadasha, Antardasha, and live Gochar affecting my career right now?',
  'Which houses are strongest and weakest in my Ashtakavarga and how should I leverage them?',
];

interface JyotishAcharyaQASectionProps {
  panchang: PanchangData;
  onOpenKundaliProfile?: () => void;
}

export const JyotishAcharyaQASection: React.FC<JyotishAcharyaQASectionProps> = ({
  panchang,
  onOpenKundaliProfile,
}) => {
  const {
    profile,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = useUserProfile();
  const { isOffline, setMode } = useAppSettings();

  const [questionInput, setQuestionInput] = useState('');
  const [responseLang, setResponseLang] = useState<AcharyaLangMode>('auto');
  const [showContextDrawer, setShowContextDrawer] = useState(false);
  const [thread, setThread] = useState<QaThreadItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorHi, setErrorHi] = useState<string | null>(null);

  // Audio playback for Acharya's answers
  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);
  const [loadingAudioTurnId, setLoadingAudioTurnId] = useState<string | null>(
    null
  );
  const answerAudioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (answerAudioRef.current) {
        answerAudioRef.current.pause();
      }
    };
  }, []);

  // Compute D9 Navamsha & D10 Dashamsha for authentic multi-divisional grounding
  const d9Chart = useMemo(() => computeVargaChart(kundali, 'D9'), [kundali]);
  const d10Chart = useMemo(() => computeVargaChart(kundali, 'D10'), [kundali]);

  const chartContextPayload = useMemo(() => {
    const planetSummary = kundali.planets
      .map(
        (p) =>
          `${p.nameHi} भाव ${p.house} (${p.rashiNameHi} ${p.degreeFormatted}, ${p.dignityLabelHi.split(' ')[0]}${
            p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? ', वक्री' : ''
          }${p.isCombust ? ', अस्त' : ''})`
      )
      .join('; ');

    const vargottamaList = d9Chart.vargottamaPlanets
      .map((p) => p.nameHi)
      .join(', ');
    const d9PlanetsStr = d9Chart.placements
      .map(
        (pl) =>
          `${pl.planet.nameHi}:${pl.rashiNameHi}(भा.${pl.house},${pl.dignityLabelHi.split(' ')[0]})`
      )
      .join('; ');
    const navamshaSummary = `D9 लग्न: ${d9Chart.lagnaRashiNameHi}${
      vargottamaList ? ` | वर्गोत्तम: ${vargottamaList}` : ''
    } | D9 ग्रह: ${d9PlanetsStr}`;

    const d10TenthPlanets =
      d10Chart.houses[9]?.planets.map((pl) => pl.planet.nameHi).join(', ') ||
      'रिक्त';
    const dashamshaSummary = `D10 लग्न: ${d10Chart.lagnaRashiNameHi} | D10 दशम भाव: ${d10TenthPlanets} | ${d10Chart.insightHeadlineHi}`;

    const dashaSummary = `महादशा: ${dasha.activeMahadasha.planet.nameHi} (${dasha.activeMahadasha.startStrHi}–${dasha.activeMahadasha.endStrHi}), अन्तर्दशा: ${dasha.activeAntardasha.planet.nameHi} (${dasha.activeAntardasha.startStrHi}–${dasha.activeAntardasha.endStrHi}), प्रत्यन्तर्दशा: ${dasha.activePratyantardasha.planet.nameHi} (${dasha.mahaElapsed.elapsedPctExact.toFixed(0)}% पूर्ण)`;

    const activeYogas = yogasReport.activeAuspicious
      .slice(0, 6)
      .map((y) => y.nameHi)
      .join(', ');

    const activeDoshas = doshReport.items
      .filter((d) => d.present)
      .map((d) => `${d.nameHi} (${d.severityLabelHi})`)
      .join(', ');

    const sortedHouses = [...ashtakavargaReport.houses].sort(
      (a, b) => b.savBindus - a.savBindus
    );
    const strongestHouse = sortedHouses[0];
    const weakestHouse = sortedHouses[sortedHouses.length - 1];
    const ashtakavargaSummary =
      strongestHouse && weakestHouse
        ? `सबसे सबल भाव ${strongestHouse.houseNumber} (${strongestHouse.savBindus} बिंदु), सबसे कमज़ोर भाव ${weakestHouse.houseNumber} (${weakestHouse.savBindus} बिंदु)`
        : '';

    const fullAshtakavargaSummary = ashtakavargaReport.houses
      .map((h) => `भा.${h.houseNumber}(${h.rashiNameHi}):${h.savBindus}`)
      .join(', ');

    const natalMoonIdx =
      kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;
    const liveTransitSummary = transitKundali.planets
      .filter((p) =>
        ['jupiter', 'saturn', 'rahu', 'ketu', 'mars', 'sun', 'moon'].includes(
          p.key
        )
      )
      .map((tp) => {
        const fromMoon = ((tp.rashiIndex - natalMoonIdx + 12) % 12) + 1;
        const fromLagna =
          ((tp.rashiIndex - kundali.lagnaRashiIndex + 12) % 12) + 1;
        return `${tp.nameHi}:${tp.rashiNameHi}(चन्द्र से भा.${fromMoon}, लग्न से भा.${fromLagna})`;
      })
      .join('; ');

    const gocharSummary = `आज चन्द्रमा ${panchang.chandraRashiHi} राशि में, सूर्य ${panchang.suryaRashiHi} राशि में। ${kundali.sadeSati.statusLabelHi}`;
    const panchangSummary = `${panchang.dateStrHi} (${panchang.weekdayHi}), तिथि: ${panchang.limbs[0]?.nameHi}, नक्षत्र: ${panchang.limbs[2]?.nameHi}, योग: ${panchang.limbs[3]?.nameHi}`;

    return {
      name: profile.name.trim() || undefined,
      lagnaRashiHi: kundali.lagnaRashiNameHi,
      lagnaLordHi: kundali.avakahada.lagnaLordHi,
      janmaRashiHi: kundali.avakahada.janmaRashiHi,
      janmaNakshatraHi: `${kundali.avakahada.janmaNakshatraHi} (पाद ${kundali.avakahada.janmaPada})`,
      planetSummary,
      navamshaSummary,
      dashamshaSummary,
      dashaSummary,
      gocharSummary,
      liveTransitSummary,
      yogasSummary: activeYogas || 'संतुलित सामान्य ग्रह स्थिति',
      doshaSummary: activeDoshas || 'कोई प्रमुख गंभीर दोष नहीं',
      ashtakavargaSummary,
      fullAshtakavargaSummary,
      panchangSummary,
    };
  }, [
    profile.name,
    kundali,
    transitKundali,
    d9Chart,
    d10Chart,
    dasha,
    yogasReport,
    doshReport,
    ashtakavargaReport,
    panchang,
  ]);

  const askQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || isLoading) return;

    if (isOffline) {
      setErrorHi(
        'आचार्य प्रश्नोत्तरी के लिए ऑनलाइन मोड आवश्यक है। ऊपर "ऑनलाइन मोड चालू करें" पर क्लिक करें।'
      );
      return;
    }

    setErrorHi(null);
    setIsLoading(true);
    setQuestionInput('');

    const history = thread.slice(-3).flatMap((item) => [
      { role: 'user' as const, text: item.question },
      { role: 'model' as const, text: item.answer.directAnswerHi },
    ]);

    try {
      const response = await fetch('/api/jyotish-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          responseLanguage: responseLang,
          chartContext: chartContextPayload,
          history,
        }),
      });
      const data = (await response.json()) as {
        answer?: JyotishQaStructuredAnswer;
        error?: string;
      };
      if (!response.ok || !data.answer) {
        setErrorHi(
          data.error ||
            'आचार्य उत्तर प्राप्त करने में अस्थायी त्रुटि आई। कृपया पुनः प्रयास करें।'
        );
        return;
      }

      setThread((prev) => [
        ...prev,
        {
          id: `qa-${Date.now()}`,
          question: q,
          answer: data.answer!,
        },
      ]);
    } catch {
      setErrorHi('नेटवर्क त्रुटि। कृपया अपना कनेक्शन जाँचें और पुनः प्रयास करें।');
    } finally {
      setIsLoading(false);
    }
  };

  const handleListenAnswer = async (turn: QaThreadItem) => {
    if (playingTurnId === turn.id && answerAudioRef.current) {
      answerAudioRef.current.pause();
      setPlayingTurnId(null);
      return;
    }

    if (isOffline) {
      setErrorHi('उत्तर का ऑडियो सुनने के लिए ऑनलाइन मोड चालू करें।');
      return;
    }

    if (answerAudioRef.current) {
      answerAudioRef.current.pause();
    }
    setPlayingTurnId(null);
    setLoadingAudioTurnId(turn.id);
    setErrorHi(null);

    const spokenScript = [
      turn.answer.directAnswerHi,
      turn.answer.timingGuidanceHi,
      turn.answer.practicalUpayaHi.join(' '),
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: spokenScript,
        voiceName: 'Charon',
        mode: 'acharya',
      });

      const el = answerAudioRef.current;
      if (!el) return;
      el.src = objectUrl;
      await el.play();
      setPlayingTurnId(turn.id);
    } catch (err) {
      setErrorHi(
        err instanceof Error
          ? err.message
          : 'ऑडियो चलाने में अस्थायी त्रुटि आई।'
      );
    } finally {
      setLoadingAudioTurnId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(questionInput);
  };

  const starterPrompts =
    responseLang === 'en' ? STARTER_QUESTIONS_EN : STARTER_QUESTIONS_HI;

  return (
    <section
      id="jyotish-acharya-qa"
      aria-labelledby="jyotish-acharya-heading"
      className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg overflow-hidden"
    >
      <audio
        ref={answerAudioRef}
        preload="none"
        onEnded={() => setPlayingTurnId(null)}
        onPause={() => setPlayingTurnId(null)}
        className="hidden"
      />

      {/* Editorial Header + Live Grounded Chart Context */}
      <div className="px-5 py-4 bg-[#FAF8F4] dark:bg-[#26201A] border-b border-[#E4DDD1] dark:border-[#362E26] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
            D1 लग्न · D9 नवांश · D10 दशमांश · महादशा–अन्तर्दशा · अष्टकवर्ग · सजीव गोचर आधारित
          </p>
          <h2
            id="jyotish-acharya-heading"
            className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] dark:text-[#F4EFE6] flex items-center gap-2"
          >
            <MessageSquareText
              className="w-5 h-5 text-[#B83B1D] shrink-0"
              aria-hidden="true"
            />
            <span>आचार्य ज्योतिष प्रश्नोत्तरी (Chart-Aware Q&amp;A)</span>
          </h2>
          <p className="mt-1 text-xs text-[#645B50] dark:text-[#B8ADA0]">
            सक्रिय कुंडली:{' '}
            <strong className="text-[#1C1814] dark:text-[#F4EFE6] font-medium">
              {profile.name.trim() || 'मेरी कुंडली'}
            </strong>{' '}
            · D1 {kundali.lagnaRashiNameHi} · D9 {d9Chart.lagnaRashiNameHi} ·{' '}
            <span className="text-[#B83B1D] font-medium">
              {dasha.activeMahadasha.planet.nameHi}–{dasha.activeAntardasha.planet.nameHi} दशा
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Language Mode Switcher */}
          <div
            role="group"
            aria-label="उत्तर की भाषा"
            className="inline-flex items-center p-0.5 bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-md text-xs"
          >
            <Globe className="w-3.5 h-3.5 text-[#B83B1D] mx-1.5 shrink-0" aria-hidden="true" />
            {(
              [
                { id: 'auto', label: 'स्वतः' },
                { id: 'hi', label: 'हिंदी' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setResponseLang(opt.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  responseLang === opt.id
                    ? 'bg-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:text-[#14110E]'
                    : 'text-[#645B50] dark:text-[#B8ADA0] hover:text-[#1C1814]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowContextDrawer((prev) => !prev)}
            aria-expanded={showContextDrawer}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>कुंडली डेटा</span>
            {showContextDrawer ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>

          {onOpenKundaliProfile && (
            <button
              type="button"
              onClick={onOpenKundaliProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>प्रोफ़ाइल</span>
            </button>
          )}
          {thread.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setThread([]);
                setErrorHi(null);
                if (answerAudioRef.current) answerAudioRef.current.pause();
                setPlayingTurnId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#645B50] dark:text-[#B8ADA0] hover:text-[#1C1814] dark:hover:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>नया संवाद</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Family Vault Switcher Strip (if multiple family profiles exist) */}
      {savedProfiles.length > 1 && (
        <div className="px-5 py-2.5 bg-[#FFFFFF] dark:bg-[#1D1814] border-b border-[#E4DDD1] dark:border-[#362E26] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#645B50] dark:text-[#B8ADA0] inline-flex items-center gap-1 font-medium">
            <User className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>किसकी कुंडली पर पूछें:</span>
          </span>
          {savedProfiles.map((member) => {
            const active = member.id === activeProfileId;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  if (!active) {
                    selectFamilyProfile(member.id);
                    setThread([]);
                  }
                }}
                className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4] font-semibold'
                    : 'bg-[#FAF8F4] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] dark:text-[#B8ADA0] hover:text-[#1C1814]'
                }`}
              >
                {member.name} ({member.relationHi})
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible Grounded Astronomical Context Drawer */}
      {showContextDrawer && (
        <div className="px-5 py-3.5 bg-[#FAF8F4] dark:bg-[#14110E] border-b border-[#E4DDD1] dark:border-[#362E26] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <p className="font-semibold text-[#B83B1D]">D1 लग्न व D9 नवांश आधार</p>
            <p className="mt-1 text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
              {chartContextPayload.navamshaSummary}
            </p>
            <p className="mt-1 text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
              {chartContextPayload.dashamshaSummary}
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#B83B1D]">अष्टकवर्ग व सजीव ग्रह गोचर</p>
            <p className="mt-1 text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
              {chartContextPayload.ashtakavargaSummary}
            </p>
            <p className="mt-1 text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
              {chartContextPayload.liveTransitSummary}
            </p>
          </div>
        </div>
      )}

      {/* Offline Mode Helpful Banner */}
      {isOffline && (
        <div className="px-5 py-3.5 bg-[#FDF6F4] dark:bg-[#2B1D17] border-b border-[#E4DDD1] dark:border-[#362E26] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#1C1814] dark:text-[#F4EFE6] leading-relaxed">
            अभी <strong className="font-semibold">ऑफ़लाइन मोड</strong> सक्रिय है। अपनी कुंडली (D1/D9), अष्टकवर्ग, दशा व गोचर पर लाइव प्रश्न पूछने के लिए ऑनलाइन मोड चालू करें।
          </p>
          <button
            type="button"
            onClick={() => {
              setMode('online');
              setErrorHi(null);
              inputRef.current?.focus();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ऑनलाइन मोड चालू करें</span>
          </button>
        </div>
      )}

      {/* Conversation & Starter Prompts */}
      <div className="p-5 space-y-5">
        {thread.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#645B50] dark:text-[#B8ADA0]">
              अपनी कुंडली से जुड़े लोकप्रिय प्रश्न चुनें या नीचे हिंदी / English में अपना प्रश्न लिखें:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    if (isOffline) {
                      setMode('online');
                    }
                    void askQuestion(prompt);
                  }}
                  className="p-3 text-left text-xs sm:text-sm text-[#1C1814] dark:text-[#F4EFE6] bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {thread.map((turn) => {
              const isTurnPlaying = playingTurnId === turn.id;
              const isTurnLoadingAudio = loadingAudioTurnId === turn.id;
              return (
                <div
                  key={turn.id}
                  className="space-y-3 pb-5 border-b border-[#E4DDD1] dark:border-[#362E26] last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs sm:text-sm font-semibold text-[#B83B1D]">
                      प्रश्न: {turn.question}
                    </div>
                    <button
                      type="button"
                      disabled={isTurnLoadingAudio}
                      onClick={() => void handleListenAnswer(turn)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer shrink-0 ${
                        isTurnPlaying
                          ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                          : 'bg-[#FAF8F4] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6]'
                      }`}
                    >
                      {isTurnLoadingAudio ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                          <span>स्वर...</span>
                        </>
                      ) : isTurnPlaying ? (
                        <>
                          <Pause className="w-3 h-3" aria-hidden="true" />
                          <span>रोकें</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-[#B83B1D]" aria-hidden="true" />
                          <span>उत्तर सुनें</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] rounded-md space-y-4">
                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#1C1814] dark:text-[#F4EFE6]">
                      {turn.answer.directAnswerHi}
                    </p>

                    {turn.answer.chartFactorsHi.length > 0 && (
                      <div className="pt-3 border-t border-[#E4DDD1] dark:border-[#362E26] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#1C1814] dark:text-[#F4EFE6] mb-1.5">
                            कुंडली आधार बिंदु (D1 · D9 · अष्टकवर्ग)
                          </p>
                          <ul className="space-y-1 text-[#645B50] dark:text-[#B8ADA0] list-disc pl-4">
                            {turn.answer.chartFactorsHi.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2.5">
                          {turn.answer.timingGuidanceHi && (
                            <div>
                              <p className="font-semibold text-[#1C1814] dark:text-[#F4EFE6] mb-1">
                                दशा व सजीव गोचर समय-संकेत
                              </p>
                              <p className="text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
                                {turn.answer.timingGuidanceHi}
                              </p>
                            </div>
                          )}

                          {turn.answer.practicalUpayaHi.length > 0 && (
                            <div>
                              <p className="font-semibold text-[#1B6B46] dark:text-[#45C486] mb-1">
                                सरल सात्त्विक उपाय व व्यावहारिक सुझाव
                              </p>
                              <ul className="space-y-1 text-[#645B50] dark:text-[#B8ADA0] list-disc pl-4">
                                {turn.answer.practicalUpayaHi.map((u, i) => (
                                  <li key={i}>{u}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {turn.answer.followUpSuggestionsHi.length > 0 && (
                      <div className="pt-3 border-t border-[#E4DDD1] dark:border-[#362E26] flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-[#645B50] dark:text-[#B8ADA0] mr-1">
                          आगे पूछें:
                        </span>
                        {turn.answer.followUpSuggestionsHi.map((fu) => (
                          <button
                            key={fu}
                            type="button"
                            disabled={isLoading}
                            onClick={() => void askQuestion(fu)}
                            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded transition-colors cursor-pointer text-left"
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {isLoading && (
          <div className="p-4 bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] rounded-md flex items-center gap-2.5 text-xs sm:text-sm text-[#645B50] dark:text-[#B8ADA0]">
            <Loader2 className="w-4 h-4 text-[#B83B1D] animate-spin shrink-0" aria-hidden="true" />
            <span>आपकी D1/D9 कुंडली, अष्टकवर्ग, सक्रिय दशा व सजीव गोचर का सूक्ष्म अध्ययन हो रहा है...</span>
          </div>
        )}

        {errorHi && (
          <p className="text-xs font-medium text-[#9F2B2B] dark:text-[#F07373]">
            {errorHi}
          </p>
        )}

        {/* Question Form */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            ref={inputRef}
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder={
              responseLang === 'en'
                ? 'Ask in English or Hindi — e.g., Is next month good for starting a business?'
                : 'अपना प्रश्न हिंदी या English में पूछें — जैसे: क्या अगला महीना नया व्यापार शुरू करने के लिए शुभ है?'
            }
            maxLength={400}
            aria-label="ज्योतिष प्रश्न लिखें"
            className="flex-1 px-3.5 py-2.5 min-h-[42px] text-sm bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] focus:border-[#B83B1D] rounded-md text-[#1C1814] dark:text-[#F4EFE6] placeholder:text-[#645B50] outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || questionInput.trim().length < 3}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>उत्तर प्राप्त करें</span>
          </button>
        </form>
      </div>
    </section>
  );
};
