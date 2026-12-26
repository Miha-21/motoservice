import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { login } from '../api/client';
import { useSession } from '../auth/useSession';
import { ErrorMessage } from '../components/ErrorMessage';
import { Loading } from '../components/Loading';

export function LoginPage() {
  const session = useSession();
  const location = useLocation();
  const submit = useMutation({
    mutationFn: (form: FormData) =>
      login(String(form.get('email')), String(form.get('password'))),
  });

  if (session) {
    const from = (location.state as { from?: { pathname: string } } | null)
      ?.from;
    return <Navigate to={from?.pathname ?? '/'} replace />;
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit.mutate(new FormData(event.currentTarget));
  };

  return (
    <main className="login">
      <h1>MotoService</h1>
      <form onSubmit={onSubmit}>
        <label>
          E-poštni naslov
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Geslo
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {submit.isError && <ErrorMessage error={submit.error} />}
        <button type="submit" className="primary" disabled={submit.isPending}>
          Prijava
        </button>
        {submit.isPending && <Loading />}
      </form>
    </main>
  );
}
