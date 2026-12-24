import { useMemo } from 'react';
import { formatLocationLabel, getLocationById } from '../data/locations';
import { getLocationOffsetPreview } from '../lib/timeEngine';
import type { LocationEntry } from '../types/planner';

interface LocationSelectProps {
  id: string;
  value: string;
  dateIso: string;
  enabledLocations: LocationEntry[];
  onChange: (locationId: string) => void;
  placeholder?: string;
}

export function LocationSelect({
  id,
  value,
  dateIso,
  enabledLocations,
  onChange,
  placeholder = '— Select a city or timezone —',
}: LocationSelectProps) {
  const sortedEnabled = useMemo(() => {
    return [...enabledLocations].sort((a, b) => {
      if (a.id === 'utc') return 1;
      if (b.id === 'utc') return -1;
      return a.city.localeCompare(b.city);
    });
  }, [enabledLocations]);

  const outsideCatalogEntry = useMemo(() => {
    if (!value) return undefined;
    const isEnabled = enabledLocations.some((l) => l.id === value);
    if (isEnabled) return undefined;
    return getLocationById(value);
  }, [value, enabledLocations]);

  const formatOptionText = (loc: LocationEntry, suffix?: string) => {
    const preview = getLocationOffsetPreview(loc, dateIso);
    const label = formatLocationLabel(loc);
    const tzPart = preview.abbr === preview.offsetLabel
      ? preview.offsetLabel
      : `${preview.abbr}, ${preview.offsetLabel}`;
    return suffix ? `${label} (${tzPart}) — ${suffix}` : `${label} (${tzPart})`;
  };

  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-[#1d5b96] focus:ring-2 focus:ring-[#1d5b96]/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500 dark:focus:ring-sky-500/20"
    >
      <option value="">{placeholder}</option>

      {outsideCatalogEntry && (
        <option value={outsideCatalogEntry.id}>
          {formatOptionText(outsideCatalogEntry, 'Not in dropdown list')}
        </option>
      )}

      {sortedEnabled.map((loc) => (
        <option key={loc.id} value={loc.id}>
          {formatOptionText(loc)}
        </option>
      ))}
    </select>
  );
}
