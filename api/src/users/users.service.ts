import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserProfileDto, userProfileSelect } from './dto/user-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<UserProfileDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: userProfileSelect,
    });
    // Žeton je lahko še veljaven, čeprav je bil račun izbrisan.
    if (!user) throw new UnauthorizedException('Prijava je potrebna.');
    return user;
  }
}
