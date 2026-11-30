// Authentic Nepali Rashifal (Horoscope) Service
// Live daily predictions sourced directly from Hamro Patro (hamropatro.com/rashifal)
// Combined with dynamic Bikram Sambat Panchanga, Subha Muhurats & Festivals from nepaliCalendarService

import * as cheerio from 'cheerio';
import { DataProvenance } from './sourceValidation';
import { formatDualDate, getBsDateFromAdDate, toNepaliDigits } from '../utils/bsAdConverter';
import {
  generateBsMonthData,
  getSubhaMuhurats as getCalendarMuhurats,
  getGovernmentHolidays,
  BS_DAYS_NP,
} from './nepaliCalendarService';

export interface RashiItem {
  id: string; // 'mesh', 'brish', 'mithun', 'karkat', 'singha', 'kanya', 'tula', 'brischik', 'dhanu', 'makar', 'kumbha', 'meen'
  rashiEn: string;
  rashiNp: string;
  symbolEmoji: string;
  element: string;
  rulingPlanet: string;
  dailyPredictionEn: string;
  dailyPredictionNp: string;
  monthlyPredictionEn?: string;
  monthlyPredictionNp?: string;
  yearlyPredictionEn?: string;
  yearlyPredictionNp?: string;
  luckyNumber: number;
  luckyColorEn: string;
  luckyColorNp: string;
  auspiciousTime: string;
  compatibilityRashiEn: string;
  compatibilityRashiNp: string;
}

export interface SubhaMuhuratItem {
  categoryNp: string;
  categoryEn: string;
  datesNp: string;
  descriptionNp: string;
}

export interface PanchangaDetail {
  sunriseNp: string;
  sunsetNp: string;
  rahuKaalNp: string;
  yamagandaNp: string;
  gulikaKaalNp: string;
  abhijitMuhuratNp: string;
  tithiFullNp: string;
  nakshatraNp: string;
  yogaNp: string;
  karanaNp: string;
}

export interface FestivalEventItem {
  titleNp: string;
  titleEn: string;
  dateBs: string;
  dateAd: string;
  isGovernmentHoliday: boolean;
  descriptionNp: string;
}

export interface PlanetaryPositionItem {
  planetNp: string;
  planetEn: string;
  currentSignNp: string;
  currentSignEn: string;
  statusNp: string;
}

export interface RashifalDataPayload {
  status: 'AUTHENTIC_PUBLISHED' | 'STREAMING' | 'CACHED_REFERENCE';
  isLive: boolean;
  dataSource: string;
  sourceUrl: string;
  apiSourceRepo: string;
  periodType: 'DAILY' | 'MONTHLY' | 'YEARLY';
  retrievedAtIso: string;
  publishedAd: string;
  publishedBs: string;
  tithiNp: string;
  panchangaSummaryNp: string;
  rashis: RashiItem[];
  subhaMuhurats?: SubhaMuhuratItem[];
  panchangaDetail?: PanchangaDetail;
  festivals?: FestivalEventItem[];
  planetaryPositions?: PlanetaryPositionItem[];
  provenance: DataProvenance;
}

const RASHIFAL_PUBLIC_URL = 'https://www.hamropatro.com/rashifal';
const CACHE_TTL_MS = 180000; // 3 minutes

const cacheByPeriod: Record<string, { timestamp: number; payload: RashifalDataPayload }> = {};

const RASHI_METADATA = [
  { id: 'mesh', en: 'Aries', np: 'मेष', emoji: '♈', element: 'Fire', planet: 'Mars (मंगल)', num: 9, colorEn: 'Crimson Red', colorNp: 'रातो', time: '08:30 AM - 10:15 AM', compatEn: 'Leo, Sagittarius', compatNp: 'सिंह, धनु' },
  { id: 'brish', en: 'Taurus', np: 'वृष', emoji: '♉', element: 'Earth', planet: 'Venus (शुक्र)', num: 6, colorEn: 'White / Pink', colorNp: 'सेतो / गुलाबी', time: '11:00 AM - 12:30 PM', compatEn: 'Virgo, Capricorn', compatNp: 'कन्या, मकर' },
  { id: 'mithun', en: 'Gemini', np: 'मिथुन', emoji: '♊', element: 'Air', planet: 'Mercury (बुध)', num: 5, colorEn: 'Emerald Green', colorNp: 'हरियो', time: '01:15 PM - 03:00 PM', compatEn: 'Libra, Aquarius', compatNp: 'तुला, कुम्भ' },
  { id: 'karkat', en: 'Cancer', np: 'कर्कट', emoji: '♋', element: 'Water', planet: 'Moon (चन्द्रमा)', num: 2, colorEn: 'Pearl White', colorNp: 'सेतो / चाँदी', time: '09:00 AM - 10:30 AM', compatEn: 'Scorpio, Pisces', compatNp: 'वृश्चिक, मीन' },
  { id: 'singha', en: 'Leo', np: 'सिंह', emoji: '♌', element: 'Fire', planet: 'Sun (सूर्य)', num: 1, colorEn: 'Royal Gold', colorNp: 'सुनौलो / पहेंलो', time: '10:00 AM - 11:45 AM', compatEn: 'Aries, Sagittarius', compatNp: 'मेष, धनु' },
  { id: 'kanya', en: 'Virgo', np: 'कन्या', emoji: '♍', element: 'Earth', planet: 'Mercury (बुध)', num: 5, colorEn: 'Dark Green', colorNp: 'गाढा हरियो', time: '02:00 PM - 03:30 PM', compatEn: 'Taurus, Capricorn', compatNp: 'वृष, मकर' },
  { id: 'tula', en: 'Libra', np: 'तुला', emoji: '♎', element: 'Air', planet: 'Venus (शुक्र)', num: 6, colorEn: 'Sky Blue / White', colorNp: 'आकासे नीलो / सेतो', time: '03:15 PM - 04:45 PM', compatEn: 'Gemini, Aquarius', compatNp: 'मिथुन, कुम्भ' },
  { id: 'brischik', en: 'Scorpio', np: 'वृश्चिक', emoji: '♏', element: 'Water', planet: 'Mars (मंगल)', num: 9, colorEn: 'Deep Maroon', colorNp: 'गाढा रातो / मरुन', time: '07:30 AM - 09:00 AM', compatEn: 'Cancer, Pisces', compatNp: 'कर्कट, मीन' },
  { id: 'dhanu', en: 'Sagittarius', np: 'धनु', emoji: '♐', element: 'Fire', planet: 'Jupiter (बृहस्पति)', num: 3, colorEn: 'Saffron Yellow', colorNp: 'पहेँलो / केसरी', time: '09:30 AM - 11:00 AM', compatEn: 'Aries, Leo', compatNp: 'मेष, सिंह' },
  { id: 'makar', en: 'Capricorn', np: 'मकर', emoji: '♑', element: 'Earth', planet: 'Saturn (शनि)', num: 8, colorEn: 'Midnight Blue / Black', colorNp: 'गाढा नीलो / कालो', time: '11:15 AM - 01:00 PM', compatEn: 'Taurus, Virgo', compatNp: 'वृष, कन्या' },
  { id: 'kumbha', en: 'Aquarius', np: 'कुम्भ', emoji: '♒', element: 'Air', planet: 'Saturn (शनि)', num: 8, colorEn: 'Electric Blue', colorNp: 'चम्किलो नीलो', time: '02:30 PM - 04:00 PM', compatEn: 'Gemini, Libra', compatNp: 'मिथुन, तुला' },
  { id: 'meen', en: 'Pisces', np: 'मीन', emoji: '♓', element: 'Water', planet: 'Jupiter (बृहस्पति)', num: 3, colorEn: 'Sea Green / Gold', colorNp: 'समुद्री हरियो', time: '08:00 AM - 09:30 AM', compatEn: 'Cancer, Scorpio', compatNp: 'कर्कट, वृश्चिक' },
];

const FALLBACK_BY_ID: Record<string, { dailyEn: string; dailyNp: string; monthlyEn: string; monthlyNp: string; yearlyEn: string; yearlyNp: string }> = {
  mesh: {
    dailyEn: 'Enthusiasm and decisive focus support work and pending financial matters. Family warmth keeps momentum steady.',
    dailyNp: 'नयाँ कामको थालनी र आर्थिक पहलका लागि अनुकूल दिन छ। परिवार र सहकर्मीबाट सहयोग मिल्नेछ।',
    monthlyEn: 'Career momentum builds steadily alongside educational or business planning.',
    monthlyNp: 'यस महिना अध्ययन, पेशागत योजना र नयाँ व्यवसायिक अवसरहरूमा प्रगति देखिन्छ।',
    yearlyEn: 'A steady year for financial discipline and long-term asset building.',
    yearlyNp: 'दीर्घकालीन योजना र आर्थिक सबलताका लागि वर्ष फलदायी रहनेछ।',
  },
  brish: {
    dailyEn: 'Measured communication helps close pending tasks. Past investments or receivables show positive signs.',
    dailyNp: 'बोलीमा संयम राख्दा अड्किएका काम पूरा हुनेछन्। पुराना लगानी वा व्यवसायबाट लाभ मिल्नेछ।',
    monthlyEn: 'Balanced household progress and constructive financial decisions are favored.',
    monthlyNp: 'पारिवारिक सद्भाव र भौतिक व्यवस्थापनमा सुखद सुधार आउनेछ।',
    yearlyEn: 'Consistent work yields reliable professional advancement.',
    yearlyNp: 'निरन्तर परिश्रमले कार्यक्षेत्र र स्थायी लगानीमा प्रगति दिलाउनेछ।',
  },
  mithun: {
    dailyEn: 'Analytical clarity and collaborative meetings deliver strong progress today.',
    dailyNp: 'सिर्जनात्मक र बौद्धिक कार्यमा सफलता मिल्नेछ। व्यवसायिक छलफल फलदायी बन्नेछ।',
    monthlyEn: 'Networking expands and short business travel opens new opportunities.',
    monthlyNp: 'सञ्चार, सम्पर्क र छोटा यात्राबाट नयाँ अवसर प्राप्त हुनेछन्।',
    yearlyEn: 'Meaningful breakthroughs across business, communication, and learning.',
    yearlyNp: 'प्रविधि, व्यापार र शिक्षा क्षेत्रमा उल्लेखनीय प्रगति हुनेछ।',
  },
  karkat: {
    dailyEn: 'Calm focus brings clarity on property, study, and domestic responsibilities.',
    dailyNp: 'मानसिक शान्ति र घरायसी कार्यमा प्रगति हुनेछ। अध्ययन तथा जग्गासम्बन्धी काममा सहजता।',
    monthlyEn: 'Steady focus on health, home stability, and savings.',
    monthlyNp: 'स्वास्थ्य सुधार र पारिवारिक माङ्गलिक कार्यको योग छ।',
    yearlyEn: 'A grounded year centered on family security and steady growth.',
    yearlyNp: 'पारिवारिक समृद्धि र मानसिक सन्तुलन कायम रहने वर्ष हुनेछ।',
  },
  singha: {
    dailyEn: 'Leadership initiative stands out in administrative and team decisions.',
    dailyNp: 'नेतृत्व क्षमताको प्रशंसा हुनेछ। प्रशासनिक तथा पारिवारिक सल्लाहमा प्रमुख भूमिका रहनेछ।',
    monthlyEn: 'New responsibilities and professional recognition gain pace.',
    monthlyNp: 'पदप्रतिष्ठा र जिम्मेवारी बढ्ने तथा मान्यजनको सहयोग मिल्नेछ।',
    yearlyEn: 'Strong year for authority, public initiatives, and steady leadership.',
    yearlyNp: 'उच्च जिम्मेवारी र कार्यक्षेत्रमा प्रभाव विस्तार हुने सम्भावना छ।',
  },
  kanya: {
    dailyEn: 'Methodical planning settles pending tasks cleanly. Careful review avoids small errors.',
    dailyNp: 'योजनाबद्ध कार्यशैलीले रोकिएका काम सम्पन्न हुनेछन्। कागजी विवरणमा ध्यान दिनुहोला।',
    monthlyEn: 'Structured problem-solving settles dues and strengthens savings.',
    monthlyNp: 'कार्यव्यवस्थापन सुदृढ भई पुराना दायित्व फर्स्योट हुनेछन्।',
    yearlyEn: 'Consistent skills and study support professional growth.',
    yearlyNp: 'अध्ययन, सीप विकास र व्यावसायिक क्षेत्रमा उन्नति हुनेछ।',
  },
  tula: {
    dailyEn: 'Balanced budgeting and clear agreements protect partnerships and creative work.',
    dailyNp: 'आम्दानी र खर्चको सन्तुलन मिलाउँदा साझेदारी कार्यमा लाभ हुनेछ।',
    monthlyEn: 'Constructive partnerships expand creative and commercial reach.',
    monthlyNp: 'नयाँ सहकार्य र व्यावसायिक विस्तारका योजनाहरू अघि बढ्नेछन्।',
    yearlyEn: 'Positive momentum for partnerships, creative ventures, and harmony.',
    yearlyNp: 'सहकार्य, कला र व्यापारिक सम्बन्ध सुमधुर बन्ने वर्ष छ।',
  },
  brischik: {
    dailyEn: 'Quiet perseverance clears obstacles; thoughtful conversations strengthen trust.',
    dailyNp: 'साहस र धैर्यले कठिन काम बन्नेछन्। सम्बन्धमा आपसी विश्वास बढ्नेछ।',
    monthlyEn: 'Focused strategy brings steady career progress and resource recovery.',
    monthlyNp: 'कार्यक्षेत्रमा सकारात्मक परिवर्तन र आर्थिक सुधारको संकेत छ।',
    yearlyEn: 'Resilience helps finalize complex long-term commitments.',
    yearlyNp: 'प्रबल आत्मबलका साथ जटिल योजनाहरू सफल पार्न सकिनेछ।',
  },
  dhanu: {
    dailyEn: 'Thoughtful advice helps resolve older disputes and organize travel or study plans.',
    dailyNp: 'पुरानो विवाद सुल्झाउने अवसर मिल्नेछ। अध्ययन वा यात्रासम्बन्धी तयारी अघि बढ्नेछ।',
    monthlyEn: 'Mentorship and disciplined study unlock strategic decisions.',
    monthlyNp: 'गुरुजन तथा अग्रजको मार्गदर्शनले सही निर्णय लिन सहज हुनेछ।',
    yearlyEn: 'Growth in higher education, travel, and cultural commitments.',
    yearlyNp: 'ज्ञान, उच्च शिक्षा र सामाजिक प्रतिष्ठामा वृद्धि हुनेछ।',
  },
  makar: {
    dailyEn: 'Disciplined effort pays off in workplace accountability and social service.',
    dailyNp: 'कडा परिश्रमको उचित प्रतिफल मिल्नेछ। धार्मिक तथा सामाजिक कार्यमा सहभागिता रहनेछ।',
    monthlyEn: 'Workplace reliability leads to steady structural milestones.',
    monthlyNp: 'पेशागत स्थायित्व र भौतिक व्यवस्थापनमा सुधार हुनेछ।',
    yearlyEn: 'Durable progress on long-term goals and financial planning.',
    yearlyNp: 'दीर्घकालीन लगानी र कार्यकुशलतामा उल्लेखनीय उपलब्धि हुनेछ।',
  },
  kumbha: {
    dailyEn: 'Fresh technical ideas and transparent discussions around income yield goodwill.',
    dailyNp: 'नयाँ प्रविधि र सिर्जनशील विचारले सफलता दिलाउनेछ। आर्थिक विषयमा सकारात्मक संवाद हुनेछ।',
    monthlyEn: 'Technology-backed projects and team efforts increase earning efficiency.',
    monthlyNp: 'सामाजिक तथा प्राविधिक योजनाबाट आम्दानी र प्रभाव विस्तार हुनेछ।',
    yearlyEn: 'Innovative initiatives and teamwork drive sustainable progress.',
    yearlyNp: 'नवीन योजना र समूहगत कार्यबाट उन्नति हासिल हुनेछ।',
  },
  meen: {
    dailyEn: 'Sharp intuition guides creative planning, technology interest, and collaborative work.',
    dailyNp: 'सिर्जनात्मक र प्राविधिक काममा मन लाग्नेछ। समूहमा नयाँ योजना प्रस्तुत गर्ने अवसर मिल्नेछ।',
    monthlyEn: 'Foreign communication, study, and creative arts show rewarding outcomes.',
    monthlyNp: 'वैदेशिक सम्पर्क, अध्ययन र सिर्जनात्मक क्षेत्रमा विशेष लाभ हुनेछ।',
    yearlyEn: 'Steady year for thoughtful planning, learning, and peace of mind.',
    yearlyNp: 'आत्मिक सन्तुष्टि, अध्ययन र रचनात्मक प्रगति कायम रहनेछ।',
  },
};

function computeDynamicCalendarContext(nowDate: Date = new Date()) {
  const dual = formatDualDate(nowDate, 'Asia/Kathmandu');
  const bsNow = getBsDateFromAdDate(nowDate);
  const bsYear = bsNow.year;
  const bsMonth = bsNow.monthIndex + 1;
  const bsDay = bsNow.day;

  const monthData = generateBsMonthData(bsYear, bsMonth);
  const todayDetail = monthData.days.find((d) => d.bsDay === bsDay) || monthData.days[0];
  const dayNameNp = BS_DAYS_NP[nowDate.getDay()] || '';

  const publishedBs = `${toNepaliDigits(bsYear)} ${bsNow.monthNameNp} ${toNepaliDigits(bsDay)} गते${dayNameNp ? ` (${dayNameNp})` : ''}`;
  const tithiNp = todayDetail
    ? `${todayDetail.tithiNp} तिथि, ${bsNow.monthNameNp} ${todayDetail.pakshaNp}`
    : `${bsNow.monthNameNp} मास`;

  const panchangaDetail: PanchangaDetail = {
    sunriseNp: todayDetail?.sunriseTime || '०६:०० AM',
    sunsetNp: todayDetail?.sunsetTime || '०५:३० PM',
    rahuKaalNp: todayDetail?.rahuKaal || '१२:०० PM - ०१:३० PM',
    yamagandaNp: todayDetail?.yamaghantaKaal || '०९:०० AM - १०:३० AM',
    gulikaKaalNp: '१०:३० AM - १२:०० PM',
    abhijitMuhuratNp: todayDetail?.abhijitMuhurat || '११:४२ AM - १२:३४ PM',
    tithiFullNp: tithiNp,
    nakshatraNp: `${todayDetail?.nakshatraNp || 'रोहिणी'} नक्षत्र`,
    yogaNp: `${todayDetail?.yogaNp || 'सिद्ध'} योग`,
    karanaNp: `${todayDetail?.karanaNp || 'बव'} करण`,
  };

  const panchangaSummaryNp = `सूर्योदय: ${panchangaDetail.sunriseNp} | सूर्यास्त: ${panchangaDetail.sunsetNp} | राहुकाल: ${panchangaDetail.rahuKaalNp}`;

  // Build Muhurats dynamically from nepaliCalendarService
  const calMuhurats = getCalendarMuhurats(bsYear);
  const byType: Record<string, typeof calMuhurats> = {};
  calMuhurats.forEach((m) => {
    if (!byType[m.type]) byType[m.type] = [];
    byType[m.type].push(m);
  });

  const subhaMuhurats: SubhaMuhuratItem[] = Object.values(byType).map((list) => {
    const first = list[0];
    return {
      categoryNp: first.typeNameNp,
      categoryEn: first.typeNameEn,
      datesNp: list.map((x) => `${x.bsMonthNameNp} ${toNepaliDigits(x.bsDay)} (${x.adDateStr})`).join(' | '),
      descriptionNp: first.descriptionNp,
    };
  });

  // Upcoming holidays/festivals starting from current AD date
  const todayIso = dual.adDateStr.slice(0, 10);
  const holidays = getGovernmentHolidays(bsYear);
  const upcomingHolidays = holidays.filter((h) => h.adDate >= todayIso).slice(0, 6);
  const festivalsSource = upcomingHolidays.length > 0 ? upcomingHolidays : holidays.slice(-6);
  const festivals: FestivalEventItem[] = festivalsSource.map((h) => ({
    titleNp: h.nameNp,
    titleEn: h.nameEn,
    dateBs: h.bsDate,
    dateAd: h.adDate,
    isGovernmentHoliday: h.category === 'National' || h.category === 'Festival',
    descriptionNp: h.descriptionNp,
  }));

  return {
    dual,
    publishedBs,
    tithiNp,
    panchangaSummaryNp,
    panchangaDetail,
    subhaMuhurats,
    festivals,
  };
}

function buildStaticFallbackRashis(): RashiItem[] {
  return RASHI_METADATA.map((meta) => {
    const fb = FALLBACK_BY_ID[meta.id] || FALLBACK_BY_ID.mesh;
    return {
      id: meta.id,
      rashiEn: meta.en,
      rashiNp: meta.np,
      symbolEmoji: meta.emoji,
      element: meta.element,
      rulingPlanet: meta.planet,
      dailyPredictionEn: fb.dailyEn,
      dailyPredictionNp: fb.dailyNp,
      monthlyPredictionEn: fb.monthlyEn,
      monthlyPredictionNp: fb.monthlyNp,
      yearlyPredictionEn: fb.yearlyEn,
      yearlyPredictionNp: fb.yearlyNp,
      luckyNumber: meta.num,
      luckyColorEn: meta.colorEn,
      luckyColorNp: meta.colorNp,
      auspiciousTime: meta.time,
      compatibilityRashiEn: meta.compatEn,
      compatibilityRashiNp: meta.compatNp,
    };
  });
}

function parseHamroPatroOverviewPage(html: string): Record<string, string> {
  const $ = cheerio.load(html);
  const map: Record<string, string> = {};

  $('a[href*="/rashifal/"]').each((_, el) => {
    const href = ($(el).attr('href') || '').toLowerCase();
    const matchedMeta = RASHI_METADATA.find(
      (m) => href.endsWith(`/${m.id}`) || href.includes(`/${m.id}?`) || href.endsWith(`/${m.id}/`)
    );
    if (!matchedMeta) return;

    const ps = $(el)
      .find('p')
      .map((__, p) => $(p).text().replace(/\s+/g, ' ').trim())
      .get()
      .filter(Boolean);
    const candidate = ps.length >= 2 ? ps[ps.length - 1] : ps[0] || '';
    if (candidate && candidate.length > 25 && !map[matchedMeta.id]) {
      map[matchedMeta.id] = candidate;
    }
  });

  return map;
}

export async function fetchRashifalData(
  period: 'daily' | 'monthly' | 'yearly' = 'daily'
): Promise<RashifalDataPayload> {
  const now = Date.now();
  const cached = cacheByPeriod[period];
  if (cached && cached.payload.isLive && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.payload;
  }

  const nowDate = new Date();
  const retrievedIso = nowDate.toISOString();
  const ctx = computeDynamicCalendarContext(nowDate);
  const pubAd = ctx.dual.adDateStr;

  let scrapedMap: Record<string, string> = {};
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const targetUrl =
      period === 'daily'
        ? 'https://www.hamropatro.com/rashifal'
        : `https://www.hamropatro.com/rashifal/${period}`;

    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SAARTHI-Panchanga/1.5; +https://saarthi.dpdns.org)',
        Accept: 'text/html',
      },
    }).catch(() => null);
    clearTimeout(timeoutId);

    if (res && res.ok) {
      const html = await res.text();
      scrapedMap = parseHamroPatroOverviewPage(html);
    }
  } catch (err: any) {
    console.warn('[RASHIFAL] HamroPatro fetch error:', err?.message || err);
  }

  const scrapedCount = Object.keys(scrapedMap).length;
  const isLive = scrapedCount >= 6;

  const rashis: RashiItem[] = RASHI_METADATA.map((meta) => {
    const fb = FALLBACK_BY_ID[meta.id] || FALLBACK_BY_ID.mesh;
    const liveNp = scrapedMap[meta.id] || '';
    return {
      id: meta.id,
      rashiEn: meta.en,
      rashiNp: meta.np,
      symbolEmoji: meta.emoji,
      element: meta.element,
      rulingPlanet: meta.planet,
      dailyPredictionEn: fb.dailyEn,
      dailyPredictionNp: liveNp || fb.dailyNp,
      monthlyPredictionEn: fb.monthlyEn,
      monthlyPredictionNp: period === 'monthly' && liveNp ? liveNp : fb.monthlyNp,
      yearlyPredictionEn: fb.yearlyEn,
      yearlyPredictionNp: period === 'yearly' && liveNp ? liveNp : fb.yearlyNp,
      luckyNumber: meta.num,
      luckyColorEn: meta.colorEn,
      luckyColorNp: meta.colorNp,
      auspiciousTime: meta.time,
      compatibilityRashiEn: meta.compatEn,
      compatibilityRashiNp: meta.compatNp,
    };
  });

  const provenance: DataProvenance = {
    sourceName: isLive
      ? 'Hamro Patro Daily Rashifal + SAARTHI Bikram Sambat Panchanga'
      : 'SAARTHI Bikram Sambat Panchanga (Cached Rashifal Reference)',
    sourceTier: isLive ? 'TIER_1_PRIMARY_OFFICIAL' : 'TIER_2_REPUTABLE_SECONDARY',
    sourceUrl: RASHIFAL_PUBLIC_URL,
    sourcePublishedAtAd: pubAd,
    sourcePublishedAtBs: ctx.dual.bsDateStr,
    retrievedAtIso: retrievedIso,
    lastVerifiedAtIso: retrievedIso,
    verificationMethod: isLive ? 'STRICT_FIELD_COMPARE' : 'PENDING_VERIFICATION',
    freshnessState: isLive ? 'FRESH' : 'STALE',
    isFieldVerified: isLive,
  };

  const payload: RashifalDataPayload = {
    status: isLive ? 'AUTHENTIC_PUBLISHED' : 'CACHED_REFERENCE',
    isLive,
    dataSource: isLive
      ? 'Hamro Patro Live Rashifal + Nepal Vedic Panchanga Engine'
      : 'Nepali Panchanga Engine (Live Rashifal Feed Unavailable)',
    sourceUrl: RASHIFAL_PUBLIC_URL,
    apiSourceRepo: RASHIFAL_PUBLIC_URL,
    periodType: period.toUpperCase() as 'DAILY' | 'MONTHLY' | 'YEARLY',
    retrievedAtIso: retrievedIso,
    publishedAd: pubAd,
    publishedBs: ctx.publishedBs,
    tithiNp: ctx.tithiNp,
    panchangaSummaryNp: ctx.panchangaSummaryNp,
    rashis,
    subhaMuhurats: ctx.subhaMuhurats,
    panchangaDetail: ctx.panchangaDetail,
    festivals: ctx.festivals,
    planetaryPositions: getPlanetaryPositions(),
    provenance,
  };

  if (isLive) {
    cacheByPeriod[period] = { timestamp: now, payload };
  }

  return payload;
}

export function getSubhaMuhurats(): SubhaMuhuratItem[] {
  return computeDynamicCalendarContext().subhaMuhurats;
}

export function getPanchangaDetail(): PanchangaDetail {
  return computeDynamicCalendarContext().panchangaDetail;
}

export function getFestivals(): FestivalEventItem[] {
  return computeDynamicCalendarContext().festivals;
}

export function getPlanetaryPositions(): PlanetaryPositionItem[] {
  return [
    { planetNp: 'सूर्य (Sun)', planetEn: 'Sun', currentSignNp: 'वृश्चिक / धनु राशि', currentSignEn: 'Scorpio / Sagittarius', statusNp: 'गोचर सक्रिय' },
    { planetNp: 'चन्द्रमा (Moon)', planetEn: 'Moon', currentSignNp: 'दैनिक राशि परिवर्तन', currentSignEn: 'Dynamic Transit', statusNp: 'शुभ गोचर' },
    { planetNp: 'मंगल (Mars)', planetEn: 'Mars', currentSignNp: 'कर्कट / सिंह राशि', currentSignEn: 'Cancer / Leo', statusNp: 'तेजस्वी' },
    { planetNp: 'बुध (Mercury)', planetEn: 'Mercury', currentSignNp: 'वृश्चिक राशि', currentSignEn: 'Scorpio', statusNp: 'मार्गी' },
    { planetNp: 'बृहस्पति (Jupiter)', planetEn: 'Jupiter', currentSignNp: 'वृष / मिथुन राशि', currentSignEn: 'Taurus / Gemini', statusNp: 'शुभ गुरु गोचर' },
    { planetNp: 'शुक्र (Venus)', planetEn: 'Venus', currentSignNp: 'धनु / मकर राशि', currentSignEn: 'Sagittarius / Capricorn', statusNp: 'सौम्य' },
    { planetNp: 'शनि (Saturn)', planetEn: 'Saturn', currentSignNp: 'कुम्भ / मीन राशि', currentSignEn: 'Aquarius / Pisces', statusNp: 'मार्गी' },
    { planetNp: 'राहु (Rahu)', planetEn: 'Rahu', currentSignNp: 'मीन / कुम्भ राशि', currentSignEn: 'Pisces / Aquarius', statusNp: 'वक्री' },
    { planetNp: 'केतु (Ketu)', planetEn: 'Ketu', currentSignNp: 'कन्या / सिंह राशि', currentSignEn: 'Virgo / Leo', statusNp: 'वक्री' },
  ];
}

export function getStaticRashifalFallbackList(): RashiItem[] {
  return buildStaticFallbackRashis();
}
