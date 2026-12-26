import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches, ValidateIf } from 'class-validator';

/** Polje sme manjkati, ne sme pa biti `null` (za razliko od `IsOptional`). */
export const MayBeOmitted = () =>
  ValidateIf((_dto: object, value: unknown) => value !== undefined);

/** Datum brez ure v obliki LLLL-MM-DD. */
export const IsDateOnly = () => {
  const message = 'Datum mora biti veljaven in v obliki LLLL-MM-DD.';
  return applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message }),
    IsISO8601({ strict: true }, { message }),
  );
};
