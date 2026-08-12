const currencyFormatter = new Intl.NumberFormat("he-IL", {
  style: "currency",
  currency: "ILS",
  maximumFractionDigits: 0,
});

/** priceAgorot is stored as an integer (1 shekel = 100 agorot) to avoid float rounding bugs. */
export function formatAgorot(agorot: number): string {
  return currencyFormatter.format(agorot / 100);
}

export function shekelsToAgorot(shekels: number): number {
  return Math.round(shekels * 100);
}

export function agorotToShekels(agorot: number): number {
  return agorot / 100;
}
