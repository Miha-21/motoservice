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

export class ReadingListItemDto extends ReadingDto {
  @ApiProperty({ description: 'Vpis je nastal s servisom.' })
  fromService: boolean;
}
