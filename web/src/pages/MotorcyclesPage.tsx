import { useQuery } from '@tanstack/react-query';
import { getMotorcycles } from '../api/client';
import type { MotorcycleListItem } from '../api/types';
import { ErrorMessage } from '../components/ErrorMessage';
import { Loading } from '../components/Loading';
import { StatusBadge } from '../components/StatusBadge';
import { formatHours, formatKm, formatRemaining } from '../lib/format';

export function MotorcyclesPage() {
  const motorcycles = useQuery({
    queryKey: ['motorcycles'],
    queryFn: getMotorcycles,
  });

  return (
    <>
      <h1>Moji motocikli</h1>
      {motorcycles.isPending ? (
        <Loading />
      ) : motorcycles.isError ? (
        <ErrorMessage
          error={motorcycles.error}
          onRetry={() => void motorcycles.refetch()}
        />
      ) : motorcycles.data.length === 0 ? (
        <p>Nimaš še nobenega motocikla.</p>
      ) : (
        <ul className="motorcycles">
          {motorcycles.data.map((motorcycle) => (
            <MotorcycleCard key={motorcycle.id} motorcycle={motorcycle} />
          ))}
        </ul>
      )}
    </>
  );
}

function MotorcycleCard({ motorcycle }: { motorcycle: MotorcycleListItem }) {
  const { nextDue, currentKm, currentHours } = motorcycle;
  // Terenski motocikel pogosto beleži samo ure.
  const meters = [
    (currentHours === null || currentKm > 0) && formatKm(currentKm),
    currentHours !== null && formatHours(currentHours),
  ].filter(Boolean);

  return (
    <li className="card">
      <div>
        <h2>
          {motorcycle.make} {motorcycle.model}
        </h2>
        <p className="muted">
          {[motorcycle.year, motorcycle.plate].filter(Boolean).join(' · ')}
        </p>
      </div>
      <p className="meters">{meters.join(' · ')}</p>
      {nextDue ? (
        <div className="due">
          <StatusBadge status={nextDue.status} />
          <span>
            <strong>{nextDue.name}</strong>
            <br />
            {formatRemaining(nextDue)}
          </span>
        </div>
      ) : (
        <p className="muted">Ni načrtovanih posegov.</p>
      )}
    </li>
  );
}
