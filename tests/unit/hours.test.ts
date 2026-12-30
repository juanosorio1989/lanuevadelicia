import { describe, expect, it } from 'vitest';
import { restaurant } from '@/data/restaurant';
import { formatTime, getOpenStatus, nextClosedDates, nyNow, pickToday, specialWeekday, upcomingSpecialHours } from '@/lib/hours';

const H = restaurant.hours;

describe('getOpenStatus', () => {
  it('handles a regular Monday (EST)', () => {
    expect(getOpenStatus(new Date('2026-11-16T08:59:00-05:00'), H)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'today' });
    expect(getOpenStatus(new Date('2026-11-16T09:00:00-05:00'), H)).toEqual({ state: 'open', closesAt: '21:00' });
    expect(getOpenStatus(new Date('2026-11-16T20:00:00-05:00'), H)).toEqual({ state: 'closing-soon', closesAt: '21:00' });
    expect(getOpenStatus(new Date('2026-11-16T19:59:00-05:00'), H)).toEqual({ state: 'open', closesAt: '21:00' });
    expect(getOpenStatus(new Date('2026-11-16T21:00:00-05:00'), H)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
  });
  it('handles Friday closing at 22:00', () => {
    expect(getOpenStatus(new Date('2026-11-20T21:59:00-05:00'), H)).toEqual({ state: 'closing-soon', closesAt: '22:00' });
    expect(getOpenStatus(new Date('2026-11-20T22:00:00-05:00'), H).state).toBe('closed');
  });
  it('Sunday night opens Monday', () => {
    expect(getOpenStatus(new Date('2026-11-22T23:30:00-05:00'), H)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
  });
  it('handles DST boundaries', () => {
    expect(getOpenStatus(new Date('2026-03-08T09:30:00-04:00'), H).state).toBe('open');
    expect(getOpenStatus(new Date('2026-11-01T08:30:00-05:00'), H)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'today' });
  });
});

describe('nyNow / pickToday', () => {
  it('uses New York weekday regardless of machine timezone', () => {
    expect(nyNow(new Date('2026-11-17T03:00:00Z')).weekday).toBe(1);
    expect(pickToday(new Date('2026-11-17T03:00:00Z'), [{ day: 1, x: 'mon' }, { day: 2, x: 'tue' }])?.x).toBe('mon');
  });
});

describe('formatTime', () => {
  it('formats es and en', () => {
    expect(formatTime('21:00', 'es')).toBe('9:00 p.m.');
    expect(formatTime('09:00', 'en')).toBe('9:00 AM');
  });
});

describe('closed dates (January 1)', () => {
  const C = [{ month: 1, day: 1 }];
  it('is closed all day on January 1 and opens tomorrow', () => {
    expect(getOpenStatus(new Date('2027-01-01T12:00:00-05:00'), H, undefined, C)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
    expect(getOpenStatus(new Date('2027-01-01T08:00:00-05:00'), H, undefined, C)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
  });
  it('skips the closed day when looking ahead', () => {
    expect(getOpenStatus(new Date('2026-12-31T22:30:00-05:00'), H, undefined, C)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 6 });
    expect(getOpenStatus(new Date('2027-01-02T08:00:00-05:00'), H, undefined, C)).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'today' });
  });
  it('without closed dates January 1 is a normal day', () => {
    expect(getOpenStatus(new Date('2027-01-01T12:00:00-05:00'), H)).toEqual({ state: 'open', closesAt: '22:00' });
  });
  it('uses the New York date, not the machine date', () => {
    expect(getOpenStatus(new Date('2027-01-01T01:00:00Z'), H, undefined, C)).toEqual({ state: 'closing-soon', closesAt: '21:00' });
  });
});

describe('nextClosedDates', () => {
  const C = [{ month: 1, day: 1 }];
  it('lists the next ISO dates, today included', () => {
    expect(nextClosedDates(new Date('2026-11-15T12:00:00-05:00'), C, 2)).toEqual(['2027-01-01', '2028-01-01']);
    expect(nextClosedDates(new Date('2027-01-01T12:00:00-05:00'), C, 1)).toEqual(['2027-01-01']);
  });
});

describe('special hours (New Year 2026/2027)', () => {
  const status = (iso: string) =>
    getOpenStatus(new Date(iso), restaurant.hours, undefined, restaurant.closedDates, restaurant.specialHours);

  it('closes at 5:00 p.m. on December 31, 2026', () => {
    expect(status('2026-12-31T16:00:00-05:00')).toEqual({ state: 'closing-soon', closesAt: '17:00' });
    expect(status('2026-12-31T15:59:00-05:00')).toEqual({ state: 'open', closesAt: '17:00' });
    expect(status('2026-12-31T17:00:00-05:00')).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 6 });
    expect(status('2026-12-30T21:30:00-05:00')).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
  });
  it('is closed on January 1, 2027 and normal on January 2', () => {
    expect(status('2027-01-01T12:00:00-05:00')).toEqual({ state: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
    expect(status('2027-01-02T10:00:00-05:00')).toEqual({ state: 'open', closesAt: '22:00' });
  });
  it('does not repeat the next year', () => {
    expect(status('2027-12-31T16:00:00-05:00')).toEqual({ state: 'open', closesAt: '22:00' });
  });
  it('lets a special entry win over a closed date', () => {
    const special = [{ date: '2027-01-01', hours: { open: '10:00', close: '14:00' } }];
    expect(
      getOpenStatus(new Date('2027-01-01T12:00:00-05:00'), restaurant.hours, undefined, restaurant.closedDates, special),
    ).toEqual({ state: 'open', closesAt: '14:00' });
  });
});

describe('upcomingSpecialHours', () => {
  const dates = (day: string) =>
    upcomingSpecialHours(new Date(`${day}T12:00:00-05:00`), restaurant.specialHours).map((s) => s.date);

  it('lists entries from today to 7 days ahead', () => {
    expect(dates('2026-12-23')).toEqual([]);
    expect(dates('2026-12-24')).toEqual(['2026-12-31']);
    expect(dates('2026-12-30')).toEqual(['2026-12-31', '2027-01-01']);
    expect(dates('2027-01-01')).toEqual(['2027-01-01']);
    expect(dates('2027-01-02')).toEqual([]);
  });
  it('uses the New York date and sorts ascending', () => {
    const list = [{ date: '2027-01-01', hours: null }, { date: '2026-12-31', hours: null }];
    expect(upcomingSpecialHours(new Date('2027-01-01T04:00:00Z'), list).map((s) => s.date)).toEqual(['2026-12-31', '2027-01-01']);
  });
});

describe('specialWeekday', () => {
  const day = (iso: string, special = restaurant.specialHours) =>
    specialWeekday(new Date(iso), restaurant.closedDates, special);

  it('is the New York weekday on an open day', () => {
    expect(day('2026-11-17T12:00:00-05:00')).toBe(2);
    expect(day('2027-01-02T12:00:00-05:00')).toBe(6);
  });
  it('keeps December 31, 2026 (early close), also after it closes', () => {
    expect(day('2026-12-31T12:00:00-05:00')).toBe(4);
    expect(day('2026-12-31T22:00:00-05:00')).toBe(4);
  });
  it('is null on January 1, 2027', () => {
    expect(day('2027-01-01T12:00:00-05:00')).toBeNull();
  });
  it('is null on a later January 1 with no special entry', () => {
    expect(day('2028-01-01T12:00:00-05:00')).toBeNull();
  });
  it('lets a special entry with hours win over a yearly closed date', () => {
    expect(day('2027-01-01T12:00:00-05:00', [{ date: '2027-01-01', hours: { open: '10:00', close: '14:00' } }])).toBe(5);
  });
  it('is null for a special entry without hours on a normal date', () => {
    expect(day('2026-11-17T12:00:00-05:00', [{ date: '2026-11-17', hours: null }])).toBeNull();
  });
  it('changes at New York midnight', () => {
    expect(day('2027-01-01T04:59:00Z')).toBe(4);
    expect(day('2027-01-01T05:00:00Z')).toBeNull();
    expect(day('2027-01-02T04:59:00Z')).toBeNull();
    expect(day('2027-01-02T05:00:00Z')).toBe(6);
  });
});
