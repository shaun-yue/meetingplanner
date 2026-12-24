import { memo, useMemo } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { formatLocationShort } from '../data/locations';
import { generateTimetable, getTodayIsoInZone, shiftIsoDate } from '../lib/timeEngine';
import type {
  CellBand,
  LocationEntry,
  TimeFormat,
  TimetableRow,
} from '../types/planner';

interface TimetableProps {
  dateIso: string;
  onChangeDate: (dateIso: string) => void;
  locations: LocationEntry[];
  enabledLocationSet: Set<string>;
  timeFormat: TimeFormat;
  showUtcColumn: boolean;
  onRemoveLocation: (locationId: string) => void;
  onCloseUtcColumn: () => void;
  onSelectRow: (row: TimetableRow) => void;
}

function getCellStyle(band: CellBand): string {
  switch (band) {
    case 'working':
      return 'bg-emerald-100/85 text-emerald-950 border-emerald-200/80 group-hover:bg-emerald-300/90 dark:bg-emerald-950/65 dark:text-emerald-100 dark:border-emerald-900/50 dark:group-hover:bg-emerald-800/85 dark:group-hover:text-white';
    case 'shoulder':
      return 'bg-amber-100/85 text-amber-950 border-amber-200/80 group-hover:bg-amber-300/90 dark:bg-amber-950/55 dark:text-amber-100 dark:border-amber-900/50 dark:group-hover:bg-amber-800/80 dark:group-hover:text-white';
    case 'night':
      return 'bg-rose-100/85 text-rose-950/75 border-rose-200/80 group-hover:bg-rose-300/85 group-hover:text-rose-950 dark:bg-rose-950/55 dark:text-rose-100/75 dark:border-rose-900/50 dark:group-hover:bg-rose-800/80 dark:group-hover:text-white';
  }
}

function CellIcon({ band, isWeekend }: { band: CellBand; isWeekend: boolean }) {
  if (band === 'working') {
    return (
      <Briefcase className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400 dark:group-hover:text-emerald-200" />
    );
  }
  if (band === 'night') {
    return (
      <Moon className="h-3.5 w-3.5 shrink-0 text-rose-700/75 group-hover:text-rose-800 dark:text-rose-400/75 dark:group-hover:text-rose-200" />
    );
  }
  if (isWeekend) {
    return (
      <Calendar className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400 dark:group-hover:text-amber-200" />
    );
  }
  return (
    <Sun className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400 dark:group-hover:text-amber-200" />
  );
}

export const Timetable = memo(function Timetable({
  dateIso,
  onChangeDate,
  locations,
  enabledLocationSet,
  timeFormat,
  showUtcColumn,
  onRemoveLocation,
  onCloseUtcColumn,
  onSelectRow,
}: TimetableProps) {
  const timetable = useMemo(
    () => generateTimetable(dateIso, locations, enabledLocationSet),
    [dateIso, locations, enabledLocationSet]
  );

  const { allWorkingCount, noNightCount } = useMemo(() => {
    let working = 0;
    let waking = 0;
    for (let i = 0; i < timetable.rows.length; i += 1) {
      const row = timetable.rows[i];
      if (row.allWorking) working += 1;
      if (row.noNight) waking += 1;
    }
    return { allWorkingCount: working, noNightCount: waking };
  }, [timetable.rows]);

  const anchorName = locations[0] ? formatLocationShort(locations[0]) : '';
  const canCloseLocation = locations.length > 1;
  const totalTimeCols = timetable.columns.length + (showUtcColumn ? 1 : 0);

  return (
    <div className="space-y-2.5">
      {/* Compact Date Navigation & Overlap Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 shadow-2xs dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
            {timetable.anchorDateFormatted}
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            · {anchorName} ({timetable.rows.length}h)
          </span>
          {allWorkingCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Sparkles className="h-3 w-3" />
              {allWorkingCount} all-working
            </span>
          ) : noNightCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300">
              <Clock className="h-3 w-3" />
              {noNightCount} waking (no night)
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400">
              No all-waking overlap
            </span>
          )}
        </div>

        <div className="inline-flex items-center rounded-md border border-neutral-300 bg-white overflow-hidden dark:border-neutral-700 dark:bg-neutral-800">
          <button
            type="button"
            onClick={() => onChangeDate(shiftIsoDate(dateIso, -1))}
            className="inline-flex items-center gap-0.5 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 border-r border-neutral-200 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => onChangeDate(getTodayIsoInZone(locations[0]?.timeZone))}
            className="px-2.5 py-1 text-xs font-semibold text-neutral-900 hover:bg-neutral-100 border-r border-neutral-200 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-700 cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onChangeDate(shiftIsoDate(dateIso, 1))}
            className="inline-flex items-center gap-0.5 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Equal-Width 24-Hour Timetable */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white shadow-2xs dark:border-neutral-800 dark:bg-neutral-900">
        <table
          className="w-full table-fixed border-collapse text-left text-xs"
          style={{ minWidth: `${Math.max(560, totalTimeCols * 155)}px` }}
        >
          <thead>
            <tr className="border-b border-neutral-300 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800/80">
              <th className="w-7 px-1.5 py-2 text-center border-r border-neutral-200 dark:border-neutral-700">
                <span className="sr-only">Match quality</span>
              </th>

              {timetable.columns.map((col, idx) => (
                <th
                  key={col.location.id}
                  className="px-3 py-2 align-top border-r border-neutral-200 last:border-r-0 dark:border-neutral-700"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-bold text-neutral-900 dark:text-neutral-100">
                          {formatLocationShort(col.location)}
                        </span>
                        {idx === 0 && (
                          <span className="shrink-0 rounded bg-neutral-200 px-1 py-0 text-[9px] font-semibold uppercase text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
                            Anchor
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                        <span>
                          {/^GMT[+-]/i.test(col.abbr) || col.abbr === col.offsetLabel
                            ? col.offsetLabel
                            : `${col.abbr} · ${col.offsetLabel}`}
                        </span>
                        {col.isInDST && (
                          <span className="rounded bg-neutral-200 px-1 py-0 text-[9px] font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
                            DST
                          </span>
                        )}
                        {col.hasDstTransitionOnDate && col.dstTransitionNote && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1 py-0 text-[9px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            {col.dstTransitionNote}
                          </span>
                        )}
                        {!col.hasDstTransitionOnDate && col.upcomingDstChange && (
                          <span
                            title={`Daylight Saving Time ${col.upcomingDstChange.kind} on ${col.upcomingDstChange.dateShort} (${col.upcomingDstChange.deltaLabel}, in ${col.upcomingDstChange.daysUntil} ${col.upcomingDstChange.daysUntil === 1 ? 'day' : 'days'})`}
                            className="inline-flex items-center gap-0.5 rounded border border-amber-300/70 bg-amber-100/90 px-1 py-0 text-[9px] font-semibold text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-300"
                          >
                            <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                            {col.upcomingDstChange.kind === 'starts'
                              ? `DST starts ${col.upcomingDstChange.daysUntil === 1 ? 'tomorrow' : col.upcomingDstChange.dateShort}`
                              : `DST ends ${col.upcomingDstChange.daysUntil === 1 ? 'tomorrow' : col.upcomingDstChange.dateShort}`}
                          </span>
                        )}
                      </div>
                    </div>

                    {canCloseLocation && (
                      <button
                        type="button"
                        onClick={() => onRemoveLocation(col.location.id)}
                        title={`Remove ${formatLocationShort(col.location)} from timetable`}
                        aria-label={`Remove ${formatLocationShort(col.location)}`}
                        className="shrink-0 rounded p-0.5 text-neutral-400 transition-colors hover:bg-neutral-200 hover:text-neutral-800 dark:text-neutral-500 dark:hover:bg-neutral-700 dark:hover:text-neutral-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </th>
              ))}

              {showUtcColumn && (
                <th className="px-3 py-2 align-top bg-neutral-100 text-neutral-700 border-l border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                  <div className="flex items-start justify-between gap-1.5">
                    <div>
                      <div className="font-bold text-neutral-900 dark:text-neutral-100">UTC</div>
                      <div className="mt-0.5 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                        UTC+0
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onCloseUtcColumn}
                      title="Hide UTC column"
                      aria-label="Hide UTC column"
                      className="shrink-0 rounded p-0.5 text-neutral-400 transition-colors hover:bg-neutral-200 hover:text-neutral-800 dark:text-neutral-500 dark:hover:bg-neutral-700 dark:hover:text-neutral-100 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {timetable.rows.map((row, rowIdx) => {
              const prevAllWorking = rowIdx > 0 && timetable.rows[rowIdx - 1].allWorking;
              const nextAllWorking =
                rowIdx < timetable.rows.length - 1 && timetable.rows[rowIdx + 1].allWorking;
              const isGreenTop = row.allWorking && !prevAllWorking;
              const isGreenBottom = row.allWorking && !nextAllWorking;

              return (
              <tr
                key={row.utcIso}
                onClick={() => onSelectRow(row)}
                title="Click for meeting details and calendar export"
                className="group cursor-pointer transition-colors"
              >
                {/* Row overlap indicator */}
                <td
                  className={`border-b border-r border-neutral-200 px-1.5 py-1.25 text-center dark:border-neutral-800 ${
                    row.allWorking
                      ? 'bg-emerald-500/25 group-hover:bg-emerald-500/45 dark:bg-emerald-500/30 dark:group-hover:bg-emerald-500/50'
                      : row.noNight
                        ? 'bg-amber-400/25 group-hover:bg-amber-400/45 dark:bg-amber-500/25 dark:group-hover:bg-amber-500/45'
                        : 'bg-neutral-50 group-hover:bg-neutral-200 dark:bg-neutral-900 dark:group-hover:bg-neutral-700'
                  }`}
                >
                  {row.allWorking ? (
                    <span
                      title="All locations in working hours"
                      className="inline-block h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400"
                    />
                  ) : row.noNight ? (
                    <span
                      title="No locations in sleeping hours"
                      className="inline-block h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400"
                    />
                  ) : (
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 dark:group-hover:bg-neutral-300" />
                  )}
                </td>

                {row.cells.map((cell, colIdx) => {
                  const showDateTag = rowIdx === 0 || cell.isDateRollover;
                  const timeText = timeFormat === '12h' ? cell.time12 : cell.time24;

                  const rectShadows: string[] = [];
                  if (row.allWorking) {
                    if (isGreenTop) rectShadows.push('inset 0 1px 0 0 var(--shared-green-outline)');
                    if (isGreenBottom) rectShadows.push('inset 0 -1px 0 0 var(--shared-green-outline)');
                    if (colIdx === 0) rectShadows.push('inset 1px 0 0 0 var(--shared-green-outline)');
                    if (colIdx === row.cells.length - 1) {
                      rectShadows.push('inset -1px 0 0 0 var(--shared-green-outline)');
                    }
                  }

                  return (
                    <td
                      key={cell.locationId}
                      style={rectShadows.length > 0 ? { boxShadow: rectShadows.join(', ') } : undefined}
                      className={`border-b border-r px-3 py-1.25 leading-5 align-middle transition-colors last:border-r-0 ${getCellStyle(
                        cell.band
                      )} ${
                        cell.isDateRollover
                          ? 'border-t-2 border-t-neutral-500/80 dark:border-t-neutral-300/80'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CellIcon band={cell.band} isWeekend={cell.isWeekend} />
                          <span className="font-semibold tabular-nums tracking-tight">
                            {timeText}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] shrink-0">
                          {cell.isWeekend && cell.band !== 'night' && (
                            <span className="rounded bg-amber-200/80 px-1 py-0 font-medium text-amber-900 dark:bg-amber-900/80 dark:text-amber-200">
                              Wknd
                            </span>
                          )}
                          {showDateTag ? (
                            <span className="rounded bg-white/85 px-1.5 py-0 font-semibold text-neutral-900 dark:border dark:border-neutral-600 dark:bg-neutral-950/90 dark:text-neutral-100">
                              {cell.dateShort}
                            </span>
                          ) : cell.dayDelta !== 0 ? (
                            <span className="text-[10px] font-medium opacity-75">
                              {cell.dayDelta > 0 ? `+${cell.dayDelta}d` : `${cell.dayDelta}d`}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>
                  );
                })}

                {showUtcColumn && (
                  <td className="border-b border-l border-neutral-300 bg-neutral-50/90 px-3 py-1.25 leading-5 text-xs text-neutral-700 transition-colors group-hover:bg-neutral-200 group-hover:text-neutral-950 dark:border-neutral-700 dark:bg-neutral-900/90 dark:text-neutral-300 dark:group-hover:bg-neutral-700 dark:group-hover:text-white">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-semibold tabular-nums">
                        {timeFormat === '12h' ? row.utcTime12 : row.utcTime24}
                      </span>
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400 dark:group-hover:text-neutral-200">
                        {row.utcDateShort}
                      </span>
                    </div>
                  </td>
                )}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-[11px] text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-emerald-300 bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/80">
              <Briefcase className="h-2.5 w-2.5 text-emerald-700 dark:text-emerald-400" />
            </span>
            <strong className="font-semibold text-neutral-800 dark:text-neutral-200">Working</strong> 08–18 Mon–Fri
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-amber-300 bg-amber-100 dark:border-amber-800 dark:bg-amber-950/80">
              <Sun className="h-2.5 w-2.5 text-amber-700 dark:text-amber-400" />
            </span>
            <strong className="font-semibold text-neutral-800 dark:text-neutral-200">Off-hours / Wknd</strong>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-rose-300 bg-rose-100 dark:border-rose-800 dark:bg-rose-950/80">
              <Moon className="h-2.5 w-2.5 text-rose-700 dark:text-rose-400" />
            </span>
            <strong className="font-semibold text-neutral-800 dark:text-neutral-200">Night</strong> 22–07
          </span>
        </div>

        <span className="text-neutral-500 dark:text-neutral-500">
          Click any row for details &amp; .ics export
        </span>
      </div>
    </div>
  );
});
