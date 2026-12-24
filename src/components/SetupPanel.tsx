import { useEffect, useMemo, useState } from 'react';
import { DateTime } from 'luxon';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookmarkPlus,
  Calendar,
  Check,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { LocationSelect } from './LocationSelect';
import { getTodayIsoInZone } from '../lib/timeEngine';
import type { LocationEntry, TimezonePreset } from '../types/planner';

interface SetupPanelProps {
  isOpen: boolean;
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
  onOpenSettings: () => void;
  onClose: () => void;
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
  isOpen,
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
  onOpenSettings,
  onClose,
}: SetupPanelProps) {
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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

  if (!isOpen) return null;

  const updateDateParts = (nextYear: number, nextMonth: number, nextDay: number) => {
    const maxDay = DateTime.utc(nextYear, nextMonth, 1).daysInMonth ?? 28;
    const clampedDay = Math.min(nextDay, maxDay);
    const iso = DateTime.utc(nextYear, nextMonth, clampedDay).toISODate();
    if (iso) onChangeDate(iso);
  };

  const selectedNonEmpty = locationSlots.filter(Boolean);
  const hasDuplicates = new Set(selectedNonEmpty).size < selectedNonEmpty.length;
  const canClose = activeLocations.length >= 1;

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
    if (canClose) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (canClose) onClose();
      }}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-5 py-3.5 dark:border-neutral-800 dark:bg-neutral-800/50">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
            <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Modify Locations &amp; Date
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!canClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 disabled:opacity-30 dark:hover:bg-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto divide-y divide-neutral-200 dark:divide-neutral-800">
            {/* Presets Bar */}
            <div className="px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                  <Bookmark className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
                  <span>Preset Timezones</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsSavingPreset((v) => !v)}
                    disabled={activeLocations.length === 0}
                    className="inline-flex items-center gap-1 font-medium text-neutral-700 hover:text-neutral-950 hover:underline disabled:opacity-40 dark:text-neutral-300 dark:hover:text-white cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save current as preset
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
                            ? 'border-neutral-900 bg-neutral-900 text-white shadow-2xs dark:border-neutral-200 dark:bg-neutral-200 dark:text-neutral-950'
                            : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <span>{preset.name}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                            isActive
                              ? 'bg-white/20 text-white dark:bg-neutral-950/15 dark:text-neutral-900'
                              : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {preset.locationIds.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No presets saved yet. Select your locations below and click &ldquo;Save current as preset&rdquo;.
                </p>
              )}

              {isSavingPreset && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800/50">
                  <input
                    type="text"
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickSavePreset(e);
                      } else if (e.key === 'Escape') {
                        e.stopPropagation();
                        setIsSavingPreset(false);
                        setNewPresetName('');
                      }
                    }}
                    placeholder="Preset name (e.g., Core Team, APAC + EU)"
                    className="flex-1 min-w-52 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleQuickSavePreset}
                    disabled={!newPresetName.trim() || activeLocations.length === 0}
                    className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 dark:bg-neutral-200 dark:text-neutral-950 dark:hover:bg-white cursor-pointer"
                  >
                    Save Preset
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSavingPreset(false);
                      setNewPresetName('');
                    }}
                    className="rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {savedToast && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                  <Check className="h-3.5 w-3.5" />
                  {savedToast}
                </div>
              )}
            </div>

            {/* Date Selector */}
            <div className="px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <label className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                  <Calendar className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
                  <span>Select Date</span>
                </label>
                <button
                  type="button"
                  onClick={() => onChangeDate(getTodayIsoInZone())}
                  className="text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:underline dark:text-neutral-400 dark:hover:text-neutral-100 cursor-pointer"
                >
                  Jump to Today
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
                <div className="sm:w-44">
                  <label htmlFor="date-month" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    Month
                  </label>
                  <select
                    id="date-month"
                    value={month}
                    onChange={(e) => updateDateParts(year, Number(e.target.value), day)}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                  >
                    {MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:w-28">
                  <label htmlFor="date-day" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    Day
                  </label>
                  <select
                    id="date-day"
                    value={day}
                    onChange={(e) => updateDateParts(year, month, Number(e.target.value))}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                  >
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:w-32">
                  <label htmlFor="date-year" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    Year
                  </label>
                  <select
                    id="date-year"
                    value={year}
                    onChange={(e) => updateDateParts(Number(e.target.value), month, day)}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:ml-2">
                  <label htmlFor="date-native" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    Calendar Picker
                  </label>
                  <input
                    id="date-native"
                    type="date"
                    value={dateIso}
                    onChange={(e) => {
                      if (e.target.value) onChangeDate(e.target.value);
                    }}
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.75 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                  />
                </div>
              </div>
            </div>

            {/* Location Dropdowns */}
            <div className="px-5 py-4 sm:px-6">
              <h3 className="mb-3 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                Locations
              </h3>

              {enabledLocations.length === 0 && (
                <div className="mb-3 rounded-lg border border-neutral-300 bg-neutral-100 p-3 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-200">
                  No cities are currently enabled in your dropdown list. Open{' '}
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="font-semibold underline cursor-pointer"
                  >
                    Cities Settings
                  </button>{' '}
                  to enable cities or timezones.
                </div>
              )}

              <div className="space-y-2.5">
                {locationSlots.map((slotValue, index) => (
                  <div key={index} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                    <label
                      htmlFor={`location-slot-${index}`}
                      className="w-36 shrink-0 text-sm font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Location {index + 1}
                      {index === 0 && (
                        <span className="ml-1.5 rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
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
                          className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-25 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveSlot(index, 'down')}
                          disabled={index === locationSlots.length - 1}
                          title="Move down"
                          className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-25 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSlot(index)}
                          title={locationSlots.length <= 2 ? 'Clear location' : 'Remove location'}
                          className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-500 hover:text-neutral-950 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500 dark:hover:text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add another location
                </button>

                {hasDuplicates && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    Duplicate locations are deduplicated in the timetable.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50 px-5 py-3.5 sm:px-6 dark:border-neutral-800 dark:bg-neutral-800/50">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              {canClose ? (
                <span>
                  Showing{' '}
                  <strong className="font-semibold text-neutral-700 dark:text-neutral-200">
                    {activeLocations.length}
                  </strong>{' '}
                  {activeLocations.length === 1 ? 'location' : 'locations'} on{' '}
                  <strong className="font-semibold text-neutral-700 dark:text-neutral-200">
                    {parsedDate.toFormat('cccc, LLL d, yyyy')}
                  </strong>
                  .
                </span>
              ) : (
                <span className="text-neutral-700 dark:text-neutral-300">
                  Please select at least 1 location.
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={!canClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>Done</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
