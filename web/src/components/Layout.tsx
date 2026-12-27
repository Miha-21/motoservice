import { useQuery } from '@tanstack/react-query';
import { Link, Outlet } from 'react-router';
import { getProfile } from '../api/client';
import { endSession } from '../api/session';
import { displayName } from '../lib/format';
import { disablePush } from '../lib/push';
import { ErrorMessage } from './ErrorMessage';
import { Loading } from './Loading';

/** Naslednji uporabnik te naprave ne sme dobivati obvestil prejšnjega. */
function logout() {
  disablePush().catch(() => undefined);
  endSession();
}

export function Layout() {
  const profile = useQuery({ queryKey: ['me'], queryFn: getProfile });

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          MotoService
        </Link>
        <span className="user">
          {profile.data && displayName(profile.data)}
        </span>
        <button type="button" onClick={logout}>
          Odjava
        </button>
      </header>
      <main>
        {profile.isPending ? (
          <Loading />
        ) : profile.isError ? (
          <ErrorMessage
            error={profile.error}
            onRetry={() => void profile.refetch()}
          />
        ) : profile.data.role !== 'ADMIN' ? (
          <Outlet context={profile.data} />
        ) : (
          <p>Spletna aplikacija je na voljo lastnikom in delavnicam.</p>
        )}
      </main>
    </>
  );
}
