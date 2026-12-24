import { useState } from 'react';
import { Header } from './components/Header';
import { PresetManagerModal } from './components/PresetManagerModal';
import { SettingsModal } from './components/SettingsModal';
import { SetupPanel } from './components/SetupPanel';
import { SlotDetailModal } from './components/SlotDetailModal';
import { Timetable } from './components/Timetable';
import { usePlannerStore } from './hooks/usePlannerStore';
import type { TimetableRow } from './types/planner';

export function App() {
  const store = usePlannerStore();
  const [isModifyOpen, setIsModifyOpen] = useState(false);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<TimetableRow | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-neutral-100 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        theme={store.config.preferences.theme}
        dateIso={store.dateIso}
        enabledLocations={store.dropdownLocations}
        activeLocationIds={store.activeLocations.map((l) => l.id)}
        presetCount={store.config.presets.length}
        presets={store.config.presets}
        matchingPresetId={store.matchingPresetId}
        timeFormat={store.config.preferences.timeFormat}
        showUtcColumn={store.config.preferences.showUtcColumn}
        onAddLocation={store.addLocationById}
        onApplyPreset={store.applyPreset}
        onChangeTimeFormat={store.setTimeFormat}
        onToggleUtcColumn={store.setShowUtcColumn}
        onToggleTheme={() =>
          store.setTheme(store.config.preferences.theme === 'dark' ? 'light' : 'dark')
        }
        onOpenModify={() => setIsModifyOpen(true)}
        onOpenPresets={() => setIsPresetsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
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
          onCloseUtcColumn={() => store.setShowUtcColumn(false)}
          onSelectRow={(row) => setSelectedRow(row)}
        />
      </main>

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
        onSavePreset={(name, locIds) => store.savePreset(name, locIds)}
        onOpenSettings={() => {
          setIsModifyOpen(false);
          setIsSettingsOpen(true);
        }}
        onClose={() => setIsModifyOpen(false)}
      />

      <SlotDetailModal
        row={selectedRow}
        locations={store.activeLocations}
        timeFormat={store.config.preferences.timeFormat}
        onClose={() => setSelectedRow(null)}
      />

      <PresetManagerModal
        isOpen={isPresetsOpen}
        dateIso={store.dateIso}
        presets={store.config.presets}
        enabledLocations={store.dropdownLocations}
        currentLocationIds={store.locationSlots}
        onClose={() => setIsPresetsOpen(false)}
        onApplyPreset={store.applyPreset}
        onSavePreset={store.savePreset}
        onDeletePreset={store.deletePreset}
        onMovePreset={store.movePreset}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        dateIso={store.dateIso}
        config={store.config}
        enabledLocationSet={store.enabledLocationSet}
        uniqueDropdownCount={store.dropdownLocations.length}
        onClose={() => setIsSettingsOpen(false)}
        onToggleLocation={store.toggleEnabledLocation}
        onSetEnabledLocations={store.setEnabledLocationIds}
        onImportConfig={store.importConfig}
        onResetDefaults={store.resetToDefaults}
      />
    </div>
  );
}

export default App;
