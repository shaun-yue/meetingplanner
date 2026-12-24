import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RotateCcw,
  Search,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { MAJOR_HUB_LOCATION_IDS, STARTER_LOCATION_IDS } from '../data/defaults';
import {
  BUILTIN_LOCATIONS,
  RAW_IANA_LOCATIONS,
  formatLocationLabel,
} from '../data/locations';
import { serializeConfigJson, validateAndParseConfig } from '../lib/storage';
import { getLocationOffsetPreview } from '../lib/timeEngine';
import type { Continent, PlannerConfigV1 } from '../types/planner';

interface SettingsModalProps {
  isOpen: boolean;
  dateIso: string;
  config: PlannerConfigV1;
  enabledLocationSet: Set<string>;
  onClose: () => void;
  onToggleLocation: (locationId: string) => void;
  onSetEnabledLocations: (locationIds: string[]) => void;
  onImportConfig: (config: PlannerConfigV1, mode: 'replace' | 'merge') => void;
  onResetDefaults: () => void;
}

type ModalTab = 'catalog' | 'backup';
type CatalogSource = 'cities' | 'iana';
type RegionFilter = 'All' | Continent;

const REGIONS: RegionFilter[] = ['All', 'Oceania', 'Europe', 'Americas', 'Asia', 'Africa', 'UTC'];

export function SettingsModal({
  isOpen,
  dateIso,
  config,
  enabledLocationSet,
  onClose,
  onToggleLocation,
  onSetEnabledLocations,
  onImportConfig,
  onResetDefaults,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('catalog');
  const [source, setSource] = useState<CatalogSource>('cities');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('All');
  const [showEnabledOnly, setShowEnabledOnly] = useState(false);
  const [search, setSearch] = useState('');

  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sourceList = source === 'cities' ? BUILTIN_LOCATIONS : RAW_IANA_LOCATIONS;

  const offsetCache = useMemo(() => {
    const map = new Map<string, { abbr: string; offsetLabel: string }>();
    for (const loc of sourceList) {
      map.set(loc.id, getLocationOffsetPreview(loc, dateIso));
    }
    return map;
  }, [sourceList, dateIso]);

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceList.filter((loc) => {
      if (regionFilter !== 'All' && loc.continent !== regionFilter) return false;
      if (showEnabledOnly && !enabledLocationSet.has(loc.id)) return false;
      if (!q) return true;

      const offsetInfo = offsetCache.get(loc.id);
      const haystack = [
        loc.city,
        loc.region ?? '',
        loc.country,
        loc.timeZone,
        offsetInfo?.abbr ?? '',
        offsetInfo?.offsetLabel ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sourceList, regionFilter, showEnabledOnly, search, enabledLocationSet, offsetCache]);

  const parsedImport = useMemo(() => {
    const trimmed = importText.trim();
    if (!trimmed) return null;
    try {
      const json = JSON.parse(trimmed);
      return validateAndParseConfig(json);
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON syntax.',
      };
    }
  }, [importText]);

  if (!isOpen) return null;

  const handleEnableFiltered = () => {
    const next = new Set(config.enabledLocationIds);
    for (const loc of filteredLocations) next.add(loc.id);
    onSetEnabledLocations(Array.from(next));
  };

  const handleDisableFiltered = () => {
    const toRemove = new Set(filteredLocations.map((l) => l.id));
    onSetEnabledLocations(config.enabledLocationIds.filter((id) => !toRemove.has(id)));
  };

  const handleDownloadJson = () => {
    const json = serializeConfigJson(config);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meeting-planner-config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    const json = serializeConfigJson(config);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
        setImportFeedback(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyImport = (mode: 'replace' | 'merge') => {
    if (!parsedImport || !parsedImport.ok) return;
    onImportConfig(parsedImport.config, mode);
    setImportFeedback(
      mode === 'replace'
        ? `Replaced configuration (${parsedImport.config.enabledLocationIds.length} dropdown cities, ${parsedImport.config.presets.length} presets).`
        : `Merged configuration (${parsedImport.config.enabledLocationIds.length} cities & ${parsedImport.config.presets.length} presets imported).`
    );
    setImportText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-[#1d5b96] dark:text-sky-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Dropdown Cities &amp; Settings
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Curate exactly which cities/timezones appear in your location dropdown menus, or back up your setup as JSON.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-white px-5 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'catalog'
                ? 'border-[#1d5b96] text-[#1d5b96] dark:border-sky-400 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Dropdown Cities ({config.enabledLocationIds.length} enabled)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'backup'
                ? 'border-[#1d5b96] text-[#1d5b96] dark:border-sky-400 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Import / Export &amp; Reset
          </button>
        </div>

        {activeTab === 'catalog' ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Search & Filters */}
            <div className="space-y-3 border-b border-slate-200 bg-slate-50/50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search city, country, IANA zone, or UTC offset..."
                    className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 focus:border-[#1d5b96] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                  />
                </div>

                {/* Source switch */}
                <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950">
                  <button
                    type="button"
                    onClick={() => setSource('cities')}
                    className={`rounded px-2.5 py-1 cursor-pointer ${
                      source === 'cities'
                        ? 'bg-[#1d5b96] text-white dark:bg-sky-600'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Global Cities ({BUILTIN_LOCATIONS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSource('iana')}
                    className={`rounded px-2.5 py-1 cursor-pointer ${
                      source === 'iana'
                        ? 'bg-[#1d5b96] text-white dark:bg-sky-600'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    All IANA ({RAW_IANA_LOCATIONS.length})
                  </button>
                </div>
              </div>

              {/* Region Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {REGIONS.map((region) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setRegionFilter(region)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                      regionFilter === region
                        ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {region}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setShowEnabledOnly((v) => !v)}
                  className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors cursor-pointer ${
                    showEnabledOnly
                      ? 'bg-[#1d5b96] text-white dark:bg-sky-600'
                      : 'bg-blue-50 text-[#1d5b96] border border-blue-200 hover:bg-blue-100 dark:border-sky-800/80 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-950'
                  }`}
                >
                  Enabled only ({config.enabledLocationIds.length})
                </button>
              </div>

              {/* Quick Starter / Bulk Actions */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">Quick sets:</span>
                <button
                  type="button"
                  onClick={() => onSetEnabledLocations([...STARTER_LOCATION_IDS])}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Starter 4 only
                </button>
                <button
                  type="button"
                  onClick={() => onSetEnabledLocations([...MAJOR_HUB_LOCATION_IDS])}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Major hubs ({MAJOR_HUB_LOCATION_IDS.length})
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button
                  type="button"
                  onClick={handleEnableFiltered}
                  className="font-medium text-[#1d5b96] hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Enable shown ({filteredLocations.length})
                </button>
                <button
                  type="button"
                  onClick={handleDisableFiltered}
                  className="font-medium text-slate-600 hover:underline dark:text-slate-400 cursor-pointer"
                >
                  Disable shown
                </button>
                <button
                  type="button"
                  onClick={() => onSetEnabledLocations([])}
                  className="font-medium text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            </div>

            {/* Checklist */}
            <div className="flex-1 overflow-y-auto px-5 py-2">
              {filteredLocations.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  No matching cities or timezones found. Try clearing your search or region filter.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredLocations.map((loc) => {
                    const checked = enabledLocationSet.has(loc.id);
                    const preview = offsetCache.get(loc.id);
                    return (
                      <li key={loc.id}>
                        <label className="flex items-center justify-between gap-3 py-2.5 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer">
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleLocation(loc.id)}
                              className="h-4 w-4 rounded border-slate-300 text-[#1d5b96] focus:ring-[#1d5b96] dark:border-slate-600 dark:bg-slate-800 dark:text-sky-500"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {formatLocationLabel(loc)}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {loc.timeZone} · {loc.continent}
                              </div>
                            </div>
                          </div>

                          {preview && (
                            <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                              {preview.abbr === preview.offsetLabel
                                ? preview.offsetLabel
                                : `${preview.abbr} (${preview.offsetLabel})`}
                            </span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : (
          /* Import / Export & Reset Tab */
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Export */}
            <section className="rounded-lg border border-slate-200 p-4 space-y-2.5 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Export Settings (JSON)
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Back up or share your curated dropdown cities ({config.enabledLocationIds.length}),
                named presets ({config.presets.length}), and clock preferences.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1d5b96] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#164775] dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download JSON File
                </button>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {copiedJson ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      Copied JSON!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy JSON
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Import */}
            <section className="rounded-lg border border-slate-200 p-4 space-y-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Import Settings (JSON)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Upload a `.json` export file or paste JSON below to replace or merge settings.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Choose .json File
                </button>
              </div>

              <textarea
                rows={6}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportFeedback(null);
                }}
                placeholder='Paste exported JSON here (e.g. { "schemaVersion": 1, ... })'
                className="w-full rounded-md border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 focus:border-[#1d5b96] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-sky-500"
              />

              {parsedImport && (
                parsedImport.ok ? (
                  <div className="space-y-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-200">
                    <div className="font-semibold">
                      Valid configuration detected: {parsedImport.config.enabledLocationIds.length}{' '}
                      dropdown cities, {parsedImport.config.presets.length} presets.
                    </div>
                    {parsedImport.warnings.length > 0 && (
                      <ul className="list-disc pl-4 text-amber-800 dark:text-amber-300">
                        {parsedImport.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApplyImport('merge')}
                        className="rounded-md bg-[#1d5b96] px-3 py-1.5 font-semibold text-white hover:bg-[#164775] dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
                      >
                        Merge with Current
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyImport('replace')}
                        className="rounded-md border border-emerald-700 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-600 dark:bg-slate-900 dark:text-emerald-200 dark:hover:bg-emerald-950 cursor-pointer"
                      >
                        Replace Current
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                    {parsedImport.error}
                  </div>
                )
              )}

              {importFeedback && (
                <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  {importFeedback}
                </div>
              )}
            </section>

            {/* Reset */}
            <section className="rounded-lg border border-rose-200 bg-rose-50/40 p-4 space-y-2.5 dark:border-rose-900/70 dark:bg-rose-950/30">
              <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">Reset to Defaults</h4>
              <p className="text-xs text-rose-800/90 dark:text-rose-300/90">
                Restores the default curated city list, starter presets (Melbourne, London, New York,
                Los Angeles), and default clock preferences.
              </p>

              {confirmReset ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      setConfirmReset(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/60 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset All Settings to Defaults
                </button>
              )}
            </section>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-800 px-4 py-1.5 text-sm font-semibold text-white hover:bg-slate-900 dark:bg-slate-200 dark:text-slate-900 dark:hover:bg-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
