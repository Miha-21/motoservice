import { PartialType } from '@nestjs/swagger';
import { CreateMotorcycleDto } from './create-motorcycle.dto';

/** Obvezna polja smejo manjkati, ne smejo pa biti `null`. */
export class UpdateMotorcycleDto extends PartialType(CreateMotorcycleDto, {
  skipNullProperties: false,
}) {}
