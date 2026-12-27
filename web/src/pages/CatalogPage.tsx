import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getServiceTypes } from '../api/client';
import { QueryResult } from '../components/QueryResult';
import { formatIntervals } from '../lib/format';

/** Začetni zaslon administratorja. */
export function CatalogPage() {
  const types = useQuery({
    queryKey: ['service-types'],
    queryFn: getServiceTypes,
  });

  return (
    <>
      <h1>Vrste posegov</h1>
      <p className="muted">
        Iz priporočenih intervalov se vsem motociklom izračunajo roki.
      </p>
      <div className="actions">
        <Link to="/sifrant/nova" className="button primary">
          Dodaj vrsto posega
        </Link>
      </div>
      <QueryResult query={types}>
        {(items) => (
          <ul className="rows">
            {items.map((type) => (
              <li key={type.id} className="row-action">
                <div>
                  <strong>{type.name}</strong>
                  <p>{formatIntervals(type) || 'brez intervala'}</p>
                  <p className="muted">{type.category}</p>
                </div>
                <Link
                  to={`/sifrant/${type.id}`}
                  className="button"
                  aria-label={`Uredi: ${type.name}`}
                >
                  Uredi
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryResult>
    </>
  );
}
