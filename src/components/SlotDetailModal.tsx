import { useEffect, useMemo, useState } from 'react';
import { DateTime } from 'luxon';
import { Check, Copy, Download, X } from 'lucide-react';
import { formatLocationLabel } from '../data/locations';
import { buildIcsContent, formatSlotTextSummary } from '../lib/icsExport';
import type { CellBand, LocationEntry, TimeFormat, TimetableRow } from '../types/planner';

interface SlotDetailModalProps {
  row: TimetableRow | null;
  locations: LocationEntry[];
  timeFormat: TimeFormat;
  onClose: () => void;
}

const DURATIONS = [30, 45, 60, 90, 120];

function bandBadge(band: CellBand, isWeekend: boolean) {
  if (band === 'working') {
    return (
      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
        Working
      </span>
    );
  }
  if (band === 'night') {
    return (
      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
        Night
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
      {isWeekend ? 'Weekend' : 'Off-hours'}
    </span>
  );
}

export function SlotDetailModal({
  row,
  locations,
  timeFormat,
  onClose,
}: SlotDetailModalProps) {
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(60);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!row) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [row, onClose]);

  const summaryText = useMemo(() => {
    if (!row) return '';
    return formatSlotTextSummary(row, locations, timeFormat, duration, title);
  }, [row, locations, timeFormat, duration, title]);

  if (!row) return null;

  const startUtc = DateTime.fromMillis(row.utcMillis, { zone: 'UTC' });
  const endUtc = startUtc.plus({ minutes: duration });

  const formatRange = (zone: string) => {
    const s = startUtc.setZone(zone);
    const e = endUtc.setZone(zone);
    const fmt = timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
    const startStr = timeFormat === '12h' ? s.toFormat(fmt).toLowerCase() : s.toFormat(fmt);
    const endStr = timeFormat === '12h' ? e.toFormat(fmt).toLowerCase() : e.toFormat(fmt);
    return `${startStr} – ${endStr}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadIcs = () => {
    const ics = buildIcsContent(row, locations, timeFormat, duration, title);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-${startUtc.toFormat('yyyy-MM-dd-HHmm')}utc.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Meeting Time Details
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              UTC: {startUtc.toFormat('cccc, LLL d, yyyy')} · {formatRange('UTC')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="meeting-title"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Meeting Title (optional)
              </label>
              <input
                id="meeting-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Weekly Sync"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
              />
            </div>

            <div>
              <label
                htmlFor="meeting-duration"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Duration
              </label>
              <select
                id="meeting-duration"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
              >
                {DURATIONS.map((mins) => (
                  <option key={mins} value={mins}>
                    {mins} minutes
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2">Location</th>
                  <th className="px-3 py-2">Local Time</th>
                  <th className="px-3 py-2">Zone</th>
                  <th className="px-3 py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {locations.map((loc, idx) => {
                  const cell = row.cells[idx];
                  if (!cell) return null;
                  return (
                    <tr key={loc.id} className="bg-white dark:bg-slate-900">
                      <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                        {formatLocationLabel(loc)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRange(loc.timeZone)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {cell.dateFull}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                        {cell.abbr} ({cell.offsetLabel})
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {bandBadge(cell.band, cell.isWeekend)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Plain-text summary
            </div>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 font-mono dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              {summaryText}
            </pre>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Text Summary
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadIcs}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1d5b96] px-4 py-2 text-sm font-semibold text-white hover:bg-[#164775] dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download .ics
          </button>
        </div>
      </div>
    </div>
  );
}
