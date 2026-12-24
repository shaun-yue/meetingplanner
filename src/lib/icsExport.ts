import { DateTime } from 'luxon';
import { formatLocationShort } from '../data/locations';
import type { LocationEntry, TimeFormat, TimetableRow } from '../types/planner';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function formatSlotTextSummary(
  row: TimetableRow,
  locations: LocationEntry[],
  timeFormat: TimeFormat,
  durationMinutes: number,
  meetingTitle?: string
): string {
  const startUtc = DateTime.fromMillis(row.utcMillis, { zone: 'UTC' });
  const endUtc = startUtc.plus({ minutes: durationMinutes });

  const lines: string[] = [];
  lines.push(meetingTitle?.trim() ? `Meeting: ${meetingTitle.trim()}` : 'Proposed Meeting Time');
  lines.push(`Duration: ${durationMinutes} minutes`);
  lines.push('');

  locations.forEach((loc, idx) => {
    const cell = row.cells[idx];
    if (!cell) return;
    const localStart = startUtc.setZone(loc.timeZone);
    const localEnd = endUtc.setZone(loc.timeZone);
    const fmt = timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
    const startStr = timeFormat === '12h' ? localStart.toFormat(fmt).toLowerCase() : localStart.toFormat(fmt);
    const endStr = timeFormat === '12h' ? localEnd.toFormat(fmt).toLowerCase() : localEnd.toFormat(fmt);
    lines.push(
      `• ${formatLocationShort(loc)}: ${cell.dateShort}, ${startStr} – ${endStr} (${cell.abbr}, ${cell.offsetLabel})`
    );
  });

  const utcStartStr = timeFormat === '12h' ? startUtc.toFormat('h:mm a').toLowerCase() : startUtc.toFormat('HH:mm');
  const utcEndStr = timeFormat === '12h' ? endUtc.toFormat('h:mm a').toLowerCase() : endUtc.toFormat('HH:mm');
  lines.push(`• UTC: ${row.utcDateShort}, ${utcStartStr} – ${utcEndStr} (UTC)`);

  return lines.join('\n');
}

export function buildIcsContent(
  row: TimetableRow,
  locations: LocationEntry[],
  timeFormat: TimeFormat,
  durationMinutes: number,
  meetingTitle?: string
): string {
  const startUtc = DateTime.fromMillis(row.utcMillis, { zone: 'UTC' });
  const endUtc = startUtc.plus({ minutes: durationMinutes });
  const nowUtc = DateTime.utc();

  const dtStart = startUtc.toFormat("yyyyMMdd'T'HHmmss'Z'");
  const dtEnd = endUtc.toFormat("yyyyMMdd'T'HHmmss'Z'");
  const dtStamp = nowUtc.toFormat("yyyyMMdd'T'HHmmss'Z'");
  const uid = `meeting-${row.utcMillis}@worldclock-meetingplanner`;

  const summary = meetingTitle?.trim() || 'International Meeting';
  const description = formatSlotTextSummary(
    row,
    locations,
    timeFormat,
    durationMinutes,
    summary
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//World Clock Meeting Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}
