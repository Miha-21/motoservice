import { useQuery } from '@tanstack/react-query';
import { getWorkshopMotorcycles } from '../api/client';
import { useProfile } from '../auth/useProfile';
import { MotorcycleCard } from '../components/MotorcycleCard';
import { QueryResult } from '../components/QueryResult';
import { formatDate } from '../lib/format';

/** Začetna stran delavnice. */
export function WorkshopPage() {
  const { email } = useProfile();
  const motorcycles = useQuery({
    queryKey: ['motorcycles', 'workshop'],
    queryFn: getWorkshopMotorcycles,
  });

  return (
    <>
      <h1>Motocikli strank</h1>
      <QueryResult query={motorcycles}>
        {(items) =>
          items.length === 0 ? (
            <p>
              Trenutno nimaš dostopa do nobenega motocikla. Lastnik ga dodeli v
              podrobnostih motocikla z naslovom <strong>{email}</strong>.
            </p>
          ) : (
            <ul className="motorcycles">
              {items.map((motorcycle) => (
                <MotorcycleCard key={motorcycle.id} motorcycle={motorcycle}>
                  <p className="muted">
                    Dostop do {formatDate(motorcycle.accessValidUntil)}
                  </p>
                </MotorcycleCard>
              ))}
            </ul>
          )
        }
      </QueryResult>
    </>
  );
}
