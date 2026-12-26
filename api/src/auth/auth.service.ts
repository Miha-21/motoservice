import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Prisma, Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  UserProfileDto,
  userProfileSelect,
} from '../users/dto/user-profile.dto';
import type { AccessTokenPayload, RefreshTokenPayload } from './auth-user';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AccessTokenDto, TokensDto } from './dto/tokens.dto';

const BCRYPT_ROUNDS = 10;
type ExpiresIn = JwtSignOptions['expiresIn'];

@Injectable()
export class AuthService {
  /** Za primerjavo pri neznanem naslovu, da čas odgovora ne razkrije računa. */
  private readonly dummyHash = bcrypt.hash('neobstojec-racun', BCRYPT_ROUNDS);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<UserProfileDto> {
    const role = dto.role ?? Role.OWNER;
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    try {
      return await this.prisma.user.create({
        data: {
          email: dto.email,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
          role,
          workshopName: role === Role.WORKSHOP ? dto.workshopName : null,
        },
        select: userProfileSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Račun s tem e-poštnim naslovom že obstaja.',
        );
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<TokensDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    const matches = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? (await this.dummyHash),
    );
    if (!user || !matches) {
      throw new UnauthorizedException('Napačen e-poštni naslov ali geslo.');
    }
    const refreshPayload: RefreshTokenPayload = { sub: user.id };
    return {
      accessToken: await this.signAccessToken(user),
      refreshToken: await this.jwt.signAsync(refreshPayload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get<string>(
          'JWT_REFRESH_EXPIRES_IN',
          '7d',
        ) as ExpiresIn,
      }),
    };
  }

  async refresh(refreshToken: string): Promise<AccessTokenDto> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Seja je potekla. Prijavi se znova.');
    }
    // Vlogo preberemo iz baze, da nov žeton upošteva morebitne spremembe.
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true },
    });
    if (!user) {
      throw new UnauthorizedException('Seja je potekla. Prijavi se znova.');
    }
    return { accessToken: await this.signAccessToken(user) };
  }

  private signAccessToken(user: { id: string; role: Role }): Promise<string> {
    const payload: AccessTokenPayload = { sub: user.id, role: user.role };
    return this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>(
        'JWT_ACCESS_EXPIRES_IN',
        '15m',
      ) as ExpiresIn,
    });
  }
}
