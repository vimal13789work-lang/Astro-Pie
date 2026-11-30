import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  Brain,
  Compass,
  Heart,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { AshtakootaMilanReport } from '../lib/ashtakootaMilan';
import { AshtakavargaPlanetKey } from '../lib/ashtakavarga';
import { calculatePartnerShadbalaAshtakavargaReport } from '../lib/grahaPowerAndDominance';

interface CompatibilityRadarD3ChartProps {
  report: AshtakootaMilanReport;
}

type RadarDisplayMode = 'harmony' | 'compare';

interface CompatibilityAttributeDatum {
  id:
    | 'emotional'
    | 'physical'
    | 'intellectual'
    | 'spiritual'
    | 'stability'
    | 'temperament';
  labelHi: string;
  shortLabelHi: string;
  labelEn: string;
  harmonyScore: number; // 0..100 overall couple compatibility in this attribute
  person1Score: number; // 0..100 Person 1 profile contribution
  person2Score: number; // 0..100 Person 2 profile contribution
  vedicBasisHi: string;
  insightHi: string;
  tier: 'uttam' | 'madhyam' | 'dhyan';
  icon: React.ComponentType<{ className?: string }>;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function getTier(score: number): 'uttam' | 'madhyam' | 'dhyan' {
  if (score >= 72) return 'uttam';
  if (score >= 52) return 'madhyam';
  return 'dhyan';
}

function getTierColor(tier: 'uttam' | 'madhyam' | 'dhyan'): string {
  if (tier === 'uttam') return '#1B6B46';
  if (tier === 'madhyam') return '#8A5A12';
  return '#9F2B2B';
}

function getTierLabelHi(tier: 'uttam' | 'madhyam' | 'dhyan'): string {
  if (tier === 'uttam') return 'उत्तम संतुलन';
  if (tier === 'madhyam') return 'संतुलित मध्यम';
  return 'संवाद अपेक्षित';
}

export const CompatibilityRadarD3Chart: React.FC<
  CompatibilityRadarD3ChartProps
> = ({ report }) => {
  const [displayMode, setDisplayMode] = useState<RadarDisplayMode>('harmony');
  const [activeAttrId, setActiveAttrId] =
    useState<CompatibilityAttributeDatum['id']>('emotional');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(460);

  // Observe responsive width so the D3 radar stays sharp at all breakpoints
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = Math.max(290, Math.floor(el.clientWidth));
      setContainerWidth(w);
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);

  // Derive 6 holistic compatibility attributes from real Ashtakoota + Shadbala/Ashtakavarga data
  const attributes = useMemo<CompatibilityAttributeDatum[]>(() => {
    const kootaPct = (id: AshtakootaMilanReport['kootas'][number]['id']) => {
      const item = report.kootas.find((k) => k.id === id);
      if (!item || item.maxPoints <= 0) return 50;
      return Math.round((item.obtained / item.maxPoints) * 100);
    };

    const shadbalaAv = calculatePartnerShadbalaAshtakavargaReport(
      report.person1,
      report.person2
    );
    const { shadbala1, shadbala2, av1, av2 } = shadbalaAv;

    const planetProfileScore = (
      sb: typeof shadbala1,
      av: typeof av1,
      keys: AshtakavargaPlanetKey[],
      houses: number[]
    ): number => {
      const avgRatio =
        keys.reduce((sum, k) => sum + sb.byKey[k].ratioPct, 0) / keys.length;
      const shadbalaNorm = clamp(avgRatio * 0.68, 28, 96);
      const avgSav =
        houses.reduce((sum, h) => sum + (av.houses[h - 1]?.savBindus ?? 28), 0) /
        houses.length;
      const savNorm = clamp(((avgSav - 18) / 18) * 62 + 26, 24, 96);
      return clamp(shadbalaNorm * 0.56 + savNorm * 0.44, 28, 96);
    };

    const blendCoupleScore = (
      kootaScore: number,
      p1: number,
      p2: number
    ): number => {
      const balanceBonus = Math.max(0, 100 - Math.abs(p1 - p2) * 1.15);
      const avgPlanet = (p1 + p2) / 2;
      return clamp(
        kootaScore * 0.62 + avgPlanet * 0.24 + balanceBonus * 0.14,
        18,
        98
      );
    };

    const p1Name = report.person1.name;
    const p2Name = report.person2.name;

    // 1. Emotional Compatibility (Bhakoot + Graha Maitri + Moon/Venus + Houses 4,7)
    const emoP1 = planetProfileScore(shadbala1, av1, ['moon', 'venus'], [4, 7]);
    const emoP2 = planetProfileScore(shadbala2, av2, ['moon', 'venus'], [4, 7]);
    const emoKoota = kootaPct('bhakoot') * 0.55 + kootaPct('graha-maitri') * 0.45;
    const emoScore = blendCoupleScore(emoKoota, emoP1, emoP2);

    // 2. Physical & Vitality Compatibility (Yoni + Nadi + Vashya + Manglik + Mars/Venus)
    const physP1 = planetProfileScore(shadbala1, av1, ['mars', 'venus'], [1, 7]);
    const physP2 = planetProfileScore(shadbala2, av2, ['mars', 'venus'], [1, 7]);
    const manglikBonus = report.manglikComparison.compatible ? 85 : 42;
    const physKoota =
      kootaPct('yoni') * 0.4 +
      kootaPct('nadi') * 0.32 +
      kootaPct('vashya') * 0.16 +
      manglikBonus * 0.12;
    const physScore = blendCoupleScore(physKoota, physP1, physP2);

    // 3. Intellectual & Communication (Graha Maitri + Tara + Mercury/Jupiter + Houses 3,5)
    const intP1 = planetProfileScore(
      shadbala1,
      av1,
      ['mercury', 'jupiter'],
      [3, 5]
    );
    const intP2 = planetProfileScore(
      shadbala2,
      av2,
      ['mercury', 'jupiter'],
      [3, 5]
    );
    const intKoota =
      kootaPct('graha-maitri') * 0.65 + kootaPct('tara') * 0.35;
    const intScore = blendCoupleScore(intKoota, intP1, intP2);

    // 4. Spiritual & Shared Values (Varna + Gana + Nadi + Jupiter/Sun + House 9)
    const spirP1 = planetProfileScore(
      shadbala1,
      av1,
      ['jupiter', 'sun'],
      [9, 5]
    );
    const spirP2 = planetProfileScore(
      shadbala2,
      av2,
      ['jupiter', 'sun'],
      [9, 5]
    );
    const spirKoota =
      kootaPct('varna') * 0.3 +
      kootaPct('gana') * 0.35 +
      kootaPct('nadi') * 0.35;
    const spirScore = blendCoupleScore(spirKoota, spirP1, spirP2);

    // 5. Prosperity & Stability (Bhakoot + Tara + Jupiter/Saturn/Venus + Houses 2,11)
    const stabP1 = planetProfileScore(
      shadbala1,
      av1,
      ['jupiter', 'saturn', 'venus'],
      [2, 11]
    );
    const stabP2 = planetProfileScore(
      shadbala2,
      av2,
      ['jupiter', 'saturn', 'venus'],
      [2, 11]
    );
    const stabKoota = kootaPct('bhakoot') * 0.58 + kootaPct('tara') * 0.42;
    const stabScore = blendCoupleScore(stabKoota, stabP1, stabP2);

    // 6. Temperament & Social Harmony (Gana + Vashya + Varna + Moon/Sun/Saturn + Houses 7,11)
    const tempP1 = planetProfileScore(
      shadbala1,
      av1,
      ['moon', 'sun', 'saturn'],
      [7, 11]
    );
    const tempP2 = planetProfileScore(
      shadbala2,
      av2,
      ['moon', 'sun', 'saturn'],
      [7, 11]
    );
    const tempKoota =
      kootaPct('gana') * 0.52 +
      kootaPct('vashya') * 0.32 +
      kootaPct('varna') * 0.16;
    const tempScore = blendCoupleScore(tempKoota, tempP1, tempP2);

    const buildInsight = (
      score: number,
      p1: number,
      p2: number,
      highText: string,
      midText: string,
      lowText: string
    ): string => {
      const leadNote =
        Math.abs(p1 - p2) >= 10
          ? p1 > p2
            ? ` ${p1Name} इस क्षेत्र में स्वाभाविक स्थिरता देते हैं।`
            : ` ${p2Name} इस क्षेत्र में स्वाभाविक स्थिरता देते हैं।`
          : ` ${p1Name} व ${p2Name} दोनों का योगदान लगभग समान है।`;
      if (score >= 72) return `${highText}${leadNote}`;
      if (score >= 52) return `${midText}${leadNote}`;
      return `${lowText}${leadNote}`;
    };

    return [
      {
        id: 'emotional',
        labelHi: 'भावनात्मक सामंजस्य',
        shortLabelHi: 'भावनात्मक',
        labelEn: 'Emotional',
        harmonyScore: emoScore,
        person1Score: emoP1,
        person2Score: emoP2,
        vedicBasisHi: 'भकूट · ग्रह मैत्री · चन्द्र-शुक्र षड्बल (४था/७वाँ भाव)',
        insightHi: buildInsight(
          emoScore,
          emoP1,
          emoP2,
          'मन की संवेदनशीलता, परस्पर स्नेह और भावनात्मक समझ गहरी व सहज है।',
          'भावनात्मक जुड़ाव अच्छा है; व्यस्त समय में नियमित संवाद इसे और सुदृढ़ करेगा।',
          'संवेदनशील विषयों पर धैर्य और स्पष्ट अभिव्यक्ति से भावनात्मक दूरी रोकी जा सकती है।'
        ),
        tier: getTier(emoScore),
        icon: Heart,
      },
      {
        id: 'physical',
        labelHi: 'शारीरिक व ऊर्जा तालमेल',
        shortLabelHi: 'शारीरिक',
        labelEn: 'Physical',
        harmonyScore: physScore,
        person1Score: physP1,
        person2Score: physP2,
        vedicBasisHi: 'योनि · नाड़ी · वश्य · मंगल-शुक्र बल एवं मांगलिक संतुलन',
        insightHi: buildInsight(
          physScore,
          physP1,
          physP2,
          'प्राकृतिक आकर्षण, जीवन-ऊर्जा और स्वास्थ्य-संतुलन अत्यंत अनुकूल है।',
          'ऊर्जा स्तर संतुलित है; साझा योग, भ्रमण व विश्राम से आकर्षण व स्फूर्ति बनी रहेगी।',
          'दैनिक दिनचर्या और ऊर्जा-लय में अंतर को समझकर परस्पर सहजता विकसित करें।'
        ),
        tier: getTier(physScore),
        icon: Activity,
      },
      {
        id: 'intellectual',
        labelHi: 'बौद्धिक व संवाद समन्वय',
        shortLabelHi: 'बौद्धिक',
        labelEn: 'Intellectual',
        harmonyScore: intScore,
        person1Score: intP1,
        person2Score: intP2,
        vedicBasisHi: 'ग्रह मैत्री · तारा कूट · बुध-गुरु षड्बल (३रा/५वाँ भाव)',
        insightHi: buildInsight(
          intScore,
          intP1,
          intP2,
          'विचार-विनिमय, निर्णय क्षमता और दृष्टिकोण में उत्कृष्ट बौद्धिक लय है।',
          'बौद्धिक समझ अच्छी है; महत्वपूर्ण निर्णयों में दोनों के तर्क सुनना लाभकारी रहेगा।',
          'विचार-भिन्नता को विवाद के बजाय पूरक दृष्टिकोण के रूप में अपनाना उपयोगी होगा।'
        ),
        tier: getTier(intScore),
        icon: Brain,
      },
      {
        id: 'spiritual',
        labelHi: 'आध्यात्मिक व जीवन मूल्य',
        shortLabelHi: 'आध्यात्मिक',
        labelEn: 'Spiritual',
        harmonyScore: spirScore,
        person1Score: spirP1,
        person2Score: spirP2,
        vedicBasisHi: 'वर्ण · गण · नाड़ी · गुरु-सूर्य बल (९वाँ धर्म भाव)',
        insightHi: buildInsight(
          spirScore,
          spirP1,
          spirP2,
          'जीवन-दर्शन, संस्कार और दीर्घकालिक आदर्शों में गहरा आध्यात्मिक मेल है।',
          'मूल्य प्रणाली सामंजस्यपूर्ण है; साझा प्रार्थना या पर्व-आयोजन से एकता बढ़ेगी।',
          'एक-दूसरे की आस्था व व्यक्तिगत जीवन-शैली का सम्मान आपसी शांति बढ़ाएगा।'
        ),
        tier: getTier(spirScore),
        icon: Sparkles,
      },
      {
        id: 'stability',
        labelHi: 'समृद्धि व दीर्घकालिक स्थिरता',
        shortLabelHi: 'समृद्धि',
        labelEn: 'Stability',
        harmonyScore: stabScore,
        person1Score: stabP1,
        person2Score: stabP2,
        vedicBasisHi: 'भकूट · तारा · गुरु-शनि-शुक्र बल (२रा/११वाँ धन भाव)',
        insightHi: buildInsight(
          stabScore,
          stabP1,
          stabP2,
          'आर्थिक अनुशासन, पारिवारिक सुरक्षा और दीर्घकालिक स्थिरता का योग प्रबल है।',
          'स्थिरता संतोषजनक है; साझा बजट और स्पष्ट लक्ष्य समृद्धि को गति देंगे।',
          'बड़े वित्तीय निर्णयों में लिखित योजना और संयुक्त समीक्षा को प्राथमिकता दें।'
        ),
        tier: getTier(stabScore),
        icon: ShieldCheck,
      },
      {
        id: 'temperament',
        labelHi: 'स्वभाव व सामाजिक व्यवहार',
        shortLabelHi: 'स्वभाव',
        labelEn: 'Temperament',
        harmonyScore: tempScore,
        person1Score: tempP1,
        person2Score: tempP2,
        vedicBasisHi: 'गण · वश्य · वर्ण · चन्द्र-सूर्य-शनि बल (७वाँ/११वाँ भाव)',
        insightHi: buildInsight(
          tempScore,
          tempP1,
          tempP2,
          'प्रकृति, सामाजिक मेल-जोल और पारिवारिक व्यवहार में मधुर संतुलन है।',
          'स्वभाव तालमेल अच्छा है; तनावपूर्ण क्षणों में विनम्रता से सहजता बनी रहेगी।',
          'प्रतिक्रिया देने से पहले थोड़ा ठहरना स्वभावगत मतभेदों को सहजता से सुलझाएगा।'
        ),
        tier: getTier(tempScore),
        icon: Users,
      },
    ];
  }, [report]);

  // Overall balance stats
  const summaryStats = useMemo(() => {
    const scores = attributes.map((a) => a.harmonyScore);
    const avg = Math.round(scores.reduce((s, v) => s + v, 0) / scores.length);
    const sorted = [...attributes].sort(
      (a, b) => b.harmonyScore - a.harmonyScore
    );
    const strongest = sorted[0];
    const focusArea = sorted[sorted.length - 1];
    // Balance consistency index: higher when attributes are evenly strong without extreme dips
    const variance =
      scores.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / scores.length;
    const stdDev = Math.sqrt(variance);
    const balanceIndex = clamp(100 - stdDev * 1.4, 35, 99);
    return { avg, strongest, focusArea, balanceIndex };
  }, [attributes]);

  const activeAttr = useMemo(
    () => attributes.find((a) => a.id === activeAttrId) ?? attributes[0],
    [attributes, activeAttrId]
  );

  // Render D3.js SVG Radar Chart
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const width = Math.min(containerWidth, 540);
    const height = Math.max(330, Math.min(395, Math.round(width * 0.82)));
    const cx = width / 2;
    const cy = height / 2 + 4;
    const labelPadding = width < 360 ? 64 : 84;
    const radius = Math.max(82, Math.min(cx, cy) - labelPadding);

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);

    const totalAxes = attributes.length;
    const angleSlice = (Math.PI * 2) / totalAxes;
    const rScale = d3.scaleLinear().domain([0, 100]).range([0, radius]);

    const pointFor = (index: number, value: number): [number, number] => {
      const angle = angleSlice * index - Math.PI / 2;
      const r = rScale(value);
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    };

    const lineGen = d3
      .line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(d3.curveLinearClosed);

    // 1. Concentric hexagonal grid rings (20%, 40%, 60%, 80%, 100%)
    const levels = [20, 40, 60, 80, 100];
    levels.forEach((lvl, idx) => {
      const ringCoords = attributes.map((_, i) => pointFor(i, lvl));
      g.append('path')
        .datum(ringCoords)
        .attr('d', lineGen)
        .attr('fill', idx % 2 === 0 ? '#FAF8F4' : '#FFFFFF')
        .attr('fill-opacity', idx === levels.length - 1 ? 0.35 : 0.45)
        .attr('stroke', lvl === 100 ? '#CFC5B4' : '#E4DDD1')
        .attr('stroke-width', lvl === 100 ? 1.2 : 1);

      // Subtle percentage labels along the vertical top axis
      g.append('text')
        .attr('x', 5)
        .attr('y', -rScale(lvl) + 3)
        .attr('fill', '#8C8175')
        .attr('font-size', '9px')
        .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
        .text(`${lvl}%`);
    });

    // 2. Benchmark 70% ideal harmony ring (in Harmony mode)
    if (displayMode === 'harmony') {
      const benchmarkCoords = attributes.map((_, i) => pointFor(i, 70));
      g.append('path')
        .datum(benchmarkCoords)
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', '#8A5A12')
        .attr('stroke-opacity', 0.45)
        .attr('stroke-width', 1.15)
        .attr('stroke-dasharray', '4 3');
    }

    // 3. Radial spokes & interactive axis labels
    attributes.forEach((attr, i) => {
      const [endX, endY] = pointFor(i, 100);
      const isSelected = attr.id === activeAttrId;

      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', endX)
        .attr('y2', endY)
        .attr('stroke', isSelected ? '#B83B1D' : '#DED5C7')
        .attr('stroke-width', isSelected ? 1.6 : 1)
        .attr('stroke-opacity', isSelected ? 0.85 : 0.9);

      const angle = angleSlice * i - Math.PI / 2;
      const labelDist = radius + (width < 360 ? 22 : 28);
      const lx = Math.cos(angle) * labelDist;
      const ly = Math.sin(angle) * labelDist;

      const textAnchor =
        Math.abs(Math.cos(angle)) < 0.2
          ? 'middle'
          : Math.cos(angle) > 0
          ? 'start'
          : 'end';

      const labelGroup = g
        .append('g')
        .attr('transform', `translate(${lx},${ly})`)
        .style('cursor', 'pointer')
        .on('mouseenter', () => setActiveAttrId(attr.id))
        .on('click', () => setActiveAttrId(attr.id));

      labelGroup
        .append('text')
        .attr('text-anchor', textAnchor)
        .attr('dy', '-0.15em')
        .attr('fill', isSelected ? '#B83B1D' : '#1C1814')
        .attr('font-size', width < 360 ? '11px' : '12px')
        .attr('font-weight', isSelected ? '700' : '600')
        .text(attr.shortLabelHi);

      labelGroup
        .append('text')
        .attr('text-anchor', textAnchor)
        .attr('dy', '1.15em')
        .attr('fill', isSelected ? '#1C1814' : '#645B50')
        .attr('font-size', '10px')
        .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
        .attr('font-weight', '600')
        .text(
          displayMode === 'harmony'
            ? `${attr.harmonyScore}%`
            : `${attr.person1Score}% · ${attr.person2Score}%`
        );
    });

    // 4. Data Polygons (Harmony OR Dual-Profile Overlay)
    const drawPolygon = (
      values: number[],
      strokeHex: string,
      fillHex: string,
      fillOpacity: number,
      strokeWidth: number
    ) => {
      const coords = values.map((v, i) => pointFor(i, v));
      const zeroCoords = values.map((_, i) => pointFor(i, 0));

      const path = g
        .append('path')
        .datum(zeroCoords)
        .attr('d', lineGen)
        .attr('fill', fillHex)
        .attr('fill-opacity', fillOpacity)
        .attr('stroke', strokeHex)
        .attr('stroke-width', strokeWidth)
        .attr('stroke-linejoin', 'round');

      path
        .datum(coords)
        .transition()
        .duration(420)
        .ease(d3.easeCubicOut)
        .attr('d', lineGen);

      // Interactive vertices
      coords.forEach(([vx, vy], i) => {
        const attr = attributes[i];
        const isSelected = attr.id === activeAttrId;

        g.append('circle')
          .attr('cx', vx)
          .attr('cy', vy)
          .attr('r', isSelected ? 6 : 4)
          .attr('fill', strokeHex)
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', isSelected ? 2 : 1.5)
          .style('cursor', 'pointer')
          .on('mouseenter', () => setActiveAttrId(attr.id))
          .on('click', () => setActiveAttrId(attr.id));

        if (isSelected) {
          g.append('circle')
            .attr('cx', vx)
            .attr('cy', vy)
            .attr('r', 10.5)
            .attr('fill', 'none')
            .attr('stroke', strokeHex)
            .attr('stroke-opacity', 0.35)
            .attr('stroke-width', 1.5)
            .style('pointer-events', 'none');
        }
      });
    };

    if (displayMode === 'harmony') {
      drawPolygon(
        attributes.map((a) => a.harmonyScore),
        '#B83B1D',
        '#B83B1D',
        0.22,
        2.3
      );
    } else {
      // Partner 1 polygon (Vermilion)
      drawPolygon(
        attributes.map((a) => a.person1Score),
        '#B83B1D',
        '#B83B1D',
        0.16,
        2.1
      );
      // Partner 2 polygon (Emerald)
      drawPolygon(
        attributes.map((a) => a.person2Score),
        '#1B6B46',
        '#1B6B46',
        0.16,
        2.1
      );
    }

    // Center dot
    g.append('circle').attr('cx', 0).attr('cy', 0).attr('r', 2.5).attr('fill', '#8C8175');
  }, [attributes, displayMode, activeAttrId, containerWidth]);

  const ActiveIcon = activeAttr.icon;

  return (
    <section
      id="compatibility-radar-d3"
      aria-labelledby="compatibility-radar-d3-heading"
      className="mt-6 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg scroll-mt-24"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              D3.js अनुकूलता संतुलन आरेख · Compatibility Radar Chart
            </span>
          </p>
          <h3
            id="compatibility-radar-d3-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]"
          >
            भावनात्मक, शारीरिक व बौद्धिक गुण-संतुलन रडार
          </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            {report.person1.name} ↔ {report.person2.name} · अष्टकूट गुण व षड्बल–अष्टकवर्ग के समन्वय से ६ जीवन-आयामों का स्पष्ट दृश्य अवलोकन
          </p>
        </div>

        {/* Mode Switcher: Couple Harmony vs Dual Profile Comparison */}
        <div
          role="group"
          aria-label="रडार दृश्य मोड चुनें"
          className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start lg:self-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => setDisplayMode('harmony')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              displayMode === 'harmony'
                ? 'bg-[#1C1814] text-[#FAF8F4]'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>युगल संतुलन</span>
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('compare')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              displayMode === 'compare'
                ? 'bg-[#1C1814] text-[#FAF8F4]'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>दोनों प्रोफ़ाइल तुलना</span>
          </button>
        </div>
      </div>

      {/* Legend & Balance Telemetry Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#645B50]">
        <div className="flex flex-wrap items-center gap-4">
          {displayMode === 'harmony' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs bg-[#B83B1D]"
                  aria-hidden="true"
                />
                <span className="text-[#1C1814] font-medium">
                  युगल सामंजस्य स्कोर (%)
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-4 border-t border-dashed border-[#8A5A12]"
                  aria-hidden="true"
                />
                <span>आदर्श ७०% संतुलन रेखा</span>
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs bg-[#B83B1D]"
                  aria-hidden="true"
                />
                <span className="text-[#1C1814] font-medium">
                  {report.person1.name} (व्यक्ति १)
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs bg-[#1B6B46]"
                  aria-hidden="true"
                />
                <span className="text-[#1C1814] font-medium">
                  {report.person2.name} (व्यक्ति २)
                </span>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[#1C1814]">
          <span>
            औसत समन्वय: <strong>{summaryStats.avg}%</strong>
          </span>
          <span className="text-[#D5CCBD]" aria-hidden="true">
            |
          </span>
          <span>
            संतुलन सूचकांक: <strong>{summaryStats.balanceIndex}%</strong>
          </span>
        </div>
      </div>

      {/* Main Two-Column Visual + Interactive Attribute Panel */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: D3.js SVG Radar */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-3 sm:p-4 flex flex-col justify-between">
          <div
            ref={containerRef}
            className="w-full flex items-center justify-center"
          >
            <svg
              ref={svgRef}
              role="img"
              aria-label={`D3 अनुकूलता रडार ग्राफ़: ${report.person1.name} और ${report.person2.name}`}
              className="w-full max-w-[540px] overflow-visible"
            />
          </div>

          {/* 3-Metric Editorial Summary Strip under Radar */}
          <div className="mt-3 pt-3 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <p className="text-[11px] text-[#645B50]">सबसे सबल आयाम</p>
              <p className="mt-0.5 font-semibold text-[#1B6B46] font-mono tabular-nums">
                <span className="font-sans">{summaryStats.strongest.shortLabelHi}</span>{' '}
                ({summaryStats.strongest.harmonyScore}%)
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#645B50]">विकास का अवसर</p>
              <p className="mt-0.5 font-semibold text-[#8A5A12] font-mono tabular-nums">
                <span className="font-sans">{summaryStats.focusArea.shortLabelHi}</span>{' '}
                ({summaryStats.focusArea.harmonyScore}%)
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#645B50]">आयाम समरूपता</p>
              <p className="mt-0.5 font-semibold text-[#1C1814] font-mono tabular-nums">
                {summaryStats.balanceIndex}% ·{' '}
                <span className="font-sans font-normal text-[#645B50]">
                  {summaryStats.balanceIndex >= 78 ? 'समानुपातिक' : 'पूरक अंतर'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Interactive 6-Attribute Breakdown & Selected Detail */}
        <div className="lg:col-span-5 space-y-4">
          {/* Selected Attribute Focus Box */}
          <div className="p-4 bg-[#FFFFFF] border border-[#B83B1D]/45 rounded-md space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded bg-[#FCF1ED] border border-[#E9C4B9] flex items-center justify-center text-[#B83B1D] shrink-0">
                  <ActiveIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1C1814] truncate">
                    {activeAttr.labelHi}
                  </p>
                  <p className="text-[11px] text-[#645B50]">
                    {activeAttr.labelEn} Compatibility
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p
                  className="font-mono text-base font-bold tabular-nums"
                  style={{ color: getTierColor(activeAttr.tier) }}
                >
                  {activeAttr.harmonyScore}%
                </p>
                <p
                  className="text-[10px] font-semibold"
                  style={{ color: getTierColor(activeAttr.tier) }}
                >
                  {getTierLabelHi(activeAttr.tier)}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#1C1814] leading-relaxed">
              {activeAttr.insightHi}
            </p>

            {/* Dual Profile Mini-Bars for Active Attribute */}
            <div className="pt-2 border-t border-[#E4DDD1] space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#645B50] truncate">
                  {report.person1.name}
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                  {activeAttr.person1Score}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#F3EFE7] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B83B1D] rounded-full transition-all duration-300"
                  style={{ width: `${activeAttr.person1Score}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[#645B50] truncate">
                  {report.person2.name}
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#1B6B46]">
                  {activeAttr.person2Score}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#F3EFE7] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B6B46] rounded-full transition-all duration-300"
                  style={{ width: `${activeAttr.person2Score}%` }}
                />
              </div>

              <p className="pt-1.5 text-[10px] text-[#645B50]">
                वैदिक आधार: <span className="text-[#1C1814]">{activeAttr.vedicBasisHi}</span>
              </p>
            </div>
          </div>

          {/* 6-Attribute Selector Matrix */}
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] font-semibold text-[#645B50] mb-2">
              सभी ६ अनुकूलता आयाम (विवरण हेतु चुनें या होवर करें)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {attributes.map((attr) => {
                const isSelected = attr.id === activeAttrId;
                const Icon = attr.icon;
                const color = getTierColor(attr.tier);

                return (
                  <button
                    key={attr.id}
                    type="button"
                    onMouseEnter={() => setActiveAttrId(attr.id)}
                    onClick={() => setActiveAttrId(attr.id)}
                    className={`p-2.5 text-left rounded border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FAF8F4] border-[#B83B1D]'
                        : 'bg-[#FAF8F4]/50 border-[#E4DDD1] hover:border-[#B83B1D]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C1814] truncate">
                        <Icon
                          className="w-3 h-3 text-[#B83B1D] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{attr.shortLabelHi}</span>
                      </span>
                      <span
                        className="font-mono text-xs font-bold tabular-nums shrink-0"
                        style={{ color }}
                      >
                        {attr.harmonyScore}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#645B50] font-mono tabular-nums">
                      {attr.labelEn} · {attr.person1Score} / {attr.person2Score}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
