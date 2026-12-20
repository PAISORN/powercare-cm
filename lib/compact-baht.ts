const bahtDigits = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function formatCompactBaht(value: number) {
  const magnitude = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (magnitude >= 1_000_000) return `${sign}฿${bahtDigits.format(magnitude / 1_000_000)}M`;
  if (magnitude >= 1_000) return `${sign}฿${bahtDigits.format(magnitude / 1_000)}K`;
  return `${sign}฿${bahtDigits.format(magnitude)}`;
}
