import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/trim';
import { IsDateOnly, MayBeOmitted } from '../../common/validation';

export const MAX_KM = 9_999_999;
export const MAX_HOURS = 99_999;

export class CreateMotorcycleDto {
  @ApiProperty({ example: 'Yamaha' })
  @Trim()
  @IsString({ message: 'Znamka je obvezna.' })
  @IsNotEmpty({ message: 'Znamka je obvezna.' })
  @MaxLength(100, { message: 'Znamka je predolga.' })
  make: string;

  @ApiProperty({ example: 'MT-07' })
  @Trim()
  @IsString({ message: 'Model je obvezen.' })
  @IsNotEmpty({ message: 'Model je obvezen.' })
  @MaxLength(100, { message: 'Model je predolg.' })
  model: string;

  @ApiProperty({ example: 2019 })
  @IsInt({ message: 'Letnik mora biti celo število.' })
  @Min(1885, { message: 'Letnik ni veljaven.' })
  @Max(2100, { message: 'Letnik ni veljaven.' })
  year: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Trim()
  @IsString({ message: 'Številka šasije ni veljavna.' })
  @MaxLength(17, { message: 'Številka šasije ima največ 17 znakov.' })
  vin?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'LJ AB-123' })
  @IsOptional()
  @Trim()
  @IsString({ message: 'Registrska oznaka ni veljavna.' })
  @MaxLength(20, { message: 'Registrska oznaka je predolga.' })
  plate?: string | null;

  @ApiPropertyOptional({ default: false })
  @MayBeOmitted()
  @IsBoolean({ message: 'Podatek o števcu ur mora biti da ali ne.' })
  hasHourMeter?: boolean;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2019-04-15' })
  @IsOptional()
  @IsDateOnly()
  purchaseDate?: string | null;

  @ApiPropertyOptional({ default: 0, description: 'Kilometri ob nakupu.' })
  @MayBeOmitted()
  @IsInt({ message: 'Kilometri morajo biti celo število.' })
  @Min(0, { message: 'Kilometri ne smejo biti negativni.' })
  @Max(MAX_KM, { message: 'Število kilometrov je preveliko.' })
  initialKm?: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Ure motorja ob nakupu, samo za motocikle s števcem ur.',
  })
  @IsOptional()
  @IsNumber({}, { message: 'Ure motorja morajo biti število.' })
  @Min(0, { message: 'Ure motorja ne smejo biti negativne.' })
  @Max(MAX_HOURS, { message: 'Število ur je preveliko.' })
  initialHours?: number | null;
}
