import { Navigate, Outlet } from 'react-router';
import { useProfile } from './useProfile';

/** Zasloni, ki jih delavnica ne more uporabljati; pravice preverja zaledje. */
export function OwnerOnly() {
  const profile = useProfile();
  if (profile.role !== 'OWNER') return <Navigate to="/" replace />;
  return <Outlet context={profile} />;
}
