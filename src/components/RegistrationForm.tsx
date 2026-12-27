import React, { useState } from 'react';
import { Loader2, LogOut, ShieldCheck, AlertCircle } from 'lucide-react';
import {
  APP_NAME,
  FIELD_LIMITS,
  MAX_AGE,
  MAX_MEMBERS,
  MIN_AGE,
  VALIDATION_PATTERNS,
} from '../lib/constants';

interface RegistrationFormProps {
  defaultName: string;
  email: string;
  currentMemberCount: number;
  onComplete: (data: {
    fullName: string;
    age: number;
    phone: string;
    pin: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function RegistrationForm({
  defaultName,
  email,
  currentMemberCount,
  onComplete,
  onSignOut,
}: RegistrationFormProps) {
  const [fullName, setFullName] = useState(defaultName);
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isFull = currentMemberCount >= MAX_MEMBERS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isFull) {
      setError(`Max ${MAX_MEMBERS} members reached.`);
      return;
    }

    const trimmedName = fullName.trim();
    const numericAge = Number(age);
    const trimmedPhone = phone.trim();

    if (
      trimmedName.length < FIELD_LIMITS.fullNameMin ||
      trimmedName.length > FIELD_LIMITS.fullNameMax
    ) {
      setError(
        `Enter your full name (${FIELD_LIMITS.fullNameMin}–${FIELD_LIMITS.fullNameMax} characters).`
      );
      return;
    }

    if (!Number.isFinite(numericAge) || !age.trim()) {
      setError('Please enter your age.');
      return;
    }

    if (numericAge < MIN_AGE) {
      setError('Sign Up Failed due to age. Must be 13 and above.');
      return;
    }

    if (numericAge > MAX_AGE) {
      setError(`Please enter a valid age between ${MIN_AGE} and ${MAX_AGE}.`);
      return;
    }

    if (trimmedPhone.length > FIELD_LIMITS.phoneMax) {
      setError(`Phone number must be ${FIELD_LIMITS.phoneMax} characters or fewer.`);
      return;
    }

    if (!VALIDATION_PATTERNS.pinDigits.test(pin)) {
      setError('Enter a valid 6-digit numeric PIN (e.g. 123456).');
      return;
    }

    if (pin !== confirmPin) {
      setError('The two 6-digit PINs do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await onComplete({
        fullName: trimmedName,
        age: Math.floor(numericAge),
        phone: trimmedPhone,
        pin,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EA580C] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
              S
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-[#0B5ED7] leading-tight">
                {APP_NAME}
              </h1>
              <p className="text-xs text-slate-500">Complete Member Profile</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 min-h-[40px] px-2 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          Signed in as <strong className="text-slate-900">{email}</strong>. Members{' '}
          <span className="font-mono tabular-nums">
            {currentMemberCount} / {MAX_MEMBERS}
          </span>{' '}
          registered.
        </p>

        {isFull ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
            This savings group has reached its maximum capacity of {MAX_MEMBERS} members. Contact
            Customer Care for assistance.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-fullName" className="block text-sm font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="reg-fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={FIELD_LIMITS.fullNameMax}
                placeholder="e.g. Swaibu Nandala"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                required
              />
              <p className="text-xs text-slate-500 mt-1">
                Use the same name you enter as reference on Airtel Money deposits.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-age" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Age (13+)
                </label>
                <input
                  id="reg-age"
                  type="number"
                  inputMode="numeric"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 24"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                  required
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Mobile Number <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={FIELD_LIMITS.phoneMax}
                  placeholder="e.g. 0755..."
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-pin" className="block text-sm font-medium text-slate-700 mb-1.5">
                  6-digit Savings PIN
                </label>
                <input
                  id="reg-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-pin"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Confirm 6-digit PIN
                </label>
                <input
                  id="reg-confirm-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                  required
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F4F7FB] text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#0B5ED7] shrink-0 mt-0.5" />
              <span>
                Your PIN is salted and hashed before saving. It is stored privately so only you can
                confirm withdrawals and loan requests.
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Member Account...
                </>
              ) : (
                'Complete Sign Up'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
