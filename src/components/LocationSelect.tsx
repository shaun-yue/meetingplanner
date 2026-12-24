import { memo, useMemo } from 'react';
import { formatLocationLabel, getLocationById } from '../data/locations';
import {
  deduplicateLocationsByTimezone,
  getLocationOffsetPreview,
  sortLocationsByTimezone,
} from '../lib/timeEngine';
import type { LocationEntry } from '../types/planner';

interface LocationSelectProps {
  id: string;
  value: string;
  dateIso: string;
  enabledLocations: LocationEntry[];
  onChange: (locationId: string) => void;
  placeholder?: string;
}

export const LocationSelect = memo(function LocationSelect({
  id,
  value,
  dateIso,
  enabledLocations,
  onChange,
  placeholder = '— Select a city or timezone —',
}: LocationSelectProps) {
  const sortedUniqueEnabled = useMemo(() => {
    const year = Number(dateIso.slice(0, 4)) || 2026;
    const deduped = deduplicateLocationsByTimezone(
      enabledLocations,
      value ? [value] : [],
      year
    );
    return sortLocationsByTimezone(deduped, dateIso);
  }, [enabledLocations, value, dateIso]);

  const outsideCatalogEntry = useMemo(() => {
    if (!value) return undefined;
    const isPresent = sortedUniqueEnabled.some((l) => l.id === value);
    if (isPresent) return undefined;
    return getLocationById(value);
  }, [value, sortedUniqueEnabled]);

  const formatOptionText = (loc: LocationEntry, suffix?: string) => {
    const preview = getLocationOffsetPreview(loc, dateIso);
    const label = formatLocationLabel(loc);
    const isRedundantGmt = /^GMT[+-]/i.test(preview.abbr) || preview.abbr === preview.offsetLabel;
    const abbrSuffix = !isRedundantGmt && loc.id !== 'utc' ? ` (${preview.abbr})` : '';
    const base = `(${preview.offsetLabel}) ${label}${abbrSuffix}`;
    return suffix ? `${base} — ${suffix}` : base;
  };

  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-2xs focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400 dark:focus:ring-neutral-400/20"
    >
      <option value="">{placeholder}</option>

      {outsideCatalogEntry && (
        <option value={outsideCatalogEntry.id}>
          {formatOptionText(outsideCatalogEntry, 'Not in dropdown list')}
        </option>
      )}

      {sortedUniqueEnabled.map((loc) => (
        <option key={loc.id} value={loc.id}>
          {formatOptionText(loc)}
        </option>
      ))}
    </select>
  );
});
