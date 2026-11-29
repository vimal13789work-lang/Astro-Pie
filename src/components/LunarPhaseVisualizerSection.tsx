import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Compass, RotateCcw } from 'lucide-react';
import { PanchangData, formatDegreesHi } from '../lib/vedicPanchang';

interface LunarPhaseVisualizerSectionProps {
  panchang: PanchangData;
}

const SYNODIC_MONTH_DAYS = 29.530588;

const TITHI_SHORT_LABELS = [
  'प्रतिपदा',
  'द्वितीया',
  'तृतीया',
  'चतुर्थी',
  'पंचमी',
  'षष्ठी',
  'सप्तमी',
  'अष्टमी',
  'नवमी',
  'दशमी',
  'एकादशी',
  'द्वादशी',
  'त्रयोदशी',
  'चतुर्दशी',
  'पूर्णिमा',
];

interface ScientificPhaseMeta {
  phaseNameHi: string;
  scientificTypeHi: string;
  tideStatusHi: string;
  explanationHi: string;
}

function getTithiFullLabel(tithiNum: number): string {
  if (tithiNum === 15) return 'शुक्ल पूर्णिमा';
  if (tithiNum === 30) return 'कृष्ण अमावस्या';
  if (tithiNum < 15) return `शुक्ल ${TITHI_SHORT_LABELS[tithiNum - 1]}`;
  return `कृष्ण ${TITHI_SHORT_LABELS[tithiNum - 16]}`;
}

function getScientificPhaseMeta(tithiNum: number, phaseAngleDeg: number): ScientificPhaseMeta {
  const angle = ((phaseAngleDeg % 360) + 360) % 360;

  if (tithiNum === 30 || angle < 8 || angle >= 352) {
    return {
      phaseNameHi: 'अमावस्या (नव चन्द्र)',
      scientificTypeHi: 'सूर्य-चन्द्र युति (0° संयुति)',
      tideStatusHi: 'वृहत् ज्वार योग (सूर्य व चन्द्र एक सीध में)',
      explanationHi:
        'इस स्थिति में चन्द्रमा पृथ्वी और सूर्य के मध्य स्थित होता है, जिससे इसका प्रकाशित भाग सूर्य की ओर रहता है और पृथ्वी से चन्द्रमा का छायांकित पक्ष दिखाई देता है। यहीं से नया संयुति मास आरंभ होता है।',
    };
  }
  if (tithiNum === 15 || (angle >= 172 && angle <= 188)) {
    return {
      phaseNameHi: 'पूर्णिमा (पूर्ण चन्द्र)',
      scientificTypeHi: 'सूर्य-चन्द्र प्रतियुति (180° वियोग)',
      tideStatusHi: 'वृहत् ज्वार योग (पृथ्वी मध्य में)',
      explanationHi:
        'पृथ्वी, सूर्य और चन्द्रमा के मध्य होती है, जिससे सूर्य की सीधी किरणें चन्द्रमा के संपूर्ण सम्मुख गोलार्ध को प्रकाशित करती हैं। सूर्यास्त के साथ ही पूर्ण चन्द्र पूर्व क्षितिज पर उदित होता है।',
    };
  }
  if (angle < 82) {
    return {
      phaseNameHi: 'वर्धमान बाल चन्द्र',
      scientificTypeHi: 'शुक्ल पक्ष · प्रारंभिक वृद्धि चरण',
      tideStatusHi: 'सामान्य से मध्यम ज्वारीय बल',
      explanationHi:
        'सूर्य से चन्द्रमा का कोणीय अंतर 12° प्रति तिथि की दर से बढ़ रहा है। सूर्यास्त के तुरंत बाद पश्चिमी आकाश में चन्द्रमा की कोमल धनुषाकार कला दिखाई देती है।',
    };
  }
  if (angle >= 82 && angle <= 98) {
    return {
      phaseNameHi: 'प्रथम चतुर्थांश (शुक्ल अर्ध चन्द्र)',
      scientificTypeHi: '90° समकोण स्थिति (शुक्ल पक्ष)',
      tideStatusHi: 'लघु ज्वार योग (सूर्य-चन्द्र समकोण पर)',
      explanationHi:
        'सूर्य और चन्द्रमा पृथ्वी से 90° के समकोण पर होते हैं, इसलिए हमें चन्द्रमा का ठीक आधा (50%) प्रकाशित भाग दिखाई देता है। यह शुक्ल पक्ष के मध्य बिंदु का वैज्ञानिक संकेत है।',
    };
  }
  if (angle < 172) {
    return {
      phaseNameHi: 'वर्धमान शुक्ल चन्द्र (अधिकार्ध)',
      scientificTypeHi: 'शुक्ल पक्ष · पूर्णता की ओर अग्रसर',
      tideStatusHi: 'बढ़ता ज्वारीय आकर्षण',
      explanationHi:
        'चन्द्रमा का आधे से अधिक भाग सूर्य के प्रकाश से प्रकाशित है और प्रतिदिन इसका चमकीला क्षेत्र विस्तार पा रहा है। अपराह्न में उदित होकर यह रात्रि के अधिकांश भाग में आकाश को आलोकित करता है।',
    };
  }
  if (angle < 262) {
    return {
      phaseNameHi: 'क्षीयमाण कृष्ण चन्द्र (अधिकार्ध)',
      scientificTypeHi: 'कृष्ण पक्ष · क्रमिक क्षय चरण',
      tideStatusHi: 'मध्यम ज्वारीय संतुलन',
      explanationHi:
        'पूर्णिमा के पश्चात सूर्य-चन्द्र कोणीय अंतर 180° से आगे बढ़ चुका है। चन्द्रमा का प्रकाशित भाग दाहिनी ओर से क्रमशः घटता है और इसका उदय प्रतिदिन लगभग 50 मिनट विलंब से होता है।',
    };
  }
  if (angle >= 262 && angle <= 278) {
    return {
      phaseNameHi: 'अंतिम चतुर्थांश (कृष्ण अर्ध चन्द्र)',
      scientificTypeHi: '270° समकोण स्थिति (कृष्ण पक्ष)',
      tideStatusHi: 'लघु ज्वार योग (सूर्य-चन्द्र समकोण पर)',
      explanationHi:
        'चन्द्रमा अपनी संयुति कक्षा का तीन-चौथाई भाग पूर्ण कर चुका है। मध्यरात्रि के आस-पास उदित होने वाला यह अर्ध चन्द्र प्रातःकालीन आकाश में भी स्पष्ट देखा जा सकता है।',
    };
  }
  return {
    phaseNameHi: 'क्षीयमाण बाल चन्द्र',
    scientificTypeHi: 'कृष्ण पक्ष · अमावस्या के समीप',
    tideStatusHi: 'वृहत् ज्वार की ओर अग्रसर',
    explanationHi:
      'चन्द्रमा सूर्य के निकट लौट रहा है और केवल एक पतली चाँदी-सी कला सूर्योदय से पूर्व पूर्वी आकाश में दिखाई देती है। शीघ्र ही यह 360° पूर्ण कर नया चन्द्र चक्र आरंभ करेगा।',
  };
}

/**
 * Generates exact spherical terminator SVG path for illuminated lunar limb
 * given phaseAngleDeg in [0, 360):
 *  - 0° = New Moon (dark)
 *  - 90° = First Quarter (right half lit, Northern Hemisphere view)
 *  - 180° = Full Moon (fully lit)
 *  - 270° = Last Quarter (left half lit)
 */
function buildIlluminatedMoonPath(radius: number, phaseAngleDeg: number): string {
  const rad = ((((phaseAngleDeg % 360) + 360) % 360) * Math.PI) / 180;
  const illumination = (1 - Math.cos(rad)) / 2;

  if (illumination <= 0.004) return '';
  if (illumination >= 0.996) {
    return `M 0 ${-radius} A ${radius} ${radius} 0 1 1 0 ${radius} A ${radius} ${radius} 0 1 1 0 ${-radius} Z`;
  }

  const isWaxing = rad < Math.PI;
  const termRx = Math.max(0.5, Math.abs(Math.cos(rad)) * radius);

  if (isWaxing) {
    // Right limb illuminated from North pole (0,-R) clockwise to South pole (0,R)
    // Terminator returns from (0,R) to (0,-R):
    // Crescent (rad < PI/2): terminator curves right (sweep = 0)
    // Gibbous (rad > PI/2): terminator curves left (sweep = 1)
    const termSweep = rad < Math.PI / 2 ? 0 : 1;
    return `M 0 ${-radius} A ${radius} ${radius} 0 0 1 0 ${radius} A ${termRx.toFixed(2)} ${radius} 0 0 ${termSweep} 0 ${-radius} Z`;
  } else {
    // Waning: Left limb illuminated from North pole (0,-R) counter-clockwise to South pole (0,R)
    // Gibbous (rad < 3PI/2): terminator curves right (sweep = 0)
    // Crescent (rad > 3PI/2): terminator curves left (sweep = 1)
    const termSweep = rad < (3 * Math.PI) / 2 ? 0 : 1;
    return `M 0 ${-radius} A ${radius} ${radius} 0 0 0 0 ${radius} A ${termRx.toFixed(2)} ${radius} 0 0 ${termSweep} 0 ${-radius} Z`;
  }
}

export const LunarPhaseVisualizerSection: React.FC<LunarPhaseVisualizerSectionProps> = ({
  panchang,
}) => {
  const orbitSvgRef = useRef<SVGSVGElement | null>(null);
  const curveSvgRef = useRef<SVGSVGElement | null>(null);

  const [inspectedTithi, setInspectedTithi] = useState<number>(panchang.tithiNumber);

  // Reset scrubber to the selected date's exact Tithi when user changes date
  useEffect(() => {
    setInspectedTithi(panchang.tithiNumber);
  }, [panchang.tithiNumber, panchang.dateStrHi]);

  const isActualTodayTithi = inspectedTithi === panchang.tithiNumber;

  // Use exact astronomical phase angle when showing the date's actual Tithi,
  // or center angle of the scrubbed Tithi (each Tithi = 12 degrees)
  const effectivePhaseAngle = useMemo(() => {
    if (isActualTodayTithi) return panchang.moonPhaseAngle;
    if (inspectedTithi === 15) return 180;
    if (inspectedTithi === 30) return 0;
    return ((inspectedTithi - 0.5) * 12) % 360;
  }, [isActualTodayTithi, panchang.moonPhaseAngle, inspectedTithi]);

  const effectiveIllumination = useMemo(() => {
    if (isActualTodayTithi) return panchang.moonIllumination;
    const rad = (effectivePhaseAngle * Math.PI) / 180;
    return Math.round(((1 - Math.cos(rad)) / 2) * 100);
  }, [isActualTodayTithi, panchang.moonIllumination, effectivePhaseAngle]);

  const lunarAgeDays = useMemo(() => {
    const normAngle = ((effectivePhaseAngle % 360) + 360) % 360;
    return (normAngle / 360) * SYNODIC_MONTH_DAYS;
  }, [effectivePhaseAngle]);

  const phaseMeta = useMemo(
    () => getScientificPhaseMeta(inspectedTithi, effectivePhaseAngle),
    [inspectedTithi, effectivePhaseAngle]
  );

  // ============================================================================
  // D3.JS VISUALIZATION 1: SYNODIC ORBIT + DYNAMIC SPHERICAL MOON TERMINATOR
  // ============================================================================
  useEffect(() => {
    const svgEl = orbitSvgRef.current;
    if (!svgEl) return;

    const width = 460;
    const height = 380;
    const cx = 215;
    const cy = 190;
    const orbitRadius = 148;
    const moonRadius = 64;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    // Subtle radial gradient for illuminated lunar surface
    const moonLitGrad = defs
      .append('radialGradient')
      .attr('id', 'd3-moon-lit-grad')
      .attr('cx', '38%')
      .attr('cy', '34%')
      .attr('r', '72%');
    moonLitGrad.append('stop').attr('offset', '0%').attr('stop-color', '#FFFDF7');
    moonLitGrad.append('stop').attr('offset', '68%').attr('stop-color', '#EFE5CE');
    moonLitGrad.append('stop').attr('offset', '100%').attr('stop-color', '#D2C2A3');

    // Shadow hemisphere gradient (earthshine)
    const moonDarkGrad = defs
      .append('radialGradient')
      .attr('id', 'd3-moon-dark-grad')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '65%');
    moonDarkGrad.append('stop').attr('offset', '0%').attr('stop-color', '#342E27');
    moonDarkGrad.append('stop').attr('offset', '100%').attr('stop-color', '#1A1612');

    // Clip path for lunar disc
    defs
      .append('clipPath')
      .attr('id', 'd3-moon-disc-clip')
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', moonRadius);

    // Background observatory field
    svg
      .append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', width)
      .attr('height', height)
      .attr('fill', '#1C1814');

    // Subtle astronomical coordinate crosshairs & concentric guide rings
    const guides = svg.append('g').attr('transform', `translate(${cx},${cy})`);

    [98, orbitRadius].forEach((r, idx) => {
      guides
        .append('circle')
        .attr('r', r)
        .attr('fill', 'none')
        .attr('stroke', idx === 1 ? '#473E34' : '#2C2620')
        .attr('stroke-width', idx === 1 ? 1.25 : 0.8)
        .attr('stroke-dasharray', idx === 0 ? '3,4' : null);
    });

    // Cardinal axes
    guides
      .append('line')
      .attr('x1', -orbitRadius - 12)
      .attr('x2', orbitRadius + 16)
      .attr('y1', 0)
      .attr('y2', 0)
      .attr('stroke', '#2E2822')
      .attr('stroke-width', 1);
    guides
      .append('line')
      .attr('x1', 0)
      .attr('x2', 0)
      .attr('y1', -orbitRadius - 12)
      .attr('y2', orbitRadius + 12)
      .attr('stroke', '#2E2822')
      .attr('stroke-width', 1);

    // Incoming Solar Rays indicator on the right edge (0° = Amavasya direction)
    const sunRaysGroup = svg.append('g');
    const rayYPositions = [cy - 44, cy - 15, cy + 15, cy + 44];
    sunRaysGroup
      .selectAll('line')
      .data(rayYPositions)
      .enter()
      .append('line')
      .attr('x1', width - 16)
      .attr('x2', width - 48)
      .attr('y1', (d) => d)
      .attr('y2', (d) => d)
      .attr('stroke', '#D4A359')
      .attr('stroke-opacity', 0.45)
      .attr('stroke-width', 1.1)
      .attr('stroke-dasharray', '3,3');

    sunRaysGroup
      .append('text')
      .attr('x', width - 12)
      .attr('y', cy - 60)
      .attr('text-anchor', 'end')
      .attr('fill', '#D4A359')
      .attr('font-size', '10px')
      .text('सूर्य किरणें ←');

    // D3 Phase Angle Sector Arc (0° at right -> counter-clockwise to phaseAngle)
    // In D3 arc coordinates: 0 rad is 12 o'clock, clockwise.
    // Let's map 0° (New Moon) to 3 o'clock (+PI/2 in D3 arc) and move counter-clockwise:
    // So angleDeg maps to mathAngle = -angleDeg * PI / 180 (screen coords where +y is down)
    const phaseRad = (effectivePhaseAngle * Math.PI) / 180;
    const d3StartAngle = Math.PI / 2; // 3 o'clock
    const d3EndAngle = Math.PI / 2 - phaseRad; // counter-clockwise

    if (effectivePhaseAngle > 1 && effectivePhaseAngle < 359) {
      const angleArc = d3
        .arc<unknown>()
        .innerRadius(moonRadius + 8)
        .outerRadius(98)
        .startAngle(d3EndAngle)
        .endAngle(d3StartAngle);

      guides
        .append('path')
        .attr('d', angleArc({}) ?? '')
        .attr('fill', '#B83B1D')
        .attr('fill-opacity', 0.16)
        .attr('stroke', '#B83B1D')
        .attr('stroke-opacity', 0.55)
        .attr('stroke-width', 1);
    }

    // Plot all 30 clickable Tithi nodes along the synodic orbit via D3 data join
    const tithiNodes = d3.range(1, 31).map((t) => {
      const deg = t === 30 ? 0 : t === 15 ? 180 : (t - 0.5) * 12;
      const rad = (deg * Math.PI) / 180;
      return {
        tithi: t,
        deg,
        x: Math.cos(rad) * orbitRadius,
        y: -Math.sin(rad) * orbitRadius,
        isCurrent: t === panchang.tithiNumber,
        isInspected: t === inspectedTithi,
        isQuarter: t === 15 || t === 30 || t === 8 || t === 23,
      };
    });

    const nodeGroups = guides
      .selectAll('g.tithi-node')
      .data(tithiNodes)
      .enter()
      .append('g')
      .attr('class', 'tithi-node')
      .attr('transform', (d) => `translate(${d.x.toFixed(2)},${d.y.toFixed(2)})`)
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        setInspectedTithi(d.tithi);
      });

    // Invisible larger hit target for easy touch/click
    nodeGroups.append('circle').attr('r', 10).attr('fill', 'transparent');

    // Visible orbital marker dot
    nodeGroups
      .append('circle')
      .attr('r', (d) => (d.isInspected ? 6.5 : d.isCurrent ? 5 : d.isQuarter ? 4 : 2.6))
      .attr('fill', (d) =>
        d.isInspected
          ? '#B83B1D'
          : d.isCurrent
          ? '#EFE5CE'
          : d.tithi <= 15
          ? '#D4A359'
          : '#7B7266'
      )
      .attr('stroke', (d) => (d.isInspected ? '#FAF8F4' : d.isCurrent ? '#B83B1D' : 'none'))
      .attr('stroke-width', (d) => (d.isInspected || d.isCurrent ? 1.5 : 0));

    nodeGroups
      .append('title')
      .text((d) => `${getTithiFullLabel(d.tithi)} (${Math.round(d.deg)}°)`);

    // Vector line from center Moon to active orbital position
    const activeX = Math.cos(phaseRad) * orbitRadius;
    const activeY = -Math.sin(phaseRad) * orbitRadius;
    guides
      .append('line')
      .attr('x1', Math.cos(phaseRad) * (moonRadius + 6))
      .attr('y1', -Math.sin(phaseRad) * (moonRadius + 6))
      .attr('x2', activeX)
      .attr('y2', activeY)
      .attr('stroke', '#B83B1D')
      .attr('stroke-width', 1.4)
      .attr('stroke-dasharray', '3,3');

    // Cardinal Phase Labels on Orbit
    const cardinalLabels = [
      { x: orbitRadius + 14, y: 4, anchor: 'start', text: 'अमावस्या (0°)' },
      { x: -orbitRadius - 14, y: 4, anchor: 'end', text: 'पूर्णिमा (180°)' },
      { x: 0, y: -orbitRadius - 16, anchor: 'middle', text: 'शुक्ल अष्टमी (90°)' },
      { x: 0, y: orbitRadius + 22, anchor: 'middle', text: 'कृष्ण अष्टमी (270°)' },
    ];

    guides
      .selectAll('text.cardinal-label')
      .data(cardinalLabels)
      .enter()
      .append('text')
      .attr('class', 'cardinal-label')
      .attr('x', (d) => d.x)
      .attr('y', (d) => d.y)
      .attr('text-anchor', (d) => d.anchor)
      .attr('fill', '#A69D91')
      .attr('font-size', '10.5px')
      .text((d) => d.text);

    // ========================================================================
    // CENTRAL D3 DYNAMIC MOON DISC WITH SPHERICAL TERMINATOR & SUBTLE MARIA
    // ========================================================================
    const moonGroup = guides.append('g');

    // Shadowed base hemisphere
    moonGroup
      .append('circle')
      .attr('r', moonRadius)
      .attr('fill', 'url(#d3-moon-dark-grad)')
      .attr('stroke', '#574E43')
      .attr('stroke-width', 1.2);

    // Subtle clipped lunar surface craters / maria texture for astronomical realism
    const mariaData = [
      { cx: -22, cy: -16, rx: 18, ry: 14, rot: -15 },
      { cx: 14, cy: -22, rx: 14, ry: 11, rot: 20 },
      { cx: 24, cy: 6, rx: 16, ry: 19, rot: 12 },
      { cx: -10, cy: 14, rx: 20, ry: 13, rot: -8 },
      { cx: 6, cy: 30, rx: 12, ry: 9, rot: 5 },
    ];

    const mariaLayer = moonGroup.append('g').attr('clip-path', 'url(#d3-moon-disc-clip)');

    // Dynamically computed illuminated path via spherical projection
    const litPathD = buildIlluminatedMoonPath(moonRadius, effectivePhaseAngle);
    if (litPathD) {
      mariaLayer.append('path').attr('d', litPathD).attr('fill', 'url(#d3-moon-lit-grad)');
    }

    // Overlay translucent lunar maria across the surface (visible on lit portion, subtle on shadow)
    mariaLayer
      .selectAll('ellipse.maria')
      .data(mariaData)
      .enter()
      .append('ellipse')
      .attr('class', 'maria')
      .attr('cx', (d) => d.cx)
      .attr('cy', (d) => d.cy)
      .attr('rx', (d) => d.rx)
      .attr('ry', (d) => d.ry)
      .attr('transform', (d) => `rotate(${d.rot}, ${d.cx}, ${d.cy})`)
      .attr('fill', '#7A6C58')
      .attr('fill-opacity', 0.14);

    // Crisp lunar rim ring
    moonGroup
      .append('circle')
      .attr('r', moonRadius)
      .attr('fill', 'none')
      .attr('stroke', '#D4A359')
      .attr('stroke-opacity', 0.35)
      .attr('stroke-width', 1);
  }, [effectivePhaseAngle, inspectedTithi, panchang.tithiNumber]);

  // ============================================================================
  // D3.JS VISUALIZATION 2: 30-TITHI ILLUMINATION CURVE CHART
  // ============================================================================
  useEffect(() => {
    const svgEl = curveSvgRef.current;
    if (!svgEl) return;

    const width = 440;
    const height = 112;
    const margin = { top: 14, right: 16, bottom: 24, left: 32 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([1, 30]).range([0, innerW]);
    const yScale = d3.scaleLinear().domain([0, 100]).range([innerH, 0]);

    const curvePoints = d3.range(1, 31).map((t) => {
      const deg = t === 30 ? 360 : t === 15 ? 180 : (t - 0.5) * 12;
      const illum = Math.round(((1 - Math.cos((deg * Math.PI) / 180)) / 2) * 100);
      return { tithi: t, illum };
    });

    // Horizontal guide lines (0%, 50%, 100%)
    [0, 50, 100].forEach((val) => {
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerW)
        .attr('y1', yScale(val))
        .attr('y2', yScale(val))
        .attr('stroke', '#E4DDD1')
        .attr('stroke-dasharray', val === 50 ? '2,3' : null);

      g.append('text')
        .attr('x', -6)
        .attr('y', yScale(val) + 3)
        .attr('text-anchor', 'end')
        .attr('fill', '#645B50')
        .attr('font-size', '9px')
        .attr('font-family', 'IBM Plex Mono, monospace')
        .text(`${val}%`);
    });

    // Area under illumination curve
    const areaGen = d3
      .area<{ tithi: number; illum: number }>()
      .x((d) => xScale(d.tithi))
      .y0(innerH)
      .y1((d) => yScale(d.illum))
      .curve(d3.curveMonotoneX);

    g.append('path').datum(curvePoints).attr('d', areaGen).attr('fill', '#B83B1D').attr('fill-opacity', 0.12);

    // Line curve
    const lineGen = d3
      .line<{ tithi: number; illum: number }>()
      .x((d) => xScale(d.tithi))
      .y((d) => yScale(d.illum))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(curvePoints)
      .attr('d', lineGen)
      .attr('fill', 'none')
      .attr('stroke', '#1C1814')
      .attr('stroke-width', 1.6);

    // X-axis key milestones (1, 8, 15, 23, 30)
    const milestones = [
      { t: 1, label: 'शुक्ल 1' },
      { t: 8, label: 'अष्टमी' },
      { t: 15, label: 'पूर्णिमा' },
      { t: 23, label: 'अष्टमी' },
      { t: 30, label: 'अमावस्या' },
    ];
    milestones.forEach((m) => {
      g.append('text')
        .attr('x', xScale(m.t))
        .attr('y', innerH + 16)
        .attr('text-anchor', m.t === 1 ? 'start' : m.t === 30 ? 'end' : 'middle')
        .attr('fill', '#645B50')
        .attr('font-size', '9.5px')
        .text(m.label);
    });

    // Active Tithi drop line & dot
    const activeX = xScale(inspectedTithi);
    const activeY = yScale(effectiveIllumination);

    g.append('line')
      .attr('x1', activeX)
      .attr('x2', activeX)
      .attr('y1', activeY)
      .attr('y2', innerH)
      .attr('stroke', '#B83B1D')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', '2,2');

    g.append('circle')
      .attr('cx', activeX)
      .attr('cy', activeY)
      .attr('r', 4.5)
      .attr('fill', '#B83B1D')
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.5);
  }, [inspectedTithi, effectiveIllumination]);

  return (
    <section
      id="chandra-kala"
      aria-labelledby="chandra-kala-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            06. तिथि आधारित वैज्ञानिक चन्द्र कला एवं संयुति चक्र दर्शक
          </p>
          <h2
            id="chandra-kala-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            चन्द्र कला विज्ञान दर्शक — 30-तिथि खगोलीय चक्र
          </h2>
        </div>

        <p className="text-xs text-[#645B50] font-mono tabular-nums">
          आज की तिथि: {getTithiFullLabel(panchang.tithiNumber)} · प्रकाश {panchang.moonIllumination}%
        </p>
      </div>

      {/* Main 12-Column Archival Visualizer Card */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD1]">
          {/* Left 7 Columns: D3.js Interactive Synodic Orbit & Dynamic Moon Disc */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col gap-5">
            <div className="rounded-md overflow-hidden border border-[#E4DDD1] bg-[#1C1814]">
              <svg
                ref={orbitSvgRef}
                viewBox="0 0 460 380"
                className="w-full h-auto block"
                role="img"
                aria-label={`${getTithiFullLabel(inspectedTithi)} के लिए चन्द्रमा की वैज्ञानिक कला एवं कक्षीय स्थिति`}
              />
            </div>

            {/* Interactive 30-Tithi Synodic Cycle Scrubber */}
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label htmlFor="lunar-tithi-scrubber" className="font-semibold text-[#1C1814]">
                  30-तिथि चन्द्र चक्र अनुकरण:{' '}
                  <span className="text-[#B83B1D]">{getTithiFullLabel(inspectedTithi)}</span>
                </label>

                {!isActualTodayTithi ? (
                  <button
                    type="button"
                    onClick={() => setInspectedTithi(panchang.tithiNumber)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>चयनित तिथि पर लौटें</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#1B6B46] font-medium">
                    चयनित दिनांक की वास्तविक तिथि
                  </span>
                )}
              </div>

              <input
                id="lunar-tithi-scrubber"
                type="range"
                min={1}
                max={30}
                step={1}
                value={inspectedTithi}
                onChange={(e) => setInspectedTithi(Number(e.target.value))}
                className="mt-3 w-full accent-[#B83B1D] cursor-pointer"
              />

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#645B50] font-mono tabular-nums">
                <span>शुक्ल प्रतिपदा (1)</span>
                <span>पूर्णिमा (15)</span>
                <span>अमावस्या (30)</span>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Scientific Metrics, D3 Illumination Curve & Explanation */}
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium text-[#B83B1D]">
                  {phaseMeta.scientificTypeHi}
                </p>
                <h3 className="mt-1 font-display text-2xl text-[#1C1814] leading-snug">
                  {phaseMeta.phaseNameHi}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#463F37]">
                  {phaseMeta.explanationHi}
                </p>
              </div>

              {/* 2x2 Scientific Telemetry Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <p className="text-[11px] text-[#645B50]">प्रकाशित भाग</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#1C1814]">
                    {effectiveIllumination}%
                  </p>
                </div>
                <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <p className="text-[11px] text-[#645B50]">सूर्य-चन्द्र कोण</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#1C1814]">
                    {formatDegreesHi(effectivePhaseAngle)}
                  </p>
                </div>
                <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <p className="text-[11px] text-[#645B50]">चन्द्र चक्र आयु</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#1C1814]">
                    {lunarAgeDays.toFixed(1)} / 29.5 दिन
                  </p>
                </div>
                <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <p className="text-[11px] text-[#645B50]">तिथि क्रमांक</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#1C1814]">
                    {inspectedTithi} / 30
                  </p>
                </div>
              </div>

              {/* Tidal & Vedic Principle Note */}
              <div className="pt-4 border-t border-[#E4DDD1] space-y-2.5 text-xs leading-relaxed">
                <div className="flex items-start gap-2">
                  <Compass className="w-3.5 h-3.5 text-[#B83B1D] mt-0.5 shrink-0" aria-hidden="true" />
                  <p className="text-[#1C1814]">
                    <span className="font-semibold">ज्वार-भाटा एवं गुरुत्व स्थिति:</span>{' '}
                    <span className="text-[#645B50]">{phaseMeta.tideStatusHi}</span>
                  </p>
                </div>
                <p className="text-[#645B50]">
                  <span className="font-semibold text-[#1C1814]">वैदिक तिथि सूत्र:</span> सूर्य और चन्द्रमा के बीच प्रत्येक{' '}
                  <span className="font-mono tabular-nums text-[#1C1814]">12°</span> के कोणीय अंतर से एक तिथि बनती है (
                  <span className="font-mono tabular-nums text-[#1C1814]">360° ÷ 12° = 30</span> तिथियाँ)।
                </p>
              </div>
            </div>

            {/* Secondary D3 Illumination Sinusoid Graph */}
            <div className="pt-4 border-t border-[#E4DDD1]">
              <p className="text-xs font-semibold text-[#1C1814]">
                मासिक चन्द्र प्रकाश वक्र (D3 खगोलीय आलेख)
              </p>
              <div className="mt-2 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-2">
                <svg
                  ref={curveSvgRef}
                  viewBox="0 0 440 112"
                  className="w-full h-auto block"
                  role="img"
                  aria-label="30 तिथियों के दौरान चन्द्रमा के प्रकाश प्रतिशत का आलेख"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
