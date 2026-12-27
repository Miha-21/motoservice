import type {
  Motorcycle,
  NextDue,
  ServiceType,
  UserProfile,
} from '../api/types';

const numbers = new Intl.NumberFormat('sl-SI', {
  maximumFractionDigits: 1,
  useGrouping: 'always',
});
const prices = new Intl.NumberFormat('sl-SI', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
});
// Zaledje vrača datume kot polnoč po UTC, zato jih tako tudi izpišemo.
const dates = new Intl.DateTimeFormat('sl-SI', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});
const plurals = new Intl.PluralRules('sl-SI');

export const formatKm = (km: number) => `${numbers.format(km)} km`;
export const formatHours = (hours: number) => `${numbers.format(hours)} h`;

export const formatPrice = (price: number) => prices.format(price);
export const formatDate = (date: string) => dates.format(new Date(date));

/** Npr. »23.480 km · 112 h«, neznane vrednosti izpusti. */
export function formatState(km: number | null, hours: number | null): string {
  return [km !== null && formatKm(km), hours !== null && formatHours(hours)]
    .filter(Boolean)
    .join(' · ');
}

/** Terenski motocikel pogosto beleži samo ure, takrat 0 km izpusti. */
export function formatMeters(motorcycle: Motorcycle): string {
  const { currentKm, currentHours } = motorcycle;
  const onlyHours = currentHours !== null && currentKm === 0;
  return formatState(onlyHours ? null : currentKm, currentHours);
}

export function formatDays(days: number): string {
  const form = plurals.select(days);
  const unit = form === 'one' ? 'dan' : form === 'two' ? 'dneva' : 'dni';
  return `${numbers.format(days)} ${unit}`;
}

export function formatMonths(months: number): string {
  const form = plurals.select(months);
  const unit = { one: 'mesec', two: 'meseca', few: 'meseci' }[form as string];
  return `${numbers.format(months)} ${unit ?? 'mesecev'}`;
}

/** Npr. »6.000 km ali 12 mesecev«, brez intervalov prazno. */
export function formatIntervals(type: ServiceType): string {
  const { intervalKm, intervalHours, intervalMonths } = type;
  return [
    intervalKm !== null && formatKm(intervalKm),
    intervalHours !== null && formatHours(intervalHours),
    intervalMonths !== null && formatMonths(intervalMonths),
  ]
    .filter(Boolean)
    .join(' ali ');
}

/** Npr. »čez 180 km ali 20 dni« oziroma »2 h čez rok«. */
export function formatRemaining(due: NextDue): string {
  const parts: [number | undefined, (value: number) => string][] = [
    [due.remainingKm, formatKm],
    [due.remainingHours, formatHours],
    [due.remainingDays, formatDays],
  ];
  const known = parts.flatMap(([value, format]) =>
    value === undefined ? [] : [{ value, format }],
  );

  const overdue = known.filter(({ value }) => value < 0);
  if (overdue.length > 0) {
    const text = overdue.map(({ value, format }) => format(-value));
    return `${text.join(' in ')} čez rok`;
  }
  if (known.some(({ value }) => value === 0)) return 'rok je dosežen';
  return `čez ${known.map(({ value, format }) => format(value)).join(' ali ')}`;
}

/** Npr. »23.660 km ali 12. 9. 2027«. */
export function formatDueAt(due: NextDue): string {
  return [
    due.dueKm !== undefined && formatKm(due.dueKm),
    due.dueHours !== undefined && formatHours(due.dueHours),
    due.dueDate !== undefined && formatDate(due.dueDate),
  ]
    .filter(Boolean)
    .join(' ali ');
}

/** Današnji datum (LLLL-MM-DD) v istem časovnem pasu, kot ga uporablja zaledje. */
export const todayIso = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana' }).format();

/** Ime delavnice oziroma ime in priimek. */
export const displayName = (
  user: Pick<UserProfile, 'firstName' | 'lastName' | 'workshopName'>,
) => user.workshopName ?? `${user.firstName} ${user.lastName}`;

/** Število za vnosno polje, z decimalno vejico in brez ločil tisočic. */
export const toInput = (value?: number | null) =>
  value?.toString().replace('.', ',');
