import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';
import { NormalizeEmail } from '../../auth/dto/normalize-email';
import { IsDateOnly } from '../../common/validation';

export class GrantAccessDto {
  @ApiProperty({
    example: 'delavnica@example.com',
    description: 'E-poštni naslov, s katerim je delavnica registrirana.',
  })
  @NormalizeEmail()
  @IsEmail({}, { message: 'E-poštni naslov ni veljaven.' })
  workshopEmail: string;

  @ApiProperty({
    example: '2027-01-31',
    description: 'Zadnji dan dostopa (vključno).',
  })
  @IsDateOnly()
  validUntil: string;
}
