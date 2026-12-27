import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteReading, getReadings } from '../api/client';
import type { Reading } from '../api/types';
import { formatDate, formatState } from '../lib/format';
import { ErrorMessage } from './ErrorMessage';
import { QueryResult } from './QueryResult';

/** Pretekli vpisi števca; samostojne je mogoče izbrisati. */
export function ReadingList({ motorcycleId }: { motorcycleId: string }) {
  const queryClient = useQueryClient();
  const readings = useQuery({
    queryKey: ['motorcycles', motorcycleId, 'readings'],
    queryFn: () => getReadings(motorcycleId),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteReading(motorcycleId, id),
    // Vpis vpliva na trenutno stanje in roke, tudi na seznamu.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['motorcycles'] }),
  });

  const onRemove = ({ id, date, km, engineHours }: Reading) => {
    const text = `${formatDate(date)}, ${formatState(km, engineHours)}`;
    if (window.confirm(`Izbrišem vpis ${text}?`)) remove.mutate(id);
  };

  return (
    <section aria-labelledby="readings">
      <h2 id="readings">Pretekli vpisi</h2>
      {remove.isError && <ErrorMessage error={remove.error} />}
      <QueryResult query={readings}>
        {(items) =>
          items.length === 0 ? (
            <p>Vpisanega še ni nobenega stanja.</p>
          ) : (
            <ul className="rows">
              {items.map((reading) => {
                const state = formatState(reading.km, reading.engineHours);
                return (
                  <li key={reading.id} className="row-action">
                    <div>
                      <strong>{state}</strong>
                      <p className="muted">
                        {formatDate(reading.date)}
                        {reading.fromService && ' · vpisano s servisom'}
                      </p>
                    </div>
                    {!reading.fromService && (
                      <button
                        type="button"
                        aria-label={`Izbriši vpis ${state}`}
                        disabled={remove.isPending}
                        onClick={() => onRemove(reading)}
                      >
                        Izbriši
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryResult>
    </section>
  );
}
