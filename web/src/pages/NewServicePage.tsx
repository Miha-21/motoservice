import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { createService, getMotorcycle, getServiceTypes } from '../api/client';
import type { Motorcycle, NewService, ServiceType } from '../api/types';
import { MeterFields } from '../components/MeterFields';
import { QueryResult } from '../components/QueryResult';
import { SubmitButton } from '../components/SubmitButton';
import { createFormReader } from '../lib/read-form';
import { useSaveForm } from '../lib/useSaveForm';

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
              <ServiceForm motorcycle={motorcycleData} serviceTypes={types} />
            )}
          </QueryResult>
        )}
      </QueryResult>
    </>
  );
}

interface FormProps {
  motorcycle: Motorcycle;
  serviceTypes: ServiceType[];
}

function ServiceForm({ motorcycle, serviceTypes }: FormProps) {
  // Vrednosti hrani obrazec, tu so samo ključi vrstic.
  const [rows, setRows] = useState([0]);
  const nextRow = useRef(1);
  const addButton = useRef<HTMLButtonElement>(null);

  const { mutation, onSubmit } = useSaveForm(
    (form) => createService(motorcycle.id, readForm(form)),
    () => `/motocikli/${motorcycle.id}`,
  );

  const removeRow = (row: number) => {
    setRows(rows.filter((other) => other !== row));
    addButton.current?.focus();
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="muted">
        {motorcycle.make} {motorcycle.model}
      </p>
      <MeterFields motorcycle={motorcycle} />

      {rows.map((row, index) => (
        <fieldset key={row}>
          <legend>{index + 1}. postavka</legend>
          <div className="fields">
            <label>
              Vrsta posega
              <select
                name="serviceTypeId"
                defaultValue=""
                required
                autoFocus={row > 0}
              >
                <option value="" disabled>
                  Izberi …
                </option>
                <ServiceTypeOptions serviceTypes={serviceTypes} />
              </select>
            </label>
            <label>
              Deli in material
              <input name="parts" maxLength={500} autoComplete="off" />
            </label>
            <label>
              Cena (€)
              <input name="price" inputMode="decimal" autoComplete="off" />
            </label>
          </div>
          {rows.length > 1 && (
            <button type="button" onClick={() => removeRow(row)}>
              Odstrani {index + 1}. postavko
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        ref={addButton}
        onClick={() => setRows([...rows, nextRow.current++])}
      >
        Dodaj postavko
      </button>

      <label>
        Opomba
        <textarea name="note" rows={3} maxLength={2000} />
      </label>

      <SubmitButton mutation={mutation}>Shrani servis</SubmitButton>
    </form>
  );
}

function ServiceTypeOptions({ serviceTypes }: Pick<FormProps, 'serviceTypes'>) {
  const categories = [...new Set(serviceTypes.map((type) => type.category))];
  return categories.map((category) => (
    <optgroup key={category} label={category}>
      {serviceTypes
        .filter((type) => type.category === category)
        .map((type) => (
          <option key={type.id} value={type.id}>
            {type.name}
          </option>
        ))}
    </optgroup>
  ));
}

function readForm(form: FormData): NewService {
  const reader = createFormReader();
  const parts = form.getAll('parts');
  const prices = form.getAll('price');
  const service: NewService = {
    date: reader.text(form.get('date')) ?? '',
    km: reader.number(form.get('km'), 'Kilometri'),
    engineHours: reader.number(form.get('engineHours'), 'Ure motorja'),
    items: form.getAll('serviceTypeId').map((serviceTypeId, index) => ({
      serviceTypeId: reader.text(serviceTypeId) ?? '',
      parts: reader.text(parts[index]),
      price: reader.number(prices[index], `${index + 1}. postavka, cena`),
    })),
    note: reader.text(form.get('note')),
  };
  reader.assertValid();
  return service;
}
