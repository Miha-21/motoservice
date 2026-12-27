import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getMotorcycles } from '../api/client';
import type { MotorcycleListItem } from '../api/types';
import { DueSummary } from '../components/DueSummary';
import { QueryResult } from '../components/QueryResult';
import { formatMeters } from '../lib/format';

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
    </>
  );
}

function MotorcycleCard({ motorcycle }: { motorcycle: MotorcycleListItem }) {
  return (
    <li className="card">
      <div>
        <h2>
          <Link to={`/motocikli/${motorcycle.id}`}>
            {motorcycle.make} {motorcycle.model}
          </Link>
        </h2>
        <p className="muted">
          {[motorcycle.year, motorcycle.plate].filter(Boolean).join(' · ')}
        </p>
      </div>
      <p className="meters">{formatMeters(motorcycle)}</p>
      {motorcycle.nextDue ? (
        <DueSummary due={motorcycle.nextDue} />
      ) : (
        <p className="muted">Ni načrtovanih posegov.</p>
      )}
    </li>
  );
}
