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
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<TimetableRow | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        step={store.step}
        theme={store.config.preferences.theme}
        enabledCityCount={store.config.enabledLocationIds.length}
        presetCount={store.config.presets.length}
        onToggleTheme={() =>
          store.setTheme(store.config.preferences.theme === 'dark' ? 'light' : 'dark')
        }
        onGoToSetup={() => store.setStep('setup')}
        onOpenPresets={() => setIsPresetsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {store.step === 'setup' ? (
          <SetupPanel
            dateIso={store.dateIso}
            onChangeDate={store.setDateIso}
            locationSlots={store.locationSlots}
            enabledLocations={store.enabledLocations}
            activeLocations={store.activeLocations}
            presets={store.config.presets}
            matchingPresetId={store.matchingPresetId}
            onSlotChange={store.setSlotValue}
            onAddSlot={store.addLocationSlot}
            onRemoveSlot={store.removeLocationSlot}
            onMoveSlot={store.moveLocationSlot}
            onApplyPreset={store.applyPreset}
            onSavePreset={(name, locIds) => store.savePreset(name, locIds)}
            onOpenPresets={() => setIsPresetsOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onShowTimetable={() => store.setStep('timetable')}
          />
        ) : (
          <Timetable
            dateIso={store.dateIso}
            onChangeDate={store.setDateIso}
            locations={store.activeLocations}
            enabledLocationSet={store.enabledLocationSet}
            presets={store.config.presets}
            matchingPresetId={store.matchingPresetId}
            timeFormat={store.config.preferences.timeFormat}
            showUtcColumn={store.config.preferences.showUtcColumn}
            onChangeTimeFormat={store.setTimeFormat}
            onToggleUtcColumn={store.setShowUtcColumn}
            onApplyPreset={store.applyPreset}
            onBackToSetup={() => store.setStep('setup')}
            onSelectRow={(row) => setSelectedRow(row)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        All timezone &amp; DST rules are calculated locally in your browser using IANA timezone data.
        Settings &amp; presets are saved locally in your browser.
      </footer>

      <SlotDetailModal
        row={selectedRow}
        locations={store.activeLocations}
        timeFormat={store.config.preferences.timeFormat}
        onClose={() => setSelectedRow(null)}
      />

      <PresetManagerModal
        isOpen={isPresetsOpen}
        presets={store.config.presets}
        enabledLocations={store.enabledLocations}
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
