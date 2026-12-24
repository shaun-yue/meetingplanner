import { describe, expect, it } from 'vitest';
import { getLocationById } from '../../data/locations';
import {
  deduplicateLocationsByTimezone,
  formatUtcOffset,
  generateTimetable,
  shiftIsoDate,
  sortLocationsByTimezone,
} from '../timeEngine';

function mustGet(id: string) {
  const loc = getLocationById(id);
  if (!loc) throw new Error(`Missing location ${id}`);
  return loc;
}

describe('timeEngine', () => {
  it('formats UTC offsets including half-hour and quarter-hour zones', () => {
    expect(formatUtcOffset(0)).toBe('UTC');
    expect(formatUtcOffset(660)).toBe('UTC+11');
    expect(formatUtcOffset(-300)).toBe('UTC-5');
    expect(formatUtcOffset(330)).toBe('UTC+5:30');
    expect(formatUtcOffset(345)).toBe('UTC+5:45');
    expect(formatUtcOffset(-210)).toBe('UTC-3:30');
  });

  it('generates 24 rows on a normal day for Starter 4 cities (MEL, LON, NYC, LA)', () => {
    const locations = [
      mustGet('australia-melbourne'),
      mustGet('uk-london'),
      mustGet('us-new-york'),
      mustGet('us-los-angeles'),
    ];
    // Wednesday 2026-12-23 (Melbourne AEDT UTC+11, London GMT UTC+0, NYC EST UTC-5, LA PST UTC-8)
    const table = generateTimetable('2026-12-23', locations);

    expect(table.rows).toHaveLength(24);
    expect(table.columns[0].offsetLabel).toBe('UTC+11');
    expect(table.columns[1].offsetLabel).toBe('UTC');
    expect(table.columns[2].offsetLabel).toBe('UTC-5');
    expect(table.columns[3].offsetLabel).toBe('UTC-8');

    // Row 0: Melbourne 00:00 Wed Dec 23 => London 13:00 Tue Dec 22, NYC 08:00 Tue Dec 22, LA 05:00 Tue Dec 22
    const row0 = table.rows[0];
    expect(row0.cells[0].time24).toBe('00:00');
    expect(row0.cells[0].dayDelta).toBe(0);
    expect(row0.cells[0].band).toBe('night');

    expect(row0.cells[1].time24).toBe('13:00');
    expect(row0.cells[1].dayDelta).toBe(-1);
    expect(row0.cells[1].band).toBe('working');

    expect(row0.cells[2].time24).toBe('08:00');
    expect(row0.cells[2].dayDelta).toBe(-1);
    expect(row0.cells[2].band).toBe('working');

    expect(row0.cells[3].time24).toBe('05:00');
    expect(row0.cells[3].dayDelta).toBe(-1);
    expect(row0.cells[3].band).toBe('night');
  });

  it('handles spring-forward DST transition day (23 rows in Melbourne)', () => {
    // Australia/Melbourne clocks spring forward on Sunday 2026-10-04 (02:00 AEST -> 03:00 AEDT)
    const locations = [mustGet('australia-melbourne'), mustGet('uk-london')];
    const table = generateTimetable('2026-10-04', locations);

    expect(table.rows).toHaveLength(23);
    expect(table.columns[0].hasDstTransitionOnDate).toBe(true);
    expect(table.columns[0].dstTransitionNote).toContain('DST starts');
    expect(table.rows[1].cells[0].time24).toBe('01:00');
    expect(table.rows[2].cells[0].time24).toBe('03:00');
  });

  it('handles fall-back DST transition day (25 rows in Melbourne)', () => {
    // Australia/Melbourne clocks fall back on Sunday 2026-04-05 (03:00 AEDT -> 02:00 AEST)
    const locations = [mustGet('australia-melbourne'), mustGet('uk-london')];
    const table = generateTimetable('2026-04-05', locations);

    expect(table.rows).toHaveLength(25);
    expect(table.columns[0].hasDstTransitionOnDate).toBe(true);
    expect(table.columns[0].dstTransitionNote).toContain('DST ends');
    // 02:00 appears twice (once AEDT, once AEST)
    const twoAmRows = table.rows.filter((r) => r.cells[0].time24 === '02:00');
    expect(twoAmRows).toHaveLength(2);
    expect(twoAmRows[0].cells[0].offsetLabel).toBe('UTC+11');
    expect(twoAmRows[1].cells[0].offsetLabel).toBe('UTC+10');
  });

  it('handles half-hour offsets accurately (Adelaide & Bengaluru)', () => {
    const locations = [mustGet('australia-melbourne'), mustGet('india-bengaluru')];
    const table = generateTimetable('2026-12-23', locations);

    // Melbourne 14:00 (UTC+11) => Bengaluru 08:30 (UTC+5:30)
    const row14 = table.rows[14];
    expect(row14.cells[0].time24).toBe('14:00');
    expect(row14.cells[1].time24).toBe('08:30');
    expect(row14.cells[1].offsetLabel).toBe('UTC+5:30');
    expect(row14.cells[1].band).toBe('working');
    expect(row14.allWorking).toBe(true);
  });

  it('classifies weekend daytime hours as shoulder (yellow) rather than working (green)', () => {
    // Saturday 2026-12-26
    const locations = [mustGet('australia-melbourne'), mustGet('uk-london')];
    const table = generateTimetable('2026-12-26', locations);

    const row12 = table.rows[12]; // 12:00 Saturday in Melbourne
    expect(row12.cells[0].isWeekend).toBe(true);
    expect(row12.cells[0].band).toBe('shoulder');
  });

  it('shifts ISO dates safely across month and year boundaries', () => {
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftIsoDate('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('deduplicates cities sharing the same timezone while preserving distinct DST rules', () => {
    const input = [
      mustGet('australia-sydney'),
      mustGet('australia-melbourne'),
      mustGet('australia-brisbane'),
      mustGet('us-san-francisco'),
      mustGet('us-los-angeles'),
      mustGet('uk-london'),
      mustGet('utc'),
      mustGet('france-paris'),
      mustGet('germany-berlin'),
    ];
    const deduped = deduplicateLocationsByTimezone(input, [
      'australia-melbourne',
      'uk-london',
      'us-los-angeles',
    ]);
    const ids = deduped.map((l) => l.id);

    expect(ids).toContain('australia-melbourne');
    expect(ids).not.toContain('australia-sydney');
    expect(ids).toContain('australia-brisbane'); // no DST -> distinct from Melbourne
    expect(ids).toContain('us-los-angeles');
    expect(ids).not.toContain('us-san-francisco');
    expect(ids).toContain('uk-london');
    expect(ids).toContain('utc'); // UTC has no DST -> distinct from London
    expect(ids).toContain('france-paris');
    expect(ids).not.toContain('germany-berlin');
  });

  it('sorts locations ascending by UTC offset for the selected date', () => {
    const unsorted = [
      mustGet('australia-melbourne'), // UTC+11 on Dec 23
      mustGet('us-new-york'),         // UTC-5
      mustGet('nz-auckland'),         // UTC+13
      mustGet('uk-london'),           // UTC+0
      mustGet('us-los-angeles'),      // UTC-8
      mustGet('utc'),                 // UTC+0
      mustGet('india-bengaluru'),     // UTC+5:30
    ];

    const sorted = sortLocationsByTimezone(unsorted, '2026-12-23');
    expect(sorted.map((l) => l.id)).toEqual([
      'us-los-angeles',
      'us-new-york',
      'utc',
      'uk-london',
      'india-bengaluru',
      'australia-melbourne',
      'nz-auckland',
    ]);
  });

  it('notifies when DST starts or ends within 4 weeks (28 days) and stays silent outside that window', () => {
    const locations = [
      mustGet('australia-melbourne'), // DST ends 2026-04-05 (-1h)
      mustGet('uk-london'),           // DST starts 2026-03-29 (+1h)
      mustGet('japan-tokyo'),         // No DST
    ];

    // 2026-03-19: Melbourne ends in 17 days (Apr 5), London starts in 10 days (Mar 29), Tokyo none
    const withinWindow = generateTimetable('2026-03-19', locations);
    expect(withinWindow.columns[0].upcomingDstChange).toEqual({
      kind: 'ends',
      dateIso: '2026-04-05',
      dateShort: 'Apr 5',
      daysUntil: 17,
      deltaLabel: '-1h',
    });
    expect(withinWindow.columns[1].upcomingDstChange).toEqual({
      kind: 'starts',
      dateIso: '2026-03-29',
      dateShort: 'Mar 29',
      daysUntil: 10,
      deltaLabel: '+1h',
    });
    expect(withinWindow.columns[2].upcomingDstChange).toBeUndefined();

    // 2026-02-20: > 28 days before both Melbourne (44d) and London (37d)
    const outsideWindow = generateTimetable('2026-02-20', locations);
    expect(outsideWindow.columns[0].upcomingDstChange).toBeUndefined();
    expect(outsideWindow.columns[1].upcomingDstChange).toBeUndefined();
  });
});
