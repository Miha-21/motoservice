import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CostsQueryDto {
  @ApiPropertyOptional({ example: 2026, description: 'Privzeto letošnje.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Leto mora biti celo število.' })
  @Min(1885, { message: 'Leto ni veljavno.' })
  @Max(2100, { message: 'Leto ni veljavno.' })
  year?: number;
}

export class CostByTypeDto {
  @ApiProperty({ example: 'oil-change' })
  serviceTypeId: string;

  @ApiProperty({ example: 'Menjava olja in filtra' })
  name: string;

  @ApiProperty({ example: 145 })
  total: number;
}

export class CostsDto {
  @ApiProperty({ example: 2026 })
  year: number;

  @ApiProperty()
  total: number;

  @ApiProperty({
    type: [Number],
    description: 'Vsote po mesecih, od januarja do decembra.',
  })
  months: number[];

  @ApiProperty({
    type: [CostByTypeDto],
    description: 'Najdražja vrsta je prva.',
  })
  byType: CostByTypeDto[];

  @ApiProperty({
    type: [Number],
    description: 'Leta z vpisanimi stroški, najnovejše prvo.',
  })
  years: number[];
}
