import React, { useMemo } from 'react';
import {
  CalendarClock,
  Compass,
  HeartHandshake,
  HeartPulse,
  Users,
  Wallet,
} from 'lucide-react';
import { KundaliData } from '../lib/vedicKundali';
import { AshtakavargaPlanetKey } from '../lib/ashtakavarga';
import { calculatePartnerShadbalaAshtakavargaReport } from '../lib/grahaPowerAndDominance';

interface RelationshipDynamicsCardProps {
  person1: KundaliData;
  person2: KundaliData;
}

interface HouseholdDynamicAspect {
  id: string;
  titleHi: string;
  subtitleEn: string;
  icon: React.ComponentType<{ className?: string }>;
  karakaLabelHi: string;
  housesLabelHi: string;
  person1Score: number;
  person2Score: number;
  person1Rupas: number;
  person2Rupas: number;
  person1Sav: number;
  person2Sav: number;
  leader: 'person1' | 'person2' | 'balanced';
  leaderLabelHi: string;
  dominantGrahaHi: string;
  dynamicSummaryHi: string;
  collaborationTipHi: string;
}

function clampScore(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export const RelationshipDynamicsCard: React.FC<
  RelationshipDynamicsCardProps
> = ({ person1, person2 }) => {
  const analysis = useMemo(() => {
    const shadbalaAv = calculatePartnerShadbalaAshtakavargaReport(
      person1,
      person2
    );
    const name1 = shadbalaAv.person1Name;
    const name2 = shadbalaAv.person2Name;
    const { shadbala1, shadbala2, av1, av2 } = shadbalaAv;

    const sumRupas = (
      sb: typeof shadbala1,
      keys: AshtakavargaPlanetKey[]
    ): number =>
      Math.round(
        keys.reduce((acc, k) => acc + sb.byKey[k].totalRupas, 0) * 100
      ) / 100;

    const avgRatio = (
      sb: typeof shadbala1,
      keys: AshtakavargaPlanetKey[]
    ): number =>
      keys.reduce((acc, k) => acc + sb.byKey[k].ratioPct, 0) / keys.length;

    const sumSav = (av: typeof av1, houses: number[]): number =>
      houses.reduce((acc, h) => acc + (av.houses[h - 1]?.savBindus ?? 28), 0);

    const computeScore = (
      sb: typeof shadbala1,
      av: typeof av1,
      keys: AshtakavargaPlanetKey[],
      houses: number[]
    ): number => {
      const shadbalaNorm = clampScore(avgRatio(sb, keys) * 0.68, 28, 98);
      const savAvg = sumSav(av, houses) / houses.length;
      const savNorm = clampScore(((savAvg - 18) / 18) * 65 + 25, 22, 98);
      return clampScore(shadbalaNorm * 0.58 + savNorm * 0.42, 26, 98);
    };

    const specs: {
      id: string;
      titleHi: string;
      subtitleEn: string;
      icon: React.ComponentType<{ className?: string }>;
      karakas: AshtakavargaPlanetKey[];
      karakaLabelHi: string;
      houses: number[];
      housesLabelHi: string;
      balancedText: string;
      leadText: (leader: string, supporter: string, grahaHi: string) => string;
      tipHi: string;
    }[] = [
      {
        id: 'finance',
        titleHi: 'वित्त, बचत एवं संपत्ति प्रबंधन',
        subtitleEn: 'Finance & Budgeting',
        icon: Wallet,
        karakas: ['jupiter', 'mercury', 'venus'],
        karakaLabelHi: 'बृहस्पति · बुध · शुक्र',
        houses: [2, 11],
        housesLabelHi: 'भाव २ व ११',
        balancedText: `${name1} और ${name2} दोनों के धन कारक ग्रह और आय-संचय भाव लगभग समान बल रखते हैं — संयुक्त बजट, पारदर्शी निवेश और साझा वित्तीय लक्ष्य सर्वोत्तम रहेंगे।`,
        leadText: (l, s, g) =>
          `${l} का प्रबल ${g} और धन-भाव अष्टकवर्ग दर्शाता है कि घरेलू बजट, बचत अनुशासन और निवेश योजना का स्वाभाविक नेतृत्व ${l} के हाथों में सहज रहेगा, जबकि ${s} व्यावहारिक व्यय-संतुलन में सहयोग करेंगे।`,
        tipHi: 'बड़े निवेश व मासिक बचत की समीक्षा माह में एक बार साथ बैठकर पारदर्शी रखें।',
      },
      {
        id: 'health',
        titleHi: 'स्वास्थ्य, दिनचर्या एवं कल्याण',
        subtitleEn: 'Health & Daily Wellness',
        icon: HeartPulse,
        karakas: ['sun', 'moon', 'mars'],
        karakaLabelHi: 'सूर्य · चन्द्र · मंगल',
        houses: [1, 6],
        housesLabelHi: 'भाव १ व ६',
        balancedText:
          'दोनों के प्राण-ऊर्जा ग्रह (सूर्य, चन्द्र, मंगल) संतुलित हैं — आहार, व्यायाम और विश्राम की स्वस्थ दिनचर्या दोनों मिलकर स्वाभाविक रूप से बनाए रखेंगे।',
        leadText: (l, s, g) =>
          `${l} के सशक्त ${g} बल और लग्न–षष्ठ अष्टकवर्ग के कारण घर की स्वास्थ्य दिनचर्या, खान-पान के नियम, योग-व्यायाम और चिकित्सा निर्णयों में ${l} स्वाभाविक रूप से पहल करेंगे; ${s} को नियमित विश्राम के लिए प्रेरित करना शुभ होगा।`,
        tipHi: 'प्रातःकालीन टहलना या प्राणायाम एक साथ करने से दोनों की जीवन-ऊर्जा संतुलित रहती है।',
      },
      {
        id: 'decision-making',
        titleHi: 'निर्णय-क्षमता एवं गृह-दिशा',
        subtitleEn: 'Decision-Making & Authority',
        icon: Compass,
        karakas: ['sun', 'mars', 'saturn'],
        karakaLabelHi: 'सूर्य · मंगल · शनि',
        houses: [1, 4, 10],
        housesLabelHi: 'भाव १, ४ व १०',
        balancedText:
          'नेतृत्व व कर्म-बल दोनों कुंडलियों में लगभग समान है — बड़े पारिवारिक, आवासीय व रणनीतिक निर्णयों में लोकतांत्रिक चर्चा और साझा सहमति स्वाभाविक रूप से काम करेगी।',
        leadText: (l, s, g) =>
          `${l} का उच्च ${g} षड्बल और केंद्र भाव बल स्पष्ट करता है कि निर्णायक क्षणों, बाह्य वार्ताओं और घर के प्रमुख नियमों में ${l} स्वाभाविक नेतृत्व संभालेंगे; ${s} विचारशील परामर्श देकर निर्णय को परिपक्व बनाएँगे।`,
        tipHi: 'अंतिम निर्णय से पहले दोनों की राय सुनने का नियम रखने से अहंकार-टकराव कभी नहीं होता।',
      },
      {
        id: 'emotional-harmony',
        titleHi: 'भावनात्मक संबल एवं दांपत्य सामंजस्य',
        subtitleEn: 'Emotional Care & Harmony',
        icon: HeartHandshake,
        karakas: ['moon', 'venus'],
        karakaLabelHi: 'चन्द्र · शुक्र',
        houses: [4, 7],
        housesLabelHi: 'भाव ४ व ७',
        balancedText:
          'चन्द्र और शुक्र की ऊर्जा दोनों में समान है — स्नेह, संवेदनशीलता और तनाव के बाद सुलह की पहल दोनों बराबर सहजता से करेंगे।',
        leadText: (l, s, g) =>
          `${l} के सबल ${g} प्रभाव के कारण घर के भावनात्मक वातावरण, पारिवारिक सौहार्द और मनमुटाव सुलझाने में ${l} स्वाभाविक सेतु की भूमिका निभाएँगे; ${s} के मौन भावों को स्नेह से समझना संबंध को गहरा करेगा।`,
        tipHi: 'असहमति के समय १५ मिनट का शांत विराम लेकर मधुर संवाद से विषय सुलझाएँ।',
      },
      {
        id: 'planning-culture',
        titleHi: 'संतान-शिक्षा, संस्कार एवं दीर्घकालिक योजना',
        subtitleEn: 'Family Culture & Long-Term Plan',
        icon: CalendarClock,
        karakas: ['jupiter', 'saturn'],
        karakaLabelHi: 'बृहस्पति · शनि',
        houses: [5, 9, 10],
        housesLabelHi: 'भाव ५, ९ व १०',
        balancedText:
          'विवेक (गुरु) और स्थायित्व (शनि) का संतुलन दोनों में समान है — बच्चों की शिक्षा, पारिवारिक संस्कार और ५-वर्षीय लक्ष्यों में दोनों का समान योगदान रहेगा।',
        leadText: (l, s, g) =>
          `${l} के प्रबल ${g} और धर्म–संतान भाव अष्टकवर्ग के कारण शिक्षा-मार्गदर्शन, पारिवारिक परंपराओं और दीर्घकालिक जीवन-योजना की रूपरेखा ${l} अधिक स्पष्टता से बनाएँगे; ${s} दैनिक क्रियान्वयन में मजबूत आधार देंगे।`,
        tipHi: 'पारिवारिक उत्सवों और शिक्षा-संबंधी लक्ष्यों पर हर वर्ष साझा योजना बनाएँ।',
      },
    ];

    const aspects: HouseholdDynamicAspect[] = specs.map((spec) => {
      const p1Score = computeScore(shadbala1, av1, spec.karakas, spec.houses);
      const p2Score = computeScore(shadbala2, av2, spec.karakas, spec.houses);
      const p1Rupas = sumRupas(shadbala1, spec.karakas);
      const p2Rupas = sumRupas(shadbala2, spec.karakas);
      const p1Sav = sumSav(av1, spec.houses);
      const p2Sav = sumSav(av2, spec.houses);

      let leader: 'person1' | 'person2' | 'balanced' = 'balanced';
      let leaderLabelHi = 'साझा संतुलित नेतृत्व';
      if (p1Score - p2Score >= 4) {
        leader = 'person1';
        leaderLabelHi = `${name1} स्वाभाविक नेतृत्वकर्ता`;
      } else if (p2Score - p1Score >= 4) {
        leader = 'person2';
        leaderLabelHi = `${name2} स्वाभाविक नेतृत्वकर्ता`;
      }

      const leadSb = leader === 'person2' ? shadbala2 : shadbala1;
      const topKey = [...spec.karakas].sort(
        (a, b) => leadSb.byKey[b].ratioPct - leadSb.byKey[a].ratioPct
      )[0];
      const topPlanet = leadSb.byKey[topKey];
      const dominantGrahaHi = `${topPlanet.nameHi} (${topPlanet.totalRupas.toFixed(2)} रूपा)`;

      const dynamicSummaryHi =
        leader === 'balanced'
          ? spec.balancedText
          : leader === 'person1'
          ? spec.leadText(name1, name2, topPlanet.nameHi)
          : spec.leadText(name2, name1, topPlanet.nameHi);

      return {
        id: spec.id,
        titleHi: spec.titleHi,
        subtitleEn: spec.subtitleEn,
        icon: spec.icon,
        karakaLabelHi: spec.karakaLabelHi,
        housesLabelHi: spec.housesLabelHi,
        person1Score: p1Score,
        person2Score: p2Score,
        person1Rupas: p1Rupas,
        person2Rupas: p2Rupas,
        person1Sav: p1Sav,
        person2Sav: p2Sav,
        leader,
        leaderLabelHi,
        dominantGrahaHi,
        dynamicSummaryHi,
        collaborationTipHi: spec.tipHi,
      };
    });

    const p1Leads = aspects.filter((a) => a.leader === 'person1');
    const p2Leads = aspects.filter((a) => a.leader === 'person2');
    const sharedLeads = aspects.filter((a) => a.leader === 'balanced');

    let patternHeadlineHi = 'पूरक भूमिका-विभाजन (Complementary Partnership)';
    let patternDetailHi =
      'दोनों साथियों की ग्रह-शक्ति अलग-अलग गृहस्थ क्षेत्रों में चमकती है — स्वाभाविक कार्य-विभाजन से घर अत्यंत सुचारु व संतुलित चलेगा।';

    if (sharedLeads.length >= 3) {
      patternHeadlineHi = 'समान साझेदारी (Co-Equal Leadership)';
      patternDetailHi =
        'अधिकांश गृहस्थ क्षेत्रों में दोनों की ग्रह-शक्ति समान है; हर प्रमुख विषय में आपसी संवाद और बराबरी की साझेदारी संबंध की सबसे बड़ी ताकत है।';
    } else if (p1Leads.length >= 4) {
      patternHeadlineHi = `${name1} प्रधान नेतृत्व व ${name2} स्थिर सहयोग`;
      patternDetailHi = `${name1} की प्रबल ग्रह-ऊर्जा अधिकांश घरेलू पहलुओं को दिशा देगी; ${name2} के विचारों को सक्रिय स्थान देने से गृहस्थी में पूर्ण संतुलन बना रहेगा।`;
    } else if (p2Leads.length >= 4) {
      patternHeadlineHi = `${name2} प्रधान नेतृत्व व ${name1} स्थिर सहयोग`;
      patternDetailHi = `${name2} की प्रबल ग्रह-ऊर्जा अधिकांश घरेलू पहलुओं को दिशा देगी; ${name1} के विचारों को सक्रिय स्थान देने से गृहस्थी में पूर्ण संतुलन बना रहेगा।`;
    }

    return {
      name1,
      name2,
      aspects,
      p1Leads,
      p2Leads,
      sharedLeads,
      patternHeadlineHi,
      patternDetailHi,
    };
  }, [person1, person2]);

  return (
    <section
      id="relationship-dynamics"
      aria-labelledby="relationship-dynamics-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5 scroll-mt-24"
    >
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            संबंध गतिशीलता विश्लेषण · Relationship Dynamics (Graha Power Interpretation)
          </p>
          <h3
            id="relationship-dynamics-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            गृहस्थ भूमिका एवं स्वाभाविक नेतृत्व: वित्त, स्वास्थ्य व निर्णय-प्रणाली
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl leading-relaxed">
            दोनों साथियों की षड्बल एवं अष्टकवर्ग ग्रह-शक्ति की व्याख्या से जानें कि दैनिक गृहस्थ जीवन के ५ प्रमुख पहलुओं में कौन स्वाभाविक रूप से पहल करेगा और आपसी सहयोग कैसे सर्वोत्तम रहेगा।
          </p>
        </div>

        <div className="text-xs lg:text-right shrink-0 space-y-0.5">
          <p className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>{analysis.patternHeadlineHi}</span>
          </p>
          <p className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {analysis.name1}: {analysis.p1Leads.length}/5 · {analysis.name2}:{' '}
            {analysis.p2Leads.length}/5 · साझा: {analysis.sharedLeads.length}/5
          </p>
        </div>
      </div>

      {/* Natural Leadership Distribution Strip */}
      <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div>
          <p className="font-semibold text-[#B83B1D] font-mono tabular-nums">
            {analysis.name1} · स्वाभाविक नेतृत्व ({analysis.p1Leads.length}/5)
          </p>
          <p className="mt-1 text-[#1C1814] leading-relaxed">
            {analysis.p1Leads.length > 0
              ? analysis.p1Leads.map((a) => a.titleHi.split(' एवं ')[0]).join(' · ')
              : 'सभी क्षेत्रों में सहयोगी या साझा भूमिका'}
          </p>
        </div>

        <div className="md:border-l md:border-[#E4DDD1] md:pl-4">
          <p className="font-semibold text-[#1B6B46] font-mono tabular-nums">
            {analysis.name2} · स्वाभाविक नेतृत्व ({analysis.p2Leads.length}/5)
          </p>
          <p className="mt-1 text-[#1C1814] leading-relaxed">
            {analysis.p2Leads.length > 0
              ? analysis.p2Leads.map((a) => a.titleHi.split(' एवं ')[0]).join(' · ')
              : 'सभी क्षेत्रों में सहयोगी या साझा भूमिका'}
          </p>
        </div>

        <div className="md:border-l md:border-[#E4DDD1] md:pl-4">
          <p className="font-semibold text-[#8A5A12]">
            साझेदारी प्रकृति (Dynamic Balance)
          </p>
          <p className="mt-1 text-[#645B50] leading-relaxed">
            {analysis.patternDetailHi}
          </p>
        </div>
      </div>

      {/* 5 Core Household Aspects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {analysis.aspects.map((aspect) => {
          const Icon = aspect.icon;
          const leaderColor =
            aspect.leader === 'person1'
              ? 'text-[#B83B1D]'
              : aspect.leader === 'person2'
              ? 'text-[#1B6B46]'
              : 'text-[#8A5A12]';

          return (
            <article
              key={aspect.id}
              className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon
                      className="w-4 h-4 text-[#B83B1D] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-[#1C1814] leading-snug">
                        {aspect.titleHi}
                      </h4>
                      <p className="text-[11px] text-[#645B50]">
                        {aspect.subtitleEn} · {aspect.karakaLabelHi}
                      </p>
                    </div>
                  </div>
                </div>

                <p className={`text-xs font-semibold ${leaderColor}`}>
                  {aspect.leaderLabelHi}
                </p>

                {/* Dual Partner Power Bars */}
                <div className="space-y-1.5 text-[11px] font-mono tabular-nums">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-[#1C1814] truncate">
                        {analysis.name1}
                      </span>
                      <span className="text-[#645B50] shrink-0">
                        <strong className="text-[#B83B1D]">
                          {aspect.person1Score}%
                        </strong>{' '}
                        ({aspect.person1Rupas.toFixed(1)} रूपा)
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#B83B1D] rounded-full"
                        style={{ width: `${aspect.person1Score}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-[#1C1814] truncate">
                        {analysis.name2}
                      </span>
                      <span className="text-[#645B50] shrink-0">
                        <strong className="text-[#1B6B46]">
                          {aspect.person2Score}%
                        </strong>{' '}
                        ({aspect.person2Rupas.toFixed(1)} रूपा)
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1B6B46] rounded-full"
                        style={{ width: `${aspect.person2Score}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#E4DDD1] space-y-1.5 text-xs leading-relaxed">
                <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                  प्रमुख ग्रह: <strong className="text-[#1C1814]">{aspect.dominantGrahaHi}</strong> ·{' '}
                  <span className="font-sans">{aspect.housesLabelHi}</span>
                </p>
                <p className="text-[#1C1814]">{aspect.dynamicSummaryHi}</p>
                <p className="text-[#645B50]">
                  <strong className="font-medium text-[#1B6B46]">सहयोग सूत्र: </strong>
                  {aspect.collaborationTipHi}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
