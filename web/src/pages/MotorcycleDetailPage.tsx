import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { getMotorcycle, getSchedule, getServices } from '../api/client';
import type { Service } from '../api/types';
import { useProfile } from '../auth/useProfile';
import { AccessSection } from '../components/AccessSection';
import { DueSummary } from '../components/DueSummary';
import { ExportButton } from '../components/ExportButton';
import { QueryResult } from '../components/QueryResult';
import {
  displayName,
  formatDate,
  formatMeters,
  formatPrice,
  formatState,
} from '../lib/format';

export function MotorcycleDetailPage() {
  const { id = '' } = useParams();
  const isOwner = useProfile().role === 'OWNER';
  // Ključi se začnejo z ['motorcycles'], da jih vnos osveži skupaj s seznamom.
  const motorcycle = useQuery({
    queryKey: ['motorcycles', id],
    queryFn: () => getMotorcycle(id),
  });
  const schedule = useQuery({
    queryKey: ['motorcycles', id, 'schedule'],
    queryFn: () => getSchedule(id),
  });
  const services = useQuery({
    queryKey: ['motorcycles', id, 'services'],
    queryFn: () => getServices(id),
  });

  return (
    <>
      <p className="back">
        <Link to="/">← {isOwner ? 'Moji motocikli' : 'Motocikli strank'}</Link>
      </p>
      <QueryResult query={motorcycle}>
        {(data) => (
          <>
            <h1>
              {data.make} {data.model}
            </h1>
            <p className="muted">
              {[data.year, data.plate, data.vin && `VIN ${data.vin}`]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="meters">{formatMeters(data)}</p>
            <div className="actions">
              <Link to="nov-servis" className="button primary">
                Vnesi servis
              </Link>
              {isOwner && (
                <>
                  <Link to="stevec" className="button">
                    Vpiši stanje števca
                  </Link>
                  <Link to="uredi" className="button">
                    Uredi
                  </Link>
                </>
              )}
            </div>

            <section aria-labelledby="schedule">
              <h2 id="schedule">Naslednji posegi</h2>
              <QueryResult query={schedule}>
                {(items) =>
                  items.length === 0 ? (
                    <p>Ni načrtovanih posegov.</p>
                  ) : (
                    <ul className="rows">
                      {items.map((due) => (
                        <li key={due.serviceTypeId}>
                          <DueSummary due={due} showDueAt />
                        </li>
                      ))}
                    </ul>
                  )
                }
              </QueryResult>
            </section>

            <section aria-labelledby="history">
              <h2 id="history">Zgodovina servisov</h2>
              {isOwner && (
                <div className="actions">
                  <ExportButton motorcycle={data} />
                  <Link to="stroski" className="button">
                    Stroški
                  </Link>
                </div>
              )}
              <QueryResult query={services}>
                {(items) =>
                  items.length === 0 ? (
                    <p>Vpisanega še ni nobenega servisa.</p>
                  ) : (
                    <ul className="rows">
                      {items.map((service) => (
                        <ServiceEntry key={service.id} service={service} />
                      ))}
                    </ul>
                  )
                }
              </QueryResult>
            </section>

            {isOwner && <AccessSection motorcycleId={id} />}
          </>
        )}
      </QueryResult>
    </>
  );
}

function ServiceEntry({ service }: { service: Service }) {
  const { addedBy, items, totalPrice } = service;

  return (
    <li>
      <div className="entry-head">
        <h3>{formatDate(service.date)}</h3>
        {totalPrice !== null && <strong>{formatPrice(totalPrice)}</strong>}
      </div>
      <p className="muted">
        {[
          formatState(service.km, service.engineHours),
          `vpis: ${displayName(addedBy)}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <ul className="items">
        {items.map((item) => (
          <li key={item.id}>
            {item.serviceType.name}
            {item.parts && <span className="muted"> – {item.parts}</span>}
            {/* Pri eni postavki je cena enaka skupni. */}
            {items.length > 1 && item.price !== null && (
              <span> ({formatPrice(item.price)})</span>
            )}
          </li>
        ))}
      </ul>
      {service.note && <p className="note">{service.note}</p>}
      {service.canEdit && (
        <p>
          <Link
            to={`servisi/${service.id}`}
            aria-label={`Uredi servis ${formatDate(service.date)}`}
          >
            Uredi
          </Link>
        </p>
      )}
    </li>
  );
}
