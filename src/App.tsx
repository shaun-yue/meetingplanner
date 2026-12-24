import { lazy, Suspense, useCallback, useState } from 'react';
import { Header } from './components/Header';
import { Timetable } from './components/Timetable';
import { usePlannerStore } from './hooks/usePlannerStore';
import type { TimetableRow } from './types/planner';

const SetupPanel = lazy(() =>
  import('./components/SetupPanel').then((m) => ({ default: m.SetupPanel }))
);
const SlotDetailModal = lazy(() =>
  import('./components/SlotDetailModal').then((m) => ({ default: m.SlotDetailModal }))
);
const PresetManagerModal = lazy(() =>
  import('./components/PresetManagerModal').then((m) => ({ default: m.PresetManagerModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);

export function App() {
  const store = usePlannerStore();
  const [isModifyOpen, setIsModifyOpen] = useState(false);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<TimetableRow | null>(null);

  const openModify = useCallback(() => setIsModifyOpen(true), []);
  const closeModify = useCallback(() => setIsModifyOpen(false), []);
  const openPresets = useCallback(() => setIsPresetsOpen(true), []);
  const closePresets = useCallback(() => setIsPresetsOpen(false), []);
  const openSettings = useCallback(() => setIsSettingsOpen(true), []);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);
  const closeUtcColumn = useCallback(() => store.setShowUtcColumn(false), [store.setShowUtcColumn]);
  const selectRow = useCallback((row: TimetableRow) => setSelectedRow(row), []);
  const closeSlotDetail = useCallback(() => setSelectedRow(null), []);
  const openSettingsFromModify = useCallback(() => {
    setIsModifyOpen(false);
    setIsSettingsOpen(true);
  }, []);
  const handleSaveNewPreset = useCallback(
    (name: string, locIds: string[]) => store.savePreset(name, locIds),
    [store.savePreset]
  );

  return (
    <div className="min-h-screen flex flex-col bg-neutral-100 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        theme={store.config.preferences.theme}
        dateIso={store.dateIso}
        enabledLocations={store.dropdownLocations}
        activeLocationIds={store.activeLocationIds}
        presetCount={store.config.presets.length}
        presets={store.config.presets}
        matchingPresetId={store.matchingPresetId}
        timeFormat={store.config.preferences.timeFormat}
        showUtcColumn={store.config.preferences.showUtcColumn}
        onAddLocation={store.addLocationById}
        onApplyPreset={store.applyPreset}
        onChangeTimeFormat={store.setTimeFormat}
        onToggleUtcColumn={store.setShowUtcColumn}
        onToggleTheme={store.toggleTheme}
        onOpenModify={openModify}
        onOpenPresets={openPresets}
        onOpenSettings={openSettings}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-3 sm:px-6">
        <Timetable
          dateIso={store.dateIso}
          onChangeDate={store.setDateIso}
          locations={store.activeLocations}
          enabledLocationSet={store.enabledLocationSet}
          timeFormat={store.config.preferences.timeFormat}
          showUtcColumn={store.config.preferences.showUtcColumn}
          onRemoveLocation={store.removeLocationById}
          onCloseUtcColumn={closeUtcColumn}
          onSelectRow={selectRow}
        />
      </main>

      <Suspense fallback={null}>
        {isModifyOpen && (
          <SetupPanel
            isOpen={isModifyOpen}
            dateIso={store.dateIso}
            onChangeDate={store.setDateIso}
            locationSlots={store.locationSlots}
            enabledLocations={store.dropdownLocations}
            activeLocations={store.activeLocations}
            presets={store.config.presets}
            matchingPresetId={store.matchingPresetId}
            onSlotChange={store.setSlotValue}
            onAddSlot={store.addLocationSlot}
            onRemoveSlot={store.removeLocationSlot}
            onMoveSlot={store.moveLocationSlot}
            onApplyPreset={store.applyPreset}
            onSavePreset={handleSaveNewPreset}
            onOpenSettings={openSettingsFromModify}
            onClose={closeModify}
          />
        )}

        {selectedRow !== null && (
          <SlotDetailModal
            row={selectedRow}
            locations={store.activeLocations}
            timeFormat={store.config.preferences.timeFormat}
            onClose={closeSlotDetail}
          />
        )}

        {isPresetsOpen && (
          <PresetManagerModal
            isOpen={isPresetsOpen}
            dateIso={store.dateIso}
            presets={store.config.presets}
            enabledLocations={store.dropdownLocations}
            currentLocationIds={store.locationSlots}
            onClose={closePresets}
            onApplyPreset={store.applyPreset}
            onSavePreset={store.savePreset}
            onDeletePreset={store.deletePreset}
            onMovePreset={store.movePreset}
          />
        )}

        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            dateIso={store.dateIso}
            config={store.config}
            enabledLocationSet={store.enabledLocationSet}
            uniqueDropdownCount={store.dropdownLocations.length}
            onClose={closeSettings}
            onToggleLocation={store.toggleEnabledLocation}
            onSetEnabledLocations={store.setEnabledLocationIds}
            onImportConfig={store.importConfig}
            onResetDefaults={store.resetToDefaults}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
