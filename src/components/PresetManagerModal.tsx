import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Copy,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUILTIN_LOCATIONS,
  formatLocationLabel,
  formatLocationShort,
  getLocationById,
} from '../data/locations';
import { getLocationOffsetPreview, sortLocationsByTimezone } from '../lib/timeEngine';
import type { LocationEntry, TimezonePreset } from '../types/planner';

interface PresetManagerModalProps {
  isOpen: boolean;
  dateIso: string;
  presets: TimezonePreset[];
  enabledLocations: LocationEntry[];
  currentLocationIds: string[];
  onClose: () => void;
  onApplyPreset: (presetId: string) => void;
  onSavePreset: (name: string, locationIds: string[], existingId?: string) => void;
  onDeletePreset: (presetId: string) => void;
  onMovePreset: (presetId: string, direction: 'up' | 'down') => void;
}

export function PresetManagerModal({
  isOpen,
  dateIso,
  presets,
  enabledLocations,
  currentLocationIds,
  onClose,
  onApplyPreset,
  onSavePreset,
  onDeletePreset,
  onMovePreset,
}: PresetManagerModalProps) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftLocationIds, setDraftLocationIds] = useState<string[]>([]);
  const [cityToAdd, setCityToAdd] = useState('');
  const [showAllCitiesInPicker, setShowAllCitiesInPicker] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const pickerPool = useMemo(() => {
    const map = new Map<string, LocationEntry>();
    for (const loc of enabledLocations) map.set(loc.id, loc);
    if (showAllCitiesInPicker) {
      for (const loc of BUILTIN_LOCATIONS) map.set(loc.id, loc);
    }
    return sortLocationsByTimezone(Array.from(map.values()), dateIso);
  }, [enabledLocations, showAllCitiesInPicker, dateIso]);

  if (!isOpen) return null;

  const startNew = () => {
    setEditingId('new');
    setDraftName('');
    setDraftLocationIds(currentLocationIds.filter(Boolean));
    setCityToAdd('');
  };

  const startEdit = (preset: TimezonePreset) => {
    setEditingId(preset.id);
    setDraftName(preset.name);
    setDraftLocationIds([...preset.locationIds]);
    setCityToAdd('');
  };

  const handleDuplicate = (preset: TimezonePreset) => {
    onSavePreset(`${preset.name} (Copy)`, [...preset.locationIds]);
  };

  const handleAddDraftCity = () => {
    if (!cityToAdd || draftLocationIds.includes(cityToAdd)) return;
    setDraftLocationIds((prev) => [...prev, cityToAdd]);
    setCityToAdd('');
  };

  const handleMoveDraftCity = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= draftLocationIds.length) return;
    setDraftLocationIds((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || draftLocationIds.length === 0) return;
    onSavePreset(
      draftName.trim(),
      draftLocationIds,
      editingId && editingId !== 'new' ? editingId : undefined
    );
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-800/50">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                Named Timezone Presets
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Save groups of locations to switch between teams or regions in one click.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {editingId ? (
            <form onSubmit={handleSaveEditor} className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  {editingId === 'new' ? 'Create New Preset' : 'Edit Preset'}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200 cursor-pointer"
                >
                  ← Back to list
                </button>
              </div>

              <div>
                <label
                  htmlFor="preset-name"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                >
                  Preset Name
                </label>
                <input
                  id="preset-name"
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g., Core Engineering, APAC + London"
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                  autoFocus
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Locations in Preset ({draftLocationIds.length})
                  </span>
                  {currentLocationIds.filter(Boolean).length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftLocationIds(Array.from(new Set(currentLocationIds.filter(Boolean))))
                      }
                      className="text-xs font-medium text-neutral-700 hover:underline dark:text-neutral-300 cursor-pointer"
                    >
                      Use current planner locations
                    </button>
                  )}
                </div>

                {draftLocationIds.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                    No locations added yet. Pick cities below to add them to this preset.
                  </p>
                ) : (
                  <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-neutral-50 dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-950/60">
                    {draftLocationIds.map((id, idx) => {
                      const loc = getLocationById(id);
                      return (
                        <li
                          key={id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 w-4">
                              {idx + 1}.
                            </span>
                            <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">
                              {loc ? formatLocationLabel(loc) : id}
                            </span>
                            {idx === 0 && (
                              <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                Anchor
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveDraftCity(idx, 'up')}
                              disabled={idx === 0}
                              className="rounded p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 disabled:opacity-25 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveDraftCity(idx, 'down')}
                              disabled={idx === draftLocationIds.length - 1}
                              className="rounded p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 disabled:opacity-25 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftLocationIds((prev) => prev.filter((item) => item !== id))
                              }
                              className="rounded p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-800 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={cityToAdd}
                      onChange={(e) => setCityToAdd(e.target.value)}
                      className="flex-1 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-400"
                    >
                      <option value="">— Add a city to this preset —</option>
                      {pickerPool
                        .filter((loc) => !draftLocationIds.includes(loc.id))
                        .map((loc) => {
                          const preview = getLocationOffsetPreview(loc, dateIso);
                          return (
                            <option key={loc.id} value={loc.id}>
                              ({preview.offsetLabel}) {formatLocationLabel(loc)}
                            </option>
                          );
                        })}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddDraftCity}
                      disabled={!cityToAdd}
                      className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAllCitiesInPicker}
                      onChange={(e) => setShowAllCitiesInPicker(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-neutral-400 accent-neutral-800 dark:border-neutral-600 dark:bg-neutral-800 dark:accent-neutral-200"
                    />
                    Show all built-in global cities (not just curated dropdown list)
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="rounded-md border border-neutral-300 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!draftName.trim() || draftLocationIds.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-4 py-1.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  Save Preset
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Saved Presets ({presets.length})
                </span>
                <button
                  type="button"
                  onClick={startNew}
                  className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Preset
                </button>
              </div>

              {presets.length === 0 ? (
                <div className="rounded-lg border border-dashed border-neutral-300 p-8 text-center dark:border-neutral-700">
                  <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                    No presets saved yet
                  </p>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    Create a preset group to switch between recurring meeting locations in one click.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {presets.map((preset, idx) => (
                    <li
                      key={preset.id}
                      className="rounded-lg border border-neutral-200 bg-white p-3.5 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950/60"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                            {preset.name}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {preset.locationIds.map((id) => {
                              const loc = getLocationById(id);
                              return (
                                <span
                                  key={id}
                                  className="rounded bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                                >
                                  {loc ? formatLocationShort(loc) : id}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onApplyPreset(preset.id);
                              onClose();
                            }}
                            className="rounded-md bg-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-900 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => onMovePreset(preset.id, 'up')}
                            disabled={idx === 0}
                            title="Move up"
                            className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-25 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMovePreset(preset.id, 'down')}
                            disabled={idx === presets.length - 1}
                            title="Move down"
                            className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-25 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(preset)}
                            title="Edit preset"
                            className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(preset)}
                            title="Duplicate preset"
                            className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePreset(preset.id)}
                            title="Delete preset"
                            className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
