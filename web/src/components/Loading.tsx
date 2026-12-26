import { useEffect, useState } from 'react';

/** Brezplačno zaledje po mirovanju zaspi, zato ob daljšem čakanju to pove. */
export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <p role="status">
      Nalagam …{slow && ' Strežnik se prebuja, to lahko traja do ene minute.'}
    </p>
  );
}
