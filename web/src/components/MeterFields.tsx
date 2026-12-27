import type { Motorcycle, Service } from '../api/types';
import { formatHours, formatKm, todayIso, toInput } from '../lib/format';

interface Props {
  motorcycle: Motorcycle;
  /** Pri urejanju začetne vrednosti polj. */
  initial?: Pick<Service, 'date' | 'km' | 'engineHours'>;
}

/** Datum in stanje števca, skupna polja za servis in samostojen vpis. */
export function MeterFields({ motorcycle, initial }: Props) {
  const { hasHourMeter, currentKm, currentHours } = motorcycle;
  return (
    <div className="fields">
      <label>
        Datum
        <input
          name="date"
          type="date"
          defaultValue={initial?.date.slice(0, 10) ?? todayIso()}
          max={todayIso()}
          required
        />
      </label>
      <label>
        Kilometri
        <input
          name="km"
          defaultValue={toInput(initial?.km)}
          inputMode="numeric"
          autoComplete="off"
          aria-describedby={currentKm > 0 ? 'km-hint' : undefined}
        />
        {currentKm > 0 && (
          <small id="km-hint" className="muted">
            Trenutno stanje: {formatKm(currentKm)}
          </small>
        )}
      </label>
      {hasHourMeter && (
        <label>
          Ure motorja
          <input
            name="engineHours"
            defaultValue={toInput(initial?.engineHours)}
            inputMode="decimal"
            autoComplete="off"
            aria-describedby="hours-hint"
          />
          <small id="hours-hint" className="muted">
            Trenutno stanje: {formatHours(currentHours ?? 0)}
          </small>
        </label>
      )}
    </div>
  );
}
