import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getMotorcycles } from '../api/client';
import { MotorcycleCard } from '../components/MotorcycleCard';
import { QueryResult } from '../components/QueryResult';
import { ReminderSettings } from '../components/ReminderSettings';

export function MotorcyclesPage() {
  const motorcycles = useQuery({
    queryKey: ['motorcycles'],
    queryFn: getMotorcycles,
  });

  return (
    <>
      <h1>Moji motocikli</h1>
      <QueryResult query={motorcycles}>
        {(items) =>
          items.length === 0 ? (
            <p>
              Nimaš še nobenega motocikla. Dodaj ga, da ti izračunamo roke za
              servis.
            </p>
          ) : (
            <ul className="motorcycles">
              {items.map((motorcycle) => (
                <MotorcycleCard key={motorcycle.id} motorcycle={motorcycle} />
              ))}
            </ul>
          )
        }
      </QueryResult>
      <div className="actions">
        <Link to="/motocikli/nov" className="button primary">
          Dodaj motocikel
        </Link>
      </div>
      <ReminderSettings />
    </>
  );
}
