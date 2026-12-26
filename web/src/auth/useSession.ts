import { useSyncExternalStore } from 'react';
import { getRefreshToken, subscribeToSession } from '../api/session';

/** Oznaka trenutne seje, `null` za neprijavljenega uporabnika. */
export const useSession = () =>
  useSyncExternalStore(subscribeToSession, getRefreshToken);
