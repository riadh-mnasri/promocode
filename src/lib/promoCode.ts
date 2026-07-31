export type DiscountType = "percentage" | "fixed";

export type ValidationReason =
  | "percentageRange"
  | "fixedPositive"
  | "quantityRange"
  | "lengthRange"
  | "expiresAtPast"
  | "patternLength"
  | "patternInvalidChars";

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
  /** Random suffix length. Ignored when `pattern` is set. */
  length?: number;
  /** Shape of the random suffix, e.g. "AAAA-9999" or an example code like "SAVE-2026". Takes precedence over `length`. */
  pattern?: string;
  prefix?: string;
  safeCharset?: boolean;
  expiresAt?: string | null;
  now?: Date;
}

interface CodeFormatOptions {
  prefix?: string;
  length?: number;
  pattern?: string;
  safeCharset?: boolean;
}

const MIN_LENGTH = 4;
const MAX_LENGTH = 20;
const MIN_PATTERN_LENGTH = 3;
const MAX_PATTERN_LENGTH = 30;
const MIN_QUANTITY = 1;
const MAX_QUANTITY = 500;

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
// Excludes characters that are easily confused when a code is read aloud or handwritten: 0/O, 1/I/L.
const LETTERS_SAFE = "ABCDEFGHJKMNPQRSTUVWXYZ";
const DIGITS_SAFE = "23456789";

const DEFAULT_CHARSET = LETTERS + DIGITS;
const SAFE_CHARSET = LETTERS_SAFE + DIGITS_SAFE;

// Characters accepted in a pattern/example: letters, digits, the wildcard `*`,
// and a small set of separators. Anything else is rejected to keep codes
// clean to copy, paste, and export as CSV.
const PATTERN_CHARS = /^[A-Za-z0-9*_-]+$/;

function charsetFor(safeCharset: boolean): string {
  return safeCharset ? SAFE_CHARSET : DEFAULT_CHARSET;
}

function letterCharsetFor(safeCharset: boolean): string {
  return safeCharset ? LETTERS_SAFE : LETTERS;
}

function digitCharsetFor(safeCharset: boolean): string {
  return safeCharset ? DIGITS_SAFE : DIGITS;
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

function validatePattern(pattern: string): void {
  if (
    pattern.length < MIN_PATTERN_LENGTH ||
    pattern.length > MAX_PATTERN_LENGTH
  ) {
    throw new DiscountCodeValidationError("patternLength");
  }
  if (!PATTERN_CHARS.test(pattern)) {
    throw new DiscountCodeValidationError("patternInvalidChars");
  }
}

/**
 * Generates a random string matching the shape of `pattern`: each letter
 * becomes a random letter, each digit a random digit, `*` a random
 * alphanumeric character, and any other character (e.g. `-`, `_`) is kept
 * as-is. This lets a pasted example code (e.g. "SAVE-2026") double as a
 * template: its literal characters just become separators around the
 * random parts they described.
 */
export function generateCodeFromPattern(
  pattern: string,
  safeCharset = false
): string {
  validatePattern(pattern);

  let result = "";
  for (const char of pattern) {
    if (char === "*") {
      result += randomString(1, charsetFor(safeCharset));
    } else if (/[A-Za-z]/.test(char)) {
      result += randomString(1, letterCharsetFor(safeCharset));
    } else if (/[0-9]/.test(char)) {
      result += randomString(1, digitCharsetFor(safeCharset));
    } else {
      result += char;
    }
  }
  return result;
}

export function generateCode(options: CodeFormatOptions): string {
  const safeCharset = options.safeCharset ?? false;
  const randomPart = options.pattern
    ? generateCodeFromPattern(options.pattern, safeCharset)
    : randomString(validatedLength(options.length), charsetFor(safeCharset));
  const prefix = options.prefix ? normalizePrefix(options.prefix) : "";
  return prefix ? `${prefix}-${randomPart}` : randomPart;
}

function validatedLength(length: number | undefined): number {
  validateLength(length ?? NaN);
  return length as number;
}

export function generateBatch(
  count: number,
  options: CodeFormatOptions
): string[] {
  validateQuantity(count);
  if (options.pattern) {
    validatePattern(options.pattern);
  } else {
    validateLength(options.length ?? NaN);
  }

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
  if (input.pattern) {
    validatePattern(input.pattern);
  } else {
    validateLength(input.length ?? NaN);
  }

  const now = input.now ?? new Date();
  if (input.expiresAt) {
    validateExpiresAt(input.expiresAt, now);
  }

  const codes = generateBatch(input.quantity, {
    prefix: input.prefix,
    length: input.length,
    pattern: input.pattern,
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

/**
 * Turns an example code (e.g. "SAVE-2026") into the mask notation it is
 * equivalent to for `generateCodeFromPattern` (e.g. "AAAA-9999"), so a UI can
 * show the user how their pasted example will be interpreted.
 */
export function describePattern(pattern: string): string {
  let description = "";
  for (const char of pattern) {
    if (char === "*") description += "*";
    else if (/[A-Za-z]/.test(char)) description += "A";
    else if (/[0-9]/.test(char)) description += "9";
    else description += char;
  }
  return description;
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
