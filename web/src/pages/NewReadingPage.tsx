import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { createReading, getMotorcycle } from '../api/client';
import type { Motorcycle, NewReading } from '../api/types';
import { MeterFields } from '../components/MeterFields';
import { QueryResult } from '../components/QueryResult';
import { ReadingList } from '../components/ReadingList';
//X from '../components/QueryResult';
import { SubmitButton } from '../components/SubmitButton';
import { createFormReader } from '../lib/read-form';
import { useSaveForm } from '../lib/useSaveForm';

export function NewReadingPage() {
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
      <h1>Vpis stanja števca</h1>
      <QueryResult query={motorcycle}>
        {(data) => (
          <>
            <ReadingForm motorcycle={data} />
            <ReadingList motorcycleId={id} />
          </>
        )}
      </QueryResult>
    </>
  );
}

function ReadingForm({ motorcycle }: { motorcycle: Motorcycle }) {
  const { mutation, onSubmit } = useSaveForm(
    (form) => createReading(motorcycle.id, readForm(form)),
    () => `/motocikli/${motorcycle.id}`,
  );

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="muted">
        {motorcycle.make} {motorcycle.model}
      </p>
      <MeterFields motorcycle={motorcycle} />
      <SubmitButton mutation={mutation}>Shrani stanje</SubmitButton>
    </form>
  );
}

function readForm(form: FormData): NewReading {
  const reader = createFormReader();
  const reading: NewReading = {
    date: reader.text(form.get('date')) ?? '',
    km: reader.number(form.get('km'), 'Kilometri'),
    engineHours: reader.number(form.get('engineHours'), 'Ure motorja'),
  };
  reader.assertValid();
  return reading;
}
