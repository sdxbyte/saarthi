import { useState, useEffect } from 'react';
import { rawAdYmdToBs, rawJsDateToBs } from '../services/nepaliCalendarFullData';

// IANA Time Zone catalog for major global regions
export interface TimeZoneOption {
  iana: string;
  label: string;
  flag: string;
}

export const SUPPORTED_TIMEZONES: TimeZoneOption[] = [
  { iana: 'Asia/Kathmandu', label: 'Nepal (NPT - GMT+5:45)', flag: '🇳🇵' },
  { iana: 'Asia/Kolkata', label: 'India (IST - GMT+5:30)', flag: '🇮🇳' },
  { iana: 'Asia/Dubai', label: 'UAE / Dubai (GST - GMT+4:00)', flag: '🇦🇪' },
  { iana: 'Asia/Qatar', label: 'Qatar / Doha (AST - GMT+3:00)', flag: '🇶🇦' },
  { iana: 'Asia/Riyadh', label: 'Saudi Arabia (AST - GMT+3:00)', flag: '🇸🇦' },
  { iana: 'Asia/Kuala_Lumpur', label: 'Malaysia (MYT - GMT+8:00)', flag: '🇲🇾' },
  { iana: 'Asia/Singapore', label: 'Singapore (SGT - GMT+8:00)', flag: '🇸🇬' },
  { iana: 'Asia/Tokyo', label: 'Japan (JST - GMT+9:00)', flag: '🇯🇵' },
  { iana: 'Asia/Seoul', label: 'South Korea (KST - GMT+9:00)', flag: '🇰🇷' },
  { iana: 'Europe/London', label: 'United Kingdom (GMT/BST)', flag: '🇬🇧' },
  { iana: 'Europe/Paris', label: 'Europe (CET/CEST)', flag: '🇪🇺' },
  { iana: 'America/New_York', label: 'USA Eastern (EST/EDT)', flag: '🇺🇸' },
  { iana: 'America/Los_Angeles', label: 'USA Pacific (PST/PDT)', flag: '🇺🇸' },
  { iana: 'Australia/Sydney', label: 'Australia Sydney (AEST/AEDT)', flag: '🇦🇺' },
  { iana: 'UTC', label: 'Coordinated Universal Time (UTC)', flag: '🌐' },
];

// Nepali Month Names in Nepali & English
export const BS_MONTHS_NP = [
  'बैशाख', 'जेठ', 'असार', 'श्रावण', 'भदौ', 'असोज', 
  'कार्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'
];

export const BS_MONTHS_EN = [
  'Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'
];

export const BS_WEEKDAYS_NP = ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहीबार', 'शुक्रबार', 'शनिबार'];
export const BS_WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Nepali Public Holidays & Major Festivals Database
export interface NepaliEvent {
  bsDate: string; // e.g. "2083-06-03"
  adDate: string; // e.g. "2026-09-19"
  nameNp: string;
  nameEn: string;
  type: 'festival' | 'national_holiday' | 'civic_day';
}

export const NEPAL_HOLIDAYS_CATALOG: NepaliEvent[] = [
  { bsDate: '2083-01-01', adDate: '2026-04-14', nameNp: 'नयाँ वर्ष (२०८३)', nameEn: 'Nepali New Year 2083', type: 'national_holiday' },
  { bsDate: '2083-01-18', adDate: '2026-05-01', nameNp: 'अन्तर्राष्ट्रिय मजदुर दिवस', nameEn: 'International Labour Day', type: 'civic_day' },
  { bsDate: '2083-01-28', adDate: '2026-05-11', nameNp: 'बुद्ध जयन्ती', nameEn: 'Buddha Jayanti & Ubhauli', type: 'festival' },
  { bsDate: '2083-02-15', adDate: '2026-05-29', nameNp: 'गणतन्त्र दिवस', nameEn: 'Republic Day of Nepal', type: 'national_holiday' },
  { bsDate: '2083-05-03', adDate: '2026-08-19', nameNp: 'श्री कृष्ण जन्माष्टमी', nameEn: 'Shree Krishna Janmashtami', type: 'festival' },
  { bsDate: '2083-05-18', adDate: '2026-09-03', nameNp: 'हरितालिका तीज', nameEn: 'Haritalika Teej (Women Holiday)', type: 'festival' },
  { bsDate: '2083-06-03', adDate: '2026-09-19', nameNp: 'संविधान दिवस', nameEn: 'Constitution Day of Nepal', type: 'national_holiday' },
  { bsDate: '2083-06-25', adDate: '2026-10-11', nameNp: 'घटस्थापना (दशैं आरम्भ)', nameEn: 'Ghatasthapana (Dashain Begins)', type: 'festival' },
  { bsDate: '2083-06-29', adDate: '2026-10-15', nameNp: 'विजया दशमी (महान दशैं)', nameEn: 'Vijaya Dashami (Main Dashain)', type: 'festival' },
  { bsDate: '2083-07-22', adDate: '2026-11-08', nameNp: 'लक्ष्मी पूजा (तिहार)', nameEn: 'Laxmi Puja (Tihar)', type: 'festival' },
  { bsDate: '2083-07-24', adDate: '2026-11-10', nameNp: 'भाइटीका (तिहार)', nameEn: 'Bhai Tika (Tihar)', type: 'festival' },
  { bsDate: '2083-07-29', adDate: '2026-11-15', nameNp: 'छठ पर्व', nameEn: 'Chhath Parva', type: 'festival' },
  { bsDate: '2083-11-07', adDate: '2027-02-19', nameNp: 'राष्ट्रिय प्रजातन्त्र दिवस', nameEn: 'National Democracy Day', type: 'national_holiday' },
  { bsDate: '2083-11-21', adDate: '2027-03-05', nameNp: 'महाशिवरात्री', nameEn: 'Maha Shivaratri', type: 'festival' },
  { bsDate: '2083-12-08', adDate: '2027-03-22', nameNp: 'फागु पूर्णिमा (होली)', nameEn: 'Fagu Purnima (Holi)', type: 'festival' },
];

// Helper: Convert digits to Nepali
export function toNepaliDigits(numStr: string | number): string {
  const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return numStr
    .toString()
    .split('')
    .map((char) => (char >= '0' && char <= '9' ? nepaliDigits[parseInt(char, 10)] : char))
    .join('');
}

// Bikram Sambat (BS) Date Calculation from AD
export function getBsDateFromAdDate(date: Date = new Date()): {
  year: number;
  monthIndex: number; // 0-11
  monthNameNp: string;
  monthNameEn: string;
  day: number;
  weekdayNp: string;
  weekdayEn: string;
  bsDateStr: string;   // e.g. "2083-04-22"
  bsDateFormattedNp: string; // "वि.सं. २०८३ श्रावण २२"
  bsDateFormattedEn: string; // "BS 2083 Shrawan 22"
} {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const bs = rawJsDateToBs(safeDate);
  const year = bs.year;
  const monthIndex = bs.month - 1;
  const day = bs.day;

  const dayOfWeek = safeDate.getDay();
  const monthNameNp = BS_MONTHS_NP[monthIndex % 12] || 'श्रावण';
  const monthNameEn = BS_MONTHS_EN[monthIndex % 12] || 'Shrawan';
  const weekdayNp = BS_WEEKDAYS_NP[dayOfWeek];
  const weekdayEn = BS_WEEKDAYS_EN[dayOfWeek];

  const mPadded = String(monthIndex + 1).padStart(2, '0');
  const dPadded = String(day).padStart(2, '0');
  const bsDateStr = `${year}-${mPadded}-${dPadded}`;

  const bsDateFormattedNp = `वि.सं. ${toNepaliDigits(year)} ${monthNameNp} ${toNepaliDigits(day)} (${weekdayNp})`;
  const bsDateFormattedEn = `BS ${year} ${monthNameEn} ${day} (${weekdayEn.substring(0, 3)})`;

  return {
    year,
    monthIndex,
    monthNameNp,
    monthNameEn,
    day,
    weekdayNp,
    weekdayEn,
    bsDateStr,
    bsDateFormattedNp,
    bsDateFormattedEn,
  };
}

// Master Global Time & Calendar Snapshot Data Structure
export interface TimeCalendarState {
  timestampMs: number;
  isoString: string;
  utcString: string;
  unixTimestampSec: number;
  
  // AD Date Info
  adYear: number;
  adMonth: number;
  adDay: number;
  adDateIso: string; // YYYY-MM-DD
  adDateFormatted: string; // e.g. "6 Aug 2026 (Thu)"
  adWeekday: string;

  // BS Date Info
  bsYear: number;
  bsMonthNameNp: string;
  bsMonthNameEn: string;
  bsDay: number;
  bsDateIso: string; // e.g. "2083-04-22"
  bsFormattedNp: string;
  bsFormattedEn: string;

  // Time & Zone Info
  time12h: string; // "03:15:42 PM"
  time24h: string; // "15:15:42"
  timeZoneIana: string;
  gmtOffsetStr: string;
  tzAbbrev: string;
  countryName: string;
  flag: string;
  isDstActive: boolean;

  // Nepal Holiday lookup if applicable
  todayFestival?: NepaliEvent | null;

  // Global Time Synchronization Metadata (Rule 1)
  lastSyncTime?: string;
  nextSyncTime?: string;
  syncStatus?: 'synchronized' | 'syncing' | 'error';
  syncErrorText?: string | null;
}

// Helper to extract localized date components for a specific IANA timeZone
export function getLocalizedDateParts(date: Date, timeZone: string = 'Asia/Kathmandu') {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '';

    const parsedYear = Number.parseInt(getPart('year'), 10);
    const parsedMonth = Number.parseInt(getPart('month'), 10);
    const parsedDay = Number.parseInt(getPart('day'), 10);
    const parsedHour = Number.parseInt(getPart('hour'), 10);
    const parsedMinute = Number.parseInt(getPart('minute'), 10);
    const parsedSecond = Number.parseInt(getPart('second'), 10);

    const year = Number.isFinite(parsedYear) ? parsedYear : date.getUTCFullYear();
    const month = Number.isFinite(parsedMonth) ? parsedMonth : date.getUTCMonth() + 1;
    const day = Number.isFinite(parsedDay) ? parsedDay : date.getUTCDate();
    const hour = Number.isFinite(parsedHour) ? parsedHour % 24 : date.getUTCHours();
    const minute = Number.isFinite(parsedMinute) ? parsedMinute : date.getUTCMinutes();
    const second = Number.isFinite(parsedSecond) ? parsedSecond : date.getUTCSeconds();
    const weekday = getPart('weekday') || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getUTCDay()];
    
    const monthsEnShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthShort = monthsEnShort[(month - 1) % 12] || 'Aug';

    return { year, month, day, hour, minute, second, weekday, monthShort };
  } catch (e) {
    const monthsEnShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
      weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()],
      monthShort: monthsEnShort[date.getMonth()],
    };
  }
}

// Accurate Timezone Offset, Abbreviation, Country & Flag details generator
export function getTimezoneOffsetAndDetails(date: Date, timeZone: string) {
  const matchOption = SUPPORTED_TIMEZONES.find((t) => t.iana === timeZone);
  let flag = matchOption?.flag || '🌐';
  let countryName = 'Nepal';
  if (matchOption) {
    countryName = matchOption.label.split('(')[0].trim().replace(/\s*\/.*$/, '');
  } else {
    const parts = timeZone.split('/');
    countryName = (parts[1] || parts[0]).replace(/_/g, ' ');
  }

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
      hour12: false,
    }).formatToParts(date);
    
    let tzAbbrev = parts.find((p) => p.type === 'timeZoneName')?.value || '';
    if (timeZone === 'Asia/Kathmandu') tzAbbrev = 'NPT';
    else if (timeZone === 'Asia/Qatar' || timeZone === 'Asia/Riyadh') tzAbbrev = 'AST';
    else if (timeZone === 'Asia/Kolkata') tzAbbrev = 'IST';
    else if (timeZone === 'Asia/Dubai') tzAbbrev = 'GST';
    else if (timeZone === 'Asia/Kuala_Lumpur' || timeZone === 'Asia/Singapore') tzAbbrev = 'SGT';
    else if (timeZone === 'Asia/Tokyo') tzAbbrev = 'JST';

    const utcFormat = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
      hour12: false
    });
    const tzFormat = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
      hour12: false
    });

    const getValues = (formatter: Intl.DateTimeFormat) => {
      const p = formatter.formatToParts(date);
      const val = (type: string) => parseInt(p.find((x) => x.type === type)?.value || '0', 10);
      return {
        year: val('year'),
        month: val('month'),
        day: val('day'),
        hour: val('hour') % 24,
        minute: val('minute'),
        second: val('second')
      };
    };

    const utc = getValues(utcFormat);
    const tz = getValues(tzFormat);

    const utcUtcMs = Date.UTC(utc.year, utc.month - 1, utc.day, utc.hour, utc.minute, utc.second);
    const tzUtcMs = Date.UTC(tz.year, tz.month - 1, tz.day, tz.hour, tz.minute, tz.second);

    const diffMinutes = Math.round((tzUtcMs - utcUtcMs) / (60 * 1000));
    const sign = diffMinutes >= 0 ? '+' : '-';
    const absMin = Math.abs(diffMinutes);
    const hrs = String(Math.floor(absMin / 60)).padStart(2, '0');
    const mins = String(absMin % 60).padStart(2, '0');
    const gmtOffsetStr = `GMT${sign}${hrs}:${mins}`;

    return { gmtOffsetStr, tzAbbrev, countryName, flag };
  } catch (e) {
    return { gmtOffsetStr: 'GMT+05:45', tzAbbrev: 'NPT', countryName: 'Nepal', flag: '🇳🇵' };
  }
}

// Canonical UTC ISO 8601 formatting for backend/database/audit storage
export function formatToCanonicalUtc(input?: Date | string | number): string {
  if (!input) return new Date().toISOString();
  const d = input instanceof Date ? input : new Date(input);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

// Primary Generator Function for Centralized Time & Calendar State
export function getCurrentTimeCalendarState(
  customDate?: Date,
  timeZone: string = 'Asia/Kathmandu',
  use24HourClock: boolean = false,
  syncMeta?: { lastSyncTime?: string; nextSyncTime?: string; syncStatus?: 'synchronized' | 'syncing' | 'error'; syncErrorText?: string | null }
): TimeCalendarState {
  const date =
    customDate && !Number.isNaN(customDate.getTime()) ? customDate : new Date();
  const timestampMs = date.getTime();
  const isoString = date.toISOString(); // Internal UTC canonical format!
  const utcString = date.toUTCString();  // Internal UTC string!
  const unixTimestampSec = Math.floor(timestampMs / 1000);

  // Localized AD Calculation based on target timeZone
  const localParts = getLocalizedDateParts(date, timeZone);
  const adYear = localParts.year;
  const adMonth = localParts.month;
  const adDay = localParts.day;
  const adWeekday = localParts.weekday;
  const adMonthStr = localParts.monthShort;
  const adDateIso = `${adYear}-${String(adMonth).padStart(2, '0')}-${String(adDay).padStart(2, '0')}`;
  const adDateFormatted = `${adDay} ${adMonthStr} ${adYear} (${adWeekday})`;

  // BS Calculation derived directly from localized AD calendar components (DST-safe)
  const bsExact = rawAdYmdToBs(adYear, adMonth, adDay);
  const localizedAdDateObj = new Date(adYear, adMonth - 1, adDay);
  const weekdayIdx = localizedAdDateObj.getDay();
  const bsMonthIndex = bsExact.month - 1;
  const bsInfo = {
    year: bsExact.year,
    monthIndex: bsMonthIndex,
    monthNameNp: BS_MONTHS_NP[bsMonthIndex % 12] || 'बैशाख',
    monthNameEn: BS_MONTHS_EN[bsMonthIndex % 12] || 'Baisakh',
    day: bsExact.day,
    weekdayNp: BS_WEEKDAYS_NP[weekdayIdx],
    weekdayEn: BS_WEEKDAYS_EN[weekdayIdx],
    bsDateStr: `${bsExact.year}-${String(bsExact.month).padStart(2, '0')}-${String(bsExact.day).padStart(2, '0')}`,
    bsDateFormattedNp: `वि.सं. ${toNepaliDigits(bsExact.year)} ${BS_MONTHS_NP[bsMonthIndex % 12] || 'बैशाख'} ${toNepaliDigits(bsExact.day)} (${BS_WEEKDAYS_NP[weekdayIdx]})`,
    bsDateFormattedEn: `BS ${bsExact.year} ${BS_MONTHS_EN[bsMonthIndex % 12] || 'Baisakh'} ${bsExact.day} (${BS_WEEKDAYS_EN[weekdayIdx].substring(0, 3)})`,
  };

  // Timezone & Clock formatting
  let time12h = '';
  let time24h = '';
  const { gmtOffsetStr, tzAbbrev, countryName, flag } = getTimezoneOffsetAndDetails(date, timeZone);

  try {
    const timeFormatter12 = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    const timeFormatter24 = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    time12h = timeFormatter12.format(date);
    time24h = timeFormatter24.format(date);
  } catch (e) {
    time12h = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    time24h = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  }

  // Check if today matches any festival or holiday
  const todayFestival = NEPAL_HOLIDAYS_CATALOG.find(
    (h) => h.bsDate === bsInfo.bsDateStr || h.adDate === adDateIso
  ) || null;

  return {
    timestampMs,
    isoString,
    utcString,
    unixTimestampSec,
    adYear,
    adMonth,
    adDay,
    adDateIso,
    adDateFormatted,
    adWeekday,
    bsYear: bsInfo.year,
    bsMonthNameNp: bsInfo.monthNameNp,
    bsMonthNameEn: bsInfo.monthNameEn,
    bsDay: bsInfo.day,
    bsDateIso: bsInfo.bsDateStr,
    bsFormattedNp: bsInfo.bsDateFormattedNp,
    bsFormattedEn: bsInfo.bsDateFormattedEn,
    time12h,
    time24h,
    timeZoneIana: timeZone,
    gmtOffsetStr,
    tzAbbrev,
    countryName,
    flag,
    isDstActive: false,
    todayFestival,
    lastSyncTime: syncMeta?.lastSyncTime || date.toISOString(),
    nextSyncTime: syncMeta?.nextSyncTime || new Date(date.getTime() + 30000).toISOString(),
    syncStatus: syncMeta?.syncStatus || 'synchronized',
    syncErrorText: syncMeta?.syncErrorText || null,
  };
}

// Relative Time Helper ("Updated x minutes ago")
export function getRelativeTimeString(timestampInput: string | number | Date): string {
  const dateObj = new Date(timestampInput);
  if (isNaN(dateObj.getTime())) return 'Recently';

  const now = new Date();
  const diffSec = Math.max(0, Math.floor((now.getTime() - dateObj.getTime()) / 1000));

  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec} seconds ago`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} ${diffMin === 1 ? 'minute' : 'minutes'} ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ${diffHr === 1 ? 'hour' : 'hours'} ago`;

  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
}

// Dual Date Formatter Result for Audit Logs & Cards
export interface DualDatePayload {
  adDateStr: string;   // "2026-08-06 A.D."
  bsDateStr: string;   // "2083-04-22 B.S."
  combined: string;    // "2083-04-22 B.S. | 2026-08-06 A.D."
  timeStr: string;     // "03:15 PM"
  timeZone: string;    // "Asia/Kathmandu"
  isoString: string;   // Canonical UTC ISO 8601 string
  relativeTime: string;
}

export function formatCentralDualDate(dateInput?: string | Date | number, timeZone: string = 'Asia/Kathmandu'): DualDatePayload {
  const dateObj = dateInput ? new Date(dateInput) : new Date();
  const validDate = isNaN(dateObj.getTime()) ? new Date() : dateObj;
  
  const localParts = getLocalizedDateParts(validDate, timeZone);
  const bsRes = rawAdYmdToBs(localParts.year, localParts.month, localParts.day);
  const mPadded = String(bsRes.month).padStart(2, '0');
  const dPadded = String(bsRes.day).padStart(2, '0');
  const bsDateStr = `${bsRes.year}-${mPadded}-${dPadded} B.S.`;

  const adYear = localParts.year;
  const adMonthPadded = String(localParts.month).padStart(2, '0');
  const adDayPadded = String(localParts.day).padStart(2, '0');
  const adDateStr = `${adYear}-${adMonthPadded}-${adDayPadded} A.D.`;

  let timeStr = '';
  try {
    timeStr = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(validDate);
  } catch (e) {
    timeStr = validDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  return {
    adDateStr,
    bsDateStr,
    combined: `${bsDateStr} | ${adDateStr}`,
    timeStr,
    timeZone,
    isoString: validDate.toISOString(), // Always maintain internal canonical UTC
    relativeTime: getRelativeTimeString(validDate),
  };
}

// React Hook for Continuous Real-Time Clock & Calendar Awareness (100% autonomous device clock)
export function useTimeCalendar(selectedTimeZone: string = 'Asia/Kathmandu') {
  const [state, setState] = useState<TimeCalendarState>(() =>
    getCurrentTimeCalendarState(new Date(), selectedTimeZone, false, {
      syncStatus: 'synchronized',
      syncErrorText: null,
    })
  );

  useEffect(() => {
    const updateNow = () => {
      setState(
        getCurrentTimeCalendarState(new Date(), selectedTimeZone, false, {
          syncStatus: 'synchronized',
          syncErrorText: null,
        })
      );
    };
    updateNow();
    const timer = setInterval(updateNow, 1000);
    return () => clearInterval(timer);
  }, [selectedTimeZone]);

  return state;
}
