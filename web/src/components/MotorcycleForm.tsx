import { useState } from 'react';
import type { Motorcycle, NewMotorcycle } from '../api/types';
import { todayIso } from '../lib/format';
import { createFormReader } from '../lib/read-form';
import { useSaveForm } from '../lib/useSaveForm';
import { SubmitButton } from './SubmitButton';

interface Props {
  /** Pri urejanju začetne vrednosti polj. */
  motorcycle?: Motorcycle;
  save: (data: NewMotorcycle) => Promise<Motorcycle>;
  submitLabel: string;
}

export function MotorcycleForm({ motorcycle, save, submitLabel }: Props) {
  const [hasHourMeter, setHasHourMeter] = useState(
    motorcycle?.hasHourMeter ?? false,
  );
  const { mutation, onSubmit } = useSaveForm(
    (form) => save(readForm(form)),
    ({ id }) => `/motocikli/${id}`,
  );

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="fields">
        <label>
          Znamka
          <input
            name="make"
            defaultValue={motorcycle?.make}
            maxLength={100}
            required
          />
        </label>
        <label>
          Model
          <input
            name="model"
            defaultValue={motorcycle?.model}
            maxLength={100}
            required
          />
        </label>
        <label>
          Letnik
          <input
            name="year"
            defaultValue={motorcycle?.year}
            inputMode="numeric"
            autoComplete="off"
            required
          />
        </label>
        <label>
          Registrska oznaka (neobvezno)
          <input
            name="plate"
            defaultValue={motorcycle?.plate ?? undefined}
            maxLength={20}
            autoComplete="off"
          />
        </label>
        <label>
          Številka šasije – VIN (neobvezno)
          <input
            name="vin"
            defaultValue={motorcycle?.vin ?? undefined}
            maxLength={17}
            autoComplete="off"
          />
        </label>
      </div>

      <label className="checkbox">
        <input
          name="hasHourMeter"
          type="checkbox"
          checked={hasHourMeter}
          onChange={(event) => setHasHourMeter(event.target.checked)}
        />
        Motocikel ima števec ur motorja
      </label>

      <fieldset aria-describedby="purchase-hint">
        <legend>Ob nakupu</legend>
        <p id="purchase-hint" className="muted">
          Od tod se računajo roki, dokler ne vpišeš prvega servisa.
          {!motorcycle && ' Trenutno stanje števca vpišeš v naslednjem koraku.'}
        </p>
        <div className="fields">
          <label>
            Datum nakupa (neobvezno)
            <input
              name="purchaseDate"
              defaultValue={motorcycle?.purchaseDate?.slice(0, 10)}
              type="date"
              max={todayIso()}
            />
          </label>
          <label>
            Kilometri ob nakupu
            <input
              name="initialKm"
              defaultValue={motorcycle?.initialKm}
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
            />
          </label>
          {hasHourMeter && (
            <label>
              Ure motorja ob nakupu
              <input
                name="initialHours"
                defaultValue={toInput(motorcycle?.initialHours)}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
              />
            </label>
          )}
        </div>
      </fieldset>

      <SubmitButton mutation={mutation}>{submitLabel}</SubmitButton>
    </form>
  );
}

/** Decimalno število v slovenskem zapisu, kot ga vpiše uporabnik. */
const toInput = (value?: number | null) => value?.toString().replace('.', ',');

function readForm(form: FormData): NewMotorcycle {
  const reader = createFormReader();
  const motorcycle: NewMotorcycle = {
    make: reader.text(form.get('make')) ?? '',
    model: reader.text(form.get('model')) ?? '',
    year: reader.number(form.get('year'), 'Letnik'),
    plate: reader.text(form.get('plate')),
    vin: reader.text(form.get('vin')),
    hasHourMeter: form.has('hasHourMeter'),
    purchaseDate: reader.text(form.get('purchaseDate')),
    initialKm: reader.number(form.get('initialKm'), 'Kilometri ob nakupu') ?? 0,
    initialHours: reader.number(
      form.get('initialHours'),
      'Ure motorja ob nakupu',
    ),
  };
  reader.assertValid();
  return motorcycle;
}
