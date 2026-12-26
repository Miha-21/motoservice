import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Prisma, Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AccessTokenPayload } from './auth-user';
import { AuthService } from './auth.service';

const ACCESS_SECRET = 'access';
const REFRESH_SECRET = 'refresh';

describe('AuthService', () => {
  const create = jest.fn();
  const findUnique = jest.fn();
  const jwt = new JwtService();
  const service = new AuthService(
    { user: { create, findUnique } } as unknown as PrismaService,
    jwt,
    new ConfigService({
      JWT_ACCESS_SECRET: ACCESS_SECRET,
      JWT_REFRESH_SECRET: REFRESH_SECRET,
    }),
  );
  const registerDto = {
    email: 'ana@example.com',
    password: 'varno-geslo',
    firstName: 'Ana',
    lastName: 'Novak',
  };

  beforeEach(() => jest.resetAllMocks());

  describe('register', () => {
    const createdData = () =>
      (create.mock.calls as [{ data: Prisma.UserCreateInput }][])[0][0].data;

    it('shrani zgoščeno geslo in privzeto vlogo OWNER', async () => {
      await service.register({ ...registerDto, workshopName: 'Ni delavnica' });
      const data = createdData();
      expect(data.role).toBe(Role.OWNER);
      expect(data.workshopName).toBeNull();
      expect(data.passwordHash).not.toContain(registerDto.password);
      await expect(
        bcrypt.compare(registerDto.password, data.passwordHash),
      ).resolves.toBe(true);
    });

    it('delavnici shrani ime', async () => {
      await service.register({
        ...registerDto,
        role: Role.WORKSHOP,
        workshopName: 'Moto Center',
      });
      expect(createdData()).toMatchObject({
        role: Role.WORKSHOP,
        workshopName: 'Moto Center',
      });
    });

    it('zaseden naslov zavrne z 409', async () => {
      create.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('unique', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );
      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('drugih napak baze ne skrije', async () => {
      create.mockRejectedValueOnce(new Error('baza'));
      await expect(service.register(registerDto)).rejects.toThrow('baza');
    });
  });

  describe('login', () => {
    it('vrne žetona s pravilno vsebino in veljavnostjo', async () => {
      findUnique.mockResolvedValueOnce({
        id: 'u1',
        role: Role.OWNER,
        passwordHash: await bcrypt.hash('varno-geslo', 4),
      });
      const tokens = await service.login(registerDto);

      type Claims = AccessTokenPayload & { iat: number; exp: number };
      const access = jwt.verify<Claims>(tokens.accessToken, {
        secret: ACCESS_SECRET,
      });
      expect(access).toMatchObject({ sub: 'u1', role: Role.OWNER });
      expect(access.exp - access.iat).toBe(15 * 60);

      const refresh = jwt.verify<Claims>(tokens.refreshToken, {
        secret: REFRESH_SECRET,
      });
      expect(refresh.sub).toBe('u1');
      expect(refresh.exp - refresh.iat).toBe(7 * 24 * 60 * 60);
    });

    it('napačno geslo in neznan naslov vrneta enako napako', async () => {
      const message = 'Napačen e-poštni naslov ali geslo.';
      findUnique.mockResolvedValueOnce({
        id: 'u1',
        role: Role.OWNER,
        passwordHash: await bcrypt.hash('drugo-geslo', 4),
      });
      await expect(service.login(registerDto)).rejects.toThrow(message);
      findUnique.mockResolvedValueOnce(null);
      await expect(service.login(registerDto)).rejects.toThrow(message);
    });
  });

  describe('refresh', () => {
    const sign = (secret: string, expiresIn = 60) =>
      jwt.sign({ sub: 'u1' }, { secret, expiresIn });

    it('nov žeton uporabi trenutno vlogo iz baze', async () => {
      findUnique.mockResolvedValueOnce({ id: 'u1', role: Role.ADMIN });
      const { accessToken } = await service.refresh(sign(REFRESH_SECRET));
      expect(
        jwt.verify<AccessTokenPayload>(accessToken, { secret: ACCESS_SECRET }),
      ).toMatchObject({ sub: 'u1', role: Role.ADMIN });
    });

    it.each([
      ['poteklega', () => sign(REFRESH_SECRET, -10)],
      ['dostopnega', () => sign(ACCESS_SECRET)],
      ['pokvarjenega', () => 'ni-zeton'],
    ])('zavrne uporabo %s žetona', async (_name, token) => {
      await expect(service.refresh(token())).rejects.toThrow(
        UnauthorizedException,
      );
      expect(findUnique).not.toHaveBeenCalled();
    });

    it('zavrne žeton izbrisanega uporabnika', async () => {
      findUnique.mockResolvedValueOnce(null);
      await expect(service.refresh(sign(REFRESH_SECRET))).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
