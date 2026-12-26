import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsByteLength,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Role } from '../../generated/prisma/enums';
import { NormalizeEmail } from './normalize-email';
import { Trim } from '../../common/trim';

/** Skrbniškega računa z registracijo ni mogoče ustvariti. */
export const REGISTRABLE_ROLES = [Role.OWNER, Role.WORKSHOP] as const;

export class RegisterDto {
  @ApiProperty({ example: 'ana@example.com' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'E-poštni naslov ni veljaven.' })
  email: string;

  // bcrypt upošteva samo prvih 72 bajtov gesla.
  @ApiProperty({ minLength: 8, example: 'varno-geslo' })
  @IsString({ message: 'Geslo je obvezno.' })
  @MinLength(8, { message: 'Geslo mora imeti vsaj 8 znakov.' })
  @IsByteLength(0, 72, { message: 'Geslo je predolgo.' })
  password: string;

  @ApiProperty({ example: 'Ana' })
  @Trim()
  @IsString({ message: 'Ime je obvezno.' })
  @IsNotEmpty({ message: 'Ime je obvezno.' })
  @MaxLength(100, { message: 'Ime je predolgo.' })
  firstName: string;

  @ApiProperty({ example: 'Novak' })
  @Trim()
  @IsString({ message: 'Priimek je obvezen.' })
  @IsNotEmpty({ message: 'Priimek je obvezen.' })
  @MaxLength(100, { message: 'Priimek je predolg.' })
  lastName: string;

  @ApiPropertyOptional({ enum: REGISTRABLE_ROLES, default: Role.OWNER })
  @IsOptional()
  @IsIn(REGISTRABLE_ROLES, { message: 'Vloga mora biti OWNER ali WORKSHOP.' })
  role?: (typeof REGISTRABLE_ROLES)[number];

  @ApiPropertyOptional({
    description: 'Obvezno za vlogo WORKSHOP, pri drugih se ne upošteva.',
  })
  @ValidateIf((dto: RegisterDto) => dto.role === Role.WORKSHOP)
  @Trim()
  @IsString({ message: 'Ime delavnice je obvezno.' })
  @IsNotEmpty({ message: 'Ime delavnice je obvezno.' })
  @MaxLength(200, { message: 'Ime delavnice je predolgo.' })
  workshopName?: string;
}
