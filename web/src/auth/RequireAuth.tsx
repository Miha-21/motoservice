import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Layout } from '../components/Layout';
import { useSession } from './useSession';

export function RequireAuth() {
  const session = useSession();
  const [initialSession] = useState(session);
  const location = useLocation();
  if (!session) {
    // Po odjavi se lahko prijavi drug uporabnik, zato se začne na seznamu.
    const state = initialSession ? null : { from: location };
    return <Navigate to="/prijava" replace state={state} />;
  }
  // Ob menjavi računa se zasloni postavijo na novo.
  return <Layout key={session} />;
}
