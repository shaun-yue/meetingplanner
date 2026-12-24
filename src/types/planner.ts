export type Continent = 'Americas' | 'Europe' | 'Asia' | 'Oceania' | 'Africa' | 'UTC';

export interface LocationEntry {
  id: string;
  city: string;
  region?: string;
  country: string;
  continent: Continent;
  timeZone: string;
  isRawIana?: boolean;
}

export interface TimezonePreset {
  id: string;
  name: string;
  locationIds: string[];
}

export type TimeFormat = '12h' | '24h';
export type ThemeMode = 'dark' | 'light';

export interface PlannerPreferences {
  timeFormat: TimeFormat;
  showUtcColumn: boolean;
  theme: ThemeMode;
}

export interface PlannerConfigV1 {
  schemaVersion: 1;
  enabledLocationIds: string[];
  presets: TimezonePreset[];
  preferences: PlannerPreferences;
}

export type CellBand = 'working' | 'shoulder' | 'night';

export interface UpcomingDstChange {
  kind: 'starts' | 'ends';
  dateIso: string;
  dateShort: string;
  daysUntil: number;
  deltaLabel: string;
}

export interface TimetableColumnMeta {
  location: LocationEntry;
  abbr: string;
  offsetLabel: string;
  offsetMinutes: number;
  isInDST: boolean;
  hasDstTransitionOnDate: boolean;
  dstTransitionNote?: string;
  upcomingDstChange?: UpcomingDstChange;
  isOutsideCatalog: boolean;
}

export interface TimetableCell {
  locationId: string;
  iso: string;
  time12: string;
  time24: string;
  dateShort: string;
  dateFull: string;
  dateIso: string;
  dayDelta: number;
  isDateRollover: boolean;
  band: CellBand;
  isWeekend: boolean;
  abbr: string;
  offsetLabel: string;
  isInDST: boolean;
}

export interface TimetableRow {
  utcMillis: number;
  utcIso: string;
  utcTime24: string;
  utcTime12: string;
  utcDateShort: string;
  cells: TimetableCell[];
  allWorking: boolean;
  noNight: boolean;
  workingCount: number;
}

export interface TimetableData {
  anchorDateIso: string;
  anchorDateFormatted: string;
  columns: TimetableColumnMeta[];
  rows: TimetableRow[];
}
