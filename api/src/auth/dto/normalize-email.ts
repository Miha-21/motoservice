import { Transform } from 'class-transformer';

/** E-poštni naslov hranimo in iščemo brez presledkov in z malimi črkami. */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
