import { useProfile } from '../auth/useProfile';
import { CatalogPage } from './CatalogPage';
import { MotorcyclesPage } from './MotorcyclesPage';
import { WorkshopPage } from './WorkshopPage';

const pages = {
  OWNER: MotorcyclesPage,
  WORKSHOP: WorkshopPage,
  ADMIN: CatalogPage,
};

export function HomePage() {
  const Page = pages[useProfile().role];
  return <Page />;
}
