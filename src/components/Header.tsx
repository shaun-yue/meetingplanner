import { Bookmark, Globe, Moon, Settings, Sun } from 'lucide-react';
import type { PlannerStep } from '../hooks/usePlannerStore';
import type { ThemeMode } from '../types/planner';

interface HeaderProps {
  step: PlannerStep;
  theme: ThemeMode;
  enabledCityCount: number;
  presetCount: number;
  onToggleTheme: () => void;
  onGoToSetup: () => void;
  onOpenPresets: () => void;
  onOpenSettings: () => void;
}

export function Header({
  step,
  theme,
  enabledCityCount,
  presetCount,
  onToggleTheme,
  onGoToSetup,
  onOpenPresets,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onGoToSetup}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85 cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d5b96] text-white shadow-xs dark:bg-sky-600">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
              World Clock Meeting Planner
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {step === 'setup'
                ? 'Step 1 of 2 — Select date & locations'
                : 'Step 2 of 2 — Compare 24-hour timetable'}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPresets}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Bookmark className="h-4 w-4 text-[#1d5b96] dark:text-sky-400" />
            <span>Presets</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
              {presetCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="h-4 w-4 text-[#1d5b96] dark:text-sky-400" />
            <span>Dropdown Cities</span>
            <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-[#1d5b96] dark:bg-sky-950 dark:text-sky-300">
              {enabledCityCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
