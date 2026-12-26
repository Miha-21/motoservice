const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Ljubljana',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Današnji datum v Sloveniji (LLLL-MM-DD), neodvisno od časa strežnika. */
export function today(now = new Date()): string {
  const parts = Object.fromEntries(
    dateFormat.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}
