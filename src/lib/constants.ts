export const APP_NAME = 'SmartSave GR UG';
export const APP_TAGLINE = 'Save Smart, Grow Smart';
export const AIRTEL_MONEY_NUMBER = '0755532463';
export const CUSTOMER_CARE_NUMBER = '0788385796';
export const ADMIN_EMAIL = 'nandalaswaibu5@gmail.com';

export const MAX_MEMBERS = 500;
export const MIN_AGE = 13;
export const MAX_AGE = 120;
export const MIN_DEPOSIT_UGX = 200;
export const MAX_TRANSACTION_UGX = 100_000_000;
export const MIN_LOAN_UGX = 1_000;
export const MAX_LOAN_UGX = 50_000_000;
export const DEPOSIT_FEE_THRESHOLD_UGX = 15_001;
export const DEPOSIT_FEE_HIGH_UGX = 500;
export const DEPOSIT_FEE_LOW_UGX = 100;
export const WITHDRAWAL_TAX_RATE = 0.005;

// Synced verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 80,
  phoneMax: 20,
  referenceMax: 100,
  adminNoteMax: 240,
  repayTermMin: 2,
  repayTermMax: 60,
  loanMessageMin: 5,
  loanMessageMax: 500,
  adminReplyMax: 300,
} as const;

export const VALIDATION_PATTERNS = {
  memberCode: /^SS[0-9]{4,5}$/,
  pinDigits: /^[0-9]{6}$/,
  sha256Hex: /^[a-f0-9]{64}$/,
} as const;

export function calculateDepositCharge(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return amount >= DEPOSIT_FEE_THRESHOLD_UGX ? DEPOSIT_FEE_HIGH_UGX : DEPOSIT_FEE_LOW_UGX;
}

export function calculateWithdrawalTax(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * WITHDRAWAL_TAX_RATE);
}

export function formatUGX(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('en-UG')} UGX`;
}

export function formatMemberCode(indexZeroBased: number): string {
  return `SS${1000 + Math.max(0, Math.floor(indexZeroBased))}`;
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  try {
    if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      const date = (value as { toDate: () => Date }).toDate();
      return date.toLocaleString('en-UG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    if (value instanceof Date) {
      return value.toLocaleString('en-UG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    return 'Recent';
  }
  return 'Recent';
}
