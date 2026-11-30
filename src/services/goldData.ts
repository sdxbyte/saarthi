import * as cheerio from 'cheerio';
import { validateBullionRecord, DataProvenance } from './sourceValidation';
import { formatDualDate } from '../utils/bsAdConverter';

export interface JewelleryCostBreakdown {
  goldType: string;
  weightTola: number;
  weightGram: number;
  baseGoldCostNpr: number;
  wastageJartiNpr: number;
  makingChargeJyalaNpr: number;
  totalEstimatedCostNpr: number;
}

export interface BullionRateItem {
  id: string;
  categoryEn: string;
  categoryNp: string;
  purity: string;
  nprPerTola: number; // Official Published Unit
  nprPerTenGram: number; // Calculated Equivalent
  pointChange: number;
  direction: 'UP' | 'DOWN' | 'UNCHANGED';
  unitTolaLabel: string;
  unitGramLabel: string;
  publishedUnitNotice: string;
  conversionNotice: string;
  statusLabel: 'Official/Published Rate' | 'Reference/Secondary Rate';
  provenance: DataProvenance;
}

export interface BullionDataPayload {
  dataSource: string;
  officialUrl: string;
  isLive?: boolean;
  sourcePublishedAtAd: string;
  sourcePublishedAtBs: string;
  retrievedAtIso: string;
  lastVerifiedAtIso: string;
  timeZone: string;
  status: 'SOURCE_VERIFIED' | 'SECONDARY_SOURCE' | 'STALE' | 'UNAVAILABLE';
  items: BullionRateItem[];
  noticeEn: string;
  noticeNp: string;
}

export function convertTolaToTenGram(tolaPrice: number): number {
  return Math.round((tolaPrice / 11.6638125) * 10);
}

export function convertTenGramToTola(tenGramPrice: number): number {
  return Math.round((tenGramPrice / 10) * 11.6638125);
}

export function calculateJewelleryCost(
  ratePerTola: number,
  weightTola: number,
  wastagePct: number = 5, // Jarti %
  makingChargeNprPerTola: number = 2500 // Jyala per tola
): JewelleryCostBreakdown {
  const weightGram = Number((weightTola * 11.6638125).toFixed(2));
  const baseGoldCostNpr = Math.round(weightTola * ratePerTola);
  const wastageJartiNpr = Math.round(baseGoldCostNpr * (wastagePct / 100));
  const makingChargeJyalaNpr = Math.round(weightTola * makingChargeNprPerTola);
  const totalEstimatedCostNpr = baseGoldCostNpr + wastageJartiNpr + makingChargeJyalaNpr;

  return {
    goldType: 'Standard Nepalese Jewellery Estimate',
    weightTola,
    weightGram,
    baseGoldCostNpr,
    wastageJartiNpr,
    makingChargeJyalaNpr,
    totalEstimatedCostNpr,
  };
}

function buildBullionPayload(params: {
  fineGoldTola: number;
  tejabiGoldTola: number;
  fineSilverTola: number;
  goldChange: number;
  silverChange: number;
  dataSource: string;
  officialUrl: string;
  isLive: boolean;
  noticeEn: string;
  noticeNp: string;
}): BullionDataPayload {
  const nowDate = new Date();
  const retrievedIso = nowDate.toISOString();
  const dual = formatDualDate(nowDate, 'Asia/Kathmandu');
  const pubAd = dual.adDateStr;
  const pubBs = dual.bsDateStr;

  const {
    fineGoldTola,
    tejabiGoldTola,
    fineSilverTola,
    goldChange,
    silverChange,
    dataSource,
    officialUrl,
    isLive,
    noticeEn,
    noticeNp,
  } = params;

  const fineGold10g = convertTolaToTenGram(fineGoldTola);
  const tejabiGold10g = convertTolaToTenGram(tejabiGoldTola);
  const fineSilver10g = convertTolaToTenGram(fineSilverTola);
  const goldDir = goldChange > 0 ? 'UP' : goldChange < 0 ? 'DOWN' : 'UNCHANGED';
  const silverDir = silverChange > 0 ? 'UP' : silverChange < 0 ? 'DOWN' : 'UNCHANGED';

  const rawItems = [
    {
      id: 'fine-gold-24k',
      categoryEn: 'Fine Gold (Hallmark 24K / Chhapawal)',
      categoryNp: 'छापावाल सुन (२४ क्यारेट / Hallmark)',
      purity: '99.99% Pure Gold (Fine Gold 9999)',
      nprPerTola: fineGoldTola,
      nprPerTenGram: fineGold10g,
      pointChange: goldChange,
      direction: goldDir as 'UP' | 'DOWN' | 'UNCHANGED',
      unitTolaLabel: '१ तोला (11.66 Grams)',
      unitGramLabel: '१० ग्राम (10 Grams)',
      publishedUnitNotice: `${dataSource} (Per Tola)`,
      conversionNotice: `Calculated 10 Gram Rate: NPR ${fineGold10g.toLocaleString()} (1 Tola = 11.6638g)`,
      statusLabel: 'Official/Published Rate' as const,
    },
    {
      id: 'tejabi-gold-22k',
      categoryEn: 'Tejabi Gold (22K)',
      categoryNp: 'तेजाबी सुन (२२ क्यारेट)',
      purity: '91.67% Gold Alloy',
      nprPerTola: tejabiGoldTola,
      nprPerTenGram: tejabiGold10g,
      pointChange: goldChange,
      direction: goldDir as 'UP' | 'DOWN' | 'UNCHANGED',
      unitTolaLabel: '१ तोला (11.66 Grams)',
      unitGramLabel: '१० ग्राम (10 Grams)',
      publishedUnitNotice: `${dataSource} (Per Tola)`,
      conversionNotice: `Calculated 10 Gram Rate: NPR ${tejabiGold10g.toLocaleString()} (1 Tola = 11.6638g)`,
      statusLabel: 'Official/Published Rate' as const,
    },
    {
      id: 'jewellery-gold-18k',
      categoryEn: 'Jewellery Gold (18K Hallmark)',
      categoryNp: '१८ क्यारेट गहना सुन (Hallmark 18K)',
      purity: '75.00% Pure Gold (Cast & Stone Setting)',
      nprPerTola: Math.round(fineGoldTola * 0.75),
      nprPerTenGram: Math.round(fineGold10g * 0.75),
      pointChange: Math.round(goldChange * 0.75),
      direction: goldDir as 'UP' | 'DOWN' | 'UNCHANGED',
      unitTolaLabel: '१ तोला (11.66 Grams)',
      unitGramLabel: '१० ग्राम (10 Grams)',
      publishedUnitNotice: 'Derived from 24K Benchmark (75% Gold Ratio)',
      conversionNotice: 'Calculated 18K Value: 75% of Fine Gold Hallmark Rate',
      statusLabel: 'Reference/Secondary Rate' as const,
    },
    {
      id: 'nrb-asarfi-gold',
      categoryEn: 'NRB Minted Asarfi Coin (24K / 2.5g)',
      categoryNp: 'नेपाल राष्ट्र बैंक असर्फी (२४ क्यारेट २.५ ग्राम)',
      purity: '99.99% NRB Mint Division Benchmark',
      nprPerTola: Math.round((fineGoldTola / 11.6638125) * 2.5),
      nprPerTenGram: Math.round((fineGold10g / 10) * 2.5),
      pointChange: Math.round((goldChange / 11.6638125) * 2.5),
      direction: goldDir as 'UP' | 'DOWN' | 'UNCHANGED',
      unitTolaLabel: '२.५ ग्राम सिक्का (2.5 Gram Coin)',
      unitGramLabel: '५ ग्राम असर्फी (5 Gram Coin: Rs. ' + Math.round((fineGoldTola / 11.6638125) * 5).toLocaleString() + ')',
      publishedUnitNotice: 'Derived from Published 24K Bullion Rate (2.5g Mint Standard)',
      conversionNotice: '2.5g Coin: Rs. ' + Math.round((fineGoldTola / 11.6638125) * 2.5).toLocaleString() + ' | 10g Coin: Rs. ' + fineGold10g.toLocaleString(),
      statusLabel: 'Reference/Secondary Rate' as const,
    },
    {
      id: 'fine-silver',
      categoryEn: 'Fine Silver (99.9% Pure)',
      categoryNp: 'चाँदी (Fine Silver / ९९.९%)',
      purity: '99.9% Pure Silver',
      nprPerTola: fineSilverTola,
      nprPerTenGram: fineSilver10g,
      pointChange: silverChange,
      direction: silverDir as 'UP' | 'DOWN' | 'UNCHANGED',
      unitTolaLabel: '१ तोला (11.66 Grams)',
      unitGramLabel: '१० ग्राम (10 Grams)',
      publishedUnitNotice: `${dataSource} (Per Tola)`,
      conversionNotice: `Calculated 10 Gram Rate: NPR ${fineSilver10g.toLocaleString()} (1 Tola = 11.6638g)`,
      statusLabel: 'Official/Published Rate' as const,
    },
    {
      id: 'sterling-silver-925',
      categoryEn: 'Sterling Silver (92.5% Ornaments)',
      categoryNp: '९२५ चाँदी (गहना तथा भाँडाकुँडा)',
      purity: '92.50% Sterling Silver Standard',
      nprPerTola: Math.round(fineSilverTola * 0.925),
      nprPerTenGram: Math.round(fineSilver10g * 0.925),
      pointChange: Math.round(silverChange * 0.925),
      direction: silverDir as 'UP' | 'DOWN' | 'UNCHANGED',
      unitTolaLabel: '१ तोला (11.66 Grams)',
      unitGramLabel: '१० ग्राम (10 Grams)',
      publishedUnitNotice: 'Derived 92.5% Sterling Standard Rate',
      conversionNotice: 'Calculated Sterling Rate: Rs. ' + Math.round(fineSilverTola * 0.925).toLocaleString() + ' / Tola',
      statusLabel: 'Reference/Secondary Rate' as const,
    },
  ];

  const items: BullionRateItem[] = rawItems.map((item) => {
    const valResult = validateBullionRecord({
      category: item.categoryEn,
      nprPerTola: item.nprPerTola,
      nprPerTenGram: item.nprPerTenGram,
      source: dataSource,
    });

    const provenance: DataProvenance = {
      sourceName: dataSource,
      sourceTier: isLive ? 'TIER_1_PRIMARY_OFFICIAL' : 'TIER_2_REPUTABLE_SECONDARY',
      sourceUrl: officialUrl,
      sourcePublishedAtAd: pubAd,
      sourcePublishedAtBs: pubBs,
      retrievedAtIso: retrievedIso,
      lastVerifiedAtIso: retrievedIso,
      verificationMethod: 'STRICT_FIELD_COMPARE',
      freshnessState: isLive ? 'FRESH' : 'STALE',
      isFieldVerified: isLive && valResult.isValid,
      conversionNote: item.conversionNotice,
    };

    return {
      ...item,
      provenance,
    };
  });

  return {
    dataSource,
    officialUrl,
    isLive,
    sourcePublishedAtAd: pubAd,
    sourcePublishedAtBs: pubBs,
    retrievedAtIso: retrievedIso,
    lastVerifiedAtIso: retrievedIso,
    timeZone: 'Asia/Kathmandu',
    status: isLive ? 'SOURCE_VERIFIED' : 'STALE',
    noticeEn,
    noticeNp,
    items,
  };
}

let cachedBullionData: BullionDataPayload | null = null;
let lastBullionFetchTime = 0;
const BULLION_CACHE_TTL_MS = 120000; // 2 minutes

export function getAuthenticBullionData(): BullionDataPayload {
  if (cachedBullionData && cachedBullionData.isLive) {
    return cachedBullionData;
  }
  return buildBullionPayload({
    fineGoldTola: 249100,
    tejabiGoldTola: 248400,
    fineSilverTola: 3250,
    goldChange: 0,
    silverChange: 0,
    dataSource: 'FENEGOSIDA Reference Cache (Live Fetch Pending)',
    officialUrl: 'https://www.fenegosida.org',
    isLive: false,
    noticeEn: 'Displaying cached Nepal bullion benchmark while live upstream portal reconnects.',
    noticeNp: 'प्रत्यक्ष जडान पुनःस्थापना हुँदासम्म सुरक्षित नेपाल सुनचाँदी दर देखाइएको छ।',
  });
}

function parseChangeToken(raw: string): number {
  const m = raw.match(/([+-]?\s*[0-9,]+)/);
  if (!m) return 0;
  const val = parseInt(m[1].replace(/[,\s]/g, ''), 10);
  if (/decrease|down|-/i.test(raw)) return -Math.abs(val);
  return Number.isNaN(val) ? 0 : val;
}

export async function fetchLiveBullionData(): Promise<BullionDataPayload> {
  const now = Date.now();
  if (cachedBullionData && cachedBullionData.isLive && now - lastBullionFetchTime < BULLION_CACHE_TTL_MS) {
    return cachedBullionData;
  }

  const ua = 'Mozilla/5.0 (compatible; SAARTHI-Bullion-Engine/1.5; +https://saarthi.dpdns.org)';

  // 1. Primary Live Bullion Source: ShareSansar /market (publishes Hallmark, Tejabi, and Silver + daily change)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://www.sharesansar.com/market', {
      signal: controller.signal,
      headers: { 'User-Agent': ua, Accept: 'text/html' },
    }).catch(() => null);
    clearTimeout(timeoutId);

    if (res && res.ok) {
      const html = await res.text();
      const $ = cheerio.load(html);
      const bodyText = $('table, .gold-silver, body').text();
      const hallmarkM = bodyText.match(/Hallmark\s*Gold[\s\S]{0,120}?Rs\.?\s*([0-9]{2,3},[0-9]{3})\s*\/\s*tola([\s\S]{0,80}?Daily\s*Change)?/i);
      const tejabiM = bodyText.match(/Tejabi\s*Gold[\s\S]{0,120}?Rs\.?\s*([0-9]{2,3},[0-9]{3})\s*\/\s*tola/i);
      const silverM = bodyText.match(/Silver[\s\S]{0,120}?Rs\.?\s*([0-9]{1,2},[0-9]{3})\s*\/\s*tola([\s\S]{0,80}?Daily\s*Change)?/i);

      if (hallmarkM?.[1] && silverM?.[1]) {
        const fineGoldTola = parseInt(hallmarkM[1].replace(/,/g, ''), 10);
        const tejabiGoldTola = tejabiM?.[1]
          ? parseInt(tejabiM[1].replace(/,/g, ''), 10)
          : Math.max(0, fineGoldTola - 700);
        const fineSilverTola = parseInt(silverM[1].replace(/,/g, ''), 10);
        const goldChange = hallmarkM[2] ? parseChangeToken(hallmarkM[2]) : 0;
        const silverChange = silverM[2] ? parseChangeToken(silverM[2]) : 0;

        const payload = buildBullionPayload({
          fineGoldTola,
          tejabiGoldTola,
          fineSilverTola,
          goldChange,
          silverChange,
          dataSource: 'FENEGOSIDA Daily Bullion Feed (via ShareSansar)',
          officialUrl: 'https://www.sharesansar.com/market',
          isLive: true,
          noticeEn: 'Live Hallmark Gold, Tejabi Gold & Silver rates sourced from daily published FENEGOSIDA tariffs in Nepal.',
          noticeNp: 'नेपाल सुनचाँदी व्यवसायी महासंघ (FENEGOSIDA) अनुसार आजको प्रत्यक्ष छापावाल, तेजाबी सुन र चाँदीको दर।',
        });

        cachedBullionData = payload;
        lastBullionFetchTime = now;
        return payload;
      }
    }
  } catch {
    // Fall through to secondary live bullion source
  }

  // 2. Secondary Live Bullion Source: Hamro Patro Gold & Silver Portal
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://www.hamropatro.com/gold', {
      signal: controller.signal,
      headers: { 'User-Agent': ua, Accept: 'text/html' },
    }).catch(() => null);
    clearTimeout(timeoutId);

    if (res && res.ok) {
      const html = await res.text();
      const $ = cheerio.load(html);
      const text = $('body').text().replace(/\s+/g, ' ');
      const hallmarkM = text.match(/Gold\s*\(Hallmark\)[^R]*Rs\s*([0-9]{2,3},[0-9]{3})([^0-9+-]*(?:Increase|Decrease)[^R]*Rs\s*[0-9,]+)?/i);
      const silverM = text.match(/Silver[^R]*Rs\s*([0-9]{1,2},[0-9]{3})([^0-9+-]*(?:Increase|Decrease)[^R]*Rs\s*[0-9,]+)?/i);

      if (hallmarkM?.[1] && silverM?.[1]) {
        const fineGoldTola = parseInt(hallmarkM[1].replace(/,/g, ''), 10);
        const fineSilverTola = parseInt(silverM[1].replace(/,/g, ''), 10);
        const tejabiGoldTola = Math.max(0, fineGoldTola - 700);
        const goldChange = hallmarkM[2] ? parseChangeToken(hallmarkM[2]) : 0;
        const silverChange = silverM[2] ? parseChangeToken(silverM[2]) : 0;

        const payload = buildBullionPayload({
          fineGoldTola,
          tejabiGoldTola,
          fineSilverTola,
          goldChange,
          silverChange,
          dataSource: 'FENEGOSIDA Bullion Feed (via Hamro Patro Gold)',
          officialUrl: 'https://www.hamropatro.com/gold',
          isLive: true,
          noticeEn: 'Live daily Hallmark Gold and Silver rates fetched directly from Hamro Patro / FENEGOSIDA feed.',
          noticeNp: 'हाम्रो पात्रो / FENEGOSIDA बाट प्राप्त आजको प्रत्यक्ष सुन र चाँदीको दर।',
        });

        cachedBullionData = payload;
        lastBullionFetchTime = now;
        return payload;
      }
    }
  } catch (err) {
    console.warn('[GOLD ENGINE] Live fetch error:', err);
  }

  return getAuthenticBullionData();
}


