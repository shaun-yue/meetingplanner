import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Globe,
  Moon,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { formatLocationLabel } from '../data/locations';
import { getLocationOffsetPreview, sortLocationsByTimezone } from '../lib/timeEngine';
import type { LocationEntry, ThemeMode, TimeFormat, TimezonePreset } from '../types/planner';

interface HeaderProps {
  theme: ThemeMode;
  dateIso: string;
  enabledLocations: LocationEntry[];
  activeLocationIds: string[];
  presetCount: number;
  presets: TimezonePreset[];
  matchingPresetId: string | null;
  timeFormat: TimeFormat;
  showUtcColumn: boolean;
  onAddLocation: (locationId: string) => void;
  onApplyPreset: (presetId: string) => void;
  onChangeTimeFormat: (fmt: TimeFormat) => void;
  onToggleUtcColumn: (show: boolean) => void;
  onToggleTheme: () => void;
  onOpenModify: () => void;
  onOpenPresets: () => void;
  onOpenSettings: () => void;
}

export const Header = memo(function Header({
  theme,
  dateIso,
  enabledLocations,
  activeLocationIds,
  presetCount,
  presets,
  matchingPresetId,
  timeFormat,
  showUtcColumn,
  onAddLocation,
  onApplyPreset,
  onChangeTimeFormat,
  onToggleUtcColumn,
  onToggleTheme,
  onOpenModify,
  onOpenPresets,
  onOpenSettings,
}: HeaderProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const addPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isAddOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (addPopoverRef.current && !addPopoverRef.current.contains(e.target as Node)) {
        setIsAddOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAddOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAddOpen]);

  const activeSet = useMemo(() => new Set(activeLocationIds), [activeLocationIds]);
  const canAddMore = activeLocationIds.length < 12;

  const availableLocations = useMemo(() => {
    if (!isAddOpen) return [];
    const remaining = enabledLocations.filter((loc) => !activeSet.has(loc.id));
    const sorted = sortLocationsByTimezone(remaining, dateIso);
    const q = addSearch.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((loc) => {
      const preview = getLocationOffsetPreview(loc, dateIso);
      const haystack = `${loc.city} ${loc.region ?? ''} ${loc.country} ${loc.timeZone} ${preview.offsetLabel} ${preview.abbr}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [isAddOpen, enabledLocations, activeSet, dateIso, addSearch]);

  return (
    <header className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-neutral-100 dark:border dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100">
            <Globe className="h-4 w-4" />
          </div>

          <button
            type="button"
            onClick={onOpenModify}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
            Modify Locations / Date
          </button>

          {/* Quick Add Timezone Popover */}
          <div className="relative" ref={addPopoverRef}>
            <button
              type="button"
              disabled={!canAddMore}
              onClick={() => {
                setAddSearch('');
                setIsAddOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
              Add Timezone
            </button>

            {isAddOpen && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-80 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
                <div className="border-b border-neutral-200 p-2 dark:border-neutral-800">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={addSearch}
                      onChange={(e) => setAddSearch(e.target.value)}
                      placeholder="Filter timezones or cities..."
                      className="w-full rounded-md border border-neutral-300 bg-neutral-50 py-1.5 pl-8 pr-2.5 text-xs text-neutral-900 focus:border-neutral-500 focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto py-1">
                  {availableLocations.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      {enabledLocations.length === activeLocationIds.length
                        ? 'All enabled timezones are already on the timetable.'
                        : 'No matching timezones found.'}
                    </div>
                  ) : (
                    <ul>
                      {availableLocations.map((loc) => {
                        const preview = getLocationOffsetPreview(loc, dateIso);
                        return (
                          <li key={loc.id}>
                            <button
                              type="button"
                              onClick={() => {
                                onAddLocation(loc.id);
                                setIsAddOpen(false);
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
                            >
                              <span className="truncate font-medium">
                                {formatLocationLabel(loc)}
                              </span>
                              <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600 tabular-nums dark:bg-neutral-800 dark:text-neutral-300">
                                {preview.offsetLabel}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="border-t border-neutral-200 bg-neutral-50 px-3 py-1.5 dark:border-neutral-800 dark:bg-neutral-800/50">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddOpen(false);
                      onOpenSettings();
                    }}
                    className="text-[11px] font-medium text-neutral-600 hover:text-neutral-950 hover:underline dark:text-neutral-400 dark:hover:text-neutral-100 cursor-pointer"
                  >
                    Manage available cities…
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {presets.length > 0 && (
            <select
              aria-label="Switch preset"
              value={matchingPresetId ?? ''}
              onChange={(e) => {
                if (e.target.value) onApplyPreset(e.target.value);
              }}
              className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs text-neutral-700 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:focus:border-neutral-400"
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
          )}

          <div className="inline-flex items-center rounded-md border border-neutral-300 bg-neutral-100 p-0.5 text-xs font-semibold dark:border-neutral-700 dark:bg-neutral-950">
            <button
              type="button"
              onClick={() => onChangeTimeFormat('24h')}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                timeFormat === '24h'
                  ? 'bg-neutral-900 text-white shadow-2xs dark:bg-neutral-200 dark:text-neutral-950'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
              }`}
            >
              24h
            </button>
            <button
              type="button"
              onClick={() => onChangeTimeFormat('12h')}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                timeFormat === '12h'
                  ? 'bg-neutral-900 text-white shadow-2xs dark:bg-neutral-200 dark:text-neutral-950'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
              }`}
            >
              12h
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleUtcColumn(!showUtcColumn)}
            className={`rounded-md border px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              showUtcColumn
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-200 dark:bg-neutral-200 dark:text-neutral-950'
                : 'border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            UTC
          </button>

          <span className="hidden h-4 w-px bg-neutral-300 dark:bg-neutral-700 sm:inline-block" />

          <button
            type="button"
            onClick={onOpenPresets}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700/80 cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
            <span>Presets</span>
            <span className="rounded-full bg-neutral-200 px-1.5 py-0.2 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
              {presetCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700/80 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
            <span>Cities</span>
            <span className="rounded-full bg-neutral-200 px-1.5 py-0.2 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
              {enabledLocations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center rounded-md border border-neutral-300 bg-white p-1.5 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700/80 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </header>
  );
});
