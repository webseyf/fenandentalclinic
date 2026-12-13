import { Prisma } from "@prisma/client";

export type DecimalInput = Prisma.Decimal | number | string;

/**
 * Parses an input into an exact 2-decimal-place Prisma.Decimal.
 * Throws if the input is not a finite number.
 */
export function toDecimal(value: DecimalInput): Prisma.Decimal {
  try {
    const dec = value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
    if (!dec.isFinite()) {
      throw new Error("Non-finite decimal value");
    }
    return dec.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  } catch {
    throw new Error("INVALID_DECIMAL");
  }
}

export const ZERO_ETB = new Prisma.Decimal(0).toDecimalPlaces(2);

/**
 * Converts a Prisma.Decimal (or numeric value) into a plain 2-decimal JS number
 * for JSON serialization to client components while preserving exact DB storage.
 */
export function toEtbNumber(value: DecimalInput | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const dec = value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
  return Number(dec.toFixed(2));
}

