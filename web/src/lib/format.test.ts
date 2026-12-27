import { describe, expect, it } from 'vitest';
import type { NextDue } from '../api/types';
import {
  formatDays,
  formatDueAt,
  formatPrice,
  formatRemaining,
} from './format';

const due = (remaining: Partial<NextDue>): NextDue => ({
  serviceTypeId: 'oil-change',
  name: 'Menjava olja in filtra',
  status: 'OK',
  worst: 1,
  ...remaining,
});

describe('formatRemaining', () => {
  it.each([
    [{ remainingKm: 180 }, 'čez 180 km'],
    [{ remainingKm: 5480 }, 'čez 5.480 km'],
    [{ remainingKm: 13480, remainingDays: 20 }, 'čez 13.480 km ali 20 dni'],
    [{ remainingHours: -2 }, '2 h čez rok'],
    [{ remainingKm: 500, remainingHours: -2.5 }, '2,5 h čez rok'],
    [{ remainingKm: -10, remainingDays: -1 }, '10 km in 1 dan čez rok'],
    [{ remainingKm: 0, remainingDays: 90 }, 'rok je dosežen'],
  ])('%o → %s', (remaining, text) => {
    expect(formatRemaining(due(remaining))).toBe(text);
  });
});

it.each([
  [1, '1 dan'],
  [2, '2 dneva'],
  [3, '3 dni'],
  [5, '5 dni'],
])('formatDays(%i) → %s', (days, text) => {
  expect(formatDays(days)).toBe(text);
});

it('formatPrice loči tisočice', () => {
  expect(formatPrice(1234.5)).toMatch(/^1\.234,50\s€$/);
});

it('formatDueAt našteje vse roke', () => {
  expect(formatDueAt(due({ dueKm: 28960, dueDate: '2027-09-12' }))).toBe(
    '28.960 km ali 12. sep. 2027',
  );
});
