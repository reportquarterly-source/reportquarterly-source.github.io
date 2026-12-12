import '../../nepali-calendar-api.js';

interface NepaliCalendarOptions {
  initialDate?: string;
  inputElement?: HTMLInputElement | null;
  onSelect?: (date: string) => void;
  onCancel?: () => void;
}

interface NepaliCalendarApi {
  getCurrentDate(): string;
  convertADtoBS(date: string): string;
  convertBStoAD(date: string): string;
  isValidDate(year: number, month: number, day: number): boolean;
  UI: {
    createCalendar(input: HTMLInputElement | null, options?: NepaliCalendarOptions): void;
  };
}

declare global {
  interface Window {
    NepaliCalendar?: NepaliCalendarApi;
  }
}

export function getNepaliCalendarApi(): NepaliCalendarApi {
  const calendar = window.NepaliCalendar;
  if (!calendar) {
    throw new Error('Nepali Calendar API failed to load.');
  }
  return calendar;
}

export function isFiscalYearVisible(fiscalYearCode: string): boolean {
  return fiscalYearCode !== '2084/85' || getNepaliCalendarApi().getCurrentDate() >= '2084-04-01';
}
