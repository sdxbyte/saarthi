import React, { useState, useEffect } from 'react';
import {
  Compass,
  Calendar,
  Sun,
  Moon,
  RefreshCw,
  ShieldCheck,
  ExternalLink,
  Star,
  Clock,
  Flame,
  Globe,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { triggerHaptic } from '../../utils/appFeedback';

interface RashifalViewProps {
  currentLang: 'en' | 'ne';
}

export const RashifalView: React.FC<RashifalViewProps> = ({ currentLang }) => {
  const isNe = currentLang === 'ne';
  const [activeTab, setActiveTab] = useState<'horoscope' | 'muhurat' | 'panchanga' | 'festivals' | 'planets'>('horoscope');
  const [period, setPeriod] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [selectedRashiId, setSelectedRashiId] = useState<string>('mesh');
  const [rashifalData, setRashifalData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRashifal = async (selectedPeriod: 'daily' | 'monthly' | 'yearly') => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/live/rashifal?period=${selectedPeriod}`);
      if (!res.ok) throw new Error('Failed to load Rashifal data');
      const json = await res.json();
      setRashifalData(json);
    } catch (err: any) {
      setError(err.message || 'Official Rashifal data is currently unavailable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchRashifal(period);
  }, [period]);

  const rashis = rashifalData?.data?.rashis || [];
  const activeRashi = rashis.find((r: any) => r.id === selectedRashiId) || rashis[0];

  const subhaMuhurats = rashifalData?.data?.subhaMuhurats || [];
  const panchangaDetail = rashifalData?.data?.panchangaDetail || {};
  const festivals = rashifalData?.data?.festivals || [];
  const planetaryPositions = rashifalData?.data?.planetaryPositions || [];

  return (
    <div className="space-y-6">
      {/* Dual-Theme Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#163663] text-white p-5 sm:p-7 border border-[#1E3A5F] shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-amber-300 flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{isNe ? 'आधिकारिक राशिफल एवं पञ्चाङ्ग' : 'Official Rashifal & Panchanga'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {isNe ? 'नेपाली पञ्चाङ्ग र राशिफल केन्द्र' : 'Nepali Rashifal & Complete Panchanga'}
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm max-w-2xl">
              {isNe
                ? 'हाम्रो पात्रो र नेपाली पञ्चाङ्गद्वारा १२ राशिको राशिफल, शुभ मुहूर्त, राहुकाल र पर्व सूची।'
                : 'Authentic 12 Rashi readings from Hamro Patro alongside Panchanga timings, Subha Muhurat, and festivals.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              void fetchRashifal(period);
            }}
            disabled={loading}
            className="min-h-[44px] px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-2 self-start md:self-center cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{isNe ? 'ताजा गर्नुहोस्' : 'Refresh'}</span>
          </button>
        </div>

        {/* Sub-section Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'horoscope', labelNp: 'राशिफल', labelEn: 'Horoscope' },
            { id: 'muhurat', labelNp: 'शुभ मुहूर्त', labelEn: 'Subha Muhurat' },
            { id: 'panchanga', labelNp: 'विस्तृत पञ्चाङ्ग', labelEn: 'Full Panchanga' },
            { id: 'festivals', labelNp: 'पर्व र एकादशी', labelEn: 'Festivals' },
            { id: 'planets', labelNp: 'ग्रह स्थिति', labelEn: 'Planets' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setActiveTab(tab.id as any);
              }}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-amber-400 text-[#0B1F3A]'
                  : 'bg-white/10 text-blue-100 hover:bg-white/20'
              }`}
            >
              {isNe ? tab.labelNp : tab.labelEn}
            </button>
          ))}
        </div>

        {rashifalData && (
          <div className="pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>{isNe ? 'मिति:' : 'Date:'}</strong> {rashifalData.data?.publishedBs}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-blue-300 shrink-0" />
              <span>
                <strong>{isNe ? 'तिथि:' : 'Tithi:'}</strong> {rashifalData.data?.tithiNp}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>{isNe ? 'राहुकाल:' : 'Rahu Kaal:'}</strong>{' '}
                {panchangaDetail?.rahuKaalNp || rashifalData.data?.panchangaSummaryNp}
              </span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: HOROSCOPE PREDICTIONS */}
      {activeTab === 'horoscope' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base sm:text-lg font-semibold text-[#0B1F3A] dark:text-white">
              {isNe ? '१२ राशिको राशिफल' : 'Zodiac Horoscope (12 Rashis)'}
            </h3>

            <div className="inline-flex items-center gap-1 bg-white dark:bg-[#0F172A] p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              {(['daily', 'monthly', 'yearly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setPeriod(p);
                  }}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    period === p
                      ? 'bg-[#0B1F3A] dark:bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-white'
                  }`}
                >
                  {p === 'daily'
                    ? isNe ? 'दैनिक' : 'Daily'
                    : p === 'monthly'
                    ? isNe ? 'मासिक' : 'Monthly'
                    : isNe ? 'वार्षिक' : 'Yearly'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
            {rashis.map((rashi: any) => {
              const isSelected = rashi.id === selectedRashiId;
              return (
                <button
                  key={rashi.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedRashiId(rashi.id);
                  }}
                  className={`min-h-[68px] flex flex-col items-center justify-center p-2 rounded-2xl border transition-all cursor-pointer active:scale-95 ${
                    isSelected
                      ? 'bg-[#0B1F3A] dark:bg-blue-600 border-[#0B1F3A] dark:border-blue-500 text-white shadow-sm'
                      : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                  }`}
                >
                  <span className="text-xl mb-1">{rashi.symbolEmoji}</span>
                  <span className="text-xs font-semibold truncate max-w-full">
                    {isNe ? rashi.rashiNp : rashi.rashiEn}
                  </span>
                </button>
              );
            })}
          </div>

          {activeRashi && (
            <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-3xl shrink-0">
                    {activeRashi.symbolEmoji}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-[#0B1F3A] dark:text-white">
                      {isNe ? activeRashi.rashiNp : activeRashi.rashiEn}{' '}
                      <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                        ({isNe ? activeRashi.rashiEn : activeRashi.rashiNp})
                      </span>
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {activeRashi.element} · {activeRashi.rulingPlanet}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs font-mono text-slate-600 dark:text-slate-300">
                  <span>
                    {isNe ? 'शुभ अङ्क:' : 'Lucky No:'}{' '}
                    <strong className="text-[#0B1F3A] dark:text-amber-400">{activeRashi.luckyNumber}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isNe ? 'शुभ रङ्ग:' : 'Color:'}{' '}
                    <strong className="text-[#0B1F3A] dark:text-emerald-400">
                      {isNe ? activeRashi.luckyColorNp : activeRashi.luckyColorEn}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800">
                <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed">
                  {isNe
                    ? period === 'daily'
                      ? activeRashi.dailyPredictionNp
                      : period === 'monthly'
                      ? activeRashi.monthlyPredictionNp || activeRashi.dailyPredictionNp
                      : activeRashi.yearlyPredictionNp || activeRashi.dailyPredictionNp
                    : period === 'daily'
                    ? activeRashi.dailyPredictionEn
                    : period === 'monthly'
                    ? activeRashi.monthlyPredictionEn || activeRashi.dailyPredictionEn
                    : activeRashi.yearlyPredictionEn || activeRashi.dailyPredictionEn}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800 flex items-start gap-3">
                  <Sun className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isNe ? 'उत्तम समय' : 'Auspicious Timing'}
                    </div>
                    <div className="text-sm font-semibold text-[#0B1F3A] dark:text-white mt-0.5">
                      {activeRashi.auspiciousTime}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800 flex items-start gap-3">
                  <Star className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isNe ? 'अनुकूल राशि' : 'Compatible Zodiacs'}
                    </div>
                    <div className="text-sm font-semibold text-[#0B1F3A] dark:text-white mt-0.5">
                      {isNe ? activeRashi.compatibilityRashiNp : activeRashi.compatibilityRashiEn}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SUBHA MUHURAT */}
      {activeTab === 'muhurat' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h3 className="text-lg font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>{isNe ? 'शुभ मुहूर्त तथा विवाह साइत' : 'Subha Muhurat & Marriage Dates'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isNe
                ? 'विवाह, व्रतबन्ध, पास्नी र गृहप्रवेशका शुभ दिनहरू'
                : 'Auspicious dates for marriage, sacred thread ceremonies, weaning, and housewarming.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subhaMuhurats.map((m: any, i: number) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                  {isNe ? m.categoryNp : m.categoryEn}
                </div>
                <div className="text-base font-bold font-mono text-[#0B1F3A] dark:text-white">
                  {m.datesNp}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-800">
                  {m.descriptionNp}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FULL PANCHANGA */}
      {activeTab === 'panchanga' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h3 className="text-lg font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>{isNe ? 'विस्तृत दैनिक पञ्चाङ्ग र राहुकाल' : 'Detailed Panchanga & Rahu Kaal'}</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
              <span className="font-medium text-slate-500 dark:text-slate-400 block">सूर्योदय र सूर्यास्त</span>
              <div className="text-sm font-semibold font-mono text-[#0B1F3A] dark:text-amber-300 mt-1">
                सूर्योदय: {panchangaDetail.sunriseNp} | सूर्यास्त: {panchangaDetail.sunsetNp}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
              <span className="font-medium text-rose-700 dark:text-rose-300 block">राहुकाल (वर्जित समय)</span>
              <div className="text-sm font-semibold font-mono text-rose-800 dark:text-rose-200 mt-1">
                {panchangaDetail.rahuKaalNp}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <span className="font-medium text-emerald-700 dark:text-emerald-300 block">अभिजित मुहूर्त</span>
              <div className="text-sm font-semibold font-mono text-emerald-800 dark:text-emerald-200 mt-1">
                {panchangaDetail.abhijitMuhuratNp}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
              <span className="font-medium text-slate-500 dark:text-slate-400 block">यमगण्ड र गुलिक काल</span>
              <div className="font-mono text-[#0B1F3A] dark:text-slate-200 mt-1">
                यमगण्ड: {panchangaDetail.yamagandaNp}<br />
                गुलिक: {panchangaDetail.gulikaKaalNp}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
              <span className="font-medium text-slate-500 dark:text-slate-400 block">तिथि र नक्षत्र</span>
              <div className="font-semibold text-[#0B1F3A] dark:text-slate-200 mt-1">
                {panchangaDetail.tithiFullNp}<br />
                {panchangaDetail.nakshatraNp}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800">
              <span className="font-medium text-slate-500 dark:text-slate-400 block">योग र करण</span>
              <div className="font-semibold text-[#0B1F3A] dark:text-slate-200 mt-1">
                योग: {panchangaDetail.yogaNp}<br />
                करण: {panchangaDetail.karanaNp}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FESTIVALS */}
      {activeTab === 'festivals' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h3 className="text-lg font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              <span>{isNe ? 'आगामी नेपाली पर्व तथा बिदा' : 'Upcoming Nepali Festivals & Holidays'}</span>
            </h3>
          </div>

          <div className="space-y-3">
            {festivals.map((f: any, i: number) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {isNe ? f.titleNp : f.titleEn}
                    {f.isGovernmentHoliday && (
                      <span className="ml-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                        · {isNe ? 'सार्वजनिक बिदा' : 'Public Holiday'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{f.descriptionNp}</p>
                </div>

                <div className="sm:text-right shrink-0 font-mono">
                  <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">{f.dateBs}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{f.dateAd}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PLANETARY TRANSITS */}
      {activeTab === 'planets' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h3 className="text-lg font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>{isNe ? 'नवग्रह स्थिति र गोचर चक्र' : 'Navagraha Transits & Positions'}</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {planetaryPositions.map((p: any, i: number) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-[#0B1F3A] dark:text-white">{p.planetNp}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{p.planetEn}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">{p.currentSignNp}</div>
                  <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{p.statusNp}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Source Provenance Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{rashifalData?.dataSource || 'HamroPatro & Nepali Panchanga Engine'}</span>
        </div>
        <a
          href={rashifalData?.sourceUrl || 'https://www.hamropatro.com/rashifal'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium min-h-[40px]"
        >
          <span>{isNe ? 'मूल स्रोत हेर्नुहोस्' : 'Open Official Hamro Patro'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
};
