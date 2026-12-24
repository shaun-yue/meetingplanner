import { describe, expect, it } from 'vitest';
import { createDefaultConfig } from '../../data/defaults';
import { mergeConfigs, validateAndParseConfig } from '../storage';

describe('storage config validation & merging', () => {
  it('validates a well-formed PlannerConfigV1', () => {
    const defaults = createDefaultConfig();
    const res = validateAndParseConfig(defaults);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.config.enabledLocationIds).toContain('australia-melbourne');
      expect(res.config.presets.length).toBeGreaterThan(0);
      expect(res.warnings).toHaveLength(0);
    }
  });

  it('rejects unsupported schemaVersion or non-object payloads', () => {
    expect(validateAndParseConfig('bad').ok).toBe(false);
    expect(validateAndParseConfig({ schemaVersion: 99 }).ok).toBe(false);
  });

  it('skips unknown location IDs with warnings instead of crashing', () => {
    const res = validateAndParseConfig({
      schemaVersion: 1,
      enabledLocationIds: ['australia-melbourne', 'does-not-exist'],
      presets: [
        {
          id: 'p1',
          name: 'Custom Team',
          locationIds: ['australia-melbourne', 'uk-london', 'unknown-city'],
        },
      ],
      preferences: { timeFormat: '12h', showUtcColumn: true },
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.config.enabledLocationIds).toEqual(['australia-melbourne']);
      expect(res.config.presets[0].locationIds).toEqual(['australia-melbourne', 'uk-london']);
      expect(res.config.preferences.timeFormat).toBe('12h');
      expect(res.warnings.length).toBe(2);
    }
  });

  it('merges enabled cities and presets without duplicates', () => {
    const current = createDefaultConfig();
    const incoming = {
      schemaVersion: 1 as const,
      enabledLocationIds: ['australia-melbourne', 'iceland-reykjavik'],
      presets: [
        {
          id: 'preset-new',
          name: 'Nordics',
          locationIds: ['iceland-reykjavik', 'uk-london'],
        },
      ],
      preferences: { timeFormat: '12h' as const, showUtcColumn: true, theme: 'dark' as const },
    };

    const merged = mergeConfigs(current, incoming);
    expect(merged.enabledLocationIds).toContain('iceland-reykjavik');
    expect(merged.enabledLocationIds.filter((id) => id === 'australia-melbourne')).toHaveLength(1);
    expect(merged.presets.some((p) => p.id === 'preset-new')).toBe(true);
    expect(merged.presets.some((p) => p.id === 'preset-starter')).toBe(true);
  });

  it('resolves lazy raw iana:* location IDs during validation', () => {
    const res = validateAndParseConfig({
      schemaVersion: 1,
      enabledLocationIds: ['iana:Pacific/Chatham', 'australia-melbourne'],
      presets: [
        {
          id: 'p-iana',
          name: 'Chatham',
          locationIds: ['iana:Pacific/Chatham', 'australia-melbourne'],
        },
      ],
      preferences: { timeFormat: '24h', showUtcColumn: false, theme: 'dark' },
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.config.enabledLocationIds).toContain('iana:Pacific/Chatham');
      expect(res.config.presets[0].locationIds).toContain('iana:Pacific/Chatham');
      expect(res.warnings).toHaveLength(0);
    }
  });
});
