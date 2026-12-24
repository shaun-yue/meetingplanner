import { useMemo, useState } from 'react';
import { DateTime } from 'luxon';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookmarkPlus,
  Calendar,
  Check,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import { LocationSelect } from './LocationSelect';
import { getTodayIsoInZone } from '../lib/timeEngine';
import type { LocationEntry, TimezonePreset } from '../types/planner';

interface SetupPanelProps {
  dateIso: string;
  onChangeDate: (dateIso: string) => void;
  locationSlots: string[];
  enabledLocations: LocationEntry[];
  activeLocations: LocationEntry[];
  presets: TimezonePreset[];
  matchingPresetId: string | null;
  onSlotChange: (index: number, locationId: string) => void;
  onAddSlot: () => void;
  onRemoveSlot: (index: number) => void;
  onMoveSlot: (index: number, direction: 'up' | 'down') => void;
  onApplyPreset: (presetId: string) => void;
  onSavePreset: (name: string, locationIds: string[]) => void;
  onOpenPresets: () => void;
  onOpenSettings: () => void;
  onShowTimetable: () => void;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function SetupPanel({
  dateIso,
  onChangeDate,
  locationSlots,
  enabledLocations,
  activeLocations,
  presets,
  matchingPresetId,
  onSlotChange,
  onAddSlot,
  onRemoveSlot,
  onMoveSlot,
  onApplyPreset,
  onSavePreset,
  onOpenPresets,
  onOpenSettings,
  onShowTimetable,
}: SetupPanelProps) {
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const parsedDate = useMemo(() => {
    const dt = DateTime.fromISO(dateIso, { zone: 'UTC' });
    return dt.isValid ? dt : DateTime.utc();
  }, [dateIso]);

  const year = parsedDate.year;
  const month = parsedDate.month;
  const day = parsedDate.day;
  const daysInMonth = parsedDate.daysInMonth ?? 31;

  const yearOptions = useMemo(() => {
    const base = new Date().getFullYear();
    const min = Math.min(base - 2, year - 2);
    const max = Math.max(base + 5, year + 2);
    const list: number[] = [];
    for (let y = min; y <= max; y += 1) list.push(y);
    return list;
  }, [year]);

  const updateDateParts = (nextYear: number, nextMonth: number, nextDay: number) => {
    const maxDay = DateTime.utc(nextYear, nextMonth, 1).daysInMonth ?? 28;
    const clampedDay = Math.min(nextDay, maxDay);
    const iso = DateTime.utc(nextYear, nextMonth, clampedDay).toISODate();
    if (iso) onChangeDate(iso);
  };

  const selectedNonEmpty = locationSlots.filter(Boolean);
  const hasDuplicates = new Set(selectedNonEmpty).size < selectedNonEmpty.length;
  const canShowTimetable = activeLocations.length >= 2;

  const handleQuickSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPresetName.trim();
    if (!trimmed || activeLocations.length === 0) return;
    onSavePreset(
      trimmed,
      activeLocations.map((l) => l.id)
    );
    setNewPresetName('');
    setIsSavingPreset(false);
    setSavedToast(`Saved preset "${trimmed}"`);
    window.setTimeout(() => setSavedToast(null), 2500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canShowTimetable) {
      onShowTimetable();
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6 rounded-t-xl dark:border-slate-800 dark:bg-slate-800/40">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Find the Best Time Across Time Zones
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Pick a date and two or more locations, or load one of your saved timezone presets, then click{' '}
            <strong className="font-semibold text-slate-800 dark:text-slate-200">Show Timetable</strong>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="divide-y divide-slate-200 dark:divide-slate-800">
          {/* Presets Bar */}
          <div className="px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Bookmark className="h-4 w-4 text-[#1d5b96] dark:text-sky-400" />
                <span>Preset Timezones</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setIsSavingPreset((v) => !v)}
                  disabled={activeLocations.length === 0}
                  className="inline-flex items-center gap-1 font-medium text-[#1d5b96] hover:underline disabled:opacity-40 dark:text-sky-400 cursor-pointer"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save current as preset
                </button>
                <button
                  type="button"
                  onClick={onOpenPresets}
                  className="font-medium text-slate-600 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  Manage presets
                </button>
              </div>
            </div>

            {presets.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => {
                  const isActive = matchingPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyPreset(preset.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#1d5b96] bg-[#1d5b96] text-white shadow-2xs dark:border-sky-500 dark:bg-sky-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-[#1d5b96] hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{preset.name}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {preset.locationIds.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No presets saved yet. Select your locations below and click &ldquo;Save current as preset&rdquo;.
              </p>
            )}

            {isSavingPreset && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/60 p-3 dark:border-sky-800/70 dark:bg-sky-950/40">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleQuickSavePreset(e);
                    } else if (e.key === 'Escape') {
                      setIsSavingPreset(false);
                      setNewPresetName('');
                    }
                  }}
                  placeholder="Preset name (e.g., Core Team, APAC + EU)"
                  className="flex-1 min-w-52 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleQuickSavePreset}
                  disabled={!newPresetName.trim() || activeLocations.length === 0}
                  className="rounded-md bg-[#1d5b96] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#164775] disabled:opacity-40 dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
                >
                  Save Preset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSavingPreset(false);
                    setNewPresetName('');
                  }}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {savedToast && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Check className="h-3.5 w-3.5" />
                {savedToast}
              </div>
            )}
          </div>

          {/* Date Selector */}
          <div className="px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Calendar className="h-4 w-4 text-[#1d5b96] dark:text-sky-400" />
                <span>Select Date</span>
              </label>
              <button
                type="button"
                onClick={() => onChangeDate(getTodayIsoInZone())}
                className="text-xs font-medium text-[#1d5b96] hover:underline dark:text-sky-400 cursor-pointer"
              >
                Jump to Today
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
              <div className="sm:w-44">
                <label htmlFor="date-month" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Month
                </label>
                <select
                  id="date-month"
                  value={month}
                  onChange={(e) => updateDateParts(year, Number(e.target.value), day)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:w-28">
                <label htmlFor="date-day" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Day
                </label>
                <select
                  id="date-day"
                  value={day}
                  onChange={(e) => updateDateParts(year, month, Number(e.target.value))}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                >
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:w-32">
                <label htmlFor="date-year" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Year
                </label>
                <select
                  id="date-year"
                  value={year}
                  onChange={(e) => updateDateParts(Number(e.target.value), month, day)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:ml-2">
                <label htmlFor="date-native" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Calendar Picker
                </label>
                <input
                  id="date-native"
                  type="date"
                  value={dateIso}
                  onChange={(e) => {
                    if (e.target.value) onChangeDate(e.target.value);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.75 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Location Dropdowns */}
          <div className="px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Select Locations
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dropdowns currently list{' '}
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    {enabledLocations.length}
                  </strong>{' '}
                  curated cities/timezones. Location 1 anchors the calendar day.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#1d5b96] hover:bg-blue-100 dark:border-sky-800/80 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-950 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5" />
                Customize dropdown cities
              </button>
            </div>

            {enabledLocations.length === 0 && (
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
                No cities are currently enabled in your dropdown list. Open{' '}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="font-semibold underline cursor-pointer"
                >
                  Dropdown Cities Settings
                </button>{' '}
                to enable cities or timezones.
              </div>
            )}

            <div className="space-y-2.5">
              {locationSlots.map((slotValue, index) => (
                <div key={index} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <label
                    htmlFor={`location-slot-${index}`}
                    className="w-36 shrink-0 text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Location {index + 1}
                    {index === 0 && (
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Anchor
                      </span>
                    )}
                  </label>

                  <div className="flex flex-1 items-center gap-1.5">
                    <div className="flex-1">
                      <LocationSelect
                        id={`location-slot-${index}`}
                        value={slotValue}
                        dateIso={dateIso}
                        enabledLocations={enabledLocations}
                        onChange={(locId) => onSlotChange(index, locId)}
                      />
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveSlot(index, 'up')}
                        disabled={index === 0}
                        title="Move up"
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSlot(index, 'down')}
                        disabled={index === locationSlots.length - 1}
                        title="Move down"
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSlot(index)}
                        title={locationSlots.length <= 2 ? 'Clear location' : 'Remove location'}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onAddSlot}
                disabled={locationSlots.length >= 12}
                className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1d5b96] hover:text-[#1d5b96] disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add another location
              </button>

              {hasDuplicates && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Duplicate locations will be deduplicated in the timetable.
                </p>
              )}
            </div>
          </div>

          {/* Primary Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 px-5 py-4 sm:px-6 rounded-b-xl dark:bg-slate-800/40">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {canShowTimetable ? (
                <span>
                  Ready to compare{' '}
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    {activeLocations.length}
                  </strong>{' '}
                  locations on{' '}
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    {parsedDate.toFormat('cccc, LLL d, yyyy')}
                  </strong>
                  .
                </span>
              ) : (
                <span className="text-amber-700 dark:text-amber-400">
                  Please select at least 2 distinct locations to view the timetable.
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={!canShowTimetable}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1d5b96] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#164775] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
            >
              <span>Show Timetable</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
