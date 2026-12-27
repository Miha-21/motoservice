const numbers = new Intl.NumberFormat('sl-SI', {
  maximumFractionDigits: 1,
  useGrouping: 'always',
});
const prices = new Intl.NumberFormat('sl-SI', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
});
// Datumi so v bazi shranjeni kot polnoč po UTC.
const dates = new Intl.DateTimeFormat('sl-SI', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

export const formatPrice = (price: number) => prices.format(price);
export const formatDate = (date: Date) => dates.format(date);

/** Npr. »23.480 km · 112 h«, neznane vrednosti izpusti. */
export function formatState(km: number | null, hours: number | null): string {
  return [
    km !== null && `${numbers.format(km)} km`,
    hours !== null && `${numbers.format(hours)} h`,
  ]
    .filter(Boolean)
    .join(' · ');
}
