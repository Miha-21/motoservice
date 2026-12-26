import { computeSchedule, type ScheduleInput } from './next-due';

type ServiceType = ScheduleInput['serviceTypes'][number];

const type = (id: string, intervals: Partial<ServiceType>): ServiceType => ({
  id,
  name: id,
  intervalKm: null,
  intervalHours: null,
  intervalMonths: null,
  ...intervals,
});
const service = (
  serviceTypeId: string,
  date: string,
  state: { km?: number; engineHours?: number } = {},
) => ({
  date,
  km: null,
  engineHours: null,
  ...state,
  serviceTypeIds: [serviceTypeId],
});
const reading = (
  date: string,
  state: { km?: number; engineHours?: number },
) => ({ date, km: null, engineHours: null, ...state });

const TODAY = '2026-12-26';
const mt07: ScheduleInput['motorcycle'] = {
  hasHourMeter: false,
  startDate: '2026-01-01',
  initialKm: 0,
  initialHours: null,
};
const ktm = { ...mt07, hasHourMeter: true, initialHours: 0 };

const compute = (input: Partial<ScheduleInput>) =>
  computeSchedule({
    motorcycle: mt07,
    readings: [],
    services: [],
    serviceTypes: [],
    today: TODAY,
    ...input,
  });

const oil = type('oil-change', {
  intervalKm: 6000,
  intervalHours: 15,
  intervalMonths: 12,
});
const chain = type('chain', { intervalKm: 600, intervalHours: 5 });

describe('computeSchedule: sprejemni primeri iz načrta', () => {
  it('1: KTM, olje 2 h čez rok', () => {
    const [due] = compute({
      motorcycle: ktm,
      readings: [reading(TODAY, { engineHours: 112 })],
      services: [service('oil-change', '2026-10-03', { engineHours: 95 })],
      serviceTypes: [oil],
    });
    expect(due).toMatchObject({
      status: 'OVERDUE',
      remainingHours: -2,
      dueHours: 110,
    });
  });

  it('2: MT-07, veriga čez 180 km', () => {
    const [due] = compute({
      readings: [reading(TODAY, { km: 23480 })],
      services: [service('chain', '2026-10-10', { km: 23060 })],
      serviceTypes: [chain],
    });
    expect(due).toEqual({
      serviceTypeId: 'chain',
      name: 'chain',
      status: 'SOON',
      worst: 0.3,
      remainingKm: 180,
      dueKm: 23660,
    });
  });

  it('3: MT-07, olje je v redu', () => {
    const [due] = compute({
      readings: [reading(TODAY, { km: 23480 })],
      services: [service('oil-change', '2026-09-12', { km: 22960 })],
      serviceTypes: [oil],
    });
    expect(due).toMatchObject({
      status: 'OK',
      remainingKm: 5480,
      remainingDays: 260,
      dueDate: '2027-09-12',
    });
    expect(due).not.toHaveProperty('remainingHours');
  });

  it('4: brez števca ur preskoči vrsto, ki ima samo ure', () => {
    expect(
      compute({ serviceTypes: [type('ure', { intervalHours: 10 })] }),
    ).toEqual([]);
  });

  it('5: brez zgodovine računa od nakupa', () => {
    const [due] = compute({
      motorcycle: { ...mt07, startDate: '2026-06-30', initialKm: 10000 },
      readings: [reading(TODAY, { km: 11000 })],
      serviceTypes: [oil],
    });
    expect(due).toMatchObject({
      dueKm: 16000,
      remainingKm: 5000,
      dueDate: '2027-06-30',
    });
  });

  it('6: točno dosežen rok je SOON', () => {
    const [due] = compute({
      readings: [reading(TODAY, { km: 600 })],
      serviceTypes: [chain],
    });
    expect(due).toMatchObject({ status: 'SOON', remainingKm: 0, worst: 0 });
  });

  it('7: datumski rok čez 20 dni je SOON, čeprav je delež visok', () => {
    const [due] = compute({
      services: [service('mesec', '2026-12-15')],
      serviceTypes: [type('mesec', { intervalKm: 6000, intervalMonths: 1 })],
    });
    expect(due).toMatchObject({ status: 'SOON', remainingDays: 20 });
    expect(due.worst).toBeGreaterThan(0.3);
  });

  it('8: od treh intervalov odloča čas, če je najkrajši', () => {
    const [due] = compute({
      motorcycle: ktm,
      readings: [reading(TODAY, { km: 1000, engineHours: 1 })],
      services: [
        service('oil-change', '2026-06-26', { km: 900, engineHours: 0 }),
      ],
      serviceTypes: [oil],
    });
    expect(due.remainingDays).toBe(182);
    expect(due.worst).toBe(182 / 365);
    expect(due).toMatchObject({ remainingKm: 5900, remainingHours: 14 });
  });
});

describe('computeSchedule: robni primeri', () => {
  it('meja 30 dni: 29 je SOON, 30 je OK', () => {
    const statusAfter = (date: string) =>
      compute({
        services: [service('mesec', date)],
        serviceTypes: [type('mesec', { intervalMonths: 1 })],
      })[0].status;
    expect(statusAfter('2026-12-24')).toBe('SOON');
    expect(statusAfter('2026-12-25')).toBe('OK');
  });

  it('upošteva zadnji servis ne glede na vrstni red', () => {
    const [due] = compute({
      services: [
        service('chain', '2026-10-10', { km: 23060 }),
        service('chain', '2026-05-01', { km: 20000 }),
      ],
      readings: [reading(TODAY, { km: 23480 })],
      serviceTypes: [chain],
    });
    expect(due.dueKm).toBe(23660);
  });

  it('servis brez števca uporabi zadnje znano stanje do tistega dne', () => {
    const [due] = compute({
      services: [service('chain', '2026-10-10')],
      readings: [
        reading('2026-10-01', { km: 5000 }),
        reading('2026-11-01', { km: 5400 }),
      ],
      serviceTypes: [chain],
    });
    expect(due).toMatchObject({ dueKm: 5600, remainingKm: 200 });
  });

  it('motocikel, ki beleži samo ure, nima kilometrskih rokov', () => {
    const [due] = compute({
      motorcycle: ktm,
      readings: [reading(TODAY, { engineHours: 1 })],
      serviceTypes: [chain],
    });
    expect(due).toMatchObject({ remainingHours: 4 });
    expect(due).not.toHaveProperty('remainingKm');
  });

  it('decimalne ure ne povzročijo napake zaokroževanja', () => {
    const [due] = compute({
      motorcycle: { ...ktm, initialHours: 0.1 },
      readings: [reading(TODAY, { engineHours: 5.1 })],
      serviceTypes: [chain],
    });
    expect(due).toMatchObject({ remainingHours: 0, status: 'SOON' });
  });

  it('najnujnejši poseg je prvi', () => {
    const result = compute({
      readings: [reading(TODAY, { km: 700 })],
      serviceTypes: [oil, chain, type('ventili', { intervalKm: 24000 })],
    });
    expect(result.map((due) => due.serviceTypeId)).toEqual([
      'chain',
      'oil-change',
      'ventili',
    ]);
  });
});
