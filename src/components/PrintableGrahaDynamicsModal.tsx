import React, { useMemo, useRef, useState } from 'react';
import { Check, Download, FileText, Printer, X } from 'lucide-react';
import { AshtakootaMilanReport } from '../lib/ashtakootaMilan';
import { AshtakavargaPlanetKey } from '../lib/ashtakavarga';
import {
  calculateCouplePowerDominanceReport,
  calculatePartnerShadbalaAshtakavargaReport,
} from '../lib/grahaPowerAndDominance';

interface PrintableGrahaDynamicsModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: AshtakootaMilanReport;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export const PrintableGrahaDynamicsModal: React.FC<
  PrintableGrahaDynamicsModalProps
> = ({ isOpen, onClose, report }) => {
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);
  const [printStatus, setPrintStatus] = useState<'idle' | 'printed' | 'downloaded'>('idle');

  const bundle = useMemo(() => {
    const shadbalaAv = calculatePartnerShadbalaAshtakavargaReport(
      report.person1,
      report.person2
    );
    const dominance = calculateCouplePowerDominanceReport(
      report.person1,
      report.person2
    );
    const name1 = shadbalaAv.person1Name;
    const name2 = shadbalaAv.person2Name;
    const { shadbala1, shadbala2, av1, av2 } = shadbalaAv;

    const aspectScore = (
      sb: typeof shadbala1,
      av: typeof av1,
      keys: AshtakavargaPlanetKey[],
      houses: number[]
    ) => {
      const avgRatio =
        keys.reduce((acc, k) => acc + sb.byKey[k].ratioPct, 0) / keys.length;
      const shadbalaNorm = clampVal(avgRatio * 0.68, 28, 98);
      const savAvg =
        houses.reduce((acc, h) => acc + (av.houses[h - 1]?.savBindus ?? 28), 0) /
        houses.length;
      const savNorm = clampVal(((savAvg - 18) / 18) * 65 + 25, 22, 98);
      return clampVal(shadbalaNorm * 0.58 + savNorm * 0.42, 26, 98);
    };

    const dynamicsRows = [
      {
        title: 'वित्त, बचत एवं संपत्ति प्रबंधन (Finance)',
        karakas: ['jupiter', 'mercury', 'venus'] as AshtakavargaPlanetKey[],
        houses: [2, 11],
        basis: 'बृहस्पति, बुध, शुक्र · भाव २, ११',
      },
      {
        title: 'स्वास्थ्य, दिनचर्या एवं कल्याण (Health)',
        karakas: ['sun', 'moon', 'mars'] as AshtakavargaPlanetKey[],
        houses: [1, 6],
        basis: 'सूर्य, चन्द्र, मंगल · भाव १, ६',
      },
      {
        title: 'निर्णय-क्षमता एवं गृह-दिशा (Decision-Making)',
        karakas: ['sun', 'mars', 'saturn'] as AshtakavargaPlanetKey[],
        houses: [1, 4, 10],
        basis: 'सूर्य, मंगल, शनि · भाव १, ४, १०',
      },
      {
        title: 'भावनात्मक संबल एवं समरसता (Emotional Care)',
        karakas: ['moon', 'venus'] as AshtakavargaPlanetKey[],
        houses: [4, 7],
        basis: 'चन्द्र, शुक्र · भाव ४, ७',
      },
      {
        title: 'संतान-शिक्षा व दीर्घकालिक योजना (Family Planning)',
        karakas: ['jupiter', 'saturn'] as AshtakavargaPlanetKey[],
        houses: [5, 9, 10],
        basis: 'बृहस्पति, शनि · भाव ५, ९, १०',
      },
    ].map((item) => {
      const s1 = aspectScore(shadbala1, av1, item.karakas, item.houses);
      const s2 = aspectScore(shadbala2, av2, item.karakas, item.houses);
      const leaderLabel =
        s1 - s2 >= 4
          ? `${name1} स्वाभाविक नेतृत्वकर्ता`
          : s2 - s1 >= 4
          ? `${name2} स्वाभाविक नेतृत्वकर्ता`
          : 'साझा संतुलित नेतृत्व';
      return { ...item, s1, s2, leaderLabel };
    });

    return { shadbalaAv, dominance, dynamicsRows, name1, name2 };
  }, [report]);

  const printableHtmlDoc = useMemo(() => {
    const { shadbalaAv, dominance, dynamicsRows, name1, name2 } = bundle;
    const generatedAt = new Date().toLocaleDateString('hi-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const planetRowsHtml = shadbalaAv.planetComparisons
      .map(
        (p) => `
      <tr>
        <td><strong>${escapeHtml(p.symbol)} ${escapeHtml(p.nameHi)}</strong><div class="sub">${escapeHtml(p.domainRoleHi)}</div></td>
        <td class="num">${p.person1.minRequiredRupas.toFixed(1)}</td>
        <td class="num"><strong>${p.person1.totalRupas.toFixed(2)}</strong> (${p.person1.ratioPct}%)<div class="sub">भाव ${p.person1.house} · BAV ${p.person1.bavBindusInHouse}/8</div></td>
        <td class="num"><strong>${p.person2.totalRupas.toFixed(2)}</strong> (${p.person2.ratioPct}%)<div class="sub">भाव ${p.person2.house} · BAV ${p.person2.bavBindusInHouse}/8</div></td>
        <td><strong>${escapeHtml(p.dominantLabelHi)}</strong></td>
      </tr>`
      )
      .join('');

    const dynamicsRowsHtml = dynamicsRows
      .map(
        (d) => `
      <tr>
        <td><strong>${escapeHtml(d.title)}</strong><div class="sub">${escapeHtml(d.basis)}</div></td>
        <td class="num">${d.s1}%</td>
        <td class="num">${d.s2}%</td>
        <td><strong>${escapeHtml(d.leaderLabel)}</strong></td>
      </tr>`
      )
      .join('');

    const domainsHtml = [
      ...shadbalaAv.domesticDomains,
      ...shadbalaAv.professionalDomains,
    ]
      .map(
        (d) => `
      <tr>
        <td><span class="cat">${escapeHtml(d.categoryLabelHi)}</span> <strong>${escapeHtml(d.titleHi)}</strong><div class="sub">${escapeHtml(d.karakaPlanetsHi)} · ${escapeHtml(d.housesLabelHi)}</div></td>
        <td class="num">${d.person1ShadbalaRupas.toFixed(2)} रूपा / SAV ${d.person1SavBindus}</td>
        <td class="num">${d.person2ShadbalaRupas.toFixed(2)} रूपा / SAV ${d.person2SavBindus}</td>
        <td><strong>${escapeHtml(d.dominantLabelHi)}</strong><div class="sub">${escapeHtml(d.predictionHi)}</div></td>
      </tr>`
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <title>ग्रह शक्ति एवं संबंध गतिशीलता सारांश — ${escapeHtml(name1)} व ${escapeHtml(name2)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 13mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 18px;
      font-family: 'Noto Sans Devanagari', system-ui, sans-serif;
      color: #1C1814;
      background: #FFFFFF;
      font-size: 11.5px;
      line-height: 1.5;
    }
    .masthead {
      border-bottom: 2px solid #B83B1D;
      padding-bottom: 10px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
    }
    .eyebrow { color: #B83B1D; font-size: 10px; font-weight: 700; letter-spacing: 0.04em; margin: 0; }
    h1 { font-size: 19px; margin: 3px 0 2px; color: #1C1814; }
    h2 { font-size: 13.5px; margin: 16px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #E4DDD1; color: #1C1814; }
    .meta { font-size: 10.5px; color: #645B50; margin: 0; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
    .card { background: #FAF8F4; border: 1px solid #E4DDD1; border-radius: 5px; padding: 9px 11px; }
    .card-title { font-size: 10px; font-weight: 700; color: #B83B1D; margin: 0 0 3px; }
    .card-big { font-size: 14px; font-weight: 700; margin: 0 0 4px; }
    .sub { font-size: 9.5px; color: #645B50; margin-top: 2px; }
    .cat { font-size: 9px; font-weight: 700; color: #B83B1D; margin-right: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10.5px; }
    th, td { border: 1px solid #E4DDD1; padding: 6px 7px; text-align: left; vertical-align: top; }
    th { background: #F3EFE7; font-weight: 700; color: #1C1814; }
    .num { font-family: 'IBM Plex Mono', monospace; text-align: right; white-space: nowrap; }
    .verdict-box { background: #FAF8F4; border: 1px solid #E4DDD1; border-radius: 5px; padding: 10px 12px; margin-top: 10px; }
    .footer { margin-top: 16px; padding-top: 8px; border-top: 1px solid #E4DDD1; font-size: 9.5px; color: #645B50; display: flex; justify-content: space-between; }
    @media print {
      body { padding: 0; }
      tr { page-break-inside: avoid; }
      .verdict-box, .card { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="masthead">
    <div>
      <p class="eyebrow">सूर्य पंचांग · वैदिक कुंडली अनुकूलता सारांश (Printable PDF Summary)</p>
      <h1>${escapeHtml(name1)} ↔ ${escapeHtml(name2)}</h1>
      <p class="meta">
        ${escapeHtml(name1)}: ${escapeHtml(report.person1.birthDateStr)} (${escapeHtml(report.person1.lagnaRashiNameHi)} लग्न · ${escapeHtml(report.person1.avakahada.janmaRashiHi)} राशि · ${escapeHtml(report.person1.avakahada.janmaNakshatraHi)})
        &nbsp;|&nbsp;
        ${escapeHtml(name2)}: ${escapeHtml(report.person2.birthDateStr)} (${escapeHtml(report.person2.lagnaRashiNameHi)} लग्न · ${escapeHtml(report.person2.avakahada.janmaRashiHi)} राशि · ${escapeHtml(report.person2.avakahada.janmaNakshatraHi)})
      </p>
    </div>
    <div style="text-align:right">
      <p class="eyebrow">अष्टकूट गुण मिलान</p>
      <div style="font-family:'IBM Plex Mono',monospace;font-size:16px;font-weight:700">${report.totalObtained}/36 (${report.percentage}%)</div>
      <p class="meta">${escapeHtml(report.verdictTitleHi)} · ${escapeHtml(generatedAt)}</p>
    </div>
  </div>

  <div class="grid-3">
    <div class="card">
      <p class="card-title">संपूर्ण षड्बल तुलना (Aggregate Shadbala)</p>
      <p class="card-big">${escapeHtml(shadbalaAv.overallShadbalaLeaderLabelHi)}</p>
      <p class="meta">${escapeHtml(name1)}: <strong>${shadbalaAv.shadbala1.totalRupas.toFixed(2)} रूपा</strong> (${shadbalaAv.shadbala1.planetsMeetingMin}/7 मानक पूर्ण)</p>
      <p class="meta">${escapeHtml(name2)}: <strong>${shadbalaAv.shadbala2.totalRupas.toFixed(2)} रूपा</strong> (${shadbalaAv.shadbala2.planetsMeetingMin}/7 मानक पूर्ण)</p>
    </div>
    <div class="card">
      <p class="card-title">घरेलू क्षेत्र प्रभुत्व (भाव २, ४, ५, ७)</p>
      <p class="card-big">${escapeHtml(shadbalaAv.domesticLeaderLabelHi)}</p>
      <p class="meta">${escapeHtml(name1)}: SAV ${shadbalaAv.domesticSav1}/112 (${shadbalaAv.domesticScore1}%)</p>
      <p class="meta">${escapeHtml(name2)}: SAV ${shadbalaAv.domesticSav2}/112 (${shadbalaAv.domesticScore2}%)</p>
    </div>
    <div class="card">
      <p class="card-title">पेशेवर क्षेत्र प्रभुत्व (भाव १, ३, ६, १०, ११)</p>
      <p class="card-big">${escapeHtml(shadbalaAv.professionalLeaderLabelHi)}</p>
      <p class="meta">${escapeHtml(name1)}: SAV ${shadbalaAv.professionalSav1}/140 (${shadbalaAv.professionalScore1}%)</p>
      <p class="meta">${escapeHtml(name2)}: SAV ${shadbalaAv.professionalSav2}/140 (${shadbalaAv.professionalScore2}%)</p>
    </div>
  </div>

  <h2>१. संबंध गतिशीलता विश्लेषण (Relationship Dynamics — स्वाभाविक गृहस्थ नेतृत्व)</h2>
  <table>
    <thead>
      <tr>
        <th>गृहस्थ पहलू व ग्रह आधार</th>
        <th class="num">${escapeHtml(name1)}</th>
        <th class="num">${escapeHtml(name2)}</th>
        <th>स्वाभाविक नेतृत्व निष्कर्ष</th>
      </tr>
    </thead>
    <tbody>
      ${dynamicsRowsHtml}
    </tbody>
  </table>

  <div class="verdict-box">
    <strong>गृह-नेतृत्व निष्कर्ष (Boss of Household):</strong> ${escapeHtml(dominance.householdBossHeadlineHi)} — ${escapeHtml(dominance.householdBossDetailHi)}<br />
    <strong>नियंत्रण-सीमा संवेदनशीलता (${escapeHtml(dominance.overpoweringRiskLabelHi)}):</strong> ${escapeHtml(dominance.overpoweringRiskDetailHi)}
  </div>

  <h2>२. सप्तग्रह षड्बल एवं भिन्नाष्टकवर्ग तुलना (7-Planet Shadbala &amp; BAV)</h2>
  <table>
    <thead>
      <tr>
        <th>ग्रह व जीवन क्षेत्र</th>
        <th class="num">न्यूनतम रूपा</th>
        <th class="num">${escapeHtml(name1)}</th>
        <th class="num">${escapeHtml(name2)}</th>
        <th>प्रबल पक्ष</th>
      </tr>
    </thead>
    <tbody>
      ${planetRowsHtml}
    </tbody>
  </table>

  <h2>३. घरेलू व पेशेवर क्षेत्र विस्तृत अनुमान (Domestic &amp; Professional Domains)</h2>
  <table>
    <thead>
      <tr>
        <th>क्षेत्र व आधार</th>
        <th class="num">${escapeHtml(name1)}</th>
        <th class="num">${escapeHtml(name2)}</th>
        <th>प्रभाव निष्कर्ष</th>
      </tr>
    </thead>
    <tbody>
      ${domainsHtml}
    </tbody>
  </table>

  <div class="footer">
    <span>शास्त्र संदर्भ: बृहत्पाराशर होरा शास्त्र (अध्याय २७ षड्बल · अध्याय ६६–७२ अष्टकवर्ग) एवं फलदीपिका</span>
    <span>शुद्ध लाहिड़ी निरयण गणना</span>
  </div>
</body>
</html>`;
  }, [bundle, report]);

  if (!isOpen) return null;

  const handleTriggerPrintPdf = () => {
    const iframe = printFrameRef.current;
    if (!iframe) return;
    try {
      const win = iframe.contentWindow;
      if (win) {
        win.focus();
        win.print();
        setPrintStatus('printed');
        window.setTimeout(() => setPrintStatus('idle'), 3000);
      }
    } catch {
      // Fallback to direct HTML download if sandbox blocks iframe print
      handleDownloadHtmlSheet();
    }
  };

  const handleDownloadHtmlSheet = () => {
    try {
      const blob = new Blob([printableHtmlDoc], {
        type: 'text/html;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const s1 = bundle.name1.replace(/\s+/g, '_').slice(0, 18);
      const s2 = bundle.name2.replace(/\s+/g, '_').slice(0, 18);
      a.href = url;
      a.download = `graha-power-relationship-dynamics-${s1}-${s2}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setPrintStatus('downloaded');
      window.setTimeout(() => setPrintStatus('idle'), 3000);
    } catch {
      // Ignore restricted environment error
    }
  };

  const { shadbalaAv, dominance, dynamicsRows, name1, name2 } = bundle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="printable-pdf-modal-title"
      className="fixed inset-0 z-50 bg-[#1C1814]/60 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar */}
        <div className="px-5 py-4 bg-[#F3EFE7] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#B83B1D] inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>A4 प्रिंटेबल PDF सारांश · Graha Power &amp; Relationship Dynamics</span>
            </p>
            <h3
              id="printable-pdf-modal-title"
              className="font-display text-lg sm:text-xl text-[#1C1814]"
            >
              {name1} ↔ {name2} — प्रिंट पूर्वावलोकन
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTriggerPrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {printStatus === 'printed' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>प्रिंट संवाद खुला</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>PDF प्रिंट / सहेजें (Save as PDF)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadHtmlSheet}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {printStatus === 'downloaded' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                  <span>डाउनलोड हुआ</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <span>प्रिंट शीट (.html)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="बंद करें"
              className="p-2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#1C1814] text-[#1C1814] rounded-md transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable On-Screen A4 Sheet Preview */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-[#FAF8F4]">
          <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-5 sm:p-6 space-y-5">
            {/* Couple Masthead */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b-2 border-[#B83B1D]">
              <div>
                <p className="text-[11px] font-semibold text-[#B83B1D]">
                  ग्रह शक्ति (षड्बल–अष्टकवर्ग) एवं संबंध गतिशीलता सारांश
                </p>
                <h4 className="mt-0.5 font-display text-xl text-[#1C1814]">
                  {name1} ↔ {name2}
                </h4>
                <p className="mt-1 text-xs text-[#645B50]">
                  {name1}: {report.person1.lagnaRashiNameHi} लग्न ·{' '}
                  {report.person1.avakahada.janmaRashiHi} ({report.person1.avakahada.janmaNakshatraHi})
                  {' · '}
                  {name2}: {report.person2.lagnaRashiNameHi} लग्न ·{' '}
                  {report.person2.avakahada.janmaRashiHi} ({report.person2.avakahada.janmaNakshatraHi})
                </p>
              </div>
              <div className="text-left sm:text-right font-mono tabular-nums">
                <p className="text-lg font-bold text-[#1C1814]">
                  {report.totalObtained}/36 गुण ({report.percentage}%)
                </p>
                <p className="font-sans text-xs text-[#1B6B46] font-semibold">
                  {report.verdictTitleHi}
                </p>
              </div>
            </div>

            {/* 3 Core Aggregate Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
                <p className="font-semibold text-[#B83B1D]">कुल षड्बल तुलना</p>
                <p className="mt-1 font-semibold text-[#1C1814]">
                  {shadbalaAv.overallShadbalaLeaderLabelHi}
                </p>
                <p className="mt-1 font-mono tabular-nums text-[11px] text-[#645B50]">
                  {name1}: {shadbalaAv.shadbala1.totalRupas.toFixed(2)} रूपा ·{' '}
                  {name2}: {shadbalaAv.shadbala2.totalRupas.toFixed(2)} रूपा
                </p>
              </div>

              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
                <p className="font-semibold text-[#B83B1D]">घरेलू क्षेत्र (भाव २, ४, ५, ७)</p>
                <p className="mt-1 font-semibold text-[#1C1814]">
                  {shadbalaAv.domesticLeaderLabelHi}
                </p>
                <p className="mt-1 font-mono tabular-nums text-[11px] text-[#645B50]">
                  SAV {shadbalaAv.domesticSav1} बनाम {shadbalaAv.domesticSav2} बिंदु
                </p>
              </div>

              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded">
                <p className="font-semibold text-[#1B6B46]">पेशेवर क्षेत्र (भाव १, ३, ६, १०, ११)</p>
                <p className="mt-1 font-semibold text-[#1C1814]">
                  {shadbalaAv.professionalLeaderLabelHi}
                </p>
                <p className="mt-1 font-mono tabular-nums text-[11px] text-[#645B50]">
                  SAV {shadbalaAv.professionalSav1} बनाम {shadbalaAv.professionalSav2} बिंदु
                </p>
              </div>
            </div>

            {/* Relationship Dynamics Compact Table */}
            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#1C1814]">
                १. संबंध गतिशीलता — ५ गृहस्थ पहलुओं में स्वाभाविक नेतृत्व
              </h5>
              <div className="overflow-x-auto border border-[#E4DDD1] rounded">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-[#645B50]">
                      <th className="py-2 px-3 font-semibold">गृहस्थ पहलू</th>
                      <th className="py-2 px-3 font-semibold text-right">{name1}</th>
                      <th className="py-2 px-3 font-semibold text-right">{name2}</th>
                      <th className="py-2 px-3 font-semibold">स्वाभाविक नेतृत्व</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DDD1]">
                    {dynamicsRows.map((row) => (
                      <tr key={row.title}>
                        <td className="py-2 px-3">
                          <span className="font-medium text-[#1C1814]">{row.title}</span>
                          <span className="block text-[11px] text-[#645B50]">{row.basis}</span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#B83B1D] font-semibold">
                          {row.s1}%
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#1B6B46] font-semibold">
                          {row.s2}%
                        </td>
                        <td className="py-2 px-3 font-semibold text-[#1C1814]">
                          {row.leaderLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 7-Planet Shadbala Table */}
            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#1C1814]">
                २. सप्तग्रह षड्बल एवं अष्टकवर्ग तुलना (रूपा व BAV)
              </h5>
              <div className="overflow-x-auto border border-[#E4DDD1] rounded">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-[#645B50]">
                      <th className="py-2 px-3 font-semibold">ग्रह</th>
                      <th className="py-2 px-3 font-semibold text-right">मानक</th>
                      <th className="py-2 px-3 font-semibold text-right">{name1}</th>
                      <th className="py-2 px-3 font-semibold text-right">{name2}</th>
                      <th className="py-2 px-3 font-semibold">प्रबल पक्ष</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DDD1]">
                    {shadbalaAv.planetComparisons.map((p) => (
                      <tr key={p.key}>
                        <td className="py-2 px-3 font-semibold text-[#1C1814]">
                          {p.symbol} {p.nameHi}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#645B50]">
                          {p.person1.minRequiredRupas.toFixed(1)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#1C1814]">
                          {p.person1.totalRupas.toFixed(2)} रूपा · BAV {p.person1.bavBindusInHouse}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#1C1814]">
                          {p.person2.totalRupas.toFixed(2)} रूपा · BAV {p.person2.bavBindusInHouse}
                        </td>
                        <td className="py-2 px-3 font-semibold text-[#B83B1D]">
                          {p.dominantLabelHi}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Household Boss & Boundary Summary */}
            <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded text-xs space-y-1">
              <p className="text-[#1C1814]">
                <strong>गृह-नेतृत्व निष्कर्ष:</strong> {dominance.householdBossHeadlineHi} —{' '}
                {dominance.householdBossDetailHi}
              </p>
              <p className="text-[#645B50]">
                <strong className="text-[#9F2B2B]">सीमा-संतुलन ({dominance.overpoweringRiskLabelHi}):</strong>{' '}
                {dominance.overpoweringRiskDetailHi}
              </p>
            </div>
          </div>
        </div>

        {/* Hidden Same-Origin Print Iframe (No window.open needed!) */}
        <iframe
          ref={printFrameRef}
          title="Printable Graha Power & Relationship Dynamics PDF"
          srcDoc={printableHtmlDoc}
          className="hidden"
        />
      </div>
    </div>
  );
};
