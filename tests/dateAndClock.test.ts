import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/serverApp';
import {
  BS_FULL_CALENDAR_MAP,
  getDateInTimeZone,
  rawAdYmdToBs,
  rawBsToJsDate,
  formatLocalYmd,
} from '../src/services/nepaliCalendarFullData';
import {
  convertAdToBsDetailed,
  convertBsToAdDetailed,
  generateBsMonthData,
  getSubhaMuhurats,
} from '../src/services/nepaliCalendarService';
import {
  NEPAL_HOLIDAYS_CATALOG,
  getCurrentTimeCalendarState,
  getLocalizedDateParts,
} from '../src/utils/timeCalendarEngine';

describe('SAARTHI Deterministic BS/AD Calendar, Timezone & Server Clock Suite', () => {
  describe('1. Exact BS <-> AD Round-Trip & Reference Dates (2000-2090 BS)', () => {
    const knownAnchors: Array<{ ad: string; bsYear: number; bsMonth: number; bsDay: number }> = [
      { ad: '1943-04-14', bsYear: 2000, bsMonth: 1, bsDay: 1 },
      { ad: '2026-04-14', bsYear: 2083, bsMonth: 1, bsDay: 1 },
      { ad: '2026-08-05', bsYear: 2083, bsMonth: 4, bsDay: 20 },
      { ad: '2026-08-06', bsYear: 2083, bsMonth: 4, bsDay: 21 },
      { ad: '2026-09-19', bsYear: 2083, bsMonth: 6, bsDay: 3 },
      { ad: '2026-10-11', bsYear: 2083, bsMonth: 6, bsDay: 25 },
      { ad: '2026-10-15', bsYear: 2083, bsMonth: 6, bsDay: 29 },
      { ad: '2026-11-08', bsYear: 2083, bsMonth: 7, bsDay: 22 },
      { ad: '2026-11-10', bsYear: 2083, bsMonth: 7, bsDay: 24 },
      { ad: '2026-11-15', bsYear: 2083, bsMonth: 7, bsDay: 29 },
      { ad: '2026-12-03', bsYear: 2083, bsMonth: 8, bsDay: 17 },
      { ad: '2027-04-14', bsYear: 2084, bsMonth: 1, bsDay: 1 },
      { ad: '2028-04-14', bsYear: 2085, bsMonth: 1, bsDay: 1 },
      { ad: '2029-04-14', bsYear: 2086, bsMonth: 1, bsDay: 1 },
    ];

    it('matches exact known BS <-> AD calendar dates without off-by-one drift', () => {
      for (const anchor of knownAnchors) {
        const [y, m, d] = anchor.ad.split('-').map(Number);
        const bs = rawAdYmdToBs(y, m, d);
        expect(bs).toEqual({
          year: anchor.bsYear,
          month: anchor.bsMonth,
          day: anchor.bsDay,
        });

        const roundTripAd = formatLocalYmd(rawBsToJsDate(anchor.bsYear, anchor.bsMonth, anchor.bsDay));
        expect(roundTripAd).toBe(anchor.ad);

        const detailedBs = convertAdToBsDetailed(anchor.ad);
        expect(detailedBs.bsYear).toBe(anchor.bsYear);
        expect(detailedBs.bsMonth).toBe(anchor.bsMonth);
        expect(detailedBs.bsDay).toBe(anchor.bsDay);

        const detailedAd = convertBsToAdDetailed(anchor.bsYear, anchor.bsMonth, anchor.bsDay);
        expect(detailedAd.adDateIso).toBe(anchor.ad);
      }
    });

    it('keeps every BS year 2000..2090 contiguous with zero gaps across year boundaries', () => {
      for (let y = 2000; y <= 2090; y++) {
        const months = BS_FULL_CALENDAR_MAP[y];
        expect(Array.isArray(months)).toBe(true);
        expect(months.length).toBe(12);
        const lastDayPrevMonth = rawBsToJsDate(y, 12, months[11]);
        const nextYearFirstDay = rawBsToJsDate(y + 1, 1, 1);
        const nextExpected = new Date(
          lastDayPrevMonth.getFullYear(),
          lastDayPrevMonth.getMonth(),
          lastDayPrevMonth.getDate() + 1
        );
        expect(formatLocalYmd(nextYearFirstDay)).toBe(formatLocalYmd(nextExpected));
      }
    });
  });

  describe('2. Calendar Grid, Holidays & 2083 Muhurat Consistency', () => {
    it('generateBsMonthData outputs consistent local AD dates and weekdays', () => {
      const monthData = generateBsMonthData(2083, 8); // Mangsir 2083
      expect(monthData.days.length).toBe(BS_FULL_CALENDAR_MAP[2083][7]);
      const mangsir17 = monthData.days.find((d) => d.bsDay === 17);
      expect(mangsir17).toBeDefined();
      expect(mangsir17?.adDateStr).toBe('2026-12-03');
      expect(mangsir17?.dayOfWeek).toBe(4); // Thursday
    });

    it('verifies NEPAL_HOLIDAYS_CATALOG BS and AD dates match exact converter output', () => {
      for (const h of NEPAL_HOLIDAYS_CATALOG) {
        const [bsY, bsM, bsD] = h.bsDate.split('-').map(Number);
        const expectedAd = formatLocalYmd(rawBsToJsDate(bsY, bsM, bsD));
        expect(h.adDate).toBe(expectedAd);
      }
    });

    it('verifies all 2083 Subha Muhurat AD dates match their BS dates and Nepali weekdays', () => {
      const weekdaysNp = ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहीबार', 'शुक्रबार', 'शनिबार'];
      const muhurats = getSubhaMuhurats(2083);
      expect(muhurats.length).toBeGreaterThan(0);
      for (const item of muhurats) {
        const adObj = rawBsToJsDate(2083, item.bsMonth, item.bsDay);
        expect(item.adDateStr).toBe(formatLocalYmd(adObj));
        expect(item.dayNameNp).toBe(weekdaysNp[adObj.getDay()]);
      }
    });
  });

  describe('3. Timezone Rollover & Midnight Zero-Value Safety', () => {
    it('handles midnight 00:00:05 NPT cleanly without falsy fallback to UTC minutes', () => {
      // 2026-12-03T18:15:05Z is 2026-12-04 00:00:05 in Asia/Kathmandu (+05:45)
      const midnightNpt = new Date('2026-12-03T18:15:05.000Z');
      const parts = getLocalizedDateParts(midnightNpt, 'Asia/Kathmandu');
      expect(parts.year).toBe(2026);
      expect(parts.month).toBe(12);
      expect(parts.day).toBe(4);
      expect(parts.hour).toBe(0);
      expect(parts.minute).toBe(0);
      expect(parts.second).toBe(5);

      const state = getCurrentTimeCalendarState(midnightNpt, 'Asia/Kathmandu');
      expect(state.adDateIso).toBe('2026-12-04');
      expect(state.bsDateIso).toBe('2083-08-18');
      expect(state.time24h).toBe('00:00:05');

      const tzDual = getDateInTimeZone(midnightNpt, 'Asia/Kathmandu');
      expect(tzDual.adDateStr).toBe('2026-12-04');
      expect(tzDual.bsDateStr).toBe('2083-08-18');
    });
  });

  describe('4. Server Time & Dual Date API Endpoints', () => {
    it('GET /api/time returns accurate Asia/Kathmandu dual date and matching 12h/24h time', async () => {
      const res = await request(app).get('/api/time?tz=Asia/Kathmandu');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('synchronized');
      expect(res.body.timeZone).toBe('Asia/Kathmandu');
      expect(res.body.bsDateStr).not.toBe('2083-04-21 B.S.');

      const serverNow = new Date(res.body.timestampIso);
      const expected = getDateInTimeZone(serverNow, 'Asia/Kathmandu');
      expect(res.body.adDateStr).toBe(`${expected.adDateStr} A.D.`);
      expect(res.body.bsDateStr).toBe(`${expected.bsDateStr} B.S.`);

      const expected24h = serverNow.toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Kathmandu',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        hourCycle: 'h23',
      });
      expect(res.body.time24h).toBe(expected24h);
    });

    it('GET /api/app/sync-info returns live Asia/Kathmandu dual dates without hardcoded fallback', async () => {
      const res = await request(app).get('/api/app/sync-info');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      const serverNow = new Date(res.body.serverTimeIso);
      const expected = getDateInTimeZone(serverNow, 'Asia/Kathmandu');
      expect(res.body.adDate).toBe(expected.adDateStr);
      expect(res.body.bsDate).toBe(`${expected.bsDateStr} B.S.`);
    });

    it('GET /api/calendar/convert converts BS <-> AD accurately', async () => {
      const resBsToAd = await request(app).get('/api/calendar/convert?type=bs_to_ad&year=2083&month=7&day=22');
      expect(resBsToAd.status).toBe(200);
      expect(resBsToAd.body.result.adDateIso).toBe('2026-11-08');

      const resAdToBs = await request(app).get('/api/calendar/convert?type=ad_to_bs&date=2026-11-08');
      expect(resAdToBs.status).toBe(200);
      expect(resAdToBs.body.result.bsDateStr).toBe('2083-07-22');
    });
  });
});
