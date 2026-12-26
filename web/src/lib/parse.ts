/**
 * Prebere število v slovenskem zapisu (»1.234,50«), sprejme pa tudi decimalno
 * piko (»98.50«). Prazno polje vrne `null`, neveljaven vnos `NaN`.
 */
export function parseNumber(text: string): number | null {
  const value = text.replace(/\s/g, '');
  if (!value) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) {
    return Number(value.replaceAll('.', '').replace(',', '.'));
  }
  return /^\d+([.,]\d+)?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
}
