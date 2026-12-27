import { ApiProperty } from '@nestjs/swagger';
import { MotorcycleListItemDto } from '../../motorcycles/dto/motorcycle.dto';

export class AccessWorkshopDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ type: String, nullable: true })
  workshopName: string | null;
}

export class WorkshopAccessDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: '2027-01-31', description: 'Zadnji dan dostopa.' })
  validUntil: string;

  @ApiProperty()
  workshop: AccessWorkshopDto;
}

export class WorkshopMotorcycleDto extends MotorcycleListItemDto {
  @ApiProperty({ example: '2027-01-31', description: 'Zadnji dan dostopa.' })
  accessValidUntil: string;
}
