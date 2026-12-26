import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../generated/prisma/enums';

export class UserProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty({ enum: Role })
  role: Role;

  @ApiProperty({ type: String, nullable: true })
  workshopName: string | null;
}

/** Polja, ki smejo iz baze do odjemalca (brez `passwordHash`). */
export const userProfileSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  workshopName: true,
} as const;
