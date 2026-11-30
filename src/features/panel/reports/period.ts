/** Rango de fechas `YYYY-MM-DD` válido: ambos extremos y el fin no anterior al inicio. */
export function isValidPeriod(from: string, to: string): boolean {
  return Boolean(from) && Boolean(to) && from <= to
}
