import type { PlannerConfigV1, TimezonePreset } from '../types/planner';

export const STARTER_LOCATION_IDS: string[] = [
  'australia-melbourne',
  'uk-london',
  'us-new-york',
  'us-los-angeles',
];

export const MAJOR_HUB_LOCATION_IDS: string[] = [
  'australia-melbourne',
  'uk-london',
  'us-new-york',
  'us-los-angeles',
  'australia-sydney',
  'australia-brisbane',
  'australia-adelaide',
  'australia-perth',
  'nz-auckland',
  'japan-tokyo',
  'singapore-singapore',
  'hong-kong',
  'india-bengaluru',
  'uae-dubai',
  'france-paris',
  'germany-berlin',
  'netherlands-amsterdam',
  'switzerland-zurich',
  'canada-toronto',
  'us-chicago',
  'us-denver',
  'us-san-francisco',
  'brazil-sao-paulo',
  'south-africa-johannesburg',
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
      'australia-sydney',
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
