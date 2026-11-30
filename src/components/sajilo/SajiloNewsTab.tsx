import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { triggerHaptic } from '../../utils/appFeedback';

interface SajiloNewsTabProps {
  currentLang: 'en' | 'ne';
  devanagariNumerals: boolean;
}

interface LiveNewsItem {
  id: string;
  headlineEn: string;
  headlineNp?: string;
  sourceName: string;
  sourceUrl: string;
  category: string;
  publishedAtBs?: string;
  publishedAtAd?: string;
  summaryEn?: string;
  summaryNp?: string;
}

export const SajiloNewsTab: React.FC<SajiloNewsTabProps> = ({ currentLang }) => {
  const isNe = currentLang === 'ne';
  const [activeCat, setActiveCat] = useState<string>('all');
  const [articles, setArticles] = useState<LiveNewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLiveNews = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/live/news');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      const raw = Array.isArray(json?.data) ? json.data : Array.isArray(json?.articles) ? json.articles : [];
      const mapped: LiveNewsItem[] = raw
        .filter((item: any) => item && (item.headlineEn || item.title))
        .map((item: any, idx: number) => ({
          id: item.id || `news-${idx}`,
          headlineEn: item.headlineEn || item.title || '',
          headlineNp: item.headlineNp || item.titleNp || item.headlineEn || item.title || '',
          sourceName: item.sourceName || item.source || item.publisher || 'Verified Feed',
          sourceUrl: item.sourceUrl || item.url || 'https://nepalnews.com',
          category: String(item.category || 'national').toLowerCase(),
          publishedAtBs: item.publishedAtBs,
          publishedAtAd: item.publishedAtAd || item.publishedAt,
          summaryEn: item.summaryEn || item.summary || '',
          summaryNp: item.summaryNp || item.summaryEn || item.summary || '',
        }));
      setArticles(mapped);
    } catch {
      setErrorMsg(
        isNe
          ? 'आधिकारिक समाचार फिड हाल उपलब्ध छैन।'
          : 'Official news feed is currently unavailable.'
      );
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, [isNe]);

  useEffect(() => {
    void loadLiveNews();
  }, [loadLiveNews]);

  const filteredNews = articles.filter((n) => {
    if (activeCat === 'all') return true;
    const cat = n.category;
    if (activeCat === 'finance') return /fin|econ|bank|market|nepse|biz/.test(cat);
    if (activeCat === 'gov') return /gov|civic|polic|law|notice/.test(cat);
    if (activeCat === 'tech') return /tech|digital|it|science/.test(cat);
    return /nat|gen|nep|daily/.test(cat) || cat === activeCat;
  });

  return (
    <div className="space-y-5">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="font-semibold text-sm sm:text-base text-[#0B1F3A] dark:text-white">
            {isNe ? 'प्रमाणित समाचार तथा सरकारी सूचनाहरू' : 'Verified Nepal News & Official Notices'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {isNe
              ? 'नेपालका विश्वसनीय समाचार र सार्वजनिक निकायका प्रत्यक्ष अपडेटहरू'
              : 'Live articles aggregated from verified Nepal publishers with direct original links'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            void loadLiveNews();
          }}
          disabled={loading}
          className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600 dark:text-blue-400' : ''}`} />
          <span>{isNe ? 'ताजा गर्नुहोस्' : 'Refresh'}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'all', labelEn: 'All News', labelNp: 'सबै समाचार' },
          { id: 'gov', labelEn: 'Govt & Civic', labelNp: 'सरकारी सूचना' },
          { id: 'finance', labelEn: 'Finance & Market', labelNp: 'अर्थतन्त्र' },
          { id: 'national', labelEn: 'National', labelNp: 'राष्ट्रिय' },
          { id: 'tech', labelEn: 'Technology', labelNp: 'प्रविधि' },
        ].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setActiveCat(c.id);
            }}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeCat === c.id
                ? 'bg-[#0B1F3A] dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-[#0F172A] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400'
            }`}
          >
            {isNe ? c.labelNp : c.labelEn}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-2 animate-pulse"
            >
              <div className="h-3 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-amber-200 dark:border-amber-800 flex items-center gap-3 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          {isNe
            ? 'यस श्रेणीमा हाल कुनै समाचार उपलब्ध छैन।'
            : 'No verified news items found in this category right now.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNews.map((article) => (
            <article
              key={article.id}
              className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {article.sourceName}
                  </span>
                  {(article.publishedAtBs || article.publishedAtAd) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {article.publishedAtBs || article.publishedAtAd}
                      </span>
                    </>
                  )}
                </div>

                <h4 className="font-semibold text-sm text-[#0B1F3A] dark:text-white leading-snug">
                  {isNe ? article.headlineNp : article.headlineEn}
                </h4>

                {(article.summaryEn || article.summaryNp) && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {isNe ? article.summaryNp : article.summaryEn}
                  </p>
                )}
              </div>

              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#0B1F3A] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
              >
                <span>{isNe ? 'मूल समाचार पढ्नुहोस्' : 'Read Original'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
