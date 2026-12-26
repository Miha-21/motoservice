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
  return [
    ...Object.values(error.constraints ?? {}).map((text) => path + text),
    ...(error.children ?? []).flatMap((child) => flatten(child, path)),
  ];
}
