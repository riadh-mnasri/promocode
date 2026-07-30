export type DiscountType = "percentage" | "fixed";

export type ValidationReason =
  | "percentageRange"
  | "fixedPositive"
  | "quantityRange"
  | "lengthRange"
  | "expiresAtPast";

export class DiscountCodeValidationError extends Error {
  constructor(public readonly reason: ValidationReason) {
    super(reason);
    this.name = "DiscountCodeValidationError";
  }
}

export interface DiscountCode {
  code: string;
  type: DiscountType;
  value: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface CreateDiscountCodesInput {
  type: DiscountType;
  value: number;
  quantity: number;
  length: number;
  prefix?: string;
  safeCharset?: boolean;
  expiresAt?: string | null;
  now?: Date;
}

interface CodeFormatOptions {
  prefix?: string;
  length: number;
  safeCharset?: boolean;
}

const MIN_LENGTH = 4;
const MAX_LENGTH = 20;
const MIN_QUANTITY = 1;
const MAX_QUANTITY = 500;

const DEFAULT_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
// Excludes characters that are easily confused when a code is read aloud or handwritten: 0/O, 1/I/L.
const SAFE_CHARSET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function charsetFor(safeCharset: boolean): string {
  return safeCharset ? SAFE_CHARSET : DEFAULT_CHARSET;
}

function normalizePrefix(prefix: string): string {
  return prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function randomString(length: number, charset: string): string {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += charset[Math.floor(Math.random() * charset.length)];
  }
  return result;
}

function validateLength(length: number): void {
  if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) {
    throw new DiscountCodeValidationError("lengthRange");
  }
}

function validateQuantity(quantity: number): void {
  if (
    !Number.isInteger(quantity) ||
    quantity < MIN_QUANTITY ||
    quantity > MAX_QUANTITY
  ) {
    throw new DiscountCodeValidationError("quantityRange");
  }
}

function validateDiscountValue(type: DiscountType, value: number): void {
  if (type === "percentage") {
    if (!Number.isFinite(value) || value < 1 || value > 100) {
      throw new DiscountCodeValidationError("percentageRange");
    }
    return;
  }
  if (!Number.isFinite(value) || value <= 0) {
    throw new DiscountCodeValidationError("fixedPositive");
  }
}

function validateExpiresAt(expiresAt: string, now: Date): void {
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime()) || date.getTime() <= now.getTime()) {
    throw new DiscountCodeValidationError("expiresAtPast");
  }
}

export function generateCode(options: CodeFormatOptions): string {
  validateLength(options.length);
  const charset = charsetFor(options.safeCharset ?? false);
  const randomPart = randomString(options.length, charset);
  const prefix = options.prefix ? normalizePrefix(options.prefix) : "";
  return prefix ? `${prefix}-${randomPart}` : randomPart;
}

export function generateBatch(
  count: number,
  options: CodeFormatOptions
): string[] {
  validateQuantity(count);
  validateLength(options.length);

  const codes = new Set<string>();
  const maxAttempts = count * 50 + 1000;
  let attempts = 0;

  while (codes.size < count) {
    if (attempts >= maxAttempts) {
      throw new Error(
        "Unable to generate enough unique codes: increase the code length or reduce the quantity."
      );
    }
    attempts++;
    codes.add(generateCode(options));
  }

  return Array.from(codes);
}

export function createDiscountCodes(
  input: CreateDiscountCodesInput
): DiscountCode[] {
  validateDiscountValue(input.type, input.value);
  validateQuantity(input.quantity);
  validateLength(input.length);

  const now = input.now ?? new Date();
  if (input.expiresAt) {
    validateExpiresAt(input.expiresAt, now);
  }

  const codes = generateBatch(input.quantity, {
    prefix: input.prefix,
    length: input.length,
    safeCharset: input.safeCharset,
  });

  const createdAt = now.toISOString();

  return codes.map((code) => ({
    code,
    type: input.type,
    value: input.value,
    expiresAt: input.expiresAt ?? null,
    createdAt,
  }));
}

function escapeCsvField(field: string): string {
  if (/[",\n]/.test(field)) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

export function toCsv(codes: DiscountCode[]): string {
  const header = ["code", "type", "value", "expiresAt", "createdAt"];
  const rows = codes.map((discountCode) => [
    discountCode.code,
    discountCode.type,
    String(discountCode.value),
    discountCode.expiresAt ?? "",
    discountCode.createdAt,
  ]);

  return [header, ...rows]
    .map((row) => row.map(escapeCsvField).join(","))
    .join("\n");
}
