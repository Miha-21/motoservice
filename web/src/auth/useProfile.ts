import { useOutletContext } from 'react-router';
import type { UserProfile } from '../api/types';

/** Prijavljen uporabnik. Deluje samo na zaslonih znotraj `RequireAuth`. */
export const useProfile = () => useOutletContext<UserProfile>();
