import type { DueStatus } from '../api/types';

const LABELS: Record<DueStatus, string> = {
  OK: 'V redu',
  SOON: 'Kmalu',
  OVERDUE: 'Čez rok',
};

export function StatusBadge({ status }: { status: DueStatus }) {
  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      {LABELS[status]}
    </span>
  );
}
