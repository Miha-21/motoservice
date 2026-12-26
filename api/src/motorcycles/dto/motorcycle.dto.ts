import { ApiProperty } from '@nestjs/swagger';

export class MotorcycleDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  make: string;

  @ApiProperty()
  model: string;

  @ApiProperty()
  year: number;

  @ApiProperty({ type: String, nullable: true })
  vin: string | null;

  @ApiProperty({ type: String, nullable: true })
  plate: string | null;

  @ApiProperty()
  hasHourMeter: boolean;

  @ApiProperty({ type: Date, nullable: true })
  purchaseDate: Date | null;

  @ApiProperty()
  initialKm: number;

  @ApiProperty({ type: Number, nullable: true })
  initialHours: number | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ description: 'Najvišje vpisano stanje števca kilometrov.' })
  currentKm: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Najvišje vpisano stanje ur, `null` brez števca ur.',
  })
  currentHours: number | null;
}
