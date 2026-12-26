import { ApiProperty } from '@nestjs/swagger';

export class ReadingDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  motorcycleId: string;

  @ApiProperty()
  date: Date;

  @ApiProperty({ type: Number, nullable: true })
  km: number | null;

  @ApiProperty({ type: Number, nullable: true })
  engineHours: number | null;
}
