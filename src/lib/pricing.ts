import type { PlanId } from '../types/resume';

export type CountryCode =
  | 'IN'
  | 'US'
  | 'GB'
  | 'EU'
  | 'CA'
  | 'AU'
  | 'SG'
  | 'AE'
  | 'JP'
  | 'GL';

export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'GBP'
  | 'EUR'
  | 'CAD'
  | 'AUD'
  | 'SGD'
  | 'AED'
  | 'JPY';

export type PaymentProvider = 'razorpay' | 'stripe';

export interface CountryPlanAmounts {
  monthly: number;
  yearlyMonthly: number;
  yearlyTotal: number;
}

export interface CountryPricing {
  code: CountryCode;
  name: string;
  flag: string;
  currency: CurrencyCode;
  symbol: string;
  locale: string;
  zeroDecimal?: boolean;
  provider: PaymentProvider;
  paymentMethodsLabel: string;
  plans: {
    free: number;
    plus: CountryPlanAmounts;
    pro: CountryPlanAmounts;
    lifetime: number;
  };
}

export const COUNTRIES_PRICING: CountryPricing[] = [
  {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    currency: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    provider: 'razorpay',
    paymentMethodsLabel: 'UPI, RuPay, Cards & NetBanking via Razorpay',
    plans: {
      free: 0,
      plus: { monthly: 499, yearlyMonthly: 349, yearlyTotal: 4188 },
      pro: { monthly: 899, yearlyMonthly: 629, yearlyTotal: 7548 },
      lifetime: 17999,
    },
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 9, yearlyMonthly: 6, yearlyTotal: 72 },
      pro: { monthly: 15, yearlyMonthly: 11, yearlyTotal: 132 },
      lifetime: 199,
    },
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP',
    symbol: '£',
    locale: 'en-GB',
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 7, yearlyMonthly: 5, yearlyTotal: 60 },
      pro: { monthly: 12, yearlyMonthly: 8, yearlyTotal: 96 },
      lifetime: 159,
    },
  },
  {
    code: 'EU',
    name: 'Europe (Eurozone)',
    flag: '🇪🇺',
    currency: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, SEPA, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 8, yearlyMonthly: 6, yearlyTotal: 72 },
      pro: { monthly: 14, yearlyMonthly: 10, yearlyTotal: 120 },
      lifetime: 179,
    },
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    currency: 'CAD',
    symbol: 'CA$',
    locale: 'en-CA',
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 12, yearlyMonthly: 8, yearlyTotal: 96 },
      pro: { monthly: 20, yearlyMonthly: 14, yearlyTotal: 168 },
      lifetime: 269,
    },
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    currency: 'AUD',
    symbol: 'A$',
    locale: 'en-AU',
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 14, yearlyMonthly: 10, yearlyTotal: 120 },
      pro: { monthly: 23, yearlyMonthly: 16, yearlyTotal: 192 },
      lifetime: 299,
    },
  },
  {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    currency: 'SGD',
    symbol: 'S$',
    locale: 'en-SG',
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, PayNow & Apple Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 12, yearlyMonthly: 8, yearlyTotal: 96 },
      pro: { monthly: 20, yearlyMonthly: 14, yearlyTotal: 168 },
      lifetime: 269,
    },
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    currency: 'AED',
    symbol: 'AED ',
    locale: 'en-AE',
    provider: 'stripe',
    paymentMethodsLabel: 'International Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 33, yearlyMonthly: 23, yearlyTotal: 276 },
      pro: { monthly: 55, yearlyMonthly: 39, yearlyTotal: 468 },
      lifetime: 729,
    },
  },
  {
    code: 'JP',
    name: 'Japan',
    flag: '🇯🇵',
    currency: 'JPY',
    symbol: '¥',
    locale: 'ja-JP',
    zeroDecimal: true,
    provider: 'stripe',
    paymentMethodsLabel: 'Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 1350, yearlyMonthly: 950, yearlyTotal: 11400 },
      pro: { monthly: 2250, yearlyMonthly: 1580, yearlyTotal: 18960 },
      lifetime: 29900,
    },
  },
  {
    code: 'GL',
    name: 'International (Other)',
    flag: '🌐',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    provider: 'stripe',
    paymentMethodsLabel: 'International Cards, Apple Pay & Google Pay via Stripe',
    plans: {
      free: 0,
      plus: { monthly: 9, yearlyMonthly: 6, yearlyTotal: 72 },
      pro: { monthly: 15, yearlyMonthly: 11, yearlyTotal: 132 },
      lifetime: 199,
    },
  },
];

export const COUNTRY_PRICING_MAP: Record<CountryCode, CountryPricing> = COUNTRIES_PRICING.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<CountryCode, CountryPricing>
);

export function isValidCountryCode(value: unknown): value is CountryCode {
  return typeof value === 'string' && value in COUNTRY_PRICING_MAP;
}

export function getCountryPricing(code: CountryCode): CountryPricing {
  return COUNTRY_PRICING_MAP[code] ?? COUNTRY_PRICING_MAP.IN;
}

export function formatMoney(amount: number, country: CountryPricing): string {
  const formattedNumber = new Intl.NumberFormat(country.locale, {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${country.symbol}${formattedNumber}`;
}

export function getFormattedPlanDisplay(
  planId: PlanId,
  billing: 'monthly' | 'yearly',
  country: CountryPricing
): {
  primaryPrice: string;
  subLabel: string;
  unitLabel: string;
  summaryLabel: string;
} {
  if (planId === 'free') {
    const p = formatMoney(0, country);
    return {
      primaryPrice: p,
      unitLabel: 'forever',
      subLabel: 'No credit card required',
      summaryLabel: `${p}`,
    };
  }
  if (planId === 'lifetime') {
    const p = formatMoney(country.plans.lifetime, country);
    return {
      primaryPrice: p,
      unitLabel: 'one-time',
      subLabel: 'Zero renewals · Pay once',
      summaryLabel: `${p} one-time`,
    };
  }
  const tier = country.plans[planId];
  const activeMonthly = billing === 'yearly' ? tier.yearlyMonthly : tier.monthly;
  const p = formatMoney(activeMonthly, country);
  const total = formatMoney(tier.yearlyTotal, country);
  return {
    primaryPrice: p,
    unitLabel: '/mo',
    subLabel:
      billing === 'yearly'
        ? `${total}/yr billed yearly (30% off)`
        : 'Billed monthly · Cancel anytime',
    summaryLabel: `${p}/mo ${billing} (${country.currency})`,
  };
}

const EUROZONE_CODES = new Set([
  'AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK',
]);

export function mapIsoToCountryCode(rawIso: string | null | undefined): CountryCode | null {
  if (!rawIso) return null;
  const iso = rawIso.trim().toUpperCase();
  if (iso === 'IN') return 'IN';
  if (iso === 'US') return 'US';
  if (iso === 'GB' || iso === 'UK') return 'GB';
  if (EUROZONE_CODES.has(iso) || iso === 'EU') return 'EU';
  if (iso === 'CA') return 'CA';
  if (iso === 'AU') return 'AU';
  if (iso === 'SG') return 'SG';
  if (iso === 'AE') return 'AE';
  if (iso === 'JP') return 'JP';
  if (/^[A-Z]{2}$/.test(iso) && iso !== 'ZZ' && iso !== 'XX') return 'GL';
  return null;
}

export function guessCountryFromBrowser(): CountryCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (/Kolkata|Calcutta|Asia\/Delhi|Mumbai|Chennai|Bangalore/i.test(tz)) return 'IN';
    if (/^Europe\/London/i.test(tz)) return 'GB';
    if (/^Europe\//i.test(tz)) return 'EU';
    if (/^America\/(Toronto|Vancouver|Montreal|Winnipeg|Edmonton|Halifax|St_Johns)/i.test(tz)) return 'CA';
    if (/^America\//i.test(tz)) return 'US';
    if (/^Australia\//i.test(tz)) return 'AU';
    if (/Asia\/Singapore/i.test(tz)) return 'SG';
    if (/Asia\/Dubai/i.test(tz)) return 'AE';
    if (/Asia\/Tokyo/i.test(tz)) return 'JP';
    const lang = (navigator.language || '').toUpperCase();
    const parts = lang.split('-');
    if (parts.length > 1) {
      const mapped = mapIsoToCountryCode(parts[1]);
      if (mapped) return mapped;
    }
  } catch {
    // ignore locale lookup failures
  }
  return 'IN';
}
