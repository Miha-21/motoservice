import type { NextDue } from '../api/types';
import { formatDueAt, formatRemaining } from '../lib/format';
import { StatusBadge } from './StatusBadge';

interface Props {
  due: NextDue;
  /** Izpiše tudi, pri katerem stanju oziroma datumu je rok. */
  showDueAt?: boolean;
}

export function DueSummary({ due, showDueAt }: Props) {
  return (
    <div className="due">
      <StatusBadge status={due.status} />
      <div>
        <strong>{due.name}</strong>
        <p>{formatRemaining(due)}</p>
        {showDueAt && <p className="muted">Rok: {formatDueAt(due)}</p>}
      </div>
    </div>
  );
}
