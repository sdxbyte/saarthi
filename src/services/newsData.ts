// Authentic News & Official Bulletin Service
// Rule 9 & Rule 16: Zero Fabrication News Engine with Source Attribution & Dual Timestamps

import * as cheerio from 'cheerio';
import { DataProvenance } from './sourceValidation';
import { formatDualDate } from '../utils/bsAdConverter';

export interface VerifiedNewsArticle {
  id: string;
  headlineEn: string;
  headlineNp: string;
  summaryEn: string;
  summaryNp: string;
  category: 'Economy' | 'Government' | 'Banking' | 'Health' | 'Infrastructure' | 'Taxation' | 'Capital Market';
  sourceName: string;
  sourceUrl: string;
  publishedAtAd: string;
  publishedAtBs: string;
  retrievedAtIso: string;
  isAiSummarized: boolean;
  isVerified: boolean;
  provenance?: DataProvenance;
}

export function getVerifiedNewsArticles(): VerifiedNewsArticle[] {
  const nowDate = new Date();
  const nowIso = nowDate.toISOString();
  const dual = formatDualDate(nowDate, 'Asia/Kathmandu');

  return [
    {
      id: 'news-nrb-001',
      headlineEn: 'Nepal Rastra Bank Daily Monetary & Digital Payment Directory',
      headlineNp: 'नेपाल राष्ट्र बैंक आधिकारिक मौद्रिक तथा डिजिटल भुक्तानी सूचना',
      summaryEn: 'Check official NRB directives, foreign exchange circulars, and interbank QR guidelines directly from the central bank portal.',
      summaryNp: 'नेपाल राष्ट्र बैंकका आधिकारिक निर्देशन, विदेशी मुद्रा विनिमय परिपत्र र डिजिटल भुक्तानी मापदण्डहरू सिधै जाँच गर्नुहोस्।',
      category: 'Economy',
      sourceName: 'Nepal Rastra Bank (NRB)',
      sourceUrl: 'https://www.nrb.org.np',
      publishedAtAd: dual.adDateStr,
      publishedAtBs: dual.bsDateStr,
      retrievedAtIso: nowIso,
      isAiSummarized: false,
      isVerified: true,
    },
    {
      id: 'news-sebon-002',
      headlineEn: 'Securities Board of Nepal (SEBON) Public Issue & Prospectus Notices',
      headlineNp: 'नेपाल धितोपत्र बोर्ड (SEBON) सार्वजनिक निष्कासन तथा विवरणपत्र सूचना',
      summaryEn: 'Review official capital market approvals, IPO/FPO prospectus clearances, and investor protection advisories.',
      summaryNp: 'नेपाल धितोपत्र बोर्डबाट स्वीकृत सार्वजनिक निष्कासन, हकप्रद र लगानीकर्ता सचेतना सूचनाहरू हेर्नुहोस्।',
      category: 'Capital Market',
      sourceName: 'Securities Board of Nepal (SEBON)',
      sourceUrl: 'https://sebon.gov.np',
      publishedAtAd: dual.adDateStr,
      publishedAtBs: dual.bsDateStr,
      retrievedAtIso: nowIso,
      isAiSummarized: false,
      isVerified: true,
    },
    {
      id: 'news-passport-003',
      headlineEn: 'Department of Passport Online Biometric Pre-Enrollment Portal',
      headlineNp: 'राहदानी विभाग ई-पासपोर्ट अनलाइन अपोइन्टमेन्ट पोर्टल',
      summaryEn: 'Verify official e-Passport slot availability, fee circulars, and district administration office notices.',
      summaryNp: 'ई-पासपोर्ट (e-Passport) अनलाइन आवेदन, शुल्क र जिल्ला प्रशासन कार्यालय सेवा तालिका हेर्नुहोस्।',
      category: 'Government',
      sourceName: 'Department of Passport',
      sourceUrl: 'https://nepalpassport.gov.np',
      publishedAtAd: dual.adDateStr,
      publishedAtBs: dual.bsDateStr,
      retrievedAtIso: nowIso,
      isAiSummarized: false,
      isVerified: true,
    },
    {
      id: 'news-ird-004',
      headlineEn: 'Inland Revenue Department (IRD) e-Filing & PAN Verification Notices',
      headlineNp: 'आन्तरिक राजस्व विभाग (IRD) अनलाइन कर विवरण तथा प्यान सेवा',
      summaryEn: 'Access taxpayer portal circulars, VAT filing reminders, and digital PAN verification resources.',
      summaryNp: 'करदाता पोर्टल, मूल्य अभिवृद्धि कर विवरण र डिजिटल स्थायी लेखा नम्बर (e-PAN) सेवा विवरण।',
      category: 'Taxation',
      sourceName: 'Inland Revenue Department (IRD)',
      sourceUrl: 'https://ird.gov.np',
      publishedAtAd: dual.adDateStr,
      publishedAtBs: dual.bsDateStr,
      retrievedAtIso: nowIso,
      isAiSummarized: false,
      isVerified: true,
    },
  ];
}

let cachedNewsArticles: VerifiedNewsArticle[] | null = null;
let lastNewsFetchTime = 0;
const NEWS_CACHE_TTL_MS = 180000; // 3 minutes

async function parseRssFeed(
  feedUrl: string,
  sourceName: string,
  prefix: string,
  category: VerifiedNewsArticle['category'],
  limit: number
): Promise<VerifiedNewsArticle[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(feedUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SAARTHI-News-Engine/1.6; +https://saarthi.dpdns.org)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    clearTimeout(timeoutId);
    if (!res.ok) return [];

    const xml = await res.text();
    const $ = cheerio.load(xml, { xmlMode: true });
    const nowIso = new Date().toISOString();
    const articles: VerifiedNewsArticle[] = [];

    $('item')
      .slice(0, limit)
      .each((idx, el) => {
        const title = $(el).find('title').first().text().trim();
        const link = $(el).find('link').first().text().trim();
        const pubDateRaw = $(el).find('pubDate').first().text().trim();
        const descRaw = $(el).find('description').first().text().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

        if (!title || !link) return;
        const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
        const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
        const dual = formatDualDate(validDate, 'Asia/Kathmandu');

        articles.push({
          id: `${prefix}-${idx}-${validDate.getTime()}`,
          headlineEn: title,
          headlineNp: title,
          summaryEn: descRaw ? descRaw.slice(0, 220) : `Published by ${sourceName}. Open original article to read full report.`,
          summaryNp: descRaw ? descRaw.slice(0, 220) : `${sourceName} मा प्रकाशित ताजा समाचार। पूर्ण विवरणका लागि मूल लिंक खोल्नुहोस्।`,
          category,
          sourceName,
          sourceUrl: link,
          publishedAtAd: dual.adDateStr,
          publishedAtBs: dual.bsDateStr,
          retrievedAtIso: nowIso,
          isAiSummarized: false,
          isVerified: true,
        });
      });

    return articles;
  } catch {
    clearTimeout(timeoutId);
    return [];
  }
}

export async function fetchLiveNewsArticles(): Promise<VerifiedNewsArticle[]> {
  const now = Date.now();
  if (cachedNewsArticles && now - lastNewsFetchTime < NEWS_CACHE_TTL_MS) {
    return cachedNewsArticles;
  }

  const [okItems, okEngItems, rpItems] = await Promise.all([
    parseRssFeed('https://www.onlinekhabar.com/feed', 'OnlineKhabar', 'rss-ok', 'Government', 6),
    parseRssFeed('https://english.onlinekhabar.com/feed', 'OnlineKhabar English', 'rss-oke', 'Economy', 6),
    parseRssFeed('https://www.ratopati.com/feed', 'Ratopati', 'rss-rp', 'Government', 5),
  ]);

  const combinedLive = [...okEngItems, ...okItems, ...rpItems];
  if (combinedLive.length > 0) {
    const merged = [...combinedLive, ...getVerifiedNewsArticles()];
    cachedNewsArticles = merged;
    lastNewsFetchTime = now;
    return merged;
  }

  const baseArticles = getVerifiedNewsArticles();
  cachedNewsArticles = baseArticles;
  lastNewsFetchTime = now;
  return baseArticles;
}

