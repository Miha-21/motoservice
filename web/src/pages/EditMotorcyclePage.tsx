import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { getMotorcycle, updateMotorcycle } from '../api/client';
import { MotorcycleForm } from '../components/MotorcycleForm';
import { QueryResult } from '../components/QueryResult';

export function EditMotorcyclePage() {
  const { id = '' } = useParams();
  const motorcycle = useQuery({
    queryKey: ['motorcycles', id],
    queryFn: () => getMotorcycle(id),
  });

  return (
    <>
      <p className="back">
        <Link to={`/motocikli/${id}`}>← Podrobnosti motocikla</Link>
      </p>
      <h1>Uredi motocikel</h1>
      <QueryResult query={motorcycle}>
        {(data) => (
          <MotorcycleForm
            motorcycle={data}
            save={(changes) => updateMotorcycle(id, changes)}
            submitLabel="Shrani spremembe"
          />
        )}
      </QueryResult>
    </>
  );
}
