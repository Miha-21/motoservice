import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../common/trim';
import { CreateReadingDto } from '../../motorcycles/dto/create-reading.dto';

export class CreateServiceItemDto {
  @ApiProperty({ example: 'oil-change' })
  @IsString({ message: 'Vrsta posega je obvezna.' })
  @IsNotEmpty({ message: 'Vrsta posega je obvezna.' })
  serviceTypeId: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Motul 7100 10W-40',
  })
  @IsOptional()
  @Trim()
  @IsString({ message: 'Opis delov ni veljaven.' })
  @MaxLength(500, { message: 'Opis delov je predolg.' })
  parts?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 98 })
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Cena mora biti število z največ dvema decimalkama.' },
  )
  @Min(0, { message: 'Cena ne sme biti negativna.' })
  @Max(99_999_999, { message: 'Cena je previsoka.' })
  price?: number | null;
}

/** Datum in stanje števca imata enaka pravila kot samostojen vpis števca. */
export class CreateServiceDto extends CreateReadingDto {
  @ApiProperty({ type: [CreateServiceItemDto] })
  @IsArray({ message: 'Postavke morajo biti seznam.' })
  @ArrayNotEmpty({ message: 'Dodaj vsaj eno postavko.' })
  @ArrayMaxSize(50, { message: 'Servis ima lahko največ 50 postavk.' })
  @IsObject({ each: true, message: 'Postavka ni veljavna.' })
  @ValidateNested({ each: true })
  @Type(() => CreateServiceItemDto)
  items: CreateServiceItemDto[];

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Trim()
  @IsString({ message: 'Opomba ni veljavna.' })
  @MaxLength(2000, { message: 'Opomba je predolga.' })
  note?: string | null;
}
