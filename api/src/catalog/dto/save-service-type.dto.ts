import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/trim';

/** Brez intervala (ali z `null`) se rok po tem merilu ne računa. */
export class SaveServiceTypeDto {
  @ApiProperty({ example: 'Olje v vilicah' })
  @Trim()
  @MaxLength(100, { message: 'Naziv je predolg.' })
  @IsNotEmpty({ message: 'Naziv je obvezen.' })
  @IsString({ message: 'Naziv je obvezen.' })
  name: string;

  @ApiProperty({ example: 'Vzmetenje' })
  @Trim()
  @MaxLength(50, { message: 'Kategorija je predolga.' })
  @IsNotEmpty({ message: 'Kategorija je obvezna.' })
  @IsString({ message: 'Kategorija je obvezna.' })
  category: string;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 20000 })
  @IsOptional()
  @Max(1_000_000, { message: 'Interval v kilometrih je prevelik.' })
  @Min(1, { message: 'Interval v kilometrih mora biti večji od 0.' })
  @IsInt({ message: 'Interval v kilometrih mora biti celo število.' })
  intervalKm?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 40 })
  @IsOptional()
  @Max(10_000, { message: 'Interval v urah je prevelik.' })
  @IsPositive({ message: 'Interval v urah mora biti večji od 0.' })
  @IsNumber({}, { message: 'Interval v urah mora biti število.' })
  intervalHours?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 24 })
  @IsOptional()
  @Max(600, { message: 'Interval v mesecih je prevelik.' })
  @Min(1, { message: 'Interval v mesecih mora biti večji od 0.' })
  @IsInt({ message: 'Interval v mesecih mora biti celo število.' })
  intervalMonths?: number | null;
}
