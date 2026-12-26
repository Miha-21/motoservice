import { ApiProperty } from '@nestjs/swagger';

export class ServiceTypeDto {
  @ApiProperty({ example: 'oil-change' })
  id: string;

  @ApiProperty({ example: 'Menjava olja in filtra' })
  name: string;

  @ApiProperty({ example: 'Motor' })
  category: string;

  @ApiProperty({ type: Number, nullable: true, example: 6000 })
  intervalKm: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 15 })
  intervalHours: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 12 })
  intervalMonths: number | null;
}
