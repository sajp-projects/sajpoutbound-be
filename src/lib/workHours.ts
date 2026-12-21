import moment from 'moment-timezone';

/**
 * Role work hours ("jam kerja").
 *
 * A role with work hours enabled may only use the system inside one of its
 * windows. Times are wall-clock Asia/Jakarta, independent of the server's TZ.
 *
 * A window belongs to the day it starts on. When endTime <= startTime the
 * window runs past midnight, e.g. Senin 22:00-06:00 covers Senin 22:00 until
 * Selasa 06:00.
 */

export const WORK_HOURS_TIMEZONE = 'Asia/Jakarta';

/** Index = ISO weekday (1 = Senin ... 7 = Minggu). */
export const DAY_NAMES = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/** "HH:mm" from 00:00 to 23:59. */
export const START_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
/** "HH:mm" from 00:00 to 24:00. */
export const END_TIME_PATTERN = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;

export interface WorkHourWindow {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const isOvernight = (window: WorkHourWindow): boolean =>
  timeToMinutes(window.endTime) <= timeToMinutes(window.startTime);

/** The current Jakarta wall-clock time as ISO weekday and minutes since midnight. */
export const getJakartaNow = (now: Date = new Date()) => {
  const jakarta = moment(now).tz(WORK_HOURS_TIMEZONE);
  return {
    dayOfWeek: jakarta.isoWeekday(),
    minuteOfDay: jakarta.hours() * 60 + jakarta.minutes(),
  };
};

/** Whether `now` falls inside any of the windows. */
export const isWithinWorkHours = (windows: WorkHourWindow[], now: Date = new Date()): boolean => {
  const { dayOfWeek, minuteOfDay } = getJakartaNow(now);
  const previousDay = dayOfWeek === 1 ? 7 : dayOfWeek - 1;

  return windows.some((window) => {
    const start = timeToMinutes(window.startTime);
    const end = timeToMinutes(window.endTime);

    if (!isOvernight(window)) {
      return window.dayOfWeek === dayOfWeek && minuteOfDay >= start && minuteOfDay < end;
    }

    // Overnight: the evening part on its own day, the morning part on the next day
    if (window.dayOfWeek === dayOfWeek && minuteOfDay >= start) return true;
    if (window.dayOfWeek === previousDay && minuteOfDay < end) return true;
    return false;
  });
};

/** Sort windows by day, then start time. */
export const sortWorkHours = <T extends WorkHourWindow>(windows: T[]): T[] =>
  [...windows].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );

/** "07:00-12:00, 13:00-17:00" for one day, or null when the day has no windows. */
export const describeDay = (windows: WorkHourWindow[], dayOfWeek: number): string | null => {
  const dayWindows = sortWorkHours(windows.filter((w) => w.dayOfWeek === dayOfWeek));
  if (dayWindows.length === 0) return null;

  return dayWindows
    .map((w) => `${w.startTime}-${w.endTime}${isOvernight(w) ? ' (hari berikutnya)' : ''}`)
    .join(', ');
};

/** The message shown to a user who is outside their role's work hours. */
export const buildOutsideWorkHoursMessage = (
  windows: WorkHourWindow[],
  now: Date = new Date(),
): string => {
  const { dayOfWeek } = getJakartaNow(now);
  const today = describeDay(windows, dayOfWeek);
  const dayName = DAY_NAMES[dayOfWeek];

  const schedule = today
    ? `Jam kerja hari ${dayName}: ${today} WIB.`
    : `Hari ${dayName} tidak termasuk jam kerja peran Anda.`;

  return `Anda berada di luar jam kerja. ${schedule} Silakan hubungi administrator jika membutuhkan akses.`;
};

/**
 * Validation for a full schedule: returns an error message, or null when valid.
 * Format is checked by Joi; this covers rules across windows.
 */
export const findWorkHoursProblem = (windows: WorkHourWindow[]): string | null => {
  for (const window of windows) {
    if (window.startTime === window.endTime) {
      return `Jam mulai dan jam selesai pada hari ${DAY_NAMES[window.dayOfWeek]} tidak boleh sama`;
    }
  }

  // Overlap check, with every window expanded onto a 7-day minute line
  const WEEK = 7 * 24 * 60;
  const segments: { start: number; end: number; day: number }[] = [];

  for (const window of windows) {
    const dayStart = (window.dayOfWeek - 1) * 24 * 60;
    const start = dayStart + timeToMinutes(window.startTime);
    let end = dayStart + timeToMinutes(window.endTime);
    if (isOvernight(window)) end += 24 * 60;

    if (end <= WEEK) {
      segments.push({ start, end, day: window.dayOfWeek });
    } else {
      // Minggu night running into Senin morning wraps around the week
      segments.push({ start, end: WEEK, day: window.dayOfWeek });
      segments.push({ start: 0, end: end - WEEK, day: window.dayOfWeek });
    }
  }

  segments.sort((a, b) => a.start - b.start);
  for (let i = 1; i < segments.length; i++) {
    if (segments[i].start < segments[i - 1].end) {
      const first = DAY_NAMES[segments[i - 1].day];
      const second = DAY_NAMES[segments[i].day];
      return first === second
        ? `Jam kerja pada hari ${first} saling tumpang tindih`
        : `Jam kerja hari ${first} tumpang tindih dengan hari ${second}`;
    }
  }

  return null;
};
