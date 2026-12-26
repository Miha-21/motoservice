import { useQuery } from '@tanstack/react-query';
import { Link, Outlet } from 'react-router';
import { getProfile } from '../api/client';
import { endSession } from '../api/session';
import { ErrorMessage } from './ErrorMessage';
import { Loading } from './Loading';

export function Layout() {
  const profile = useQuery({ queryKey: ['me'], queryFn: getProfile });

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          MotoService
        </Link>
        <span className="user">
          {profile.data && `${profile.data.firstName} ${profile.data.lastName}`}
        </span>
        <button type="button" onClick={endSession}>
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
        ) : profile.data.role === 'OWNER' ? (
          <Outlet />
        ) : (
          <p>Spletna aplikacija je za zdaj na voljo samo lastnikom.</p>
        )}
      </main>
    </>
  );
}
