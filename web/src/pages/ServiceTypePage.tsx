import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import {
  createServiceType,
  getServiceTypes,
  updateServiceType,
} from '../api/client';
import type { NewServiceType, ServiceType } from '../api/types';
import { QueryResult } from '../components/QueryResult';
import { SubmitButton } from '../components/SubmitButton';
import { toInput } from '../lib/format';
import { createFormReader } from '../lib/read-form';
import { useSaveForm } from '../lib/useSaveForm';

/** Dodajanje vrste posega, z oznako v naslovu pa urejanje. */
export function ServiceTypePage() {
  const { typeId } = useParams();
  const types = useQuery({
    queryKey: ['service-types'],
    queryFn: getServiceTypes,
  });

  return (
    <>
      <p className="back">
        <Link to="/">← Vrste posegov</Link>
      </p>
      <h1>{typeId ? 'Uredi vrsto posega' : 'Nova vrsta posega'}</h1>
      <QueryResult query={types}>
        {(items) => {
          const type = items.find(({ id }) => id === typeId);
          return typeId && !type ? (
            <p>Vrsta posega ne obstaja.</p>
          ) : (
            <ServiceTypeForm
              type={type}
              categories={[...new Set(items.map((item) => item.category))]}
            />
          );
        }}
      </QueryResult>
    </>
  );
}

interface Props {
  type?: ServiceType;
  categories: string[];
}

function ServiceTypeForm({ type, categories }: Props) {
  const { mutation, onSubmit } = useSaveForm(
    (form) => {
      const data = readForm(form);
      return type ? updateServiceType(type.id, data) : createServiceType(data);
    },
    () => '/',
    'service-types',
  );

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="fields">
        <label>
          Naziv
          <input
            name="name"
            defaultValue={type?.name}
            maxLength={100}
            required
          />
        </label>
        <label>
          Kategorija
          <input
            name="category"
            defaultValue={type?.category}
            maxLength={50}
            list="categories"
            autoComplete="off"
            required
          />
        </label>
        <datalist id="categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      </div>

      <fieldset aria-describedby="interval-hint">
        <legend>Priporočeni interval</legend>
        <p id="interval-hint" className="muted">
          Velja meja, ki je dosežena prva. Prazno polje se ne upošteva.
          {type && ' Sprememba takoj vpliva na roke vseh motociklov.'}
        </p>
        <div className="fields">
          <label>
            Kilometri
            <input
              name="intervalKm"
              defaultValue={toInput(type?.intervalKm)}
              inputMode="numeric"
              autoComplete="off"
            />
          </label>
          <label>
            Ure motorja
            <input
              name="intervalHours"
              defaultValue={toInput(type?.intervalHours)}
              inputMode="decimal"
              autoComplete="off"
            />
          </label>
          <label>
            Meseci
            <input
              name="intervalMonths"
              defaultValue={toInput(type?.intervalMonths)}
              inputMode="numeric"
              autoComplete="off"
            />
          </label>
        </div>
      </fieldset>

      <SubmitButton mutation={mutation}>
        {type ? 'Shrani spremembe' : 'Dodaj vrsto posega'}
      </SubmitButton>
    </form>
  );
}

function readForm(form: FormData): NewServiceType {
  const reader = createFormReader();
  const type: NewServiceType = {
    name: reader.text(form.get('name')) ?? '',
    category: reader.text(form.get('category')) ?? '',
    intervalKm: reader.number(form.get('intervalKm'), 'Kilometri'),
    intervalHours: reader.number(form.get('intervalHours'), 'Ure motorja'),
    intervalMonths: reader.number(form.get('intervalMonths'), 'Meseci'),
  };
  reader.assertValid();
  return type;
}
