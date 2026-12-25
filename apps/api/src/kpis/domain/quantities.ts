/** Adds up quantities of the same unit, without the noise of binary fractions: 0.1 and 0.2 make 0.3. */
export function sumOfQuantities(rows: readonly { readonly quantity: number }[]): number {
  const sum = rows.reduce((total, { quantity }) => total + quantity, 0);
  return Number(sum.toPrecision(15));
}
