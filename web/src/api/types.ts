/** Odgovori zaledja. Celoten opis je v Swaggerju (`/api/docs`). */

export type Role = 'OWNER' | 'WORKSHOP' | 'ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  workshopName: string | null;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export type DueStatus = 'OK' | 'SOON' | 'OVERDUE';

/** Pri `remaining*` negativna vrednost pomeni, da je rok že mimo. */
export interface NextDue {
  serviceTypeId: string;
  name: string;
  status: DueStatus;
  worst: number;
  remainingKm?: number;
  remainingHours?: number;
  remainingDays?: number;
  dueKm?: number;
  dueHours?: number;
  dueDate?: string;
}

export interface Motorcycle {
  id: string;
  make: string;
  model: string;
  year: number;
  vin: string | null;
  plate: string | null;
  hasHourMeter: boolean;
  purchaseDate: string | null;
  initialKm: number;
  initialHours: number | null;
  createdAt: string;
  currentKm: number;
  currentHours: number | null;
}

export interface MotorcycleListItem extends Motorcycle {
  nextDue: NextDue | null;
}

export interface ServiceItem {
  id: string;
  serviceType: { id: string; name: string; category: string };
  parts: string | null;
  price: number | null;
}

export interface Service {
  id: string;
  motorcycleId: string;
  date: string;
  km: number | null;
  engineHours: number | null;
  note: string | null;
  createdAt: string;
  addedBy: Pick<
    UserProfile,
    'id' | 'firstName' | 'lastName' | 'role' | 'workshopName'
  >;
  items: ServiceItem[];
  totalPrice: number | null;
  /** Svoj vnos, pri delavnici samo prvih 24 ur. */
  canEdit: boolean;
}

export interface ServiceType {
  id: string;
  name: string;
  category: string;
  intervalKm: number | null;
  intervalHours: number | null;
  intervalMonths: number | null;
}

export type NewServiceType = Omit<ServiceType, 'id'>;

export interface NewService {
  /** LLLL-MM-DD */
  date: string;
  km: number | null;
  engineHours: number | null;
  items: {
    serviceTypeId: string;
    parts: string | null;
    price: number | null;
  }[];
  note: string | null;
}

export interface NewReading {
  /** LLLL-MM-DD */
  date: string;
  km: number | null;
  engineHours: number | null;
}

export interface NewMotorcycle {
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  hasHourMeter: boolean;
  /** LLLL-MM-DD */
  purchaseDate: string | null;
  initialKm: number;
  initialHours: number | null;
}

export interface NewUser {
  role: Exclude<Role, 'ADMIN'>;
  /** Obvezno za delavnico. */
  workshopName?: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface WorkshopAccess {
  id: string;
  /** Zadnji dan dostopa, LLLL-MM-DD. */
  validUntil: string;
  workshop: Pick<UserProfile, 'id' | 'email' | 'workshopName'>;
}

export interface NewWorkshopAccess {
  workshopEmail: string;
  validUntil: string;
}

export interface WorkshopMotorcycle extends MotorcycleListItem {
  accessValidUntil: string;
}

export interface Reading {
  id: string;
  date: string;
  km: number | null;
  engineHours: number | null;
  /** Vpis je nastal s servisom in se ureja z njim. */
  fromService: boolean;
}

export interface Costs {
  year: number;
  total: number;
  /** Vsote od januarja do decembra. */
  months: number[];
  /** Najdražja vrsta je prva. */
  byType: { serviceTypeId: string; name: string; total: number }[];
  /** Leta z vpisanimi stroški, najnovejše prvo. */
  years: number[];
}
