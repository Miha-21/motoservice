import { useProfile } from '../auth/useProfile';
import { MotorcyclesPage } from './MotorcyclesPage';
import { WorkshopPage } from './WorkshopPage';

export function HomePage() {
  return useProfile().role === 'WORKSHOP' ? (
    <WorkshopPage />
  ) : (
    <MotorcyclesPage />
  );
}
