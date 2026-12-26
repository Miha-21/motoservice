import { Navigate, useLocation } from 'react-router';
import { Layout } from '../components/Layout';
import { useSession } from './useSession';

export function RequireAuth() {
  const session = useSession();
  const location = useLocation();
  if (!session) {
    return <Navigate to="/prijava" replace state={{ from: location }} />;
  }
  // Ob menjavi računa se zasloni postavijo na novo.
  return <Layout key={session} />;
}
