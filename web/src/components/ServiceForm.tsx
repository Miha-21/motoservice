import { useRef, useState } from 'react';
import type {
  Motorcycle,
  NewService,
  Service,
  ServiceItem,
  ServiceType,
} from '../api/types';
import { toInput } from '../lib/format';
import { createFormReader } from '../lib/read-form';
import { useSaveForm } from '../lib/useSaveForm';
import { MeterFields } from './MeterFields';
import { SubmitButton } from './SubmitButton';

interface FormProps {
  motorcycle: Motorcycle;
  serviceTypes: ServiceType[];
  /** Pri urejanju začetne vrednosti polj. */
  service?: Service;
  save: (data: NewService) => Promise<Service>;
}

interface Row {
  key: number;
  item?: ServiceItem;
}

export function ServiceForm({
  motorcycle,
  serviceTypes,
  service,
  save,
}: FormProps) {
  // Vrednosti hrani obrazec, tu so samo ključi vrstic in začetne vrednosti.
  const [rows, setRows] = useState<Row[]>(
    () => service?.items.map((item, key) => ({ key, item })) ?? [{ key: 0 }],
  );
  const nextKey = useRef(rows.length);
  const addButton = useRef<HTMLButtonElement>(null);

  const { mutation, onSubmit } = useSaveForm(
    (form) => save(readForm(form)),
    () => `/motocikli/${motorcycle.id}`,
  );

  const removeRow = (key: number) => {
    setRows(rows.filter((row) => row.key !== key));
    addButton.current?.focus();
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="muted">
        {motorcycle.make} {motorcycle.model}
      </p>
      <MeterFields motorcycle={motorcycle} initial={service} />

      {rows.map(({ key, item }, index) => (
        <fieldset key={key}>
          <legend>{index + 1}. postavka</legend>
          <div className="fields">
            <label>
              Vrsta posega
              <select
                name="serviceTypeId"
                defaultValue={item?.serviceType.id ?? ''}
                required
                autoFocus={key > 0 && !item}
              >
                <option value="" disabled>
                  Izberi …
                </option>
                <ServiceTypeOptions serviceTypes={serviceTypes} />
              </select>
            </label>
            <label>
              Deli in material
              <input
                name="parts"
                defaultValue={item?.parts ?? undefined}
                maxLength={500}
                autoComplete="off"
              />
            </label>
            <label>
              Cena (€)
              <input
                name="price"
                defaultValue={toInput(item?.price)}
                inputMode="decimal"
                autoComplete="off"
              />
            </label>
          </div>
          {rows.length > 1 && (
            <button type="button" onClick={() => removeRow(key)}>
              Odstrani {index + 1}. postavko
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        ref={addButton}
        onClick={() => setRows([...rows, { key: nextKey.current++ }])}
      >
        Dodaj postavko
      </button>

      <label>
        Opomba
        <textarea
          name="note"
          defaultValue={service?.note ?? undefined}
          rows={3}
          maxLength={2000}
        />
      </label>

      <SubmitButton mutation={mutation}>
        {service ? 'Shrani spremembe' : 'Shrani servis'}
      </SubmitButton>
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
