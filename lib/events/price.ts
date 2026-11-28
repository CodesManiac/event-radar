/**
 * Conservative price checks for provider-supplied ticket data.
 *
 * These helpers never infer a currency, convert between currencies, or rewrite
 * provider values. They only decide whether a numeric amount is safe to display
 * verbatim: missing currency, invalid numbers and explicit contradictions are
 * dropped while the provider's free/paid statement is preserved.
 */

export interface RawPrice {
  min: number | null;
  max: number | null;
  currency: string | null;
  isFree: boolean | null;
  description?: string | null;
  /** Provider price label, when available, as a second source of evidence. */
  label?: string | null;
}

export interface SanitizedPrice {
  priceMin: number | null;
  priceMax: number | null;
  currency: string | null;
  isFree: boolean | null;
}

const ISO_CURRENCY = /^[A-Z]{3}$/;

/**
 * ISO 4217 minor-unit exponents. Provider `_minor` fields are converted with
 * the exponent for their explicit currency, never with a universal `/ 100`.
 * Currencies outside this table keep their currency/free state but are not
 * converted numerically.
 */
export const MINOR_UNIT_DIGITS: Readonly<Record<string, number>> = {
  BHD: 3,
  CHF: 2,
  EUR: 2,
  GBP: 2,
  JOD: 3,
  JPY: 0,
  KWD: 3,
  NGN: 2,
  OMR: 3,
  SGD: 2,
  TND: 3,
  USD: 2,
};

const RECOGNIZED_CURRENCIES: ReadonlySet<string> = (() => {
  const intl = Intl as typeof Intl & {
    supportedValuesOf?: (key: "currency") => readonly string[];
  };
  const codes =
    typeof intl.supportedValuesOf === "function"
      ? intl.supportedValuesOf("currency")
      : Object.keys(MINOR_UNIT_DIGITS);
  return new Set(codes);
})();

function normalizeCurrency(currency: string | null | undefined): string | null {
  const normalized = currency?.trim().toUpperCase();
  return normalized && ISO_CURRENCY.test(normalized) ? normalized : null;
}

/** True only for a recognized ISO currency code the runtime can format. */
export function isSupportedCurrency(
  currency: string | null | undefined,
): currency is string {
  const normalized = normalizeCurrency(currency);
  if (!normalized || !RECOGNIZED_CURRENCIES.has(normalized)) return false;
  try {
    new Intl.NumberFormat("en-NG", { style: "currency", currency: normalized });
    return true;
  } catch {
    return false;
  }
}

/** Converts provider minor units using the currency's own exponent. */
export function fromMinorUnits(
  minor: number | null,
  currency: string | null | undefined,
): number | null {
  if (minor === null || !Number.isFinite(minor)) return null;
  const digits = MINOR_UNIT_DIGITS[normalizeCurrency(currency) ?? ""];
  if (digits === undefined) return null;
  return minor / 10 ** digits;
}

const CURRENCY_TOKENS = [
  { token: "S$", code: "SGD" },
  { token: "NGN", code: "NGN" },
  { token: "EUR", code: "EUR" },
  { token: "GBP", code: "GBP" },
  { token: "USD", code: "USD" },
  { token: "CHF", code: "CHF" },
  { token: "SGD", code: "SGD" },
  { token: "₦", code: "NGN" },
  { token: "€", code: "EUR" },
  { token: "£", code: "GBP" },
  { token: "$", code: "USD" },
] as const;

const TOKEN_TO_CURRENCY: Readonly<Record<string, string>> = Object.fromEntries(
  CURRENCY_TOKENS.map(({ token, code }) => [token.toUpperCase(), code]),
);

const TOKEN_ALTERNATION = CURRENCY_TOKENS.map(({ token }) =>
  token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
).join("|");

/**
 * Only explicit ticket-price statements count as contradictory evidence.
 * Incidental mentions such as "a $10 taxi nearby" do not match.
 */
const PRICE_STATEMENT = new RegExp(
  `(?:tickets?|admission|entry|entrance|fee|price|prices|priced)\\b` +
    `(?:\\s+(?:fee|are|is|at|cost|costs|from|starts|start|priced)){0,3}` +
    `\\s*[:=-]?\\s*(${TOKEN_ALTERNATION})\\s?[\\d,]+(?:\\.\\d+)?`,
  "gi",
);

/** A provider's own price label is a reliable statement of ticket currency. */
const LABEL_AMOUNT = new RegExp(`(${TOKEN_ALTERNATION})\\s?[\\d,]+(?:\\.\\d+)?`, "gi");

function mentionedCurrencies(text: string, pattern: RegExp): Set<string> {
  const codes = new Set<string>();
  for (const match of text.matchAll(pattern)) {
    const code = TOKEN_TO_CURRENCY[match[1].toUpperCase()];
    if (code) codes.add(code);
  }
  return codes;
}

function contradictsCurrency(
  text: string | null | undefined,
  currency: string,
  pattern: RegExp,
): boolean {
  if (!text) return false;
  return Array.from(mentionedCurrencies(text, pattern)).some((code) => code !== currency);
}

/** Returns price fields that are safe to present without correction. */
export function sanitizePrice(raw: RawPrice): SanitizedPrice {
  const currency = normalizeCurrency(raw.currency);
  const result: SanitizedPrice = {
    priceMin: null,
    priceMax: null,
    currency: currency && isSupportedCurrency(currency) ? currency : null,
    isFree: raw.isFree,
  };

  if (!result.currency) return result;
  if (raw.min === null || !Number.isFinite(raw.min) || raw.min <= 0) return result;
  if (
    raw.max !== null &&
    (!Number.isFinite(raw.max) || raw.max <= 0 || raw.max < raw.min)
  ) {
    return result;
  }
  if (contradictsCurrency(raw.description, result.currency, PRICE_STATEMENT)) return result;
  if (contradictsCurrency(raw.label, result.currency, LABEL_AMOUNT)) return result;

  return { ...result, priceMin: raw.min, priceMax: raw.max };
}
