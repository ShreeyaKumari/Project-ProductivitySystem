export interface LockedSlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
}

export interface AvailabilityPreferences {
  weekdays: LockedSlot[];
  weekends: LockedSlot[];
  other: LockedSlot[];
}

const STORAGE_KEY = 'deyweaver.availabilityPreferences';

const DEFAULTS: AvailabilityPreferences = {
  weekdays: [],
  weekends: [],
  other: [],
};

function sanitizeSlot(input: Partial<LockedSlot> | null | undefined): LockedSlot | null {
  if (!input || typeof input !== 'object') return null;
  const label = typeof input.label === 'string' ? input.label.trim() : '';
  const startTime = typeof input.startTime === 'string' ? input.startTime : '';
  const endTime = typeof input.endTime === 'string' ? input.endTime : '';
  const id = typeof input.id === 'string' && input.id ? input.id : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (!label || !startTime || !endTime) return null;
  return { id, label, startTime, endTime };
}

function sanitizeList(input: unknown): LockedSlot[] {
  if (!Array.isArray(input)) return [];
  return input.map((item) => sanitizeSlot(item as Partial<LockedSlot>)).filter((v): v is LockedSlot => v !== null);
}

export function getDefaultAvailabilityPreferences(): AvailabilityPreferences {
  return { weekdays: [], weekends: [], other: [] };
}

export function loadAvailabilityPreferences(): AvailabilityPreferences {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultAvailabilityPreferences();
    const parsed = JSON.parse(raw) as Partial<AvailabilityPreferences>;
    return {
      weekdays: sanitizeList(parsed?.weekdays),
      weekends: sanitizeList(parsed?.weekends),
      other: sanitizeList(parsed?.other),
    };
  } catch {
    return getDefaultAvailabilityPreferences();
  }
}

export function saveAvailabilityPreferences(prefs: AvailabilityPreferences): void {
  if (typeof window === 'undefined') return;
  const sanitized: AvailabilityPreferences = {
    weekdays: sanitizeList(prefs.weekdays),
    weekends: sanitizeList(prefs.weekends),
    other: sanitizeList(prefs.other),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
}

export function createSlot(label: string, startTime: string, endTime: string): LockedSlot | null {
  return sanitizeSlot({ label, startTime, endTime });
}
