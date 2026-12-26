const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Ljubljana',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Datum trenutka v Sloveniji (LLLL-MM-DD), neodvisno od časa strežnika. */
export function toLocalDate(moment: Date): string {
  const parts = Object.fromEntries(
    dateFormat.formatToParts(moment).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function today(): string {
  return toLocalDate(new Date());
}

/** Datum brez ure, kot ga hranimo v bazi (polnoč UTC), v LLLL-MM-DD. */
export function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Prišteje mesece; 31. januar + 1 mesec je zadnji dan februarja. */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return toDateOnly(
    new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))),
  );
}

/** Število dni od `from` do `to`, negativno, če je `to` prej. */
export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS;
}
