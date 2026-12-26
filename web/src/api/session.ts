import type { Tokens } from './types';

/**
 * Žeton za dostop je samo v pomnilniku, žeton za osvežitev pa v localStorage,
 * da prijava preživi osvežitev strani.
 */
const REFRESH_KEY = 'motoservice.refreshToken';

let accessToken: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const getAccessToken = () => accessToken;
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function startSession(tokens: Tokens): void {
  accessToken = tokens.accessToken;
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  notify();
}

export function endSession(): void {
  accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
  notify();
}

/** Obvesti o prijavi in odjavi, tudi v drugem zavihku. */
export function subscribeToSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

window.addEventListener('storage', (event) => {
  // `key` je null, kadar drug zavihek izbriše celoten localStorage.
  if (event.key !== REFRESH_KEY && event.key !== null) return;
  accessToken = null;
  notify();
});
