import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import {
  deleteService,
  getMotorcycle,
  getServices,
  getServiceTypes,
  updateService,
} from '../api/client';
import { ErrorMessage } from '../components/ErrorMessage';
import { Loading } from '../components/Loading';
import { QueryResult } from '../components/QueryResult';
import { ServiceForm } from '../components/ServiceForm';
import { useRefreshAndOpen } from '../lib/useSaveForm';

export function EditServicePage() {
  const { id = '', serviceId = '' } = useParams();
  const refreshAndOpen = useRefreshAndOpen();
  const motorcycle = useQuery({
    queryKey: ['motorcycles', id],
    queryFn: () => getMotorcycle(id),
  });
  const services = useQuery({
    queryKey: ['motorcycles', id, 'services'],
    queryFn: () => getServices(id),
  });
  const serviceTypes = useQuery({
    queryKey: ['service-types'],
    queryFn: getServiceTypes,
  });
  const remove = useMutation({
    mutationFn: () => deleteService(id, serviceId),
    onSuccess: () => refreshAndOpen(`/motocikli/${id}`),
  });

  const onRemove = () => {
    if (window.confirm('Izbrišem ta servis? Tega ni mogoče razveljaviti.')) {
      remove.mutate();
    }
  };

  const renderForm = (
    motorcycleData: NonNullable<typeof motorcycle.data>,
    items: NonNullable<typeof services.data>,
    types: NonNullable<typeof serviceTypes.data>,
  ) => {
    // Po brisanju servisa v osveženih podatkih ni več, stran pa se še zapira.
    if (remove.isPending || remove.isSuccess) return <Loading />;
    const service = items.find((item) => item.id === serviceId);
    if (!service?.canEdit) return <p>Tega servisa ne moreš urediti.</p>;
    return (
      <>
        <ServiceForm
          motorcycle={motorcycleData}
          serviceTypes={types}
          service={service}
          save={(data) => updateService(id, serviceId, data)}
        />
        <div className="danger-zone">
          {remove.isError && <ErrorMessage error={remove.error} />}
          <button type="button" className="danger" onClick={onRemove}>
            Izbriši servis
          </button>
        </div>
      </>
    );
  };

  return (
    <>
      <p className="back">
        <Link to={`/motocikli/${id}`}>← Podrobnosti motocikla</Link>
      </p>
      <h1>Uredi servis</h1>
      <QueryResult query={motorcycle}>
        {(motorcycleData) => (
          <QueryResult query={services}>
            {(items) => (
              <QueryResult query={serviceTypes}>
                {(types) => renderForm(motorcycleData, items, types)}
              </QueryResult>
            )}
          </QueryResult>
        )}
      </QueryResult>
    </>
  );
}
