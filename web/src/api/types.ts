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
