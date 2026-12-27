import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { login, register } from '../api/client';
import { useSession } from '../auth/useSession';
import { SubmitButton } from '../components/SubmitButton';

export function RegisterPage() {
  const session = useSession();
  const [isWorkshop, setIsWorkshop] = useState(false);
  const submit = useMutation({
    mutationFn: async (form: FormData) => {
      const value = (name: string) => String(form.get(name));
      const email = value('email');
      const password = value('password');
      await register({
        email,
        password,
        firstName: value('firstName'),
        lastName: value('lastName'),
        ...(isWorkshop
          ? { role: 'WORKSHOP', workshopName: value('workshopName') }
          : { role: 'OWNER' }),
      });
      await login(email, password);
    },
  });

  if (session) return <Navigate to="/" replace />;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit.mutate(new FormData(event.currentTarget));
  };

  return (
    <main className="login">
      <h1>Nov račun</h1>
      <form className="form" onSubmit={onSubmit}>
        <label>
          Vrsta računa
          <select
            value={isWorkshop ? 'WORKSHOP' : 'OWNER'}
            onChange={(event) =>
              setIsWorkshop(event.target.value === 'WORKSHOP')
            }
          >
            <option value="OWNER">Lastnik motocikla</option>
            <option value="WORKSHOP">Delavnica</option>
          </select>
        </label>
        {isWorkshop && (
          <label>
            Ime delavnice
            <input
              name="workshopName"
              autoComplete="organization"
              maxLength={200}
              required
            />
          </label>
        )}
        <label>
          Ime
          <input
            name="firstName"
            autoComplete="given-name"
            maxLength={100}
            required
          />
        </label>
        <label>
          Priimek
          <input
            name="lastName"
            autoComplete="family-name"
            maxLength={100}
            required
          />
        </label>
        <label>
          E-poštni naslov
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Geslo
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            aria-describedby="password-hint"
          />
          <small id="password-hint" className="muted">
            Vsaj 8 znakov.
          </small>
        </label>
        <SubmitButton mutation={submit}>Ustvari račun</SubmitButton>
      </form>
      <p className="switch">
        Račun že imaš? <Link to="/prijava">Prijava</Link>
      </p>
    </main>
  );
}
