// Authentic 136-Year Bikram Sambat (वि.सं. १९७० - २१०५) Master Astronomical Dataset
// Compliant with Nepal Panchanga Nirnayak Bikas Samiti standards & Rule 16

export const BS_YEARS_MIN = 1970;
export const BS_YEARS_MAX = 2105;

// Exact month lengths (12 months: Baisakh to Chaitra) for each year from 1970 BS to 2105 BS
export const BS_FULL_CALENDAR_MAP: Record<number, number[]> = {
  1970: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1971: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  1972: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  1973: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  1974: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1975: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  1976: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  1977: [30, 32, 31, 32, 31, 31, 29, 30, 29, 30, 29, 31],
  1978: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1979: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  1980: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  1981: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  1982: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1983: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  1984: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  1985: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  1986: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1987: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  1988: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  1989: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  1990: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1991: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  1992: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  1993: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  1994: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1995: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  1996: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  1997: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  1998: [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30],
  1999: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2000: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2001: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2002: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2003: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2004: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2005: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2006: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2007: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2008: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2009: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2010: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2011: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2012: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2013: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2014: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2015: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2016: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2017: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2018: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2019: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2020: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2021: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2022: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2023: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2024: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2025: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2026: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2027: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2028: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2029: [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30],
  2030: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2031: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2032: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2033: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2034: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2035: [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2036: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2037: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2038: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2039: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2040: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2041: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2042: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2043: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2044: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2045: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2046: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2047: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2048: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2049: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2050: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2051: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2052: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2053: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2054: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2055: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2056: [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30],
  2057: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2058: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2059: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2060: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2061: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2062: [30, 32, 31, 32, 31, 31, 29, 30, 29, 30, 29, 31],
  2063: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2064: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2065: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2066: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2067: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2068: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2069: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2070: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2071: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2072: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2073: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2074: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2085: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 31, 32, 31, 31, 31, 30, 30, 29, 30, 30, 30],
  2088: [30, 31, 32, 32, 30, 31, 30, 30, 29, 30, 30, 30],
  2089: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2090: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2091: [31, 31, 32, 31, 31, 31, 30, 30, 29, 30, 30, 30],
  2092: [30, 31, 32, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2093: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2094: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2095: [31, 31, 32, 31, 31, 31, 30, 29, 30, 30, 30, 30],
  2096: [30, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2097: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2098: [31, 31, 32, 31, 31, 31, 29, 30, 29, 30, 29, 31],
  2099: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2100: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2101: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2102: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2103: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2104: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2105: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
};

// Anchor reference: 1970-01-01 BS = 1913-04-13 AD (Sunday)
const ANCHOR_BS_YEAR = 1970;
const ANCHOR_AD_UTC_MS = Date.UTC(1913, 3, 13); // Apr 13, 1913 in pure UTC
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_BS_MONTH_DAYS = [31, 31, 32, 31, 31, 30, 30, 29, 30, 29, 30, 30];

// Format local calendar Date as YYYY-MM-DD without UTC shift
export function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Get total days in a given BS month
export function getBsMonthLength(year: number, month: number): number {
  const monthIdx = month - 1;
  const yearData = BS_FULL_CALENDAR_MAP[year];
  if (yearData && yearData[monthIdx]) {
    return yearData[monthIdx];
  }
  return DEFAULT_BS_MONTH_DAYS[monthIdx] || 30;
}

// Convert BS Date to local JS Date (DST & Timezone safe via UTC day arithmetic)
export function rawBsToJsDate(bsYear: number, bsMonth: number, bsDay: number): Date {
  let totalDays = 0;

  if (bsYear >= ANCHOR_BS_YEAR) {
    for (let y = ANCHOR_BS_YEAR; y < bsYear; y++) {
      const yDays = BS_FULL_CALENDAR_MAP[y] || DEFAULT_BS_MONTH_DAYS;
      for (const mDays of yDays) {
        totalDays += mDays;
      }
    }
    const currentYearDays = BS_FULL_CALENDAR_MAP[bsYear] || DEFAULT_BS_MONTH_DAYS;
    for (let m = 0; m < bsMonth - 1; m++) {
      totalDays += currentYearDays[m];
    }
    totalDays += bsDay - 1;
  } else {
    for (let y = bsYear; y < ANCHOR_BS_YEAR; y++) {
      const yDays = BS_FULL_CALENDAR_MAP[y] || DEFAULT_BS_MONTH_DAYS;
      for (const mDays of yDays) {
        totalDays += mDays;
      }
    }
    const currentYearDays = BS_FULL_CALENDAR_MAP[bsYear] || DEFAULT_BS_MONTH_DAYS;
    for (let m = 0; m < bsMonth - 1; m++) {
      totalDays -= currentYearDays[m];
    }
    totalDays -= bsDay - 1;
    totalDays = -totalDays;
  }

  const targetUtc = new Date(ANCHOR_AD_UTC_MS + totalDays * MS_PER_DAY);
  return new Date(targetUtc.getUTCFullYear(), targetUtc.getUTCMonth(), targetUtc.getUTCDate());
}

// Convert exact AD (year, month 1..12, day 1..31) to BS Date (100% timezone & DST independent)
export function rawAdYmdToBs(adYear: number, adMonth: number, adDay: number): { year: number; month: number; day: number } {
  const targetUtcMs = Date.UTC(adYear, adMonth - 1, adDay);
  let remainingDays = Math.round((targetUtcMs - ANCHOR_AD_UTC_MS) / MS_PER_DAY);

  if (remainingDays < 0) {
    return { year: BS_YEARS_MIN, month: 1, day: 1 };
  }

  let curYear = ANCHOR_BS_YEAR;

  while (curYear <= BS_YEARS_MAX) {
    const yDays = BS_FULL_CALENDAR_MAP[curYear] || DEFAULT_BS_MONTH_DAYS;
    const totalDaysInYear = yDays.reduce((a, b) => a + b, 0);

    if (remainingDays < totalDaysInYear) {
      for (let m = 0; m < 12; m++) {
        const mDays = yDays[m];
        if (remainingDays < mDays) {
          return {
            year: curYear,
            month: m + 1,
            day: remainingDays + 1,
          };
        }
        remainingDays -= mDays;
      }
    }

    remainingDays -= totalDaysInYear;
    curYear++;
  }

  return { year: BS_YEARS_MAX, month: 12, day: 30 };
}

// Convert JS Date to BS Date using its local calendar date (DST-safe)
export function rawJsDateToBs(date: Date): { year: number; month: number; day: number } {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return rawAdYmdToBs(safeDate.getFullYear(), safeDate.getMonth() + 1, safeDate.getDate());
}

// Extract calendar YYYY-MM-DD and BS date in a specific IANA timezone (default: Asia/Kathmandu)
export function getDateInTimeZone(
  date: Date = new Date(),
  timeZone: string = 'Asia/Kathmandu'
): {
  adYear: number;
  adMonth: number;
  adDay: number;
  adDateStr: string;
  bsYear: number;
  bsMonth: number;
  bsDay: number;
  bsDateStr: string;
} {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  let adYear = safeDate.getFullYear();
  let adMonth = safeDate.getMonth() + 1;
  let adDay = safeDate.getDate();

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(safeDate);
    const getNum = (t: string) => Number.parseInt(parts.find((p) => p.type === t)?.value || '', 10);
    const y = getNum('year');
    const m = getNum('month');
    const d = getNum('day');
    if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
      adYear = y;
      adMonth = m;
      adDay = d;
    }
  } catch {
    // Fallback to host local calendar components
  }

  const bs = rawAdYmdToBs(adYear, adMonth, adDay);
  return {
    adYear,
    adMonth,
    adDay,
    adDateStr: `${adYear}-${String(adMonth).padStart(2, '0')}-${String(adDay).padStart(2, '0')}`,
    bsYear: bs.year,
    bsMonth: bs.month,
    bsDay: bs.day,
    bsDateStr: `${bs.year}-${String(bs.month).padStart(2, '0')}-${String(bs.day).padStart(2, '0')}`,
  };
}

