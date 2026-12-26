import type { Role } from '../generated/prisma/client';

/** Prijavljeni uporabnik, kot ga vidijo kontrolerji (`request.user`). */
export interface AuthUser {
  id: string;
  role: Role;
}

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface RefreshTokenPayload {
  sub: string;
}
