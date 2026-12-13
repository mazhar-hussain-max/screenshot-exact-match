export type Currency = "USD" | "PKR";

/** Fixed demo exchange rate: 1 USD = 280 PKR. */
export const PKR_PER_USD = 280;

export function convertFromUsd(usd: number, currency: Currency): number {
  return currency === "PKR" ? usd * PKR_PER_USD : usd;
}

export function formatFee(usd: number, currency: Currency): string {
  const amount = Math.round(convertFromUsd(usd, currency));
  const digits = amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return currency === "PKR" ? `Rs ${digits}` : `$${digits}`;
}
