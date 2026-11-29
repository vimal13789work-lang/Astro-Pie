import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { CalendarRange, TrendingUp } from 'lucide-react';
import {
  AshtakootaMilanReport,
  MilanPersonInput,
  calculateAshtakootaMilan,
} from '../lib/ashtakootaMilan';

interface CompatibilityTrendD3ChartProps {
  person1Input: MilanPersonInput;
  person2Input: MilanPersonInput;
  currentReport: AshtakootaMilanReport;
  referenceDate: Date;
}

type WindowSpanMode = '7d' | '14d' | '6m';
type ShiftTarget = 'person2' | 'person1';

interface TrendPoint {
  index: number;
  offset: number;
  offsetLabelHi: string;
  shortAxisLabel: string;
  shiftedDateStr: string;
  era: 'historical' | 'actual' | 'future';
  totalObtained: number;
  percentage: number;
  deltaFromActual: number;
  verdictTitleHi: string;
  shiftedNakshatraHi: string;
  shiftedRashiHi: string;
  topShiftNoteHi: string;
}

function shiftDateByDays(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateByMonths(dateStr: string, months: number): string {
  const parts = dateStr.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1 + months, parts[2]));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatScoreNum(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

export const CompatibilityTrendD3Chart: React.FC<
  CompatibilityTrendD3ChartProps
> = ({ person1Input, person2Input, currentReport, referenceDate }) => {
  const [spanMode, setSpanMode] = useState<WindowSpanMode>('7d');
  const [shiftTarget, setShiftTarget] = useState<ShiftTarget>('person2');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(760);

  // Observe responsive container width for razor-sharp D3 layout
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = Math.max(320, Math.floor(el.clientWidth));
      setChartWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);

  // Compute genuine ephemeris-driven Guna Milan scores across historical vs future time-windows
  const trendData: TrendPoint[] = useMemo(() => {
    const offsets: number[] =
      spanMode === '7d'
        ? [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7]
        : spanMode === '14d'
        ? [-14, -12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14]
        : [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];

    const baseObtained = currentReport.totalObtained;
    const baseKootaMap = new Map(
      currentReport.kootas.map((k) => [k.id, k.obtained])
    );

    return offsets.map((offset, index) => {
      const isActual = offset === 0;
      const targetInput =
        shiftTarget === 'person2' ? person2Input : person1Input;

      const shiftedDateStr = isActual
        ? targetInput.birthDateStr
        : spanMode === '6m'
        ? shiftDateByMonths(targetInput.birthDateStr, offset)
        : shiftDateByDays(targetInput.birthDateStr, offset);

      const simReport = isActual
        ? currentReport
        : calculateAshtakootaMilan(
            shiftTarget === 'person1'
              ? { ...person1Input, birthDateStr: shiftedDateStr }
              : person1Input,
            shiftTarget === 'person2'
              ? { ...person2Input, birthDateStr: shiftedDateStr }
              : person2Input,
            referenceDate
          );

      const shiftedPerson =
        shiftTarget === 'person2' ? simReport.person2 : simReport.person1;

      const unitHi = spanMode === '6m' ? 'माह' : 'दिन';
      const unitShort = spanMode === '6m' ? 'M' : 'd';

      const offsetLabelHi = isActual
        ? 'वास्तविक जन्म स्थिति (Baseline)'
        : offset < 0
        ? `${Math.abs(offset)} ${unitHi} पूर्व (ऐतिहासिक)`
        : `+${offset} ${unitHi} पश्चात् (भविष्य)`;

      const shortAxisLabel = isActual
        ? 'जन्म'
        : `${offset > 0 ? '+' : ''}${offset}${unitShort}`;

      const deltaFromActual =
        Math.round((simReport.totalObtained - baseObtained) * 10) / 10;

      // Identify which Koota shifted the most relative to actual chart
      let topShiftNoteHi = 'वर्तमान वास्तविक जन्म कुंडली का मूल स्कोर';
      if (!isActual) {
        const diffs = simReport.kootas
          .map((k) => ({
            nameHi: k.nameHi.replace(' कूट', ''),
            diff:
              Math.round((k.obtained - (baseKootaMap.get(k.id) ?? 0)) * 10) /
              10,
          }))
          .filter((d) => d.diff !== 0)
          .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

        if (diffs.length > 0) {
          topShiftNoteHi = diffs
            .slice(0, 2)
            .map(
              (d) =>
                `${d.nameHi} (${d.diff > 0 ? `+${formatScoreNum(d.diff)}` : formatScoreNum(d.diff)})`
            )
            .join(' · ');
        } else {
          topShiftNoteHi = 'सभी ८ कूटों के अंक समान बने हुए हैं';
        }
      }

      return {
        index,
        offset,
        offsetLabelHi,
        shortAxisLabel,
        shiftedDateStr,
        era: isActual ? 'actual' : offset < 0 ? 'historical' : 'future',
        totalObtained: simReport.totalObtained,
        percentage: simReport.percentage,
        deltaFromActual,
        verdictTitleHi: simReport.verdictTitleHi,
        shiftedNakshatraHi: shiftedPerson.avakahada.janmaNakshatraHi,
        shiftedRashiHi: shiftedPerson.avakahada.janmaRashiHi,
        topShiftNoteHi,
      };
    });
  }, [person1Input, person2Input, currentReport, referenceDate, spanMode, shiftTarget]);

  const actualIndex = useMemo(
    () => Math.max(0, trendData.findIndex((d) => d.era === 'actual')),
    [trendData]
  );

  // Reset selected point to baseline whenever span or partner changes
  useEffect(() => {
    setSelectedIdx(actualIndex);
  }, [actualIndex, spanMode, shiftTarget]);

  const activePoint =
    trendData[selectedIdx ?? actualIndex] ?? trendData[actualIndex];

  const stats = useMemo(() => {
    const peak = [...trendData].sort(
      (a, b) => b.totalObtained - a.totalObtained
    )[0];
    const trough = [...trendData].sort(
      (a, b) => a.totalObtained - b.totalObtained
    )[0];
    const avg =
      Math.round(
        (trendData.reduce((acc, d) => acc + d.totalObtained, 0) /
          trendData.length) *
          10
      ) / 10;
    const histAvg =
      Math.round(
        (trendData
          .filter((d) => d.era === 'historical')
          .reduce((acc, d) => acc + d.totalObtained, 0) /
          Math.max(1, trendData.filter((d) => d.era === 'historical').length)) *
          10
      ) / 10;
    const futureAvg =
      Math.round(
        (trendData
          .filter((d) => d.era === 'future')
          .reduce((acc, d) => acc + d.totalObtained, 0) /
          Math.max(1, trendData.filter((d) => d.era === 'future').length)) *
          10
      ) / 10;
    return { peak, trough, avg, histAvg, futureAvg };
  }, [trendData]);

  // Render D3 Line Graph
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || trendData.length === 0) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const width = chartWidth;
    const height = 270;
    const margin = { top: 28, right: 24, bottom: 42, left: 46 };
    const innerW = Math.max(200, width - margin.left - margin.right);
    const innerH = height - margin.top - margin.bottom;

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', width)
      .attr('height', height);

    const defs = svg.append('defs');
    const areaGrad = defs
      .append('linearGradient')
      .attr('id', 'milan-trend-area-grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    areaGrad
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#B83B1D')
      .attr('stop-opacity', 0.22);
    areaGrad
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#B83B1D')
      .attr('stop-opacity', 0.02);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleLinear()
      .domain([0, trendData.length - 1])
      .range([0, innerW]);

    const yScale = d3.scaleLinear().domain([0, 36]).range([innerH, 0]);

    const xActual = xScale(actualIndex);

    // Subtle background zone tints: Historical (left) vs Future (right)
    g.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', Math.max(0, xActual))
      .attr('height', innerH)
      .attr('fill', '#F3EFE7')
      .attr('opacity', 0.55);

    g.append('rect')
      .attr('x', xActual)
      .attr('y', 0)
      .attr('width', Math.max(0, innerW - xActual))
      .attr('height', innerH)
      .attr('fill', '#FAF8F4')
      .attr('opacity', 0.8);

    // Era header labels
    g.append('text')
      .attr('x', Math.max(8, xActual / 2))
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('fill', '#645B50')
      .attr('font-size', '10.5px')
      .text('← ऐतिहासिक ग्रह अवधि (Historical)');

    g.append('text')
      .attr('x', xActual + Math.max(8, (innerW - xActual) / 2))
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('fill', '#645B50')
      .attr('font-size', '10.5px')
      .text('भविष्य ग्रह अवधि (Future) →');

    // Horizontal gridlines at 9, 18, 27, 36
    const yTicks = [0, 9, 18, 28, 36];
    g.selectAll('.grid-line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', (d) =>
        d === 18 ? '#8A5A12' : d === 28 ? '#1B6B46' : '#E4DDD1'
      )
      .attr('stroke-width', (d) => (d === 18 || d === 28 ? 1.25 : 1))
      .attr('stroke-dasharray', (d) =>
        d === 18 ? '4,3' : d === 28 ? '3,3' : 'none'
      )
      .attr('opacity', (d) => (d === 18 || d === 28 ? 0.75 : 0.8));

    // Inline threshold labels on right margin inside chart
    g.append('text')
      .attr('x', innerW - 4)
      .attr('y', yScale(18) - 4)
      .attr('text-anchor', 'end')
      .attr('fill', '#8A5A12')
      .attr('font-size', '9.5px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .text('18 गुण मानक (50%)');

    g.append('text')
      .attr('x', innerW - 4)
      .attr('y', yScale(28) - 4)
      .attr('text-anchor', 'end')
      .attr('fill', '#1B6B46')
      .attr('font-size', '9.5px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .text('28 गुण अति उत्तम');

    // Vertical baseline line at Actual Birth position
    g.append('line')
      .attr('x1', xActual)
      .attr('x2', xActual)
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', '#1C1814')
      .attr('stroke-width', 1.25)
      .attr('stroke-dasharray', '3,3')
      .attr('opacity', 0.65);

    // D3 Area generator
    const areaGen = d3
      .area<TrendPoint>()
      .x((d) => xScale(d.index))
      .y0(innerH)
      .y1((d) => yScale(d.totalObtained))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(trendData)
      .attr('fill', 'url(#milan-trend-area-grad)')
      .attr('d', areaGen);

    // D3 Line generator
    const lineGen = d3
      .line<TrendPoint>()
      .x((d) => xScale(d.index))
      .y((d) => yScale(d.totalObtained))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(trendData)
      .attr('fill', 'none')
      .attr('stroke', '#B83B1D')
      .attr('stroke-width', 2.4)
      .attr('d', lineGen);

    // Y Axis
    const yAxis = d3
      .axisLeft(yScale)
      .tickValues([0, 9, 18, 28, 36])
      .tickFormat((d) => `${d}`);

    const yAxisG = g.append('g').call(yAxis);
    yAxisG.select('.domain').attr('stroke', '#D4CBBC');
    yAxisG.selectAll('.tick line').attr('stroke', '#D4CBBC');
    yAxisG
      .selectAll('.tick text')
      .attr('fill', '#645B50')
      .attr('font-size', '10.5px')
      .attr('font-family', 'IBM Plex Mono, monospace');

    // X Axis
    const tickIndices =
      innerW < 460
        ? trendData
            .filter((_, i) => i % 2 === 0 || i === actualIndex)
            .map((d) => d.index)
        : trendData.map((d) => d.index);

    const xAxis = d3
      .axisBottom(xScale)
      .tickValues(tickIndices)
      .tickFormat((d) => trendData[Number(d)]?.shortAxisLabel ?? '');

    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(xAxis);
    xAxisG.select('.domain').attr('stroke', '#D4CBBC');
    xAxisG.selectAll('.tick line').attr('stroke', '#D4CBBC');
    xAxisG
      .selectAll('.tick text')
      .attr('fill', (d) =>
        Number(d) === actualIndex ? '#1C1814' : '#645B50'
      )
      .attr('font-weight', (d) => (Number(d) === actualIndex ? '700' : '400'))
      .attr('font-size', '10px')
      .attr('font-family', 'IBM Plex Mono, monospace');

    // Interactive Data Points
    const currentSelected = selectedIdx ?? actualIndex;

    const nodes = g
      .selectAll('.trend-node')
      .data(trendData)
      .enter()
      .append('g')
      .attr('class', 'trend-node')
      .style('cursor', 'pointer')
      .on('mouseenter', (_event, d) => setSelectedIdx(d.index))
      .on('click', (_event, d) => setSelectedIdx(d.index));

    // Larger invisible hit area for effortless touch/hover
    nodes
      .append('circle')
      .attr('cx', (d) => xScale(d.index))
      .attr('cy', (d) => yScale(d.totalObtained))
      .attr('r', 13)
      .attr('fill', 'transparent');

    // Halo for selected or actual point
    nodes
      .filter((d) => d.index === currentSelected || d.era === 'actual')
      .append('circle')
      .attr('cx', (d) => xScale(d.index))
      .attr('cy', (d) => yScale(d.totalObtained))
      .attr('r', (d) => (d.index === currentSelected ? 8.5 : 7))
      .attr('fill', 'none')
      .attr('stroke', (d) => (d.era === 'actual' ? '#1C1814' : '#B83B1D'))
      .attr('stroke-width', 1.5)
      .attr('opacity', 0.45);

    // Visible dot
    nodes
      .append('circle')
      .attr('cx', (d) => xScale(d.index))
      .attr('cy', (d) => yScale(d.totalObtained))
      .attr('r', (d) =>
        d.index === currentSelected ? 5 : d.era === 'actual' ? 4.5 : 3.5
      )
      .attr('fill', (d) => {
        if (d.era === 'actual') return '#1C1814';
        if (d.totalObtained >= 24) return '#1B6B46';
        if (d.totalObtained >= 18) return '#B57B1B';
        return '#9F2B2B';
      })
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.6);

    // Value label directly above selected node
    const selPt = trendData[currentSelected];
    if (selPt) {
      const lx = xScale(selPt.index);
      const ly = Math.max(14, yScale(selPt.totalObtained) - 12);
      g.append('text')
        .attr('x', lx)
        .attr('y', ly)
        .attr('text-anchor', 'middle')
        .attr('fill', '#1C1814')
        .attr('font-size', '11px')
        .attr('font-weight', '700')
        .attr('font-family', 'IBM Plex Mono, monospace')
        .text(`${formatScoreNum(selPt.totalObtained)}/36`);
    }
  }, [trendData, chartWidth, actualIndex, selectedIdx]);

  const shiftedPersonName =
    shiftTarget === 'person2'
      ? currentReport.person2.name
      : currentReport.person1.name;

  return (
    <section
      id="compatibility-trend-chart"
      aria-labelledby="compatibility-trend-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-4 scroll-mt-24"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D] inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>समय-अनुसार अनुकूलता प्रवृत्ति · Compatibility Trend Over Time (D3.js)</span>
          </p>
          <h3
            id="compatibility-trend-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            ऐतिहासिक बनाम भविष्य ग्रह स्थितियों में गुण मिलान का उतार–चढ़ाव
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl leading-relaxed">
            यह D3 रेखा ग्राफ़ वास्तविक लाहिड़ी निरयण चन्द्र गति से दिखाता है कि यदि <strong className="text-[#1C1814]">{shiftedPersonName}</strong> की ग्रह स्थिति ऐतिहासिक या भविष्य के समय-अंतराल में होती, तो ३६-गुण मिलान स्कोर कैसे परिवर्तित होता।
          </p>
        </div>

        {/* Span & Partner Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="समय-अंतराल चुनें"
            className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            {(
              [
                { id: '7d' as const, label: '±7 दिन' },
                { id: '14d' as const, label: '±14 दिन' },
                { id: '6m' as const, label: '±6 माह' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSpanMode(opt.id)}
                className={`px-2.5 py-1.5 min-h-[32px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  spanMode === opt.id
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setShiftTarget((prev) =>
                prev === 'person2' ? 'person1' : 'person2'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarRange className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>
              अंतराल पक्ष: {shiftTarget === 'person2' ? 'व्यक्ति २' : 'व्यक्ति १'}
            </span>
          </button>
        </div>
      </div>

      {/* D3 Chart Canvas Container */}
      <div ref={containerRef} className="w-full overflow-x-auto">
        <svg
          ref={svgRef}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="ऐतिहासिक और भविष्य ग्रह समय-अंतराल में अष्टकूट गुण मिलान स्कोर प्रवृत्ति D3 रेखा ग्राफ़"
        />
      </div>

      {/* Interactive Selected Point Inspector + Key Historical vs Future Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-[#E4DDD1]">
        {/* Selected Point Readout */}
        <div className="lg:col-span-7 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#B83B1D]">
              चयनित समय बिंदु: {activePoint.offsetLabelHi}
            </p>
            <span className="font-mono text-xs tabular-nums text-[#645B50]">
              तिथि: {activePoint.shiftedDateStr}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="font-mono text-xl font-bold tabular-nums text-[#1C1814]">
              {formatScoreNum(activePoint.totalObtained)}/36 गुण{' '}
              <span className="text-sm font-semibold text-[#645B50]">
                ({activePoint.percentage}%)
              </span>
            </p>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                activePoint.deltaFromActual > 0
                  ? 'text-[#1B6B46]'
                  : activePoint.deltaFromActual < 0
                  ? 'text-[#9F2B2B]'
                  : 'text-[#645B50]'
              }`}
            >
              {activePoint.era === 'actual'
                ? 'वास्तविक आधार बिंदु'
                : `मूल से अंतर: ${
                    activePoint.deltaFromActual > 0 ? '+' : ''
                  }${formatScoreNum(activePoint.deltaFromActual)} गुण`}
            </span>
          </div>

          <p className="text-xs text-[#645B50]">
            ग्रह स्थिति ({shiftedPersonName}):{' '}
            <strong className="text-[#1C1814]">
              {activePoint.shiftedRashiHi} राशि · {activePoint.shiftedNakshatraHi} नक्षत्र
            </strong>{' '}
            · निष्कर्ष: <strong className="text-[#1C1814]">{activePoint.verdictTitleHi}</strong>
          </p>
          <p className="text-[11px] text-[#645B50]">
            प्रमुख कूट परिवर्तन: <strong className="text-[#1C1814]">{activePoint.topShiftNoteHi}</strong>
          </p>
        </div>

        {/* Summary Metrics: Peak, Trough, Historical vs Future Average */}
        <div className="lg:col-span-5 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-[11px] text-[#645B50]">उच्चतम अनुकूलता बिंदु</p>
            <p className="mt-0.5 font-mono font-bold tabular-nums text-[#1B6B46]">
              {formatScoreNum(stats.peak.totalObtained)}/36 ({stats.peak.percentage}%)
            </p>
            <p className="text-[11px] text-[#645B50] truncate">
              {stats.peak.offsetLabelHi}
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[#645B50]">न्यूनतम अनुकूलता बिंदु</p>
            <p className="mt-0.5 font-mono font-bold tabular-nums text-[#9F2B2B]">
              {formatScoreNum(stats.trough.totalObtained)}/36 ({stats.trough.percentage}%)
            </p>
            <p className="text-[11px] text-[#645B50] truncate">
              {stats.trough.offsetLabelHi}
            </p>
          </div>

          <div className="pt-2 border-t border-[#E4DDD1]">
            <p className="text-[11px] text-[#645B50]">ऐतिहासिक अवधि औसत</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
              {formatScoreNum(stats.histAvg)}/36 गुण
            </p>
          </div>

          <div className="pt-2 border-t border-[#E4DDD1]">
            <p className="text-[11px] text-[#645B50]">भविष्य अवधि औसत</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1814]">
              {formatScoreNum(stats.futureAvg)}/36 गुण
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
