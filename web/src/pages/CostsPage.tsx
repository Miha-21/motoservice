import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCosts, getMotorcycle } from '../api/client';
import type { Costs } from '../api/types';
import { MonthlyCostsChart } from '../components/MonthlyCostsChart';
import { QueryResult } from '../components/QueryResult';
import { formatPrice } from '../lib/format';

export function CostsPage() {
  const { id = '' } = useParams();
  // Dokler uporabnik ne izbere, velja leto, ki ga vrne zaledje (letošnje).
  const [year, setYear] = useState<number>();
  const motorcycle = useQuery({
    queryKey: ['motorcycles', id],
    queryFn: () => getMotorcycle(id),
  });
  const costs = useQuery({
    queryKey: ['motorcycles', id, 'costs', year],
    queryFn: () => getCosts(id, year),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <p className="back">
        <Link to={`/motocikli/${id}`}>← Podrobnosti motocikla</Link>
      </p>
      <h1>Stroški servisov</h1>
      {motorcycle.data && (
        <p className="muted">
          {motorcycle.data.make} {motorcycle.data.model}
        </p>
      )}
      <QueryResult query={costs}>
        {(data) => (
          <>
            <label className="year">
              Leto
              <select
                value={year ?? data.year}
                onChange={(event) => setYear(Number(event.target.value))}
              >
                {yearOptions(data).map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <CostsOverview costs={data} />
          </>
        )}
      </QueryResult>
    </>
  );
}

/** Izbrano leto je na voljo tudi, če v njem ni stroškov. */
const yearOptions = ({ year, years }: Costs) =>
  [...new Set([year, ...years])].sort((a, b) => b - a);

function CostsOverview({ costs }: { costs: Costs }) {
  if (costs.total === 0) {
    return (
      <p className="costs-total">V letu {costs.year} ni vpisanih stroškov.</p>
    );
  }
  const highest = costs.byType[0].total;
  return (
    <>
      <p className="costs-total">
        Skupaj <strong>{formatPrice(costs.total)}</strong>
      </p>
      <section aria-labelledby="by-month">
        <h2 id="by-month">Po mesecih</h2>
        <MonthlyCostsChart months={costs.months} />
      </section>
      <section aria-labelledby="by-type">
        <h2 id="by-type">Po vrsti posega</h2>
        <table className="type-costs">
          <thead className="visually-hidden">
            <tr>
              <th scope="col">Vrsta posega</th>
              <th scope="col">Strošek</th>
            </tr>
          </thead>
          <tbody>
            {costs.byType.map(({ serviceTypeId, name, total }) => (
              <tr key={serviceTypeId}>
                <th scope="row">{name}</th>
                <td>
                  <span
                    className="type-bar"
                    style={{ width: `${(total / highest) * 100}%` }}
                  />
                  <span className="type-value">{formatPrice(total)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
