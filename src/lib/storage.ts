import { createDefaultConfig } from '../data/defaults';
import { getLocationById } from '../data/locations';
import type { PlannerConfigV1, ThemeMode, TimeFormat, TimezonePreset } from '../types/planner';

export const STORAGE_KEY = 'meetingplanner:v1:config';

export interface ConfigValidationResult {
  ok: true;
  config: PlannerConfigV1;
  warnings: string[];
}

export interface ConfigValidationError {
  ok: false;
  error: string;
}

export type ParseConfigResult = ConfigValidationResult | ConfigValidationError;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

export function validateAndParseConfig(raw: unknown): ParseConfigResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Configuration must be a JSON object.' };
  }

  if (raw.schemaVersion !== undefined && raw.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Unsupported schemaVersion "${String(raw.schemaVersion)}". Expected 1.`,
    };
  }

  const defaults = createDefaultConfig();
  const warnings: string[] = [];

  // Validate enabledLocationIds
  let enabledLocationIds: string[];
  if (raw.enabledLocationIds === undefined) {
    enabledLocationIds = defaults.enabledLocationIds;
    warnings.push('No enabledLocationIds found; used default dropdown cities.');
  } else if (!Array.isArray(raw.enabledLocationIds)) {
    return { ok: false, error: '"enabledLocationIds" must be an array of location IDs.' };
  } else {
    const validIds: string[] = [];
    let unknownCount = 0;
    for (const item of raw.enabledLocationIds) {
      if (typeof item !== 'string') {
        return { ok: false, error: 'All entries in "enabledLocationIds" must be strings.' };
      }
      if (getLocationById(item)) {
        validIds.push(item);
      } else {
        unknownCount += 1;
      }
    }
    if (unknownCount > 0) {
      warnings.push(`Skipped ${unknownCount} unrecognized dropdown location ID(s).`);
    }
    enabledLocationIds = dedupeStrings(validIds);
  }

  // Validate presets
  let presets: TimezonePreset[];
  if (raw.presets === undefined) {
    presets = defaults.presets;
    warnings.push('No presets found; used default presets.');
  } else if (!Array.isArray(raw.presets)) {
    return { ok: false, error: '"presets" must be an array.' };
  } else {
    const parsedPresets: TimezonePreset[] = [];
    const seenPresetIds = new Set<string>();

    for (let i = 0; i < raw.presets.length; i += 1) {
      const entry = raw.presets[i];
      if (!isRecord(entry)) {
        return { ok: false, error: `Preset at index ${i} must be an object.` };
      }
      if (typeof entry.name !== 'string' || entry.name.trim().length === 0) {
        return { ok: false, error: `Preset at index ${i} must have a non-empty string "name".` };
      }
      if (!Array.isArray(entry.locationIds)) {
        return { ok: false, error: `Preset "${entry.name}" must have a "locationIds" array.` };
      }

      const validLocs: string[] = [];
      let skipped = 0;
      for (const locId of entry.locationIds) {
        if (typeof locId !== 'string') {
          return { ok: false, error: `Preset "${entry.name}" has a non-string location ID.` };
        }
        if (getLocationById(locId)) {
          validLocs.push(locId);
        } else {
          skipped += 1;
        }
      }
      if (skipped > 0) {
        warnings.push(`Skipped ${skipped} unknown location ID(s) in preset "${entry.name}".`);
      }

      let id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `preset-${i + 1}`;
      while (seenPresetIds.has(id)) {
        id = `${id}-${i + 1}`;
      }
      seenPresetIds.add(id);

      if (validLocs.length > 0) {
        parsedPresets.push({
          id,
          name: entry.name.trim(),
          locationIds: dedupeStrings(validLocs),
        });
      } else {
        warnings.push(`Skipped preset "${entry.name}" because it had no valid locations.`);
      }
    }
    presets = parsedPresets;
  }

  // Validate preferences
  let timeFormat: TimeFormat = defaults.preferences.timeFormat;
  let showUtcColumn = defaults.preferences.showUtcColumn;
  let theme: ThemeMode = defaults.preferences.theme;

  if (raw.preferences !== undefined) {
    if (!isRecord(raw.preferences)) {
      return { ok: false, error: '"preferences" must be an object.' };
    }
    if (raw.preferences.timeFormat !== undefined) {
      if (raw.preferences.timeFormat === '12h' || raw.preferences.timeFormat === '24h') {
        timeFormat = raw.preferences.timeFormat;
      } else {
        warnings.push('Invalid timeFormat in preferences; defaulted to 24h.');
      }
    }
    if (raw.preferences.showUtcColumn !== undefined) {
      if (typeof raw.preferences.showUtcColumn === 'boolean') {
        showUtcColumn = raw.preferences.showUtcColumn;
      } else {
        warnings.push('Invalid showUtcColumn in preferences; defaulted to false.');
      }
    }
    if (raw.preferences.theme !== undefined) {
      if (raw.preferences.theme === 'dark' || raw.preferences.theme === 'light') {
        theme = raw.preferences.theme;
      } else {
        warnings.push('Invalid theme in preferences; defaulted to dark.');
      }
    }
  }

  return {
    ok: true,
    config: {
      schemaVersion: 1,
      enabledLocationIds,
      presets,
      preferences: {
        timeFormat,
        showUtcColumn,
        theme,
      },
    },
    warnings,
  };
}

export function mergeConfigs(
  current: PlannerConfigV1,
  incoming: PlannerConfigV1
): PlannerConfigV1 {
  const mergedEnabled = dedupeStrings([
    ...current.enabledLocationIds,
    ...incoming.enabledLocationIds,
  ]);

  const presetMap = new Map<string, TimezonePreset>();
  for (const p of current.presets) {
    presetMap.set(p.id, { ...p, locationIds: [...p.locationIds] });
  }
  for (const p of incoming.presets) {
    presetMap.set(p.id, { ...p, locationIds: [...p.locationIds] });
  }

  return {
    schemaVersion: 1,
    enabledLocationIds: mergedEnabled,
    presets: Array.from(presetMap.values()),
    preferences: { ...incoming.preferences },
  };
}

export function loadConfigFromStorage(): PlannerConfigV1 {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultConfig();
  }
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      return createDefaultConfig();
    }
    const parsed = JSON.parse(rawText);
    const validated = validateAndParseConfig(parsed);
    if (validated.ok) {
      return validated.config;
    }
    return createDefaultConfig();
  } catch {
    return createDefaultConfig();
  }
}

export function saveConfigToStorage(config: PlannerConfigV1): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota or privacy mode errors
  }
}

export function serializeConfigJson(config: PlannerConfigV1): string {
  return JSON.stringify(config, null, 2);
}
