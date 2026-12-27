import { toDateOnly, toLocalDate } from '../common/dates';
import type { Motorcycle } from '../generated/prisma/client';

/** Dan, za katerega veljata `initialKm` in `initialHours`: nakup ali vnos. */
export function startDateOf(
  motorcycle: Pick<Motorcycle, 'purchaseDate' | 'createdAt'>,
): string {
  return motorcycle.purchaseDate
    ? toDateOnly(motorcycle.purchaseDate)
    : toLocalDate(motorcycle.createdAt);
}
