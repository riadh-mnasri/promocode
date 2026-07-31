import { describe, expect, it } from "vitest";
import {
  DiscountCodeValidationError,
  createDiscountCodes,
  describePattern,
  generateBatch,
  generateCode,
  generateCodeFromPattern,
  toCsv,
} from "./promoCode";

describe("generateCode", () => {
  it("generates a code of the requested length with no prefix", () => {
    const code = generateCode({ length: 8 });

    expect(code).toHaveLength(8);
    expect(code).toMatch(/^[A-Z0-9]{8}$/);
  });

  it("prefixes the code with a normalized, dash-separated prefix", () => {
    const code = generateCode({ prefix: " summer 26! ", length: 6 });

    expect(code).toMatch(/^SUMMER26-[A-Z0-9]{6}$/);
  });

  it("never uses ambiguous characters when safeCharset is enabled", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCode({ length: 12, safeCharset: true });
      expect(code).not.toMatch(/[0O1IL]/);
    }
  });

  it("rejects a code length outside the allowed range", () => {
    expect(() => generateCode({ length: 3 })).toThrow(
      DiscountCodeValidationError
    );
    expect(() => generateCode({ length: 21 })).toThrow(
      DiscountCodeValidationError
    );
  });
});

describe("generateCodeFromPattern", () => {
  it("replaces letters with letters, digits with digits, and keeps separators", () => {
    const code = generateCodeFromPattern("AAAA-9999");

    expect(code).toMatch(/^[A-Z]{4}-[0-9]{4}$/);
  });

  it("resolves an example code to the same shape, ignoring its literal text", () => {
    const code = generateCodeFromPattern("SAVE-2026");

    expect(code).toMatch(/^[A-Z]{4}-[0-9]{4}$/);
    expect(code).not.toBe("SAVE-2026");
  });

  it("replaces '*' with any alphanumeric character", () => {
    const code = generateCodeFromPattern("****");

    expect(code).toMatch(/^[A-Z0-9]{4}$/);
  });

  it("never uses ambiguous characters when safeCharset is enabled", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCodeFromPattern("AAAA-9999-****", true);
      expect(code).not.toMatch(/[0O1IL]/);
    }
  });

  it("rejects a pattern with disallowed characters", () => {
    expect(() => generateCodeFromPattern("SAVE 2026")).toThrow(
      DiscountCodeValidationError
    );
    expect(() => generateCodeFromPattern("SAVE@2026")).toThrow(
      DiscountCodeValidationError
    );
  });

  it("rejects a pattern that is too short or too long", () => {
    expect(() => generateCodeFromPattern("AA")).toThrow(
      DiscountCodeValidationError
    );
    expect(() => generateCodeFromPattern("A".repeat(31))).toThrow(
      DiscountCodeValidationError
    );
  });
});

describe("describePattern", () => {
  it("turns an example code into its letter/digit mask", () => {
    expect(describePattern("SAVE-2026")).toBe("AAAA-9999");
    expect(describePattern("promo_99*")).toBe("AAAAA_99*");
  });
});

describe("generateBatch", () => {
  it("generates the exact requested count of unique codes", () => {
    const codes = generateBatch(300, { length: 6 });

    expect(codes).toHaveLength(300);
    expect(new Set(codes).size).toBe(300);
  });

  it("rejects a quantity outside the allowed range", () => {
    expect(() => generateBatch(0, { length: 6 })).toThrow(
      DiscountCodeValidationError
    );
    expect(() => generateBatch(501, { length: 6 })).toThrow(
      DiscountCodeValidationError
    );
  });

  it("generates unique codes from a pattern", () => {
    const codes = generateBatch(200, { pattern: "AA-9999" });

    expect(codes).toHaveLength(200);
    expect(new Set(codes).size).toBe(200);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Z]{2}-[0-9]{4}$/);
    }
  });
});

describe("createDiscountCodes", () => {
  const now = new Date("2026-07-31T00:00:00.000Z");

  it("builds discount codes carrying the requested type and value", () => {
    const codes = createDiscountCodes({
      type: "percentage",
      value: 20,
      quantity: 5,
      length: 8,
      now,
    });

    expect(codes).toHaveLength(5);
    for (const discountCode of codes) {
      expect(discountCode.type).toBe("percentage");
      expect(discountCode.value).toBe(20);
      expect(discountCode.expiresAt).toBeNull();
      expect(discountCode.createdAt).toBe(now.toISOString());
    }
  });

  it("rejects a percentage value outside 1-100", () => {
    expect(() =>
      createDiscountCodes({
        type: "percentage",
        value: 150,
        quantity: 1,
        length: 8,
        now,
      })
    ).toThrow(DiscountCodeValidationError);
  });

  it("rejects a non-positive fixed amount", () => {
    expect(() =>
      createDiscountCodes({
        type: "fixed",
        value: 0,
        quantity: 1,
        length: 8,
        now,
      })
    ).toThrow(DiscountCodeValidationError);
  });

  it("rejects an expiration date that is not in the future", () => {
    expect(() =>
      createDiscountCodes({
        type: "fixed",
        value: 10,
        quantity: 1,
        length: 8,
        expiresAt: "2026-01-01T00:00:00.000Z",
        now,
      })
    ).toThrow(DiscountCodeValidationError);
  });

  it("accepts an expiration date in the future", () => {
    const codes = createDiscountCodes({
      type: "fixed",
      value: 10,
      quantity: 2,
      length: 8,
      expiresAt: "2026-12-31T00:00:00.000Z",
      now,
    });

    expect(codes.every((c) => c.expiresAt === "2026-12-31T00:00:00.000Z")).toBe(
      true
    );
  });

  it("generates codes from a pattern instead of a length, combined with a prefix", () => {
    const codes = createDiscountCodes({
      type: "percentage",
      value: 10,
      quantity: 3,
      pattern: "AA-9999",
      prefix: "SUMMER",
      now,
    });

    expect(codes).toHaveLength(3);
    for (const discountCode of codes) {
      expect(discountCode.code).toMatch(/^SUMMER-[A-Z]{2}-[0-9]{4}$/);
    }
  });

  it("rejects an invalid pattern even when a length is also provided", () => {
    expect(() =>
      createDiscountCodes({
        type: "fixed",
        value: 10,
        quantity: 1,
        length: 8,
        pattern: "AB",
        now,
      })
    ).toThrow(DiscountCodeValidationError);
  });
});

describe("toCsv", () => {
  it("serializes discount codes to CSV with a header row", () => {
    const csv = toCsv([
      {
        code: "SUMMER26-AB12CD",
        type: "percentage",
        value: 15,
        expiresAt: null,
        createdAt: "2026-07-31T00:00:00.000Z",
      },
    ]);

    const lines = csv.split("\n");
    expect(lines[0]).toBe("code,type,value,expiresAt,createdAt");
    expect(lines[1]).toBe(
      "SUMMER26-AB12CD,percentage,15,,2026-07-31T00:00:00.000Z"
    );
  });

  it("quotes fields containing a comma", () => {
    const csv = toCsv([
      {
        code: "A,B",
        type: "fixed",
        value: 5,
        expiresAt: null,
        createdAt: "2026-07-31T00:00:00.000Z",
      },
    ]);

    expect(csv.split("\n")[1]).toContain('"A,B"');
  });
});
