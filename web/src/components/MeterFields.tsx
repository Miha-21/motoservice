import type { Motorcycle } from '../api/types';
import { formatHours, formatKm, todayIso } from '../lib/format';

/** Datum in stanje števca, skupna polja za servis in samostojen vpis. */
export function MeterFields({ motorcycle }: { motorcycle: Motorcycle }) {
  const { hasHourMeter, currentKm, currentHours } = motorcycle;
  return (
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
  );
}
