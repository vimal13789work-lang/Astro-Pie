import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Info,
  ShieldCheck,
} from 'lucide-react';
import {
  AshtakootaItem,
  AshtakootaMilanReport,
  KootaStatus,
  MilanVerdictLevel,
} from '../lib/ashtakootaMilan';

interface MilanReportSummaryProps {
  report: AshtakootaMilanReport;
  lastProcessedAt?: string;
  justRefreshed?: boolean;
  copyStatus?: 'idle' | 'copied';
  onCopySummary?: () => void;
  onSelectKoota?: (kootaId: AshtakootaItem['id']) => void;
}

interface CompatibilityDimension {
  id: string;
  titleHi: string;
  subtitleHi: string;
  kootaNamesHi: string;
  obtained: number;
  maxPoints: number;
  pct: number;
  level: 'strong' | 'moderate' | 'attention';
  levelLabelHi: string;
  insightHi: string;
}

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function getVerdictPalette(level: MilanVerdictLevel): {
  textClass: string;
  strokeHex: string;
  bandLabelHi: string;
} {
  if (level === 'ati-uttam') {
    return {
      textClass: 'text-[#1B6B46]',
      strokeHex: '#1B6B46',
      bandLabelHi: 'श्रेणी: अति उत्तम (२८–३६ गुण)',
    };
  }
  if (level === 'uttam') {
    return {
      textClass: 'text-[#1B6B46]',
      strokeHex: '#1B6B46',
      bandLabelHi: 'श्रेणी: उत्तम (२२–२७.५ गुण)',
    };
  }
  if (level === 'madhyam') {
    return {
      textClass: 'text-[#8A5A12]',
      strokeHex: '#B57B1B',
      bandLabelHi: 'श्रेणी: मध्यम (१८–२१.५ गुण)',
    };
  }
  return {
    textClass: 'text-[#9F2B2B]',
    strokeHex: '#9F2B2B',
    bandLabelHi: 'श्रेणी: विशेष विचारणीय (< १८ गुण)',
  };
}

function getStatusVisual(status: KootaStatus): {
  textClass: string;
  barHex: string;
} {
  if (status === 'uttam') {
    return { textClass: 'text-[#1B6B46]', barHex: '#1B6B46' };
  }
  if (status === 'madhyam' || status === 'parihar') {
    return { textClass: 'text-[#8A5A12]', barHex: '#B57B1B' };
  }
  return { textClass: 'text-[#9F2B2B]', barHex: '#9F2B2B' };
}

function getDimensionStyle(level: CompatibilityDimension['level']): {
  textClass: string;
  barHex: string;
} {
  if (level === 'strong') {
    return { textClass: 'text-[#1B6B46]', barHex: '#1B6B46' };
  }
  if (level === 'moderate') {
    return { textClass: 'text-[#8A5A12]', barHex: '#B57B1B' };
  }
  return { textClass: 'text-[#9F2B2B]', barHex: '#9F2B2B' };
}

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  ratio: number
): { x: number; y: number } {
  // ratio 0 = left (180 deg), ratio 1 = right (0 deg) along upper semicircle
  const angle = Math.PI * (1 - ratio);
  return {
    x: cx + r * Math.cos(angle),
    y: cy - r * Math.sin(angle),
  };
}

function buildDownloadableMilanReportText(report: AshtakootaMilanReport): string {
  const lines: string[] = [
    '====================================================================',
    'सूर्य पंचांग — अष्टकूट कुंडली मिलान रिपोर्ट सारांश (Milan Report)',
    '====================================================================',
    '',
    `व्यक्ति १ (वर): ${report.person1.name}`,
    `  जन्म लग्न: ${report.person1.lagnaRashiNameHi} | चन्द्र राशि: ${report.person1.avakahada.janmaRashiHi} | नक्षत्र: ${report.person1.avakahada.janmaNakshatraHi} (चरण ${report.person1.avakahada.janmaPada})`,
    `  वर्ण: ${report.person1Meta.varnaHi} | वश्य: ${report.person1Meta.vashyaHi} | योनि: ${report.person1Meta.yoniHi} | गण: ${report.person1Meta.ganaHi} | नाड़ी: ${report.person1Meta.nadiHi}`,
    `  मंगल स्थिति: ${report.manglikComparison.person1StatusHi}`,
    '',
    `व्यक्ति २ (वधू): ${report.person2.name}`,
    `  जन्म लग्न: ${report.person2.lagnaRashiNameHi} | चन्द्र राशि: ${report.person2.avakahada.janmaRashiHi} | नक्षत्र: ${report.person2.avakahada.janmaNakshatraHi} (चरण ${report.person2.avakahada.janmaPada})`,
    `  वर्ण: ${report.person2Meta.varnaHi} | वश्य: ${report.person2Meta.vashyaHi} | योनि: ${report.person2Meta.yoniHi} | गण: ${report.person2Meta.ganaHi} | नाड़ी: ${report.person2Meta.nadiHi}`,
    `  मंगल स्थिति: ${report.manglikComparison.person2StatusHi}`,
    '',
    '--------------------------------------------------------------------',
    `कुल अष्टकूट गुण मिलान: ${formatScore(report.totalObtained)} / 36 गुण (${report.percentage}%)`,
    `निष्कर्ष: ${report.verdictTitleHi}`,
    `सारांश: ${report.verdictSummaryHi}`,
    `मार्गदर्शन: ${report.guidanceHi}`,
    `मंगल दोष मिलान: ${report.manglikComparison.verdictTitleHi} — ${report.manglikComparison.explanationHi}`,
    '--------------------------------------------------------------------',
    '',
    'अष्टकूट संक्षिप्त विश्लेषण:',
  ];

  for (const item of report.kootas) {
    lines.push(
      `  ${item.order}. ${item.nameHi} (${item.domainHi}): ${formatScore(item.obtained)}/${item.maxPoints} [${item.statusLabelHi}] — ${item.person1ValueHi} ↔ ${item.person2ValueHi}`
    );
    if (item.pariharNoteHi) {
      lines.push(`     परिहार: ${item.pariharNoteHi}`);
    }
  }

  lines.push('');
  lines.push('सबल पक्ष:');
  for (const s of report.strengthsHi) {
    lines.push(`  + ${s}`);
  }

  if (report.watchPointsHi.length > 0) {
    lines.push('');
    lines.push('ध्यान देने योग्य बिंदु:');
    for (const w of report.watchPointsHi) {
      lines.push(`  ! ${w}`);
    }
  }

  lines.push('');
  lines.push('नोट: यह रिपोर्ट शुद्ध निरयण (लाहिड़ी अयनांश) गणना पर आधारित है।');

  return lines.join('\n');
}

export const MilanReportSummary: React.FC<MilanReportSummaryProps> = ({
  report,
  lastProcessedAt,
  justRefreshed = false,
  copyStatus = 'idle',
  onCopySummary,
  onSelectKoota,
}) => {
  const verdictPalette = getVerdictPalette(report.verdictLevel);

  const kootaById = useMemo(() => {
    const map = new Map<AshtakootaItem['id'], AshtakootaItem>();
    for (const item of report.kootas) {
      map.set(item.id, item);
    }
    return map;
  }, [report.kootas]);

  const dimensions: CompatibilityDimension[] = useMemo(() => {
    const nadi = kootaById.get('nadi');
    const tara = kootaById.get('tara');
    const bhakoot = kootaById.get('bhakoot');
    const yoni = kootaById.get('yoni');
    const gana = kootaById.get('gana');
    const maitri = kootaById.get('graha-maitri');
    const vashya = kootaById.get('vashya');
    const varna = kootaById.get('varna');

    const buildDim = (
      id: string,
      titleHi: string,
      subtitleHi: string,
      items: (AshtakootaItem | undefined)[],
      strongNoteHi: string,
      modNoteHi: string,
      lowNoteHi: string
    ): CompatibilityDimension => {
      const valid = items.filter((x): x is AshtakootaItem => Boolean(x));
      const obtained =
        Math.round(valid.reduce((acc, x) => acc + x.obtained, 0) * 10) / 10;
      const maxPoints = valid.reduce((acc, x) => acc + x.maxPoints, 0);
      const pct = maxPoints > 0 ? Math.round((obtained / maxPoints) * 100) : 0;
      const hasParihar = valid.some((x) => x.status === 'parihar');

      let level: CompatibilityDimension['level'];
      let levelLabelHi: string;
      let insightHi: string;

      if (pct >= 70) {
        level = 'strong';
        levelLabelHi = 'सबल अनुकूलता';
        insightHi = strongNoteHi;
      } else if (pct >= 45 || hasParihar) {
        level = 'moderate';
        levelLabelHi = hasParihar && pct < 45 ? 'परिहार सहित संतुलित' : 'मध्यम संतुलन';
        insightHi = modNoteHi;
      } else {
        level = 'attention';
        levelLabelHi = 'विशेष विचारणीय';
        insightHi = lowNoteHi;
      }

      return {
        id,
        titleHi,
        subtitleHi,
        kootaNamesHi: valid.map((x) => x.nameHi.replace(' कूट', '')).join(' + '),
        obtained,
        maxPoints,
        pct,
        level,
        levelLabelHi,
        insightHi,
      };
    };

    return [
      buildDim(
        'health-destiny',
        'स्वास्थ्य, आयु व भाग्य',
        'नाड़ी प्रकृति एवं तारा बल',
        [nadi, tara],
        'शारीरिक प्रकृति भिन्न और तारा बल प्रबल है — स्वास्थ्य व संतान सुख के लिए श्रेष्ठ संकेत।',
        'नाड़ी व तारा में आंशिक संतुलन है; जीवनशैली व परिहार निर्देशों का ध्यान रखना हितकारी होगा।',
        'नाड़ी या तारा कूट में न्यून अंक हैं — विवाह पूर्व विस्तृत नाड़ी व स्वास्थ्य परीक्षण अनुशंसित है।'
      ),
      buildDim(
        'emotional-family',
        'भावनात्मक व पारिवारिक सुख',
        'भकूट स्थिरता एवं योनि तालमेल',
        [bhakoot, yoni],
        'गृहस्थ जीवन में प्रबल स्नेह, आर्थिक स्थायित्व और स्वाभाविक निकटता का शुभ संयोग है।',
        'भावनात्मक जुड़ाव सामान्य से अच्छा है; पारिवारिक निर्णयों में साझा संवाद से मधुरता बढ़ेगी।',
        'भकूट या योनि अंतर के कारण भावनात्मक अपेक्षाओं और वित्तीय समन्वय पर स्पष्ट संवाद आवश्यक है।'
      ),
      buildDim(
        'mental-temperament',
        'मानसिक मित्रता व स्वभाव',
        'गण प्रकृति एवं ग्रह मैत्री',
        [gana, maitri],
        'राशि स्वामियों की मित्रता व गण सामंजस्य से विचारों में सहज समझ और दीर्घकालिक मित्रता बनेगी।',
        'दृष्टिकोण व दैनिक स्वभाव में थोड़ा अंतर हो सकता है, जिसे धैर्य व सम्मान से सहजता से सँभाला जा सकता है।',
        'गण या ग्रह मैत्री कमज़ोर होने से कार्यशैली में मतभेद संभव हैं; सप्तम भाव व नवांश जाँच उपयोगी रहेगी।'
      ),
      buildDim(
        'values-chemistry',
        'मूल्य, स्नेह एवं समन्वय',
        'वश्य आकर्षण एवं वर्ण संतुलन',
        [vashya, varna],
        'कार्य-दृष्टि, परस्पर सम्मान और सहज सहयोग में उत्तम वैचारिक समन्वय दिखाई देता है।',
        'वर्ण–वश्य में मध्यम अंक हैं; आपसी प्राथमिकताओं के सम्मान से दैनिक जीवन सहज रहेगा।',
        'प्रकृति व अभिरुचि में भिन्नता है, जिसे पारस्परिक समझौते व खुले संवाद से संतुलित किया जा सकता है।'
      ),
    ];
  }, [kootaById]);

  const nadiKoota = kootaById.get('nadi');
  const bhakootKoota = kootaById.get('bhakoot');
  const uttamCount = report.kootas.filter((k) => k.status === 'uttam').length;
  const pariharCount = report.kootas.filter((k) => k.status === 'parihar').length;
  const doshCount = report.kootas.filter((k) => k.status === 'dosh').length;

  // Semicircular archival SVG gauge geometry
  const cx = 110;
  const cy = 108;
  const gaugeRadius = 82;
  const semiCircumference = Math.PI * gaugeRadius;
  const filledRatio = Math.min(1, Math.max(0, report.totalObtained / 36));
  const strokeDashoffset = semiCircumference * (1 - filledRatio);
  const pointerPos = polarToCartesian(cx, cy, gaugeRadius, filledRatio);

  // Reference tick marks along the arc (18 = 50%, 24 = 66.7%, 28 = 77.8%)
  const thresholdMarks = [
    { value: 18, label: '18' },
    { value: 24, label: '24' },
    { value: 28, label: '28' },
  ].map((m) => {
    const ratio = m.value / 36;
    return {
      ...m,
      inner: polarToCartesian(cx, cy, gaugeRadius - 9, ratio),
      outer: polarToCartesian(cx, cy, gaugeRadius + 9, ratio),
      text: polarToCartesian(cx, cy, gaugeRadius + 18, ratio),
    };
  });

  const handleDownloadReport = () => {
    try {
      const content = buildDownloadableMilanReportText(report);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const safeP1 = report.person1.name.replace(/\s+/g, '_').slice(0, 20);
      const safeP2 = report.person2.name.replace(/\s+/g, '_').slice(0, 20);
      anchor.href = url;
      anchor.download = `milan-report-${safeP1}-${safeP2}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback safely ignored in restricted environments
    }
  };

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
    <article
      id="milan-report-summary"
      aria-labelledby="milan-report-summary-heading"
      className={`mt-5 bg-[#FAF8F4] border rounded-lg p-5 sm:p-6 transition-colors scroll-mt-24 ${
        justRefreshed ? 'border-[#1B6B46]' : 'border-[#E4DDD1]'
      }`}
    >
      {/* Top Archival Masthead Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            मिलान रिपोर्ट सारांश · Milan Report Summary
          </p>
          <h3
            id="milan-report-summary-heading"
            className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            {report.person1.name}{' '}
            <span className="text-[#B83B1D] font-sans text-lg" aria-hidden="true">
              ↔
            </span>{' '}
            {report.person2.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
            <span>
              {report.person1.avakahada.janmaRashiHi} ({report.person1.avakahada.janmaNakshatraHi})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {report.person2.avakahada.janmaRashiHi} ({report.person2.avakahada.janmaNakshatraHi})
            </span>
            {lastProcessedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  अद्यतन: {lastProcessedAt}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Report Export & Copy Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onCopySummary && (
            <button
              type="button"
              onClick={onCopySummary}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                copyStatus === 'copied'
                  ? 'bg-[#FFFFFF] border-[#1B6B46] text-[#1B6B46]'
                  : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]'
              }`}
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>रिपोर्ट कॉपी हुई</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>रिपोर्ट कॉपी करें</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>रिपोर्ट डाउनलोड (.txt)</span>
          </button>
        </div>
      </div>

      {/* Primary Visual Anchor: 36-Guna Gauge + Verdict Narrative */}
      <div
        id="milan-result-panel"
        className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center scroll-mt-24"
      >
        {/* Left 5 Columns: Archival 36-Guna Semicircular Dial + 8-Koota Point Contribution Bar */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <svg
            viewBox="0 0 220 134"
            className="w-full max-w-[260px] h-auto"
            role="img"
            aria-label={`अष्टकूट गुण मिलान स्कोर: 36 में से ${formatScore(report.totalObtained)} गुण (${report.percentage}%)`}
          >
            {/* Outer Reference Track Arc */}
            <path
              d={`M ${cx - gaugeRadius} ${cy} A ${gaugeRadius} ${gaugeRadius} 0 0 1 ${cx + gaugeRadius} ${cy}`}
              fill="none"
              stroke="#E4DDD1"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Classical Threshold Ticks (18, 24, 28) */}
            {thresholdMarks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1={tick.inner.x}
                  y1={tick.inner.y}
                  x2={tick.outer.x}
                  y2={tick.outer.y}
                  stroke="#8C8175"
                  strokeWidth="1.25"
                  strokeDasharray="2 2"
                />
                <text
                  x={tick.text.x}
                  y={tick.text.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="9"
                  fill="#645B50"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* Filled Score Progress Arc */}
            <path
              d={`M ${cx - gaugeRadius} ${cy} A ${gaugeRadius} ${gaugeRadius} 0 0 1 ${cx + gaugeRadius} ${cy}`}
              fill="none"
              stroke={verdictPalette.strokeHex}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={semiCircumference}
              strokeDashoffset={strokeDashoffset}
            />

            {/* Score Endpoint Marker */}
            <circle
              cx={pointerPos.x}
              cy={pointerPos.y}
              r="5.5"
              fill="#FFFFFF"
              stroke={verdictPalette.strokeHex}
              strokeWidth="2.5"
            />

            {/* Scale Endpoints */}
            <text
              x={cx - gaugeRadius - 6}
              y={cy + 16}
              textAnchor="middle"
              fontSize="10"
              fill="#645B50"
              fontFamily="IBM Plex Mono, monospace"
            >
              0
            </text>
            <text
              x={cx + gaugeRadius + 6}
              y={cy + 16}
              textAnchor="middle"
              fontSize="10"
              fill="#645B50"
              fontFamily="IBM Plex Mono, monospace"
            >
              36
            </text>

            {/* Central Tabular Score */}
            <text
              x={cx}
              y={cy - 22}
              textAnchor="middle"
              fontSize="32"
              fontWeight="700"
              fill="#1C1814"
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatScore(report.totalObtained)}
            </text>
            <text
              x={cx}
              y={cy - 3}
              textAnchor="middle"
              fontSize="11.5"
              fill="#645B50"
            >
              36 गुणों में से ({report.percentage}%)
            </text>
            <text
              x={cx}
              y={cy + 15}
              textAnchor="middle"
              fontSize="9.5"
              fill="#645B50"
            >
              न्यूनतम शास्त्रीय मानक: 18 गुण
            </text>
          </svg>

          {/* 36-Point Proportional 8-Koota Stacked Strip */}
          <div className="mt-3 w-full max-w-[300px]">
            <div className="flex items-center justify-between text-[11px] text-[#645B50] mb-1">
              <span>अष्टकूट अंक वितरण (३६ अंक पैमाना)</span>
              <span className="font-mono tabular-nums font-medium text-[#1C1814]">
                {uttamCount}/8 उत्तम
              </span>
            </div>
            <div
              className="flex items-center gap-0.5 h-2.5 w-full"
              role="img"
              aria-label="सभी आठ कूटों का अनुपातिक अंक वितरण"
            >
              {report.kootas.map((item) => {
                const widthPct = (item.maxPoints / 36) * 100;
                const fillPct = Math.round((item.obtained / item.maxPoints) * 100);
                const statusVis = getStatusVisual(item.status);
                return (
                  <div
                    key={item.id}
                    title={`${item.nameHi}: ${formatScore(item.obtained)}/${item.maxPoints} (${item.statusLabelHi})`}
                    className="h-full bg-[#E4DDD1] rounded-[2px] overflow-hidden"
                    style={{ width: `${widthPct}%` }}
                  >
                    <div
                      className="h-full"
                      style={{
                        width: `${fillPct}%`,
                        backgroundColor: statusVis.barHex,
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#645B50] font-mono tabular-nums">
              <span>उत्तम: {uttamCount}</span>
              <span>परिहार: {pariharCount}</span>
              <span>दोष/न्यून: {doshCount}</span>
            </div>
          </div>
        </div>

        {/* Right 7 Columns: Verdict Narrative, Guidance & Critical 3-Point Dosh Check */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <p className="text-xs font-mono tabular-nums text-[#645B50]">
              {verdictPalette.bandLabelHi} · कुल अनुकूलता {report.percentage}%
            </p>
            <h4
              className={`mt-1 font-display text-2xl sm:text-3xl leading-snug ${verdictPalette.textClass}`}
            >
              {report.verdictTitleHi}
            </h4>
            <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
              {report.verdictSummaryHi}
            </p>
            <p className="mt-1.5 text-sm text-[#645B50] leading-relaxed">
              {report.guidanceHi}
            </p>
          </div>

          {/* 3 Critical Vedic Safeguard Checkpoints (Nadi, Bhakoot, Manglik) */}
          <dl className="pt-4 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <dt className="text-[#645B50]">नाड़ी परीक्षण (८ अंक)</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-semibold">
                {nadiKoota && renderStatusIcon(nadiKoota.status)}
                <span
                  className={
                    nadiKoota
                      ? getStatusVisual(nadiKoota.status).textClass
                      : 'text-[#1C1814]'
                  }
                >
                  {nadiKoota?.statusLabelHi ?? '—'}
                </span>
              </dd>
              <dd className="mt-0.5 text-[11px] text-[#645B50]">
                {report.person1Meta.nadiHi} ↔ {report.person2Meta.nadiHi}
              </dd>
            </div>

            <div>
              <dt className="text-[#645B50]">भकूट परीक्षण (७ अंक)</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-semibold">
                {bhakootKoota && renderStatusIcon(bhakootKoota.status)}
                <span
                  className={
                    bhakootKoota
                      ? getStatusVisual(bhakootKoota.status).textClass
                      : 'text-[#1C1814]'
                  }
                >
                  {bhakootKoota?.statusLabelHi ?? '—'}
                </span>
              </dd>
              <dd className="mt-0.5 text-[11px] text-[#645B50]">
                {report.person1.avakahada.janmaRashiHi} ↔{' '}
                {report.person2.avakahada.janmaRashiHi}
              </dd>
            </div>

            <div>
              <dt className="text-[#645B50]">मंगल दोष संतुलन</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-semibold">
                {report.manglikComparison.compatible ? (
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="w-3.5 h-3.5 text-[#9F2B2B] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={
                    report.manglikComparison.compatible
                      ? 'text-[#1B6B46]'
                      : 'text-[#9F2B2B]'
                  }
                >
                  {report.manglikComparison.compatible
                    ? 'संतुलित / अनुकूल'
                    : 'जाँच आवश्यक'}
                </span>
              </dd>
              <dd className="mt-0.5 text-[11px] text-[#645B50]">
                {report.manglikComparison.verdictTitleHi}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* 4 Key Compatibility Dimensions (Pillar Breakdown) */}
      <div className="mt-6 pt-5 border-t border-[#E4DDD1]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
          <h4 className="font-display text-lg text-[#1C1814]">
            ४ प्रमुख वैवाहिक अनुकूलता स्तंभ (Compatibility Pillars)
          </h4>
          <span className="text-xs text-[#645B50]">
            अष्टकूट के ३६ अंकों का जीवन के चार व्यावहारिक आयामों में संक्षिप्त विभाजन
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {dimensions.map((dim) => {
            const dimStyle = getDimensionStyle(dim.level);
            return (
              <div
                key={dim.id}
                className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-medium text-[#645B50]">
                      {dim.kootaNamesHi}
                    </p>
                    <p className="font-mono text-sm font-bold tabular-nums text-[#1C1814]">
                      {formatScore(dim.obtained)}
                      <span className="text-xs font-normal text-[#645B50]">
                        /{dim.maxPoints}
                      </span>
                    </p>
                  </div>
                  <h5 className="mt-1 text-sm font-semibold text-[#1C1814]">
                    {dim.titleHi}
                  </h5>

                  <div className="mt-2.5 w-full h-1.5 bg-[#F3EFE7] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${dim.pct}%`,
                        backgroundColor: dimStyle.barHex,
                      }}
                    />
                  </div>

                  <p className={`mt-2 text-xs font-semibold ${dimStyle.textClass}`}>
                    {dim.levelLabelHi} ·{' '}
                    <span className="font-mono tabular-nums">{dim.pct}%</span>
                  </p>
                  <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                    {dim.insightHi}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Concise 8-Factor At-a-Glance Compatibility Matrix */}
      <div className="mt-6 pt-5 border-t border-[#E4DDD1]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h4 className="font-display text-lg text-[#1C1814]">
            संक्षिप्त अष्टकूट कारक तालिका (8 Factors at a Glance)
          </h4>
          <span className="text-xs text-[#645B50]">
            किसी भी कूट पर क्लिक कर नीचे उसकी विस्तृत व्याख्या देखें
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 divide-y divide-[#E4DDD1] md:divide-y-0">
          {report.kootas.map((item) => {
            const vis = getStatusVisual(item.status);
            const pct = Math.round((item.obtained / item.maxPoints) * 100);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectKoota?.(item.id)}
                className="w-full text-left py-3 px-2 border-b border-[#E4DDD1] hover:bg-[#FFFFFF] transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-[#645B50]">
                        0{item.order}.
                      </span>
                      <span className="text-sm font-semibold text-[#1C1814] group-hover:text-[#B83B1D] transition-colors">
                        {item.nameHi}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${vis.textClass}`}>
                        {renderStatusIcon(item.status)}
                        <span>{item.statusLabelHi}</span>
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#645B50] truncate">
                      {item.person1ValueHi} ↔ {item.person2ValueHi}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="w-16 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden hidden sm:block">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: vis.barHex,
                        }}
                      />
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#1C1814] w-11 text-right">
                      {formatScore(item.obtained)}/{item.maxPoints}
                    </span>
                    <ArrowDownRight
                      className="w-3.5 h-3.5 text-[#645B50] group-hover:text-[#B83B1D] transition-colors shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manglik & Classical Advisory Footnote */}
      <div className="mt-5 pt-4 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
        <div className="flex items-start gap-2 max-w-3xl">
          {report.manglikComparison.compatible ? (
            <ShieldCheck
              className="w-4 h-4 text-[#1B6B46] mt-0.5 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="w-4 h-4 text-[#9F2B2B] mt-0.5 shrink-0"
              aria-hidden="true"
            />
          )}
          <p className="text-[#645B50] leading-relaxed">
            <strong
              className={
                report.manglikComparison.compatible
                  ? 'text-[#1B6B46] font-semibold'
                  : 'text-[#9F2B2B] font-semibold'
              }
            >
              मंगल निष्कर्ष ({report.manglikComparison.verdictTitleHi}):
            </strong>{' '}
            {report.manglikComparison.explanationHi}
          </p>
        </div>
      </div>
    </article>
  );
};
