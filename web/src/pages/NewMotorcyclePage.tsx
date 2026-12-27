import { useState } from 'react';
import { Link } from 'react-router';
import { createMotorcycle } from '../api/client';
import type { NewMotorcycle } from '../api/types';
import { SubmitButton } from '../components/SubmitButton';
import { todayIso } from '../lib/format';
import { createFormReader } from '../lib/read-form';
import { useSaveForm } from '../lib/useSaveForm';

export function NewMotorcyclePage() {
  const [hasHourMeter, setHasHourMeter] = useState(false);
  const { mutation, onSubmit } = useSaveForm(
    (form) => createMotorcycle(readForm(form)),
    ({ id }) => `/motocikli/${id}`,
  );

  return (
    <>
      <p className="back">
        <Link to="/">← Moji motocikli</Link>
      </p>
      <h1>Nov motocikel</h1>
      <form className="form" onSubmit={onSubmit}>
        <div className="fields">
          <label>
            Znamka
            <input name="make" maxLength={100} required />
          </label>
          <label>
            Model
            <input name="model" maxLength={100} required />
          </label>
          <label>
            Letnik
            <input
              name="year"
              inputMode="numeric"
              autoComplete="off"
              required
            />
          </label>
          <label>
            Registrska oznaka (neobvezno)
            <input name="plate" maxLength={20} autoComplete="off" />
          </label>
          <label>
            Številka šasije – VIN (neobvezno)
            <input name="vin" maxLength={17} autoComplete="off" />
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
            Od tod se računajo roki, dokler ne vpišeš prvega servisa. Trenutno
            stanje števca vpišeš v naslednjem koraku.
          </p>
          <div className="fields">
            <label>
              Datum nakupa (neobvezno)
              <input name="purchaseDate" type="date" max={todayIso()} />
            </label>
            <label>
              Kilometri ob nakupu
              <input
                name="initialKm"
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
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0"
                />
              </label>
            )}
          </div>
        </fieldset>

        <SubmitButton mutation={mutation}>Dodaj motocikel</SubmitButton>
      </form>
    </>
  );
}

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
