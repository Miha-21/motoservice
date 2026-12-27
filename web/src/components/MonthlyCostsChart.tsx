import { useState } from 'react';
import { niceAxis } from '../lib/axis';
import { formatPrice } from '../lib/format';

const month = (style: 'short' | 'long', index: number) =>
  new Intl.DateTimeFormat('sl-SI', { month: style, timeZone: 'UTC' })
    .format(Date.UTC(2026, index, 1))
    .replace('.', '');

/** Stolpčni graf stroškov od januarja do decembra. Vsaj en je večji od 0. */
export function MonthlyCostsChart({ months }: { months: number[] }) {
  const [active, setActive] = useState<number | null>(null);
  const highest = Math.max(...months);
  const ticks = niceAxis(highest);
  const top = ticks[ticks.length - 1];
  const percent = (value: number) => `${(value / top) * 100}%`;

  return (
    <>
      {/* Bralniku zaslona iste podatke da tabela pod grafom. */}
      <div className="chart" aria-hidden="true">
        <div className="chart-plot">
          {ticks.map((tick) => (
            <div key={tick} className="tick" style={{ bottom: percent(tick) }}>
              <span>{tick.toLocaleString('sl-SI')} €</span>
            </div>
          ))}
          <div className="columns">
            {months.map((value, index) => (
              <div
                key={index}
                className="column"
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
              >
                <div className="bar" style={{ height: percent(value) }} />
                {active === index && (
                  <div
                    className={`tooltip ${index < 2 ? 'start' : index > 9 ? 'end' : ''}`}
                    style={{ bottom: percent(value) }}
                  >
                    <strong>{formatPrice(value)}</strong> {month('long', index)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="chart-months">
          {months.map((_, index) => (
            <span key={index}>{month('short', index)}</span>
          ))}
        </div>
      </div>
      <details>
        <summary>Prikaži kot tabelo</summary>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Mesec</th>
              <th scope="col">Strošek</th>
            </tr>
          </thead>
          <tbody>
            {months.map((value, index) => (
              <tr key={index}>
                <th scope="row">{month('long', index)}</th>
                <td>{formatPrice(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
