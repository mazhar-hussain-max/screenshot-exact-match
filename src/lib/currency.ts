/** All fees are quoted in USD. */
export type Currency = "USD";

export function formatFee(usd: number, _currency: Currency = "USD"): string {
  const digits = Math.round(usd).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `$${digits}`;
}
