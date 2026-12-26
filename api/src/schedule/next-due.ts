import { addMonths, daysBetween } from '../common/dates';

export type DueStatus = 'OK' | 'SOON' | 'OVERDUE';

export interface NextDue {
  serviceTypeId: string;
  name: string;
  status: DueStatus;
  /** Najmanjši preostali delež intervala, negativen = čez rok. */
  worst: number;
  remainingKm?: number;
  remainingHours?: number;
  remainingDays?: number;
  dueKm?: number;
  dueHours?: number;
  /** LLLL-MM-DD */
  dueDate?: string;
}

/** Stanje števca na dan. Vsi datumi so v obliki LLLL-MM-DD. */
export interface MeterState {
  date: string;
  km: number | null;
  engineHours: number | null;
}

export interface ScheduleInput {
  motorcycle: {
    hasHourMeter: boolean;
    /** Datum nakupa oziroma vnosa motocikla. */
    startDate: string;
    initialKm: number;
    initialHours: number | null;
  };
  readings: MeterState[];
  services: (MeterState & { serviceTypeIds: string[] })[];
  serviceTypes: {
    id: string;
    name: string;
    intervalKm: number | null;
    intervalHours: number | null;
    intervalMonths: number | null;
  }[];
  today: string;
}

const SOON_RATIO = 0.3;
const SOON_DAYS = 30;
/** Dopusti napako zaokroževanja pri primerjavi deležev. */
const EPSILON = 1e-9;

/** Izračuna naslednje posege, najnujnejši je prvi. Ne dostopa do baze. */
export function computeSchedule(input: ScheduleInput): NextDue[] {
  const { motorcycle, readings, services, today } = input;

  /** Najvišje znano stanje do vključno danega dne (ali sploh). */
  const stateUntil = (date?: string) => {
    const known = date ? readings.filter((r) => r.date <= date) : readings;
    return {
      km: Math.max(motorcycle.initialKm, ...known.map((r) => r.km ?? 0)),
      hours: Math.max(
        motorcycle.initialHours ?? 0,
        ...known.map((r) => r.engineHours ?? 0),
      ),
    };
  };
  const now = stateUntil();
  // Terenski motocikel pogosto beleži samo ure, takrat km nimajo pomena.
  const tracksKm = !motorcycle.hasHourMeter || now.km > 0;

  const baseFor = (serviceTypeId: string) => {
    const last = services
      .filter((service) => service.serviceTypeIds.includes(serviceTypeId))
      .reduce<MeterState | undefined>(
        (latest, s) => (!latest || s.date >= latest.date ? s : latest),
        undefined,
      );
    if (!last) {
      return {
        date: motorcycle.startDate,
        km: motorcycle.initialKm,
        hours: motorcycle.initialHours ?? 0,
      };
    }
    // Servis brez vpisanega števca: zadnje znano stanje do tistega dne.
    const known = stateUntil(last.date);
    return {
      date: last.date,
      km: last.km ?? known.km,
      hours: last.engineHours ?? known.hours,
    };
  };

  return input.serviceTypes
    .flatMap((type): NextDue[] => {
      const base = baseFor(type.id);
      const ratios: number[] = [];
      const due: Partial<NextDue> = {};

      if (type.intervalKm && tracksKm) {
        due.dueKm = base.km + type.intervalKm;
        due.remainingKm = due.dueKm - now.km;
        ratios.push(due.remainingKm / type.intervalKm);
      }
      if (type.intervalHours && motorcycle.hasHourMeter) {
        due.dueHours = round(base.hours + type.intervalHours);
        due.remainingHours = round(due.dueHours - now.hours);
        ratios.push(due.remainingHours / type.intervalHours);
      }
      if (type.intervalMonths) {
        due.dueDate = addMonths(base.date, type.intervalMonths);
        due.remainingDays = daysBetween(today, due.dueDate);
        ratios.push(due.remainingDays / daysBetween(base.date, due.dueDate));
      }
      if (ratios.length === 0) return [];

      const worst = Math.min(...ratios);
      const status = statusOf(worst, due.remainingDays);
      return [
        { serviceTypeId: type.id, name: type.name, status, worst, ...due },
      ];
    })
    .sort((a, b) => a.worst - b.worst);
}

function statusOf(worst: number, remainingDays = Infinity): DueStatus {
  if (worst < 0) return 'OVERDUE';
  return worst <= SOON_RATIO + EPSILON || remainingDays < SOON_DAYS
    ? 'SOON'
    : 'OK';
}

/** Ure so decimalne, zato odstrani napako seštevanja (npr. 0,1 + 0,2). */
function round(hours: number): number {
  return Math.round(hours * 100) / 100;
}
