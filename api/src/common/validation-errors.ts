import { BadRequestException, type ValidationError } from '@nestjs/common';

/**
 * Napake pri vnosu združi v seznam besedil za uporabnika. Pri seznamih doda
 * zaporedno številko, npr. »2. postavka: Cena ne sme biti negativna.«
 */
export function validationException(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException(errors.flatMap((error) => flatten(error)));
}

function flatten(error: ValidationError, prefix = ''): string[] {
  const path = /^\d+$/.test(error.property)
    ? `${prefix}${Number(error.property) + 1}. postavka: `
    : prefix;
  // Najosnovnejše pravilo je na vrhu polja v DTO in zato v seznamu zadnje.
  // Drugih ne izpiše, sicer bi bilo prazno geslo hkrati prekratko in predolgo.
  const message = Object.values(error.constraints ?? {}).at(-1);
  return [
    ...(message ? [path + message] : []),
    ...(error.children ?? []).flatMap((child) => flatten(child, path)),
  ];
}
