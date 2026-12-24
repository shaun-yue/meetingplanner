import { DateTime } from 'luxon';
import type {
  CellBand,
  LocationEntry,
  TimetableCell,
  TimetableColumnMeta,
  TimetableData,
  TimetableRow,
  UpcomingDstChange,
} from '../types/planner';

const MS_PER_DAY = 86_400_000;
const MAX_CACHE_ENTRIES = 2000;

export interface OffsetPreview {
  abbr: string;
  offsetLabel: string;
  offsetMinutes: number;
  isInDST: boolean;
}

const offsetPreviewCache = new Map<string, OffsetPreview>();
const tzSignatureCache = new Map<string, string>();
const upcomingDstCache = new Map<string, UpcomingDstChange | null>();

function setBounded<K, V>(cache: Map<K, V>, key: K, value: V): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    // Evict oldest entry (Map preserves insertion order)
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  cache.set(key, value);
}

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
  const hour24 = dt.hour;
  const period = hour24 >= 12 ? 'pm' : 'am';
  const hour12 = hour24 % 12 || 12;
  const mins = dt.minute;
  return `${hour12}:${mins < 10 ? `0${mins}` : mins} ${period}`;
}

export function formatTime24(dt: DateTime): string {
  const h = dt.hour;
  const m = dt.minute;
  return `${h < 10 ? `0${h}` : h}:${m < 10 ? `0${m}` : m}`;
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

export function getLocationOffsetPreview(
  location: LocationEntry,
  dateIso: string
): OffsetPreview {
  const cacheKey = `${location.timeZone}|${dateIso}`;
  const cached = offsetPreviewCache.get(cacheKey);
  if (cached) return cached;

  const dt = DateTime.fromISO(`${dateIso}T12:00:00`, { zone: location.timeZone });
  const validDt = dt.isValid ? dt : DateTime.now().setZone(location.timeZone);
  const result: OffsetPreview = {
    abbr: getZoneAbbreviation(validDt, location.timeZone),
    offsetLabel: formatUtcOffset(validDt.offset),
    offsetMinutes: validDt.offset,
    isInDST: validDt.isInDST,
  };
  setBounded(offsetPreviewCache, cacheKey, result);
  return result;
}

/**
 * Sorts locations by UTC offset ascending (west to east: UTC-12 ... UTC ... UTC+14)
 * for the selected date, with raw UTC first among UTC+0 entries and city name as tie-breaker.
 */
export function sortLocationsByTimezone(
  locations: LocationEntry[],
  dateIso: string
): LocationEntry[] {
  return [...locations].sort((a, b) => {
    const offA = getLocationOffsetPreview(a, dateIso).offsetMinutes;
    const offB = getLocationOffsetPreview(b, dateIso).offsetMinutes;
    if (offA !== offB) return offA - offB;
    if (a.id === 'utc' && b.id !== 'utc') return -1;
    if (b.id === 'utc' && a.id !== 'utc') return 1;
    return a.city.localeCompare(b.city);
  });
}

/**
 * Returns a stable signature for a timezone's effective UTC offset & DST behavior
 * across the reference year (Jan 1 and Jul 1 offsets).
 */
export function getTimezoneSignature(timeZone: string, year = 2026): string {
  const cacheKey = `${timeZone}|${year}`;
  const cached = tzSignatureCache.get(cacheKey);
  if (cached) return cached;

  const jan = DateTime.utc(year, 1, 1, 12, 0).setZone(timeZone);
  const jul = DateTime.utc(year, 7, 1, 12, 0).setZone(timeZone);
  const sig = `${jan.offset}:${jul.offset}:${jan.isInDST ? 1 : 0}:${jul.isInDST ? 1 : 0}`;
  setBounded(tzSignatureCache, cacheKey, sig);
  return sig;
}

/**
 * Deduplicates locations so each unique timezone appears only once in dropdown menus.
 * Priority order: `priorityIds` first, then original list order.
 */
export function deduplicateLocationsByTimezone(
  locations: LocationEntry[],
  priorityIds: string[] = [],
  year = 2026
): LocationEntry[] {
  const prioritySet = new Set(priorityIds.filter(Boolean));
  const seenSignatures = new Set<string>();
  const kept: LocationEntry[] = [];

  // Two passes avoid allocating an intermediate combined array
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < locations.length; i += 1) {
      const loc = locations[i];
      const isPriority = prioritySet.has(loc.id);
      if ((pass === 0) !== isPriority) continue;

      const sig = getTimezoneSignature(loc.timeZone, year);
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        kept.push(loc);
      }
    }
  }
  return kept;
}

/**
 * Detects whether DST starts or ends in `timeZone` within the next `windowDays` (default 28 = 4 weeks)
 * after `referenceLocal`. Uses an O(log N) binary search across days and caches per (zone, date).
 */
export function findUpcomingDstChange(
  timeZone: string,
  referenceLocal: DateTime,
  windowDays = 28
): UpcomingDstChange | null {
  if (timeZone === 'UTC') return null;

  const refDateIso = `${referenceLocal.year}-${String(referenceLocal.month).padStart(2, '0')}-${String(
    referenceLocal.day
  ).padStart(2, '0')}`;
  const cacheKey = `${timeZone}|${refDateIso}|${windowDays}`;
  if (upcomingDstCache.has(cacheKey)) {
    return upcomingDstCache.get(cacheKey) ?? null;
  }

  // Anchor comparisons at local end-of-day (23:59) so any transition on day K is visible by end of day K
  const base = referenceLocal.set({ hour: 23, minute: 59, second: 0, millisecond: 0 });
  const horizon = base.plus({ days: windowDays });

  if (horizon.offset === base.offset && horizon.isInDST === base.isInDST) {
    setBounded(upcomingDstCache, cacheKey, null);
    return null;
  }

  // Binary search smallest day offset d in [1, windowDays] where offset/DST differs from base
  let lo = 1;
  let hi = windowDays;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const probe = base.plus({ days: mid });
    if (probe.offset !== base.offset || probe.isInDST !== base.isInDST) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }

  const transitionDay = base.plus({ days: lo });
  const deltaMins = transitionDay.offset - base.offset;
  const kind: 'starts' | 'ends' =
    transitionDay.isInDST && !base.isInDST
      ? 'starts'
      : !transitionDay.isInDST && base.isInDST
        ? 'ends'
        : deltaMins > 0
          ? 'starts'
          : 'ends';

  const sign = deltaMins >= 0 ? '+' : '-';
  const absMins = Math.abs(deltaMins);
  const deltaLabel =
    absMins % 60 === 0 ? `${sign}${absMins / 60}h` : `${sign}${absMins}m`;

  const result: UpcomingDstChange = {
    kind,
    dateIso: transitionDay.toISODate() ?? refDateIso,
    dateShort: transitionDay.toFormat('LLL d'),
    daysUntil: lo,
    deltaLabel,
  };

  setBounded(upcomingDstCache, cacheKey, result);
  return result;
}

function parseIsoDateToDayNumber(dateIso: string): number {
  const y = Number(dateIso.slice(0, 4));
  const m = Number(dateIso.slice(5, 7));
  const d = Number(dateIso.slice(8, 10));
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

function localDateTimeToDayNumber(dt: DateTime): number {
  return Math.floor(Date.UTC(dt.year, dt.month - 1, dt.day) / MS_PER_DAY);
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
  const anchorDayNum = parseIsoDateToDayNumber(anchorDateIso);

  // Build exact hourly UTC instants covering the full local calendar day in Location 1
  const instants: DateTime[] = [];
  let cursor = startOfDay;
  let guard = 0;
  while (cursor < endOfDay && guard < 30) {
    instants.push(cursor);
    cursor = cursor.plus({ hours: 1 });
    guard += 1;
  }

  const numCols = locations.length;
  const previousDayNumByCol: (number | null)[] = new Array(numCols).fill(null);
  const firstOffsetByCol: number[] = new Array(numCols).fill(0);
  const lastOffsetByCol: number[] = new Array(numCols).fill(0);

  // Cache formatted date strings per column-day to avoid re-formatting identical dates 24 times
  const dateFormatCache = new Map<number, { short: string; full: string; iso: string }>();
  const getFormattedDate = (dt: DateTime, dayNum: number) => {
    let entry = dateFormatCache.get(dayNum);
    if (!entry) {
      entry = {
        short: dt.toFormat('ccc, LLL d'),
        full: dt.toFormat('cccc, LLLL d, yyyy'),
        iso: `${dt.year}-${String(dt.month).padStart(2, '0')}-${String(dt.day).padStart(2, '0')}`,
      };
      dateFormatCache.set(dayNum, entry);
    }
    return entry;
  };

  const rows: TimetableRow[] = instants.map((anchorDt, rowIdx) => {
    const utcDt = anchorDt.toUTC();
    const utcDayNum = localDateTimeToDayNumber(utcDt);
    const utcDateFmt = getFormattedDate(utcDt, utcDayNum);
    let workingCount = 0;
    let nightCount = 0;

    const cells: TimetableCell[] = new Array(numCols);
    for (let colIdx = 0; colIdx < numCols; colIdx += 1) {
      const loc = locations[colIdx];
      const localDt = colIdx === 0 ? anchorDt : anchorDt.setZone(loc.timeZone);
      const localDayNum = localDateTimeToDayNumber(localDt);
      const dayDelta = localDayNum - anchorDayNum;

      const prevDayNum = previousDayNumByCol[colIdx];
      const isDateRollover = prevDayNum !== null && prevDayNum !== localDayNum;
      previousDayNumByCol[colIdx] = localDayNum;

      if (rowIdx === 0) firstOffsetByCol[colIdx] = localDt.offset;
      lastOffsetByCol[colIdx] = localDt.offset;

      const { band, isWeekend } = classifyLocalDateTime(localDt);
      if (band === 'working') workingCount += 1;
      if (band === 'night') nightCount += 1;

      const dateFmt = getFormattedDate(localDt, localDayNum);

      cells[colIdx] = {
        locationId: loc.id,
        iso: localDt.toISO() ?? '',
        time12: formatTime12(localDt),
        time24: formatTime24(localDt),
        dateShort: dateFmt.short,
        dateFull: dateFmt.full,
        dateIso: dateFmt.iso,
        dayDelta,
        isDateRollover,
        band,
        isWeekend,
        abbr: getZoneAbbreviation(localDt, loc.timeZone),
        offsetLabel: formatUtcOffset(localDt.offset),
        isInDST: localDt.isInDST,
      };
    }

    return {
      utcMillis: utcDt.toMillis(),
      utcIso: utcDt.toISO() ?? '',
      utcTime24: formatTime24(utcDt),
      utcTime12: formatTime12(utcDt),
      utcDateShort: utcDateFmt.short,
      cells,
      allWorking: workingCount === numCols,
      noNight: nightCount === 0,
      workingCount,
    };
  });

  const sampleInstant = instants[Math.min(12, instants.length - 1)] ?? startOfDay;
  const columns: TimetableColumnMeta[] = locations.map((loc, colIdx) => {
    const firstOffset = firstOffsetByCol[colIdx];
    const lastOffset = lastOffsetByCol[colIdx];
    const hasDstTransitionOnDate = firstOffset !== lastOffset;
    const deltaMins = lastOffset - firstOffset;

    let dstTransitionNote: string | undefined;
    if (hasDstTransitionOnDate) {
      const sign = deltaMins > 0 ? '+' : '-';
      const hrs = Math.abs(deltaMins) / 60;
      dstTransitionNote =
        deltaMins > 0 ? `DST starts (${sign}${hrs}h)` : `DST ends (${sign}${hrs}h)`;
    }

    const sampleLocal = colIdx === 0 ? sampleInstant : sampleInstant.setZone(loc.timeZone);
    const upcomingDstChange = hasDstTransitionOnDate
      ? undefined
      : (findUpcomingDstChange(loc.timeZone, sampleLocal, 28) ?? undefined);

    return {
      location: loc,
      abbr: getZoneAbbreviation(sampleLocal, loc.timeZone),
      offsetLabel: formatUtcOffset(sampleLocal.offset),
      offsetMinutes: sampleLocal.offset,
      isInDST: sampleLocal.isInDST,
      hasDstTransitionOnDate,
      dstTransitionNote,
      upcomingDstChange,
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
