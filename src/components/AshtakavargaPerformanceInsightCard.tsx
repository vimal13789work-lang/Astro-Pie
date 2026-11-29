import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import { HouseSavSummary, HouseStrengthTier } from '../lib/ashtakavarga';

interface AshtakavargaPerformanceInsightCardProps {
  onOpenFullAshtakavarga?: () => void;
}

type InsightFilterId = 'all' | HouseStrengthTier;

interface LifeAreaInsight {
  id: string;
  labelHi: string;
  houses: number[];
  avgBindus: number;
  statusTier: HouseStrengthTier;
  statusLabelHi: string;
  summaryHi: string;
}

const HOUSE_SIMPLE_LIFE_LABEL_HI: Record<number, string> = {
  1: 'व्यक्तित्व, स्वास्थ्य एवं आत्मबल',
  2: 'धन-संचय, वाणी एवं कुटुंब',
  3: 'साहस, प्रयास, कौशल एवं संवाद',
  4: 'गृह-सुख, संपत्ति, माता एवं शांति',
  5: 'बुद्धि, विद्या, संतान एवं रचनात्मकता',
  6: 'स्वास्थ्य अनुशासन, सेवा व प्रतिस्पर्धा',
  7: 'दांपत्य, साझेदारी एवं जनसंपर्क',
  8: 'आयु, गहन शोध एवं रूपांतरण',
  9: 'भाग्य, धर्म, उच्च ज्ञान एवं यात्रा',
  10: 'करियर, कर्मक्षेत्र एवं प्रतिष्ठा',
  11: 'आय, लाभ, मित्र-सहयोग व इच्छा-पूर्ति',
  12: 'आध्यात्मिक शांति, विदेश व संयमित व्यय',
};

function getSimpleHouseInterpretationHi(house: HouseSavSummary): string {
  const area = HOUSE_SIMPLE_LIFE_LABEL_HI[house.houseNumber] ?? house.domainHi;
  if (house.savBindus >= 30) {
    return `${house.savBindus} बिंदुओं का प्रबल ग्रह-समर्थन मिल रहा है — ${area} में स्वाभाविक सुगमता, स्थिर प्रगति और सकारात्मक परिणाम मिलेंगे।`;
  }
  if (house.savBindus >= 25) {
    return `${house.savBindus} बिंदुओं का संतुलित बल है — ${area} में नियमित प्रयास और सही योजना से अच्छे फल प्राप्त होंगे।`;
  }
  return `${house.savBindus} बिंदु दर्शाते हैं कि ${area} में जल्दबाज़ी से बचकर धैर्य, नियमितता और विवेकपूर्ण तैयारी रखने से स्थिरता बढ़ेगी।`;
}

function getTierTextColor(tier: HouseStrengthTier): string {
  if (tier === 'strong') return 'text-[#1B6B46]';
  if (tier === 'balanced') return 'text-[#8A5A12]';
  return 'text-[#B83B1D]';
}

function getTierBarColor(tier: HouseStrengthTier): string {
  if (tier === 'strong') return 'bg-[#1B6B46]';
  if (tier === 'balanced') return 'bg-[#B57B1B]';
  return 'bg-[#B83B1D]';
}

export const AshtakavargaPerformanceInsightCard: React.FC<
  AshtakavargaPerformanceInsightCardProps
> = ({ onOpenFullAshtakavarga }) => {
  const { ashtakavargaReport, kundali } = useUserProfile();
  const [filterTier, setFilterTier] = useState<InsightFilterId>('all');
  const [showAllHouses, setShowAllHouses] = useState<boolean>(false);

  const { lifeAreaInsights, strongestAreasHi, mindfulAreasHi, houseMap } = useMemo(() => {
    const map = new Map<number, HouseSavSummary>();
    for (const h of ashtakavargaReport.houses) {
      map.set(h.houseNumber, h);
    }

    const avgOf = (nums: number[]): number => {
      const vals = nums.map((n) => map.get(n)?.savBindus ?? 28);
      return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
    };

    const resolveTier = (avg: number): { tier: HouseStrengthTier; labelHi: string } => {
      if (avg >= 29.5) return { tier: 'strong', labelHi: 'प्रबल ग्रह-समर्थन' };
      if (avg >= 25.5) return { tier: 'balanced', labelHi: 'संतुलित सहयोग' };
      return { tier: 'effort', labelHi: 'धैर्य व सजग प्रयास' };
    };

    const rawAreas: {
      id: string;
      labelHi: string;
      houses: number[];
      strongMsgHi: string;
      balancedMsgHi: string;
      effortMsgHi: string;
    }[] = [
      {
        id: 'career',
        labelHi: 'करियर, कर्म एवं प्रतिष्ठा',
        houses: [10, 6, 3],
        strongMsgHi:
          'कर्म, पराक्रम और कार्य-अनुशासन के भावों को मजबूत ग्रह-बल प्राप्त है — पेशेवर उन्नति और नेतृत्व अवसर सहजता से बनेंगे।',
        balancedMsgHi:
          'कार्यक्षेत्र में स्थिर और क्रमशः बढ़ती हुई प्रगति के संकेत हैं; नियमित अनुशासन से विश्वसनीय पहचान बनेगी।',
        effortMsgHi:
          'करियर निर्णयों में स्पष्ट योजना और धैर्यपूर्ण निरंतरता रखने से बाधाएँ धीरे-धीरे दूर होंगी।',
      },
      {
        id: 'finance',
        labelHi: 'धन, बचत एवं आर्थिक लाभ',
        houses: [2, 11],
        strongMsgHi:
          'धन और लाभ भावों में श्रेष्ठ बिंदु संयोग है — आय वृद्धि, बचत और दीर्घकालिक संसाधन निर्माण के लिए मजबूत ग्रह-समर्थन है।',
        balancedMsgHi:
          'आर्थिक स्थिति संतुलित है; बजट-अनुशासन और विवेकपूर्ण निवेश से स्थिर समृद्धि बनी रहेगी।',
        effortMsgHi:
          'वित्तीय जोखिम से बचें और छोटे-छोटे नियमित बचत लक्ष्यों पर ध्यान केंद्रित करें।',
      },
      {
        id: 'health',
        labelHi: 'स्वास्थ्य, ऊर्जा एवं आत्मबल',
        houses: [1, 8],
        strongMsgHi:
          'लग्न व आयु भाव का बल उत्तम है — शारीरिक स्फूर्ति, रोग-प्रतिरोधक क्षमता और मानसिक दृढ़ता स्वाभाविक रूप से मजबूत है।',
        balancedMsgHi:
          'स्वास्थ्य व ऊर्जा संतुलित रहती है; नियमित निद्रा, प्राणायाम और सात्विक दिनचर्या से उत्तम ताज़गी रहेगी।',
        effortMsgHi:
          'शरीर व मन को पर्याप्त विश्राम दें; नियमित व्यायाम व हल्के आहार से ऊर्जा-स्तर सशक्त होगा।',
      },
      {
        id: 'relationships',
        labelHi: 'परिवार, गृह-सुख एवं संबंध',
        houses: [4, 7],
        strongMsgHi:
          'गृह-सुख और साझेदारी भाव को प्रबल बिंदु प्राप्त हैं — पारिवारिक सौहार्द, आवास-सुख व आपसी सहयोग अत्यंत अनुकूल है।',
        balancedMsgHi:
          'घर और संबंधों में मधुर संतुलन बना रहेगा; पारदर्शी संवाद से विश्वास और गहरा होगा।',
        effortMsgHi:
          'संबंधों में धैर्यपूर्ण श्रवण और अपेक्षाओं में संतुलन रखने से पारिवारिक शांति सुदृढ़ होगी।',
      },
      {
        id: 'wisdom',
        labelHi: 'विद्या, भाग्य एवं मानसिक शांति',
        houses: [5, 9, 12],
        strongMsgHi:
          'त्रिकोण व शांति भावों का बल श्रेष्ठ है — उच्च अध्ययन, रचनात्मक बुद्धि, सौभाग्य और आंतरिक शांति का प्रबल सहयोग है।',
        balancedMsgHi:
          'सीखने, स्वाध्याय और सकारात्मक दृष्टिकोण से समय के साथ भाग्य का सहज सहयोग बढ़ता रहेगा।',
        effortMsgHi:
          'प्रतिदिन थोड़ा समय मौन ध्यान, पठन और गुरुजन/अनुभवी सलाह को देने से स्पष्टता आएगी।',
      },
    ];

    const insights: LifeAreaInsight[] = rawAreas.map((area) => {
      const avg = avgOf(area.houses);
      const { tier, labelHi } = resolveTier(avg);
      const summaryHi =
        tier === 'strong'
          ? area.strongMsgHi
          : tier === 'balanced'
          ? area.balancedMsgHi
          : area.effortMsgHi;
      return {
        id: area.id,
        labelHi: area.labelHi,
        houses: area.houses,
        avgBindus: avg,
        statusTier: tier,
        statusLabelHi: labelHi,
        summaryHi,
      };
    });

    const sorted = [...insights].sort((a, b) => b.avgBindus - a.avgBindus);
    const strongest = sorted.slice(0, 2).map((a) => a.labelHi);
    const mindful = sorted
      .filter((a) => a.statusTier === 'effort')
      .map((a) => a.labelHi);

    return {
      lifeAreaInsights: insights,
      strongestAreasHi: strongest,
      mindfulAreasHi: mindful,
      houseMap: map,
    };
  }, [ashtakavargaReport.houses]);

  const filteredHouses = useMemo(() => {
    if (filterTier === 'all') return ashtakavargaReport.houses;
    return ashtakavargaReport.houses.filter((h) => h.tier === filterTier);
  }, [ashtakavargaReport.houses, filterTier]);

  const displayedHouses = showAllHouses ? filteredHouses : filteredHouses.slice(0, 6);

  return (
    <article
      id="ashtakavarga-performance-insight"
      aria-labelledby="ashtakavarga-insight-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Archival Card Header */}
      <div className="px-5 sm:px-7 py-5 border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>सर्वाष्टकवर्ग बिंदु व्याख्या · कुल ३३७ बिंदुओं का सरल जीवन-क्षेत्र सार</span>
          </p>
          <h3
            id="ashtakavarga-insight-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            अष्टकवर्ग प्रदर्शन अंतर्दृष्टि — किस जीवन क्षेत्र को मिल रहा है प्रबल ग्रह-समर्थन?
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#645B50] shrink-0">
          <span>
            प्रबल भाव (30+):{' '}
            <strong className="font-mono tabular-nums text-[#1B6B46]">
              {ashtakavargaReport.strongHouses.length}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            संतुलित (25–29):{' '}
            <strong className="font-mono tabular-nums text-[#8A5A12]">
              {ashtakavargaReport.balancedHouses.length}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            सजग क्षेत्र (≤24):{' '}
            <strong className="font-mono tabular-nums text-[#B83B1D]">
              {ashtakavargaReport.effortHouses.length}
            </strong>
          </span>
        </div>
      </div>

      {/* Plain-Hindi Executive Summary Strip */}
      <div className="px-5 sm:px-7 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex items-start gap-3">
        <Compass className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-sm leading-relaxed text-[#352F29]">
          <strong className="text-[#1C1814] font-semibold">
            {kundali.lagnaRashiNameHi} लग्न त्वरित सार:
          </strong>{' '}
          आपके कुल <span className="font-mono tabular-nums font-medium">337</span> सर्वाष्टकवर्ग बिंदुओं के आधार पर{' '}
          <strong className="text-[#1B6B46] font-semibold">
            {strongestAreasHi.join(' और ')}
          </strong>{' '}
          को वर्तमान में सर्वाधिक ग्रह-समर्थन प्राप्त है।{' '}
          {mindfulAreasHi.length > 0 ? (
            <>
              वहीं{' '}
              <strong className="text-[#B83B1D] font-medium">
                {mindfulAreasHi.join(', ')}
              </strong>{' '}
              में नियमित योजना और धैर्यपूर्ण प्रयास रखने से संतुलित परिणाम मिलेंगे।
            </>
          ) : (
            <>समस्त प्रमुख जीवन क्षेत्रों में संतुलित और स्थिर ग्रह-सहयोग विद्यमान है।</>
          )}{' '}
          {ashtakavargaReport.incomeVsExpenseHi}
        </p>
      </div>

      <div className="p-5 sm:p-7 space-y-6">
        {/* 5 Core Life-Area Support Grid */}
        <div>
          <div className="flex items-center gap-2 mb-3.5">
            <Layers className="w-4 h-4 text-[#1B6B46] shrink-0" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-[#1C1814]">
              पाँच प्रमुख जीवन क्षेत्रों पर ग्रह-बल का सरल सारांश
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {lifeAreaInsights.map((area) => {
              const barWidth = Math.min(100, Math.max(18, Math.round((area.avgBindus / 40) * 100)));
              return (
                <div
                  key={area.id}
                  className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-sm font-semibold text-[#1C1814] leading-snug">
                        {area.labelHi}
                      </h5>
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${getTierTextColor(
                          area.statusTier
                        )}`}
                      >
                        {area.statusLabelHi}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#645B50]">
                      <span>
                        संबद्ध भाव:{' '}
                        <span className="font-mono tabular-nums text-[#1C1814]">
                          {area.houses
                            .map((n) => `भा.${n} (${houseMap.get(n)?.savBindus ?? '—'})`)
                            .join(' · ')}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#1C1814] shrink-0">
                        औसत {area.avgBindus}
                      </span>
                    </div>

                    <div className="h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getTierBarColor(area.statusTier)}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#463F37]">
                    {area.summaryHi}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* House-by-House Simple Bindu Interpretation List */}
        <div className="pt-5 border-t border-[#E4DDD1] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-[#1C1814]">
                प्रत्येक भाव (१ से १२) का कुल बिंदु एवं सरल हिंदी फल
              </h4>
              <p className="text-xs text-[#645B50] mt-0.5">
                पराशरी मानक: २८+ बिंदु शुभ समर्थन · ३०+ प्रबल सहयोग · २४ या कम में संयमित प्रयास
              </p>
            </div>

            <div
              role="group"
              aria-label="भाव बल श्रेणी फ़िल्टर"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'all', labelHi: 'सभी १२ भाव' },
                  { id: 'strong', labelHi: 'प्रबल (30+)' },
                  { id: 'balanced', labelHi: 'संतुलित (25–29)' },
                  { id: 'effort', labelHi: 'ध्यान योग्य (≤24)' },
                ] as { id: InsightFilterId; labelHi: string }[]
              ).map((f) => {
                const active = filterTier === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFilterTier(f.id);
                      setShowAllHouses(true);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                        : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                    }`}
                  >
                    {f.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredHouses.length === 0 ? (
            <p className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-xs text-[#645B50]">
              इस श्रेणी में कोई भाव नहीं है — आपकी कुंडली में अन्य श्रेणियों में संतुलन है।
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedHouses.map((house) => (
                <div
                  key={house.houseNumber}
                  className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1C1814]">
                      भाव{' '}
                      <span className="font-mono tabular-nums">{house.houseNumber}</span> ·{' '}
                      {house.titleHi}
                      <span className="font-normal text-[#645B50]"> ({house.rashiNameHi})</span>
                    </p>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${getTierTextColor(
                        house.tier
                      )}`}
                    >
                      {house.savBindus} बिंदु · {house.tierLabelHi}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#463F37]">
                    {getSimpleHouseInterpretationHi(house)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Expand / Collapse All 12 Houses + Link to Full Matrix */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {filteredHouses.length > 6 ? (
              <button
                type="button"
                onClick={() => setShowAllHouses((prev) => !prev)}
                className="text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer"
              >
                {showAllHouses
                  ? 'संक्षिप्त दृश्य (शीर्ष ६ भाव दिखाएँ)'
                  : `शेष ${filteredHouses.length - 6} भावों का सरल फल भी देखें`}
              </button>
            ) : (
              <span />
            )}

            {onOpenFullAshtakavarga && (
              <button
                type="button"
                onClick={onOpenFullAshtakavarga}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>संपूर्ण भिन्नाष्टकवर्ग व ३३७-बिंदु तालिका खोलें</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
