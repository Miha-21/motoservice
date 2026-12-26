import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { NormalizeEmail } from './normalize-email';

export class LoginDto {
  @ApiProperty({ example: 'lastnik@example.com' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'E-poštni naslov ni veljaven.' })
  email: string;

  @ApiProperty({ example: 'motoservice123' })
  @IsString({ message: 'Geslo je obvezno.' })
  @IsNotEmpty({ message: 'Geslo je obvezno.' })
  password: string;
}
