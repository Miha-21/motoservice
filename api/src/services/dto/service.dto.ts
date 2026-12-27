import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../generated/prisma/enums';

export class ServiceItemTypeDto {
  @ApiProperty({ example: 'oil-change' })
  id: string;

  @ApiProperty({ example: 'Menjava olja in filtra' })
  name: string;

  @ApiProperty({ example: 'Motor' })
  category: string;
}

export class ServiceItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  serviceType: ServiceItemTypeDto;

  @ApiProperty({ type: String, nullable: true })
  parts: string | null;

  @ApiProperty({ type: Number, nullable: true })
  price: number | null;
}

export class ServiceAuthorDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty({ enum: Role })
  role: Role;

  @ApiProperty({ type: String, nullable: true })
  workshopName: string | null;
}

export class ServiceDto {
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

  @ApiProperty({ type: String, nullable: true })
  note: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ description: 'Kdo je servis vpisal.' })
  addedBy: ServiceAuthorDto;

  @ApiProperty({ type: [ServiceItemDto] })
  items: ServiceItemDto[];

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Vsota cen postavk, `null`, če nobena nima cene.',
  })
  totalPrice: number | null;

  @ApiProperty({
    description: 'Ali ga prijavljeni uporabnik sme urediti in izbrisati.',
  })
  canEdit: boolean;
}
