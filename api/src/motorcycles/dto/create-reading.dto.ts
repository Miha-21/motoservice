import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { IsDateOnly } from '../../common/validation';
import { MAX_HOURS, MAX_KM } from './create-motorcycle.dto';

export class CreateReadingDto {
  @ApiProperty({ example: '2026-12-26' })
  @IsDateOnly()
  date: string;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 23480 })
  @IsOptional()
  @IsInt({ message: 'Kilometri morajo biti celo število.' })
  @Min(0, { message: 'Kilometri ne smejo biti negativni.' })
  @Max(MAX_KM, { message: 'Število kilometrov je preveliko.' })
  km?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsNumber({}, { message: 'Ure motorja morajo biti število.' })
  @Min(0, { message: 'Ure motorja ne smejo biti negativne.' })
  @Max(MAX_HOURS, { message: 'Število ur je preveliko.' })
  engineHours?: number | null;
}
