import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { MotorcycleListItem } from '../api/types';
import { formatMeters } from '../lib/format';
import { DueSummary } from './DueSummary';

interface Props {
  motorcycle: MotorcycleListItem;
  /** Dodatna vrstica na dnu kartice. */
  children?: ReactNode;
}

export function MotorcycleCard({ motorcycle, children }: Props) {
  return (
    <li className="card">
      <div>
        <h2>
          <Link to={`/motocikli/${motorcycle.id}`}>
            {motorcycle.make} {motorcycle.model}
          </Link>
        </h2>
        <p className="muted">
          {[motorcycle.year, motorcycle.plate].filter(Boolean).join(' · ')}
        </p>
      </div>
      <p className="meters">{formatMeters(motorcycle)}</p>
      {motorcycle.nextDue ? (
        <DueSummary due={motorcycle.nextDue} />
      ) : (
        <p className="muted">Ni načrtovanih posegov.</p>
      )}
      {children}
    </li>
  );
}
