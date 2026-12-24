import type { Continent, LocationEntry } from '../types/planner';

export const BUILTIN_LOCATIONS: LocationEntry[] = [
  // UTC
  { id: 'utc', city: 'UTC', country: 'Coordinated Universal Time', continent: 'UTC', timeZone: 'UTC' },

  // Oceania
  { id: 'australia-melbourne', city: 'Melbourne', region: 'Victoria', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Melbourne' },
  { id: 'australia-sydney', city: 'Sydney', region: 'New South Wales', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Sydney' },
  { id: 'australia-brisbane', city: 'Brisbane', region: 'Queensland', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Brisbane' },
  { id: 'australia-adelaide', city: 'Adelaide', region: 'South Australia', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Adelaide' },
  { id: 'australia-perth', city: 'Perth', region: 'Western Australia', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Perth' },
  { id: 'australia-hobart', city: 'Hobart', region: 'Tasmania', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Hobart' },
  { id: 'australia-darwin', city: 'Darwin', region: 'Northern Territory', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Darwin' },
  { id: 'australia-canberra', city: 'Canberra', region: 'ACT', country: 'Australia', continent: 'Oceania', timeZone: 'Australia/Sydney' },
  { id: 'nz-auckland', city: 'Auckland', country: 'New Zealand', continent: 'Oceania', timeZone: 'Pacific/Auckland' },
  { id: 'nz-wellington', city: 'Wellington', country: 'New Zealand', continent: 'Oceania', timeZone: 'Pacific/Auckland' },
  { id: 'fiji-suva', city: 'Suva', country: 'Fiji', continent: 'Oceania', timeZone: 'Pacific/Fiji' },
  { id: 'us-honolulu', city: 'Honolulu', region: 'Hawaii', country: 'United States', continent: 'Oceania', timeZone: 'Pacific/Honolulu' },
  { id: 'guam-hagatna', city: 'Hagåtña', country: 'Guam', continent: 'Oceania', timeZone: 'Pacific/Guam' },
  { id: 'samoa-apia', city: 'Apia', country: 'Samoa', continent: 'Oceania', timeZone: 'Pacific/Apia' },
  { id: 'png-port-moresby', city: 'Port Moresby', country: 'Papua New Guinea', continent: 'Oceania', timeZone: 'Pacific/Port_Moresby' },

  // Europe
  { id: 'uk-london', city: 'London', region: 'England', country: 'United Kingdom', continent: 'Europe', timeZone: 'Europe/London' },
  { id: 'uk-edinburgh', city: 'Edinburgh', region: 'Scotland', country: 'United Kingdom', continent: 'Europe', timeZone: 'Europe/London' },
  { id: 'ireland-dublin', city: 'Dublin', country: 'Ireland', continent: 'Europe', timeZone: 'Europe/Dublin' },
  { id: 'portugal-lisbon', city: 'Lisbon', country: 'Portugal', continent: 'Europe', timeZone: 'Europe/Lisbon' },
  { id: 'iceland-reykjavik', city: 'Reykjavik', country: 'Iceland', continent: 'Europe', timeZone: 'Atlantic/Reykjavik' },
  { id: 'france-paris', city: 'Paris', country: 'France', continent: 'Europe', timeZone: 'Europe/Paris' },
  { id: 'germany-berlin', city: 'Berlin', country: 'Germany', continent: 'Europe', timeZone: 'Europe/Berlin' },
  { id: 'germany-munich', city: 'Munich', country: 'Germany', continent: 'Europe', timeZone: 'Europe/Berlin' },
  { id: 'germany-frankfurt', city: 'Frankfurt', country: 'Germany', continent: 'Europe', timeZone: 'Europe/Berlin' },
  { id: 'netherlands-amsterdam', city: 'Amsterdam', country: 'Netherlands', continent: 'Europe', timeZone: 'Europe/Amsterdam' },
  { id: 'belgium-brussels', city: 'Brussels', country: 'Belgium', continent: 'Europe', timeZone: 'Europe/Brussels' },
  { id: 'switzerland-zurich', city: 'Zurich', country: 'Switzerland', continent: 'Europe', timeZone: 'Europe/Zurich' },
  { id: 'switzerland-geneva', city: 'Geneva', country: 'Switzerland', continent: 'Europe', timeZone: 'Europe/Zurich' },
  { id: 'spain-madrid', city: 'Madrid', country: 'Spain', continent: 'Europe', timeZone: 'Europe/Madrid' },
  { id: 'spain-barcelona', city: 'Barcelona', country: 'Spain', continent: 'Europe', timeZone: 'Europe/Madrid' },
  { id: 'italy-rome', city: 'Rome', country: 'Italy', continent: 'Europe', timeZone: 'Europe/Rome' },
  { id: 'italy-milan', city: 'Milan', country: 'Italy', continent: 'Europe', timeZone: 'Europe/Rome' },
  { id: 'austria-vienna', city: 'Vienna', country: 'Austria', continent: 'Europe', timeZone: 'Europe/Vienna' },
  { id: 'sweden-stockholm', city: 'Stockholm', country: 'Sweden', continent: 'Europe', timeZone: 'Europe/Stockholm' },
  { id: 'norway-oslo', city: 'Oslo', country: 'Norway', continent: 'Europe', timeZone: 'Europe/Oslo' },
  { id: 'denmark-copenhagen', city: 'Copenhagen', country: 'Denmark', continent: 'Europe', timeZone: 'Europe/Copenhagen' },
  { id: 'poland-warsaw', city: 'Warsaw', country: 'Poland', continent: 'Europe', timeZone: 'Europe/Warsaw' },
  { id: 'czechia-prague', city: 'Prague', country: 'Czechia', continent: 'Europe', timeZone: 'Europe/Prague' },
  { id: 'hungary-budapest', city: 'Budapest', country: 'Hungary', continent: 'Europe', timeZone: 'Europe/Budapest' },
  { id: 'finland-helsinki', city: 'Helsinki', country: 'Finland', continent: 'Europe', timeZone: 'Europe/Helsinki' },
  { id: 'greece-athens', city: 'Athens', country: 'Greece', continent: 'Europe', timeZone: 'Europe/Athens' },
  { id: 'romania-bucharest', city: 'Bucharest', country: 'Romania', continent: 'Europe', timeZone: 'Europe/Bucharest' },
  { id: 'ukraine-kyiv', city: 'Kyiv', country: 'Ukraine', continent: 'Europe', timeZone: 'Europe/Kyiv' },
  { id: 'turkey-istanbul', city: 'Istanbul', country: 'Turkey', continent: 'Europe', timeZone: 'Europe/Istanbul' },
  { id: 'russia-moscow', city: 'Moscow', country: 'Russia', continent: 'Europe', timeZone: 'Europe/Moscow' },
  { id: 'estonia-tallinn', city: 'Tallinn', country: 'Estonia', continent: 'Europe', timeZone: 'Europe/Tallinn' },

  // Americas
  { id: 'us-new-york', city: 'New York', region: 'New York', country: 'United States', continent: 'Americas', timeZone: 'America/New_York' },
  { id: 'us-boston', city: 'Boston', region: 'Massachusetts', country: 'United States', continent: 'Americas', timeZone: 'America/New_York' },
  { id: 'us-washington-dc', city: 'Washington, D.C.', region: 'DC', country: 'United States', continent: 'Americas', timeZone: 'America/New_York' },
  { id: 'us-miami', city: 'Miami', region: 'Florida', country: 'United States', continent: 'Americas', timeZone: 'America/New_York' },
  { id: 'us-atlanta', city: 'Atlanta', region: 'Georgia', country: 'United States', continent: 'Americas', timeZone: 'America/New_York' },
  { id: 'us-chicago', city: 'Chicago', region: 'Illinois', country: 'United States', continent: 'Americas', timeZone: 'America/Chicago' },
  { id: 'us-austin', city: 'Austin', region: 'Texas', country: 'United States', continent: 'Americas', timeZone: 'America/Chicago' },
  { id: 'us-dallas', city: 'Dallas', region: 'Texas', country: 'United States', continent: 'Americas', timeZone: 'America/Chicago' },
  { id: 'us-denver', city: 'Denver', region: 'Colorado', country: 'United States', continent: 'Americas', timeZone: 'America/Denver' },
  { id: 'us-phoenix', city: 'Phoenix', region: 'Arizona', country: 'United States', continent: 'Americas', timeZone: 'America/Phoenix' },
  { id: 'us-los-angeles', city: 'Los Angeles', region: 'California', country: 'United States', continent: 'Americas', timeZone: 'America/Los_Angeles' },
  { id: 'us-san-francisco', city: 'San Francisco', region: 'California', country: 'United States', continent: 'Americas', timeZone: 'America/Los_Angeles' },
  { id: 'us-seattle', city: 'Seattle', region: 'Washington', country: 'United States', continent: 'Americas', timeZone: 'America/Los_Angeles' },
  { id: 'us-anchorage', city: 'Anchorage', region: 'Alaska', country: 'United States', continent: 'Americas', timeZone: 'America/Anchorage' },
  { id: 'canada-st-johns', city: "St. John's", region: 'Newfoundland', country: 'Canada', continent: 'Americas', timeZone: 'America/St_Johns' },
  { id: 'canada-halifax', city: 'Halifax', region: 'Nova Scotia', country: 'Canada', continent: 'Americas', timeZone: 'America/Halifax' },
  { id: 'canada-toronto', city: 'Toronto', region: 'Ontario', country: 'Canada', continent: 'Americas', timeZone: 'America/Toronto' },
  { id: 'canada-montreal', city: 'Montreal', region: 'Quebec', country: 'Canada', continent: 'Americas', timeZone: 'America/Toronto' },
  { id: 'canada-calgary', city: 'Calgary', region: 'Alberta', country: 'Canada', continent: 'Americas', timeZone: 'America/Edmonton' },
  { id: 'canada-vancouver', city: 'Vancouver', region: 'British Columbia', country: 'Canada', continent: 'Americas', timeZone: 'America/Vancouver' },
  { id: 'mexico-mexico-city', city: 'Mexico City', country: 'Mexico', continent: 'Americas', timeZone: 'America/Mexico_City' },
  { id: 'colombia-bogota', city: 'Bogotá', country: 'Colombia', continent: 'Americas', timeZone: 'America/Bogota' },
  { id: 'peru-lima', city: 'Lima', country: 'Peru', continent: 'Americas', timeZone: 'America/Lima' },
  { id: 'chile-santiago', city: 'Santiago', country: 'Chile', continent: 'Americas', timeZone: 'America/Santiago' },
  { id: 'brazil-sao-paulo', city: 'São Paulo', country: 'Brazil', continent: 'Americas', timeZone: 'America/Sao_Paulo' },
  { id: 'brazil-rio', city: 'Rio de Janeiro', country: 'Brazil', continent: 'Americas', timeZone: 'America/Sao_Paulo' },
  { id: 'argentina-buenos-aires', city: 'Buenos Aires', country: 'Argentina', continent: 'Americas', timeZone: 'America/Argentina/Buenos_Aires' },
  { id: 'uruguay-montevideo', city: 'Montevideo', country: 'Uruguay', continent: 'Americas', timeZone: 'America/Montevideo' },
  { id: 'costa-rica-san-jose', city: 'San José', country: 'Costa Rica', continent: 'Americas', timeZone: 'America/Costa_Rica' },
  { id: 'panama-panama-city', city: 'Panama City', country: 'Panama', continent: 'Americas', timeZone: 'America/Panama' },

  // Asia
  { id: 'japan-tokyo', city: 'Tokyo', country: 'Japan', continent: 'Asia', timeZone: 'Asia/Tokyo' },
  { id: 'japan-osaka', city: 'Osaka', country: 'Japan', continent: 'Asia', timeZone: 'Asia/Tokyo' },
  { id: 'south-korea-seoul', city: 'Seoul', country: 'South Korea', continent: 'Asia', timeZone: 'Asia/Seoul' },
  { id: 'china-shanghai', city: 'Shanghai', country: 'China', continent: 'Asia', timeZone: 'Asia/Shanghai' },
  { id: 'china-beijing', city: 'Beijing', country: 'China', continent: 'Asia', timeZone: 'Asia/Shanghai' },
  { id: 'china-shenzhen', city: 'Shenzhen', country: 'China', continent: 'Asia', timeZone: 'Asia/Shanghai' },
  { id: 'hong-kong', city: 'Hong Kong', country: 'Hong Kong', continent: 'Asia', timeZone: 'Asia/Hong_Kong' },
  { id: 'taiwan-taipei', city: 'Taipei', country: 'Taiwan', continent: 'Asia', timeZone: 'Asia/Taipei' },
  { id: 'singapore-singapore', city: 'Singapore', country: 'Singapore', continent: 'Asia', timeZone: 'Asia/Singapore' },
  { id: 'malaysia-kuala-lumpur', city: 'Kuala Lumpur', country: 'Malaysia', continent: 'Asia', timeZone: 'Asia/Kuala_Lumpur' },
  { id: 'philippines-manila', city: 'Manila', country: 'Philippines', continent: 'Asia', timeZone: 'Asia/Manila' },
  { id: 'indonesia-jakarta', city: 'Jakarta', country: 'Indonesia', continent: 'Asia', timeZone: 'Asia/Jakarta' },
  { id: 'indonesia-bali', city: 'Bali (Denpasar)', country: 'Indonesia', continent: 'Asia', timeZone: 'Asia/Makassar' },
  { id: 'thailand-bangkok', city: 'Bangkok', country: 'Thailand', continent: 'Asia', timeZone: 'Asia/Bangkok' },
  { id: 'vietnam-ho-chi-minh', city: 'Ho Chi Minh City', country: 'Vietnam', continent: 'Asia', timeZone: 'Asia/Ho_Chi_Minh' },
  { id: 'vietnam-hanoi', city: 'Hanoi', country: 'Vietnam', continent: 'Asia', timeZone: 'Asia/Bangkok' },
  { id: 'myanmar-yangon', city: 'Yangon', country: 'Myanmar', continent: 'Asia', timeZone: 'Asia/Yangon' },
  { id: 'bangladesh-dhaka', city: 'Dhaka', country: 'Bangladesh', continent: 'Asia', timeZone: 'Asia/Dhaka' },
  { id: 'nepal-kathmandu', city: 'Kathmandu', country: 'Nepal', continent: 'Asia', timeZone: 'Asia/Kathmandu' },
  { id: 'india-bengaluru', city: 'Bengaluru', country: 'India', continent: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'india-mumbai', city: 'Mumbai', country: 'India', continent: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'india-new-delhi', city: 'New Delhi', country: 'India', continent: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'sri-lanka-colombo', city: 'Colombo', country: 'Sri Lanka', continent: 'Asia', timeZone: 'Asia/Colombo' },
  { id: 'pakistan-karachi', city: 'Karachi', country: 'Pakistan', continent: 'Asia', timeZone: 'Asia/Karachi' },
  { id: 'uae-dubai', city: 'Dubai', country: 'United Arab Emirates', continent: 'Asia', timeZone: 'Asia/Dubai' },
  { id: 'qatar-doha', city: 'Doha', country: 'Qatar', continent: 'Asia', timeZone: 'Asia/Qatar' },
  { id: 'saudi-riyadh', city: 'Riyadh', country: 'Saudi Arabia', continent: 'Asia', timeZone: 'Asia/Riyadh' },
  { id: 'israel-tel-aviv', city: 'Tel Aviv', country: 'Israel', continent: 'Asia', timeZone: 'Asia/Jerusalem' },
  { id: 'kazakhstan-almaty', city: 'Almaty', country: 'Kazakhstan', continent: 'Asia', timeZone: 'Asia/Almaty' },

  // Africa
  { id: 'south-africa-johannesburg', city: 'Johannesburg', country: 'South Africa', continent: 'Africa', timeZone: 'Africa/Johannesburg' },
  { id: 'south-africa-cape-town', city: 'Cape Town', country: 'South Africa', continent: 'Africa', timeZone: 'Africa/Johannesburg' },
  { id: 'egypt-cairo', city: 'Cairo', country: 'Egypt', continent: 'Africa', timeZone: 'Africa/Cairo' },
  { id: 'kenya-nairobi', city: 'Nairobi', country: 'Kenya', continent: 'Africa', timeZone: 'Africa/Nairobi' },
  { id: 'nigeria-lagos', city: 'Lagos', country: 'Nigeria', continent: 'Africa', timeZone: 'Africa/Lagos' },
  { id: 'morocco-casablanca', city: 'Casablanca', country: 'Morocco', continent: 'Africa', timeZone: 'Africa/Casablanca' },
  { id: 'ghana-accra', city: 'Accra', country: 'Ghana', continent: 'Africa', timeZone: 'Africa/Accra' },
  { id: 'ethiopia-addis-ababa', city: 'Addis Ababa', country: 'Ethiopia', continent: 'Africa', timeZone: 'Africa/Addis_Ababa' },
];

function inferContinentFromIana(ianaZone: string): Continent {
  const prefix = ianaZone.split('/')[0];
  switch (prefix) {
    case 'America':
    case 'Canada':
    case 'US':
      return 'Americas';
    case 'Europe':
    case 'Atlantic':
      return 'Europe';
    case 'Asia':
    case 'Indian':
      return 'Asia';
    case 'Australia':
    case 'Pacific':
    case 'Antarctica':
      return 'Oceania';
    case 'Africa':
      return 'Africa';
    default:
      return 'UTC';
  }
}

const BUILTIN_LOCATION_MAP = new Map<string, LocationEntry>(
  BUILTIN_LOCATIONS.map((loc) => [loc.id, loc])
);

let cachedRawIanaLocations: LocationEntry[] | null = null;
let cachedRawIanaMap: Map<string, LocationEntry> | null = null;

/**
 * Lazily materializes all runtime IANA timezones only when needed
 * (e.g., when browsing the "All IANA" tab or resolving a saved `iana:*` ID).
 */
export function getRawIanaLocations(): LocationEntry[] {
  if (cachedRawIanaLocations !== null) {
    return cachedRawIanaLocations;
  }

  const intlWithSupported = Intl as typeof Intl & {
    supportedValuesOf?: (key: string) => string[];
  };
  if (typeof intlWithSupported.supportedValuesOf !== 'function') {
    cachedRawIanaLocations = [];
    cachedRawIanaMap = new Map();
    return cachedRawIanaLocations;
  }

  try {
    const zones = intlWithSupported.supportedValuesOf('timeZone');
    const entries: LocationEntry[] = new Array(zones.length);
    const map = new Map<string, LocationEntry>();

    for (let i = 0; i < zones.length; i += 1) {
      const tz = zones[i];
      const parts = tz.split('/');
      const city = parts[parts.length - 1].replace(/_/g, ' ');
      const region =
        parts.length > 2 ? parts.slice(1, -1).join(' / ').replace(/_/g, ' ') : undefined;
      const entry: LocationEntry = {
        id: `iana:${tz}`,
        city,
        region,
        country: `IANA (${tz})`,
        continent: inferContinentFromIana(tz),
        timeZone: tz,
        isRawIana: true,
      };
      entries[i] = entry;
      map.set(entry.id, entry);
    }

    cachedRawIanaLocations = entries;
    cachedRawIanaMap = map;
    return entries;
  } catch {
    cachedRawIanaLocations = [];
    cachedRawIanaMap = new Map();
    return cachedRawIanaLocations;
  }
}

export function getLocationById(id: string): LocationEntry | undefined {
  const builtin = BUILTIN_LOCATION_MAP.get(id);
  if (builtin) return builtin;

  if (id.startsWith('iana:')) {
    if (cachedRawIanaMap === null) {
      getRawIanaLocations();
    }
    return cachedRawIanaMap?.get(id);
  }
  return undefined;
}

export function formatLocationLabel(loc: LocationEntry): string {
  if (loc.id === 'utc') {
    return 'UTC — Coordinated Universal Time';
  }
  if (loc.isRawIana) {
    return loc.timeZone;
  }
  if (loc.region) {
    return `${loc.city}, ${loc.region}, ${loc.country}`;
  }
  return `${loc.city}, ${loc.country}`;
}

export function formatLocationShort(loc: LocationEntry): string {
  if (loc.id === 'utc') return 'UTC';
  if (loc.isRawIana) return loc.timeZone;
  return loc.city;
}
