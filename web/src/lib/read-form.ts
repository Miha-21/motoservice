import { ApiError } from '../api/client';
import { parseNumber } from './parse';

type Value = FormDataEntryValue | null | undefined;

/**
 * Prebere vrednosti obrazca. Preveri samo zapis števil in zbere vse napake,
 * vsebinska pravila preveri zaledje.
 */
export function createFormReader() {
  const errors: string[] = [];
  const text = (value: Value) =>
    typeof value === 'string' ? value.trim() || null : null;

  return {
    text,
    number(value: Value, label: string): number | null {
      const parsed = parseNumber(text(value) ?? '');
      if (Number.isNaN(parsed)) {
        errors.push(`${label}: vpiši veljavno število.`);
      }
      return parsed;
    },
    /** Pokliči po branju vseh polj. */
    assertValid() {
      if (errors.length > 0) throw new ApiError(400, errors);
    },
  };
}
