import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { getAccesses, grantAccess, revokeAccess } from '../api/client';
import { formatDate, todayIso } from '../lib/format';
import { ErrorMessage } from './ErrorMessage';
import { QueryResult } from './QueryResult';
import { SubmitButton } from './SubmitButton';

/** Lastnik tu dodeli in prekliče dostop delavnic do motocikla. */
export function AccessSection({ motorcycleId }: { motorcycleId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ['motorcycles', motorcycleId, 'access'];
  const accesses = useQuery({
    queryKey,
    queryFn: () => getAccesses(motorcycleId),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const grant = useMutation({
    mutationFn: (form: FormData) =>
      grantAccess(motorcycleId, {
        workshopEmail: String(form.get('workshopEmail')),
        validUntil: String(form.get('validUntil')),
      }),
    onSuccess: refresh,
  });
  const revoke = useMutation({
    mutationFn: (accessId: string) => revokeAccess(motorcycleId, accessId),
    // Tudi ob napaki: dostop je morda že preklican v drugem zavihku.
    onSettled: refresh,
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    grant.mutate(new FormData(form), { onSuccess: () => form.reset() });
  };

  return (
    <section aria-labelledby="access">
      <h2 id="access">Dostop delavnic</h2>
      <p className="muted">
        Delavnica z dostopom vidi motocikel in zgodovino ter vpisuje servise.
      </p>
      <QueryResult query={accesses}>
        {(items) =>
          items.length > 0 && (
            <ul className="rows">
              {items.map(({ id, workshop, validUntil }) => {
                const name = workshop.workshopName ?? workshop.email;
                return (
                  <li key={id} className="row-action">
                    <div>
                      <strong>{name}</strong>
                      <p className="muted">
                        {workshop.email} · do {formatDate(validUntil)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Prekliči dostop: ${name}`}
                      disabled={revoke.isPending}
                      onClick={() => revoke.mutate(id)}
                    >
                      Prekliči
                    </button>
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryResult>
      {revoke.isError && <ErrorMessage error={revoke.error} />}

      <form className="form access-form" onSubmit={onSubmit}>
        <div className="fields">
          <label>
            E-poštni naslov delavnice
            <input
              name="workshopEmail"
              type="email"
              autoComplete="off"
              required
            />
          </label>
          <label>
            Dostop do vključno
            <input name="validUntil" type="date" min={todayIso()} required />
          </label>
        </div>
        <SubmitButton mutation={grant}>Dodeli dostop</SubmitButton>
      </form>
    </section>
  );
}
