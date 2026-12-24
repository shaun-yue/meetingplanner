import type { PlannerConfigV1, TimezonePreset } from '../types/planner';

export const STARTER_LOCATION_IDS: string[] = [
  'australia-melbourne',
  'uk-london',
  'us-new-york',
  'us-los-angeles',
];

/**
 * Curated major global hubs — each representing a unique timezone/DST schedule
 * (no duplicate-timezone cities in the default dropdown).
 */
export const MAJOR_HUB_LOCATION_IDS: string[] = [
  'australia-melbourne',
  'uk-london',
  'us-new-york',
  'us-los-angeles',
  'australia-brisbane',
  'australia-adelaide',
  'nz-auckland',
  'japan-tokyo',
  'singapore-singapore',
  'india-bengaluru',
  'uae-dubai',
  'south-africa-johannesburg',
  'france-paris',
  'brazil-sao-paulo',
  'us-chicago',
  'us-denver',
  'utc',
];

export const DEFAULT_PRESETS: TimezonePreset[] = [
  {
    id: 'preset-starter',
    name: 'Starter (MEL · LON · NYC · LA)',
    locationIds: [...STARTER_LOCATION_IDS],
  },
  {
    id: 'preset-apac-us',
    name: 'APAC + US West',
    locationIds: [
      'australia-melbourne',
      'japan-tokyo',
      'singapore-singapore',
      'us-los-angeles',
    ],
  },
  {
    id: 'preset-transatlantic',
    name: 'Transatlantic',
    locationIds: [
      'uk-london',
      'france-paris',
      'us-new-york',
      'us-chicago',
      'us-los-angeles',
    ],
  },
];

export function createDefaultConfig(): PlannerConfigV1 {
  return {
    schemaVersion: 1,
    enabledLocationIds: [...MAJOR_HUB_LOCATION_IDS],
    presets: DEFAULT_PRESETS.map((p) => ({
      ...p,
      locationIds: [...p.locationIds],
    })),
    preferences: {
      timeFormat: '24h',
      showUtcColumn: false,
      theme: 'dark',
    },
  };
}
