import type { NextDue } from '../api/types';

const numbers = new Intl.NumberFormat('sl-SI', { maximumFractionDigits: 1 });
const plurals = new Intl.PluralRules('sl-SI');

export const formatKm = (km: number) => `${numbers.format(km)} km`;
export const formatHours = (hours: number) => `${numbers.format(hours)} h`;

export function formatDays(days: number): string {
  const form = plurals.select(days);
  const unit = form === 'one' ? 'dan' : form === 'two' ? 'dneva' : 'dni';
  return `${numbers.format(days)} ${unit}`;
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
