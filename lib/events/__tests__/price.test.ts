import { describe, expect, it } from "vitest";
import { fromMinorUnits, isSupportedCurrency, sanitizePrice, type RawPrice } from "../price";

function raw(overrides: Partial<RawPrice> = {}): RawPrice {
  return {
    min: 20_000,
    max: null,
    currency: "NGN",
    isFree: false,
    description: null,
    ...overrides,
  };
}

describe("isSupportedCurrency", () => {
  it("accepts recognized ISO currency codes the runtime can format", () => {
    expect(isSupportedCurrency("NGN")).toBe(true);
    expect(isSupportedCurrency("GBP")).toBe(true);
    expect(isSupportedCurrency("EUR")).toBe(true);
    expect(isSupportedCurrency("JPY")).toBe(true);
  });

  it("rejects missing, malformed and unrecognized codes", () => {
    expect(isSupportedCurrency(null)).toBe(false);
    expect(isSupportedCurrency("")).toBe(false);
    expect(isSupportedCurrency("ABCD")).toBe(false);
    expect(isSupportedCurrency("naira")).toBe(false);
    // Intl can format XXX, but it is not a real currency code.
    expect(isSupportedCurrency("XXX")).toBe(false);
  });
});

describe("fromMinorUnits", () => {
  it("uses currency-specific ISO exponents instead of a universal 100 divisor", () => {
    expect(fromMinorUnits(500_000, "NGN")).toBe(5_000);
    expect(fromMinorUnits(1_000_000, "GBP")).toBe(10_000);
    expect(fromMinorUnits(1_234, "EUR")).toBe(12.34);
    expect(fromMinorUnits(1_000, "JPY")).toBe(1_000);
    expect(fromMinorUnits(1_234, "KWD")).toBe(1.234);
  });

  it("does not convert currencies without a documented exponent", () => {
    expect(fromMinorUnits(100_000, "XOF")).toBeNull();
    expect(fromMinorUnits(100, null)).toBeNull();
    expect(fromMinorUnits(Number.NaN, "NGN")).toBeNull();
  });
});

describe("sanitizePrice", () => {
  it("preserves a supported currency and explicit paid state", () => {
    expect(sanitizePrice(raw())).toEqual({
      priceMin: 20_000,
      priceMax: null,
      currency: "NGN",
      isFree: false,
    });
  });

  it("preserves legitimate low-cost and expensive prices without rewriting them", () => {
    expect(sanitizePrice(raw({ min: 10, max: 10 }))).toMatchObject({
      priceMin: 10,
      priceMax: 10,
      currency: "NGN",
    });
    expect(sanitizePrice(raw({ min: 100_000_000 }))).toMatchObject({
      priceMin: 100_000_000,
      currency: "NGN",
    });
    expect(sanitizePrice(raw({ currency: "GBP", min: 10_000 }))).toMatchObject({
      priceMin: 10_000,
      currency: "GBP",
    });
  });

  it("preserves explicit foreign-currency prices", () => {
    expect(sanitizePrice(raw({ currency: "EUR", min: 1_250, max: 4_800 }))).toMatchObject({
      priceMin: 1_250,
      priceMax: 4_800,
      currency: "EUR",
    });
    expect(sanitizePrice(raw({ currency: "JPY", min: 8_000 }))).toMatchObject({
      priceMin: 8_000,
      currency: "JPY",
    });
  });

  it("drops a numeric amount when the currency is missing or invalid", () => {
    expect(sanitizePrice(raw({ currency: null }))).toMatchObject({
      priceMin: null,
      currency: null,
      isFree: false,
    });
    expect(sanitizePrice(raw({ currency: "ABCD" }))).toMatchObject({
      priceMin: null,
      currency: null,
      isFree: false,
    });
  });

  it("drops invalid, negative and inverted numeric ranges", () => {
    for (const amount of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(sanitizePrice(raw({ min: amount })).priceMin).toBeNull();
    }
    expect(sanitizePrice(raw({ min: 5_000, max: 1_000 })).priceMin).toBeNull();
    expect(sanitizePrice(raw({ min: 100, max: -2 })).priceMin).toBeNull();
  });

  it("suppresses numeric prices when the provider label states another currency", () => {
    const result = sanitizePrice(raw({ min: 5_000, label: "From £10.00" }));
    expect(result).toMatchObject({
      priceMin: null,
      priceMax: null,
      currency: "NGN",
      isFree: false,
    });
  });

  it("suppresses numeric prices when the description explicitly states a different ticket price", () => {
    const result = sanitizePrice(
      raw({ min: 35, max: 35, description: "Tickets are €35, limited places." }),
    );
    expect(result).toMatchObject({ priceMin: null, priceMax: null, currency: "NGN" });
  });

  it("keeps prices with incidental currency references or a matching ticket statement", () => {
    const incidental = sanitizePrice(
      raw({
        min: 5_000,
        description: "The venue is near a $10 taxi. Tickets are ₦5,000.",
      }),
    );
    expect(incidental.priceMin).toBe(5_000);

    const matching = sanitizePrice(
      raw({ min: 5_000, description: "Tickets are ₦5,000 at the gate." }),
    );
    expect(matching.priceMin).toBe(5_000);
  });

  it("keeps free admission even when the numeric price is zero", () => {
    const result = sanitizePrice(raw({ min: 0, isFree: true }));
    expect(result).toMatchObject({ priceMin: null, currency: "NGN", isFree: true });
  });
});
