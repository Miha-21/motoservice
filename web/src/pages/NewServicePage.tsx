import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { createService, getMotorcycle, getServiceTypes } from '../api/client';
import { QueryResult } from '../components/QueryResult';
import { ServiceForm } from '../components/ServiceForm';

export function NewServicePage() {
  const { id = '' } = useParams();
  const motorcycle = useQuery({
    queryKey: ['motorcycles', id],
    queryFn: () => getMotorcycle(id),
  });
  const serviceTypes = useQuery({
    queryKey: ['service-types'],
    queryFn: getServiceTypes,
  });

  return (
    <>
      <p className="back">
        <Link to={`/motocikli/${id}`}>← Podrobnosti motocikla</Link>
      </p>
      <h1>Nov servis</h1>
      <QueryResult query={motorcycle}>
        {(motorcycleData) => (
          <QueryResult query={serviceTypes}>
            {(types) => (
              <ServiceForm
                motorcycle={motorcycleData}
                serviceTypes={types}
                save={(data) => createService(id, data)}
              />
            )}
          </QueryResult>
        )}
      </QueryResult>
    </>
  );
}
