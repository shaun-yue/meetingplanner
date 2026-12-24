import { useCallback, useEffect, useMemo, useState } from 'react';
import { createDefaultConfig, STARTER_LOCATION_IDS } from '../data/defaults';
import { getLocationById } from '../data/locations';
import { loadConfigFromStorage, mergeConfigs, saveConfigToStorage } from '../lib/storage';
import { deduplicateLocationsByTimezone, getTodayIsoInZone } from '../lib/timeEngine';
import type { LocationEntry, PlannerConfigV1, ThemeMode, TimeFormat, TimezonePreset } from '../types/planner';

export function usePlannerStore() {
  const [config, setConfig] = useState<PlannerConfigV1>(() => loadConfigFromStorage());
  const [dateIso, setDateIso] = useState<string>(() => getTodayIsoInZone());
  const [locationSlots, setLocationSlots] = useState<string[]>(() => {
    const initial = loadConfigFromStorage();
    const firstPreset = initial.presets[0];
    if (firstPreset && firstPreset.locationIds.length > 0) {
      const slots = [...firstPreset.locationIds];
      while (slots.length < 2) slots.push('');
      return slots;
    }
    return [...STARTER_LOCATION_IDS];
  });

  useEffect(() => {
    saveConfigToStorage(config);
  }, [config]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', config.preferences.theme === 'dark');
  }, [config.preferences.theme]);

  const enabledLocationSet = useMemo(
    () => new Set(config.enabledLocationIds),
    [config.enabledLocationIds]
  );

  const enabledLocations = useMemo<LocationEntry[]>(() => {
    const entries: LocationEntry[] = [];
    for (const id of config.enabledLocationIds) {
      const loc = getLocationById(id);
      if (loc) entries.push(loc);
    }
    return entries;
  }, [config.enabledLocationIds]);

  const dropdownLocations = useMemo<LocationEntry[]>(() => {
    const year = Number(dateIso.slice(0, 4)) || 2026;
    return deduplicateLocationsByTimezone(
      enabledLocations,
      [...locationSlots, ...STARTER_LOCATION_IDS],
      year
    );
  }, [enabledLocations, locationSlots, dateIso]);

  const activeLocations = useMemo<LocationEntry[]>(() => {
    const seen = new Set<string>();
    const entries: LocationEntry[] = [];
    for (const id of locationSlots) {
      if (!id || seen.has(id)) continue;
      const loc = getLocationById(id);
      if (loc) {
        seen.add(id);
        entries.push(loc);
      }
    }
    return entries;
  }, [locationSlots]);

  const matchingPresetId = useMemo<string | null>(() => {
    const cleanSelected = locationSlots.filter(Boolean);
    const found = config.presets.find(
      (p) =>
        p.locationIds.length === cleanSelected.length &&
        p.locationIds.every((id, idx) => id === cleanSelected[idx])
    );
    return found ? found.id : null;
  }, [config.presets, locationSlots]);

  const setSlotValue = useCallback((index: number, locationId: string) => {
    setLocationSlots((prev) => {
      const next = [...prev];
      next[index] = locationId;
      return next;
    });
  }, []);

  const addLocationSlot = useCallback(() => {
    setLocationSlots((prev) => (prev.length < 12 ? [...prev, ''] : prev));
  }, []);

  const addLocationById = useCallback((locationId: string) => {
    if (!locationId) return;
    setLocationSlots((prev) => {
      const cleaned = prev.filter(Boolean);
      if (cleaned.includes(locationId) || cleaned.length >= 12) return prev;
      return [...cleaned, locationId];
    });
  }, []);

  const removeLocationSlot = useCallback((index: number) => {
    setLocationSlots((prev) => {
      if (prev.length <= 2) {
        const next = [...prev];
        next[index] = '';
        return next;
      }
      return prev.filter((_, idx) => idx !== index);
    });
  }, []);

  const removeLocationById = useCallback((locationId: string) => {
    setLocationSlots((prev) => {
      const remaining = prev.filter((id) => id !== locationId);
      while (remaining.length < 2) {
        remaining.push('');
      }
      return remaining;
    });
  }, []);

  const moveLocationSlot = useCallback((index: number, direction: 'up' | 'down') => {
    setLocationSlots((prev) => {
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const applyPreset = useCallback((presetId: string) => {
    const preset = config.presets.find((p) => p.id === presetId);
    if (!preset) return;
    const slots = [...preset.locationIds];
    while (slots.length < 2) {
      slots.push('');
    }
    setLocationSlots(slots);
  }, [config.presets]);

  const savePreset = useCallback((name: string, locationIds: string[], existingId?: string) => {
    const trimmed = name.trim();
    const cleanedIds = Array.from(new Set(locationIds.filter(Boolean)));
    if (!trimmed || cleanedIds.length === 0) return;

    setConfig((prev) => {
      if (existingId) {
        return {
          ...prev,
          presets: prev.presets.map((p) =>
            p.id === existingId ? { ...p, name: trimmed, locationIds: cleanedIds } : p
          ),
        };
      }
      const newPreset: TimezonePreset = {
        id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        locationIds: cleanedIds,
      };
      return {
        ...prev,
        presets: [...prev.presets, newPreset],
      };
    });
  }, []);

  const deletePreset = useCallback((presetId: string) => {
    setConfig((prev) => ({
      ...prev,
      presets: prev.presets.filter((p) => p.id !== presetId),
    }));
  }, []);

  const movePreset = useCallback((presetId: string, direction: 'up' | 'down') => {
    setConfig((prev) => {
      const idx = prev.presets.findIndex((p) => p.id === presetId);
      if (idx === -1) return prev;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.presets.length) return prev;
      const next = [...prev.presets];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, presets: next };
    });
  }, []);

  const toggleEnabledLocation = useCallback((locationId: string) => {
    setConfig((prev) => {
      const exists = prev.enabledLocationIds.includes(locationId);
      return {
        ...prev,
        enabledLocationIds: exists
          ? prev.enabledLocationIds.filter((id) => id !== locationId)
          : [...prev.enabledLocationIds, locationId],
      };
    });
  }, []);

  const setEnabledLocationIds = useCallback((locationIds: string[]) => {
    setConfig((prev) => ({
      ...prev,
      enabledLocationIds: Array.from(new Set(locationIds)),
    }));
  }, []);

  const setTimeFormat = useCallback((timeFormat: TimeFormat) => {
    setConfig((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, timeFormat },
    }));
  }, []);

  const setShowUtcColumn = useCallback((showUtcColumn: boolean) => {
    setConfig((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, showUtcColumn },
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setConfig((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme },
    }));
  }, []);

  const importConfig = useCallback((incoming: PlannerConfigV1, mode: 'replace' | 'merge') => {
    setConfig((prev) => (mode === 'replace' ? incoming : mergeConfigs(prev, incoming)));
  }, []);

  const resetToDefaults = useCallback(() => {
    const defaults = createDefaultConfig();
    setConfig(defaults);
    setLocationSlots([...STARTER_LOCATION_IDS]);
  }, []);

  return {
    config,
    dateIso,
    setDateIso,
    locationSlots,
    setLocationSlots,
    enabledLocationSet,
    enabledLocations,
    dropdownLocations,
    activeLocations,
    matchingPresetId,
    setSlotValue,
    addLocationSlot,
    addLocationById,
    removeLocationSlot,
    removeLocationById,
    moveLocationSlot,
    applyPreset,
    savePreset,
    deletePreset,
    movePreset,
    toggleEnabledLocation,
    setEnabledLocationIds,
    setTimeFormat,
    setShowUtcColumn,
    setTheme,
    importConfig,
    resetToDefaults,
  };
}
