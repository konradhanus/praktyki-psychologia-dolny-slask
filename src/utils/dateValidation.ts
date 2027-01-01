import {
  POLISH_HOLIDAYS_2027,
  UWR_DEADLINES_2027,
  UWR_LIMITS,
} from '../data/uwrRules';
import type {
  DateRange,
  Facility,
  PolishHoliday2027,
  WorkingDaysValidationResult,
} from '../types/facility';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const HOLIDAY_MAP_2027 = new Map<string, PolishHoliday2027>(
  POLISH_HOLIDAYS_2027.map((h) => [h.date, h]),
);

/**
 * Strictly parses a YYYY-MM-DD string into a UTC Date at 00:00:00Z.
 * Returns null for malformed strings or non-existent calendar dates (e.g. 2027-02-30).
 */
export function parseIsoDateUtc(iso: string): Date | null {
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function formatUtcDateIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatPolishDate(iso: string): string {
  const parsed = parseIsoDateUtc(iso);
  if (!parsed) return iso;
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const y = parsed.getUTCFullYear();
  return `${d}.${m}.${y}`;
}

export function formatPolishDateRange(range: DateRange): string {
  return `${formatPolishDate(range.from)} – ${formatPolishDate(range.to)}`;
}

/**
 * Validates an internship date range against UWr Clinical & Health Psychology rules:
 * - min. 105 clock hours at max. 8 h/day => min. 14 working days
 * - excludes Saturdays, Sundays, and official Polish statutory holidays in 2027
 * - checks UWr 2027 execution window (2027-02-01..2027-09-30)
 * - flags ranges starting or extending past the IPS registration deadline (2027-05-30)
 */
export function validateDateRange(range: DateRange): WorkingDaysValidationResult {
  const startDate = parseIsoDateUtc(range.from);
  const endDate = parseIsoDateUtc(range.to);

  if (!startDate || !endDate || startDate.getTime() > endDate.getTime()) {
    return {
      isValidOrder: false,
      isWithinUwrWindow: false,
      calendarDays: 0,
      workingDays: 0,
      maxPossibleHours: 0,
      meets105hRequirement: false,
      missingWorkingDays: UWR_LIMITS.MIN_WORKING_DAYS,
      recommendedDailyHours: null,
      excludedHolidays: [],
      startsAfterRegistrationDeadline: false,
      overlapsAfterRegistrationDeadline: false,
      selectedMonths: [],
    };
  }

  const normalizedFrom = formatUtcDateIso(startDate);
  const normalizedTo = formatUtcDateIso(endDate);

  const isWithinUwrWindow =
    normalizedFrom >= UWR_LIMITS.WINDOW_START &&
    normalizedTo <= UWR_LIMITS.WINDOW_END;

  let calendarDays = 0;
  let workingDays = 0;
  const excludedHolidays: Array<{ date: string; name: string }> = [];
  const monthSet = new Set<number>();

  for (
    let ts = startDate.getTime();
    ts <= endDate.getTime();
    ts += MS_PER_DAY
  ) {
    const current = new Date(ts);
    calendarDays += 1;
    monthSet.add(current.getUTCMonth() + 1);

    const dayOfWeek = current.getUTCDay(); // 0=Sun, 6=Sat
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      continue;
    }

    const iso = formatUtcDateIso(current);
    const holiday = HOLIDAY_MAP_2027.get(iso);
    if (holiday) {
      excludedHolidays.push({ date: holiday.date, name: holiday.name });
      continue;
    }

    workingDays += 1;
  }

  const maxPossibleHours = workingDays * UWR_LIMITS.MAX_HOURS_PER_DAY;
  const meets105hRequirement = maxPossibleHours >= UWR_LIMITS.REQUIRED_HOURS;
  const missingWorkingDays = Math.max(0, UWR_LIMITS.MIN_WORKING_DAYS - workingDays);
  const recommendedDailyHours =
    meets105hRequirement && workingDays > 0
      ? Math.min(
          UWR_LIMITS.MAX_HOURS_PER_DAY,
          Math.ceil((UWR_LIMITS.REQUIRED_HOURS / workingDays) * 10) / 10,
        )
      : null;

  const selectedMonths = Array.from(monthSet).sort((a, b) => a - b);

  return {
    isValidOrder: true,
    isWithinUwrWindow,
    calendarDays,
    workingDays,
    maxPossibleHours,
    meets105hRequirement,
    missingWorkingDays,
    recommendedDailyHours,
    excludedHolidays,
    startsAfterRegistrationDeadline:
      normalizedFrom > UWR_DEADLINES_2027.IPS_REGISTRATION,
    overlapsAfterRegistrationDeadline:
      normalizedTo > UWR_DEADLINES_2027.IPS_REGISTRATION,
    selectedMonths,
  };
}

/**
 * Checks whether a facility's availability matches the chosen date range.
 * - 'continuous' and 'do_potwierdzenia' always match.
 * - 'seasonal' matches when available_months is empty or overlaps selectedMonths.
 */
export function facilityMatchesDateRange(
  facility: Facility,
  range: DateRange,
): boolean {
  const { type, available_months: availableMonths } = facility.availability;
  if (type === 'continuous' || type === 'do_potwierdzenia') {
    return true;
  }
  if (!availableMonths || availableMonths.length === 0) {
    return true;
  }

  const validation = validateDateRange(range);
  if (!validation.isValidOrder || validation.selectedMonths.length === 0) {
    return true;
  }

  const availableSet = new Set(availableMonths);
  return validation.selectedMonths.some((month) => availableSet.has(month));
}
