import { describe, expect, it } from 'vitest';
import { getLocationById } from '../../data/locations';
import { buildIcsContent, formatSlotTextSummary } from '../icsExport';
import { generateTimetable } from '../timeEngine';

function mustGet(id: string) {
  const loc = getLocationById(id);
  if (!loc) throw new Error(`Missing location ${id}`);
  return loc;
}

describe('icsExport', () => {
  it('generates formatted text summary and valid RFC 5545 ICS content', () => {
    const locations = [
      mustGet('australia-melbourne'),
      mustGet('uk-london'),
      mustGet('us-new-york'),
      mustGet('us-los-angeles'),
    ];
    const table = generateTimetable('2026-12-23', locations);
    const row = table.rows[10]; // 10:00 Melbourne

    const text = formatSlotTextSummary(row, locations, '24h', 60, 'Global Sync');
    expect(text).toContain('Meeting: Global Sync');
    expect(text).toContain('Melbourne');
    expect(text).toContain('London');
    expect(text).toContain('New York');
    expect(text).toContain('Los Angeles');
    expect(text).toContain('UTC');

    const ics = buildIcsContent(row, locations, '24h', 60, 'Global Sync');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Global Sync');
    expect(ics).toContain('DTSTART:20261222T230000Z');
    expect(ics).toContain('DTEND:20261223T000000Z');
    expect(ics).toContain('END:VCALENDAR');
  });
});
