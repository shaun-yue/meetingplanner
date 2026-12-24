import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { formatLocationShort } from '../data/locations';
import { generateTimetable, getTodayIsoInZone, shiftIsoDate } from '../lib/timeEngine';
import type {
  CellBand,
  LocationEntry,
  TimeFormat,
  TimetableRow,
  TimezonePreset,
} from '../types/planner';

interface TimetableProps {
  dateIso: string;
  onChangeDate: (dateIso: string) => void;
  locations: LocationEntry[];
  enabledLocationSet: Set<string>;
  presets: TimezonePreset[];
  matchingPresetId: string | null;
  timeFormat: TimeFormat;
  showUtcColumn: boolean;
  onChangeTimeFormat: (fmt: TimeFormat) => void;
  onToggleUtcColumn: (show: boolean) => void;
  onApplyPreset: (presetId: string) => void;
  onBackToSetup: () => void;
  onSelectRow: (row: TimetableRow) => void;
}

function getCellStyle(band: CellBand): string {
  switch (band) {
    case 'working':
      return 'bg-emerald-100/85 text-emerald-950 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-100 dark:border-emerald-800/50';
    case 'shoulder':
      return 'bg-amber-100/85 text-amber-950 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-100 dark:border-amber-800/50';
    case 'night':
      return 'bg-rose-100/85 text-rose-950 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-100 dark:border-rose-900/50';
  }
}

function CellIcon({ band, isWeekend }: { band: CellBand; isWeekend: boolean }) {
  if (band === 'working') {
    return <Briefcase className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />;
  }
  if (band === 'night') {
    return <Moon className="h-3.5 w-3.5 shrink-0 text-rose-700 dark:text-rose-400" />;
  }
  if (isWeekend) {
    return <Calendar className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />;
  }
  return <Sun className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />;
}

export function Timetable({
  dateIso,
  onChangeDate,
  locations,
  enabledLocationSet,
  presets,
  matchingPresetId,
  timeFormat,
  showUtcColumn,
  onChangeTimeFormat,
  onToggleUtcColumn,
  onApplyPreset,
  onBackToSetup,
  onSelectRow,
}: TimetableProps) {
  const timetable = useMemo(
    () => generateTimetable(dateIso, locations, enabledLocationSet),
    [dateIso, locations, enabledLocationSet]
  );

  const allWorkingCount = useMemo(
    () => timetable.rows.filter((r) => r.allWorking).length,
    [timetable.rows]
  );
  const noNightCount = useMemo(
    () => timetable.rows.filter((r) => r.noNight).length,
    [timetable.rows]
  );

  const anchorName = locations[0] ? formatLocationShort(locations[0]) : '';

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToSetup}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Modify Locations / Date
          </button>

          {presets.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Bookmark className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              <select
                aria-label="Switch preset"
                value={matchingPresetId ?? ''}
                onChange={(e) => {
                  if (e.target.value) onApplyPreset(e.target.value);
                }}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-sky-500"
              >
                <option value="" disabled>
                  Switch preset…
                </option>
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.locationIds.length})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 12h / 24h Segmented Toggle */}
          <div className="inline-flex items-center rounded-md border border-slate-300 bg-slate-50 p-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => onChangeTimeFormat('24h')}
              className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                timeFormat === '24h'
                  ? 'bg-[#1d5b96] text-white shadow-2xs dark:bg-sky-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              24-hour
            </button>
            <button
              type="button"
              onClick={() => onChangeTimeFormat('12h')}
              className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                timeFormat === '12h'
                  ? 'bg-[#1d5b96] text-white shadow-2xs dark:bg-sky-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              12-hour
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showUtcColumn}
              onChange={(e) => onToggleUtcColumn(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1d5b96] focus:ring-[#1d5b96] dark:border-slate-600 dark:bg-slate-800 dark:text-sky-500"
            />
            Show UTC
          </label>
        </div>
      </div>

      {/* Date Navigation & Overlap Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {timetable.anchorDateFormatted}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Day anchored to{' '}
            <strong className="font-semibold text-slate-700 dark:text-slate-200">
              {anchorName}
            </strong>{' '}
            ({timetable.rows.length} hourly slots). Click any row for meeting details &amp; calendar export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allWorkingCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {allWorkingCount} all-working {allWorkingCount === 1 ? 'slot' : 'slots'}
            </span>
          ) : noNightCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              {noNightCount} waking {noNightCount === 1 ? 'slot' : 'slots'} (no night)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              No all-waking overlap on this date
            </span>
          )}

          <div className="inline-flex items-center rounded-md border border-slate-300 bg-white shadow-2xs overflow-hidden dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onChangeDate(shiftIsoDate(dateIso, -1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 border-r border-slate-200 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous day
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(getTodayIsoInZone(locations[0]?.timeZone))}
              className="px-2.5 py-1.5 text-xs font-medium text-[#1d5b96] hover:bg-blue-50 border-r border-slate-200 dark:border-slate-700 dark:text-sky-400 dark:hover:bg-slate-700 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(shiftIsoDate(dateIso, 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Next day
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Color-Coded 24-Hour Timetable */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-2 border-slate-300 bg-slate-100/90 dark:border-slate-700 dark:bg-slate-800/90">
              <th className="w-8 px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-r border-slate-200 dark:border-slate-700 dark:text-slate-400">
                <span className="sr-only">Match quality</span>
              </th>

              {timetable.columns.map((col, idx) => (
                <th
                  key={col.location.id}
                  className="min-w-40 px-3 py-3 align-top border-r border-slate-200 last:border-r-0 dark:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-1">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-slate-50 leading-snug">
                        {formatLocationShort(col.location)}
                        {idx === 0 && (
                          <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#1d5b96] dark:bg-sky-950 dark:text-sky-300">
                            Anchor
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {col.location.region
                          ? `${col.location.region}, ${col.location.country}`
                          : col.location.country}
                      </div>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                    <span className="rounded bg-white px-1.5 py-0.5 text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {col.abbr === col.offsetLabel
                        ? col.offsetLabel
                        : `${col.abbr} · ${col.offsetLabel}`}
                    </span>

                    {col.isInDST && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-800 font-semibold dark:bg-sky-950 dark:text-sky-300">
                        DST
                      </span>
                    )}

                    {col.hasDstTransitionOnDate && col.dstTransitionNote && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-amber-900 font-semibold dark:bg-amber-950 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        {col.dstTransitionNote}
                      </span>
                    )}

                    {col.isOutsideCatalog && (
                      <span
                        title="This preset city is currently unchecked in Dropdown Cities Settings"
                        className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      >
                        Not in dropdown
                      </span>
                    )}
                  </div>
                </th>
              ))}

              {showUtcColumn && (
                <th className="min-w-28 px-3 py-3 align-top bg-slate-100 text-slate-700 border-l border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <div className="font-bold text-slate-900 dark:text-slate-50">UTC</div>
                  <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    Universal Time
                  </div>
                  <div className="mt-1.5">
                    <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      UTC+0
                    </span>
                  </div>
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {timetable.rows.map((row, rowIdx) => (
              <tr
                key={row.utcIso}
                onClick={() => onSelectRow(row)}
                title="Click for full meeting details and calendar export"
                className="group cursor-pointer transition-all hover:brightness-95 dark:hover:brightness-115"
              >
                {/* Row overlap indicator */}
                <td
                  className={`border-b border-r border-slate-200 px-2 py-2 text-center dark:border-slate-800 ${
                    row.allWorking
                      ? 'bg-emerald-500/20 dark:bg-emerald-500/25'
                      : row.noNight
                        ? 'bg-amber-400/20 dark:bg-amber-500/20'
                        : 'bg-slate-50 dark:bg-slate-900'
                  }`}
                >
                  {row.allWorking ? (
                    <span
                      title="All locations in working hours"
                      className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                    />
                  ) : row.noNight ? (
                    <span
                      title="No locations in sleeping hours"
                      className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400"
                    />
                  ) : (
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  )}
                </td>

                {row.cells.map((cell) => {
                  const showDateTag = rowIdx === 0 || cell.isDateRollover;
                  const timeText = timeFormat === '12h' ? cell.time12 : cell.time24;

                  return (
                    <td
                      key={cell.locationId}
                      className={`border-b border-r px-3 py-2 align-middle last:border-r-0 ${getCellStyle(
                        cell.band
                      )} ${
                        cell.isDateRollover
                          ? 'border-t-2 border-t-slate-500/70 dark:border-t-slate-400/80'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CellIcon band={cell.band} isWeekend={cell.isWeekend} />
                          <span className="font-semibold tabular-nums tracking-tight">
                            {timeText}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px]">
                          {cell.isWeekend && cell.band !== 'night' && (
                            <span className="rounded bg-amber-200/80 px-1 py-0.2 font-medium text-amber-900 dark:bg-amber-900/80 dark:text-amber-200">
                              Wknd
                            </span>
                          )}
                          {showDateTag ? (
                            <span className="rounded bg-white/75 px-1.5 py-0.5 font-semibold text-slate-800 shadow-2xs dark:border dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-slate-100">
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
                  <td className="border-b border-l border-slate-300 bg-slate-50/90 px-3 py-2 text-xs text-slate-700 group-hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:group-hover:bg-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums">
                        {timeFormat === '12h' ? row.utcTime12 : row.utcTime24}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {row.utcDateShort}
                      </span>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-emerald-300 bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/80">
              <Briefcase className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
            </span>
            <span>
              <strong className="font-semibold text-slate-800 dark:text-slate-200">
                Working hours
              </strong>{' '}
              (08:00–17:59 Mon–Fri)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-amber-300 bg-amber-100 dark:border-amber-800 dark:bg-amber-950/80">
              <Sun className="h-3 w-3 text-amber-700 dark:text-amber-400" />
            </span>
            <span>
              <strong className="font-semibold text-slate-800 dark:text-slate-200">
                Non-working / Shoulder
              </strong>{' '}
              (07:00–07:59, 18:00–21:59 Mon–Fri &amp; weekend daytime)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-rose-300 bg-rose-100 dark:border-rose-800 dark:bg-rose-950/80">
              <Moon className="h-3 w-3 text-rose-700 dark:text-rose-400" />
            </span>
            <span>
              <strong className="font-semibold text-slate-800 dark:text-slate-200">
                Night / Sleeping
              </strong>{' '}
              (22:00–06:59)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            <span>All locations in working hours</span>
          </div>
        </div>
      </div>
    </div>
  );
}
