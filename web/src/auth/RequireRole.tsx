import { Navigate, Outlet } from 'react-router';
import type { Role } from '../api/types';
import { useProfile } from './useProfile';

/** Zasloni samo za navedene vloge; pravice preverja zaledje. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const profile = useProfile();
  if (!roles.includes(profile.role)) return <Navigate to="/" replace />;
  return <Outlet context={profile} />;
}
