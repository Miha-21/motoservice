import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ApiError,
  createService,
  getMotorcycle,
  getServiceTypes,
} from '../api/client';
import type { Motorcycle, NewService, ServiceType } from '../api/types';
import { ErrorMessage } from '../components/ErrorMessage';
import { Loading } from '../components/Loading';
import { QueryResult } from '../components/QueryResult';
import { formatHours, formatKm, todayIso } from '../lib/format';
import { parseNumber } from '../lib/parse';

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
  const { id, hasHourMeter, currentKm, currentHours } = motorcycle;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Vrednosti hrani obrazec, tu so samo ključi vrstic.
  const [rows, setRows] = useState([0]);
  const nextRow = useRef(1);
  const addButton = useRef<HTMLButtonElement>(null);

  const save = useMutation({
    mutationFn: async (form: FormData) => createService(id, readForm(form)),
    onSuccess: async () => {
      // Servis spremeni zgodovino, roke in stanje števca, tudi na seznamu.
      await queryClient.invalidateQueries({
        queryKey: ['motorcycles'],
        refetchType: 'all',
      });
      await navigate(`/motocikli/${id}`, { replace: true });
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(new FormData(event.currentTarget));
  };

  const removeRow = (row: number) => {
    setRows(rows.filter((other) => other !== row));
    addButton.current?.focus();
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="muted">
        {motorcycle.make} {motorcycle.model}
      </p>
      <div className="fields">
        <label>
          Datum
          <input
            name="date"
            type="date"
            defaultValue={todayIso()}
            max={todayIso()}
            required
          />
        </label>
        <label>
          Kilometri
          <input
            name="km"
            inputMode="numeric"
            autoComplete="off"
            aria-describedby={currentKm > 0 ? 'km-hint' : undefined}
          />
          {currentKm > 0 && (
            <small id="km-hint" className="muted">
              Zadnji vpis: {formatKm(currentKm)}
            </small>
          )}
        </label>
        {hasHourMeter && (
          <label>
            Ure motorja
            <input
              name="engineHours"
              inputMode="decimal"
              autoComplete="off"
              aria-describedby="hours-hint"
            />
            <small id="hours-hint" className="muted">
              Zadnji vpis: {formatHours(currentHours ?? 0)}
            </small>
          </label>
        )}
      </div>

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

      {save.isError && <ErrorMessage error={save.error} />}
      <button type="submit" className="primary" disabled={save.isPending}>
        Shrani servis
      </button>
      {save.isPending && <Loading />}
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

/** Preveri samo zapis števil, vsebinska pravila preveri zaledje. */
function readForm(form: FormData): NewService {
  const errors: string[] = [];
  const text = (value: FormDataEntryValue | null) =>
    typeof value === 'string' ? value.trim() : '';
  const number = (value: FormDataEntryValue | null, label: string) => {
    const parsed = parseNumber(text(value));
    if (Number.isNaN(parsed)) errors.push(`${label}: vpiši veljavno število.`);
    return parsed;
  };

  const parts = form.getAll('parts');
  const prices = form.getAll('price');
  const service: NewService = {
    date: text(form.get('date')),
    km: number(form.get('km'), 'Kilometri'),
    engineHours: number(form.get('engineHours'), 'Ure motorja'),
    items: form.getAll('serviceTypeId').map((serviceTypeId, index) => ({
      serviceTypeId: text(serviceTypeId),
      parts: text(parts[index]) || null,
      price: number(prices[index], `${index + 1}. postavka, cena`),
    })),
    note: text(form.get('note')) || null,
  };
  if (errors.length > 0) throw new ApiError(400, errors);
  return service;
}
