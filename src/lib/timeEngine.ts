import { DateTime } from 'luxon';
import type {
  CellBand,
  LocationEntry,
  TimetableCell,
  TimetableColumnMeta,
  TimetableData,
  TimetableRow,
} from '../types/planner';

export function formatUtcOffset(offsetMinutes: number): string {
  if (offsetMinutes === 0) {
    return 'UTC';
  }
  const sign = offsetMinutes > 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  if (mins === 0) {
    return `UTC${sign}${hours}`;
  }
  return `UTC${sign}${hours}:${String(mins).padStart(2, '0')}`;
}

export function getZoneAbbreviation(dt: DateTime, timeZone: string): string {
  if (timeZone === 'UTC') {
    return 'UTC';
  }
  return dt.offsetNameShort || formatUtcOffset(dt.offset);
}

/**
 * Traffic-light classification matching timeanddate.com Meeting Planner:
 * - Night (red): 22:00 - 06:59
 * - Weekend daytime (yellow/shoulder): Sat/Sun 07:00 - 21:59
 * - Weekday working (green): Mon-Fri 08:00 - 17:59
 * - Weekday shoulder (yellow): Mon-Fri 07:00 - 07:59 and 18:00 - 21:59
 */
export function classifyLocalDateTime(dt: DateTime): { band: CellBand; isWeekend: boolean } {
  const isWeekend = dt.weekday === 6 || dt.weekday === 7;
  const hour = dt.hour;

  if (hour >= 22 || hour < 7) {
    return { band: 'night', isWeekend };
  }
  if (isWeekend) {
    return { band: 'shoulder', isWeekend };
  }
  if (hour >= 8 && hour < 18) {
    return { band: 'working', isWeekend };
  }
  return { band: 'shoulder', isWeekend };
}

export function formatTime12(dt: DateTime): string {
  return dt.toFormat('h:mm a').toLowerCase();
}

export function formatTime24(dt: DateTime): string {
  return dt.toFormat('HH:mm');
}

export function getTodayIsoInZone(timeZone?: string): string {
  const dt = timeZone ? DateTime.now().setZone(timeZone) : DateTime.now();
  return dt.toISODate() ?? '2026-01-01';
}

export function shiftIsoDate(dateIso: string, deltaDays: number): string {
  const dt = DateTime.fromISO(dateIso, { zone: 'UTC' });
  if (!dt.isValid) return dateIso;
  return dt.plus({ days: deltaDays }).toISODate() ?? dateIso;
}

export function getLocationOffsetPreview(location: LocationEntry, dateIso: string): {
  abbr: string;
  offsetLabel: string;
  offsetMinutes: number;
  isInDST: boolean;
} {
  const dt = DateTime.fromISO(`${dateIso}T12:00:00`, { zone: location.timeZone });
  const validDt = dt.isValid ? dt : DateTime.now().setZone(location.timeZone);
  return {
    abbr: getZoneAbbreviation(validDt, location.timeZone),
    offsetLabel: formatUtcOffset(validDt.offset),
    offsetMinutes: validDt.offset,
    isInDST: validDt.isInDST,
  };
}

/**
 * Sorts locations by UTC offset ascending (west to east: UTC-12 ... UTC ... UTC+14)
 * for the selected date, with raw UTC first among UTC+0 entries and city name as tie-breaker.
 */
export function sortLocationsByTimezone(
  locations: LocationEntry[],
  dateIso: string
): LocationEntry[] {
  const offsetMap = new Map<string, number>();
  for (const loc of locations) {
    offsetMap.set(loc.id, getLocationOffsetPreview(loc, dateIso).offsetMinutes);
  }
  return [...locations].sort((a, b) => {
    const offA = offsetMap.get(a.id) ?? 0;
    const offB = offsetMap.get(b.id) ?? 0;
    if (offA !== offB) return offA - offB;
    if (a.id === 'utc' && b.id !== 'utc') return -1;
    if (b.id === 'utc' && a.id !== 'utc') return 1;
    return a.city.localeCompare(b.city);
  });
}

/**
 * Returns a stable signature for a timezone's effective UTC offset & DST behavior
 * across the reference year (Jan 1 and Jul 1 offsets).
 * Two cities with the same signature (e.g. Los Angeles & San Francisco, Melbourne & Sydney,
 * Paris & Berlin, New York & Toronto) share the same timezone schedule.
 */
export function getTimezoneSignature(timeZone: string, year = 2026): string {
  const jan = DateTime.utc(year, 1, 1, 12, 0).setZone(timeZone);
  const jul = DateTime.utc(year, 7, 1, 12, 0).setZone(timeZone);
  return `${jan.offset}:${jul.offset}:${jan.isInDST ? 1 : 0}:${jul.isInDST ? 1 : 0}`;
}

/**
 * Deduplicates locations so each unique timezone appears only once in dropdown menus.
 * Priority order: `priorityIds` (e.g., active selection / starter cities) first,
 * then original list order.
 */
export function deduplicateLocationsByTimezone(
  locations: LocationEntry[],
  priorityIds: string[] = [],
  year = 2026
): LocationEntry[] {
  const prioritySet = new Set(priorityIds.filter(Boolean));
  const prioritized = [
    ...locations.filter((loc) => prioritySet.has(loc.id)),
    ...locations.filter((loc) => !prioritySet.has(loc.id)),
  ];

  const seenSignatures = new Set<string>();
  const kept: LocationEntry[] = [];
  for (const loc of prioritized) {
    const sig = getTimezoneSignature(loc.timeZone, year);
    if (!seenSignatures.has(sig)) {
      seenSignatures.add(sig);
      kept.push(loc);
    }
  }
  return kept;
}

export function generateTimetable(
  anchorDateIso: string,
  locations: LocationEntry[],
  enabledLocationIds?: Set<string>
): TimetableData {
  if (locations.length === 0) {
    return {
      anchorDateIso,
      anchorDateFormatted: anchorDateIso,
      columns: [],
      rows: [],
    };
  }

  const anchorZone = locations[0].timeZone;
  const startOfDay = DateTime.fromISO(anchorDateIso, { zone: anchorZone }).startOf('day');
  const endOfDay = startOfDay.plus({ days: 1 });
  const anchorMidnightUtc = DateTime.fromISO(anchorDateIso, { zone: 'UTC' });

  // Build exact hourly UTC instants covering the full local calendar day in Location 1
  // (23 rows on spring-forward DST day, 24 on normal days, 25 on fall-back DST day)
  const instants: DateTime[] = [];
  let cursor = startOfDay;
  let guard = 0;
  while (cursor < endOfDay && guard < 30) {
    instants.push(cursor);
    cursor = cursor.plus({ hours: 1 });
    guard += 1;
  }

  const previousDateByCol: (string | null)[] = locations.map(() => null);
  const offsetsByCol: number[][] = locations.map(() => []);

  const rows: TimetableRow[] = instants.map((anchorDt) => {
    const utcDt = anchorDt.toUTC();
    let workingCount = 0;
    let nightCount = 0;

    const cells: TimetableCell[] = locations.map((loc, colIdx) => {
      const localDt = anchorDt.setZone(loc.timeZone);
      const localDateIso = localDt.toISODate() ?? anchorDateIso;
      const localMidnightUtc = DateTime.fromISO(localDateIso, { zone: 'UTC' });
      const dayDelta = Math.round(localMidnightUtc.diff(anchorMidnightUtc, 'days').days);

      const prevDate = previousDateByCol[colIdx];
      const isDateRollover = prevDate !== null && prevDate !== localDateIso;
      previousDateByCol[colIdx] = localDateIso;

      offsetsByCol[colIdx].push(localDt.offset);

      const { band, isWeekend } = classifyLocalDateTime(localDt);
      if (band === 'working') workingCount += 1;
      if (band === 'night') nightCount += 1;

      return {
        locationId: loc.id,
        iso: localDt.toISO() ?? utcDt.toISO() ?? '',
        time12: formatTime12(localDt),
        time24: formatTime24(localDt),
        dateShort: localDt.toFormat('ccc, LLL d'),
        dateFull: localDt.toFormat('cccc, LLLL d, yyyy'),
        dateIso: localDateIso,
        dayDelta,
        isDateRollover,
        band,
        isWeekend,
        abbr: getZoneAbbreviation(localDt, loc.timeZone),
        offsetLabel: formatUtcOffset(localDt.offset),
        isInDST: localDt.isInDST,
      };
    });

    return {
      utcMillis: utcDt.toMillis(),
      utcIso: utcDt.toISO() ?? '',
      utcTime24: formatTime24(utcDt),
      utcTime12: formatTime12(utcDt),
      utcDateShort: utcDt.toFormat('ccc, LLL d'),
      cells,
      allWorking: workingCount === locations.length,
      noNight: nightCount === 0,
      workingCount,
    };
  });

  const columns: TimetableColumnMeta[] = locations.map((loc, colIdx) => {
    const offsets = offsetsByCol[colIdx];
    const firstOffset = offsets[0] ?? 0;
    const lastOffset = offsets[offsets.length - 1] ?? firstOffset;
    const hasDstTransitionOnDate = firstOffset !== lastOffset;
    const deltaMins = lastOffset - firstOffset;

    let dstTransitionNote: string | undefined;
    if (hasDstTransitionOnDate) {
      const sign = deltaMins > 0 ? '+' : '-';
      const hrs = Math.abs(deltaMins) / 60;
      dstTransitionNote = deltaMins > 0
        ? `DST starts (${sign}${hrs}h)`
        : `DST ends (${sign}${hrs}h)`;
    }

    // Use noon instant (or middle row) as representative header metadata
    const sampleInstant = instants[Math.min(12, instants.length - 1)] ?? startOfDay;
    const sampleLocal = sampleInstant.setZone(loc.timeZone);

    return {
      location: loc,
      abbr: getZoneAbbreviation(sampleLocal, loc.timeZone),
      offsetLabel: formatUtcOffset(sampleLocal.offset),
      offsetMinutes: sampleLocal.offset,
      isInDST: sampleLocal.isInDST,
      hasDstTransitionOnDate,
      dstTransitionNote,
      isOutsideCatalog: enabledLocationIds ? !enabledLocationIds.has(loc.id) : false,
    };
  });

  return {
    anchorDateIso,
    anchorDateFormatted: startOfDay.toFormat('cccc, LLLL d, yyyy'),
    columns,
    rows,
  };
}
