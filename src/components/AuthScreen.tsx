import { useState } from 'react';
import { Phone, ShieldCheck, Users, Wallet, ArrowRight, Loader2 } from 'lucide-react';
import {
  AIRTEL_MONEY_NUMBER,
  APP_NAME,
  APP_TAGLINE,
  CUSTOMER_CARE_NUMBER,
  MAX_MEMBERS,
  MIN_AGE,
} from '../lib/constants';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  onSignIn: (rememberMe: boolean) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export function AuthScreen({ onSignIn, loading, error }: AuthScreenProps) {
  const [rememberMe, setRememberMe] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Auth Panel */}
        <div className="lg:col-span-5 xl:col-span-5 bg-white flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-14 lg:py-12 border-b lg:border-b-0 lg:border-r border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#EA580C] text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
              S
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-[#0B5ED7] whitespace-nowrap">
              {APP_NAME}
            </span>
          </div>

          <div className="my-10 lg:my-auto max-w-md w-full">
            <p className="text-sm font-medium text-[#EA580C] mb-3">{APP_TAGLINE}</p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight leading-[1.15] text-balance mb-4">
              Community savings built for members across Uganda.
            </h1>
            <p className="text-[15px] text-slate-600 leading-relaxed mb-8">
              Track your group savings balance, submit Airtel Money deposit confirmations, request
              withdrawals, and send private loan requests directly to the group admin.
            </p>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => onSignIn(rememberMe)}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-semibold text-[15px] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Connecting account...
                </>
              ) : (
                <>
                  Continue with Google
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="mt-3 space-y-3">
              <PWAInstallButton variant="auth" />
              <label className="inline-flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer select-none min-h-[44px]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0B5ED7] focus:ring-[#0B5ED7]"
                />
                Remember me on this device
              </label>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 gap-3.5 text-sm text-slate-600">
              <div className="flex items-start gap-3">
                <Users className="w-4 h-4 text-[#0B5ED7] shrink-0 mt-0.5" />
                <span>
                  Open to members aged <strong className="text-slate-900">{MIN_AGE}+</strong> · Up
                  to <strong className="text-slate-900 tabular-nums">{MAX_MEMBERS}</strong> group
                  members
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Wallet className="w-4 h-4 text-[#0B5ED7] shrink-0 mt-0.5" />
                <span>
                  Airtel Money deposits to{' '}
                  <strong className="text-slate-900 font-mono tabular-nums">
                    {AIRTEL_MONEY_NUMBER}
                  </strong>
                </span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#0B5ED7] shrink-0 mt-0.5" />
                <span>Protected by a personal 6-digit savings PIN and private loan review</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-100 text-xs text-slate-500">
            <span>{APP_NAME} · Uganda</span>
            <a
              href={`tel:${CUSTOMER_CARE_NUMBER}`}
              className="inline-flex items-center gap-1.5 font-semibold text-[#15803D] hover:text-[#166534] transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              Customer Care · <span className="font-mono tabular-nums">{CUSTOMER_CARE_NUMBER}</span>
            </a>
          </div>
        </div>

        {/* Right Editorial Media Panel */}
        <div className="lg:col-span-7 xl:col-span-7 relative min-h-[340px] lg:min-h-screen overflow-hidden bg-[#0847A6]">
          {!imgFailed && (
            <img
              src="/src/assets/images/hero_community_savings_1798384844342.jpg"
              alt="SmartSave GR UG members reviewing their group savings together on a smartphone"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#062E6F]/90 via-[#062E6F]/35 to-[#062E6F]/15" />

          <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10 lg:p-14 text-white">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-amber-300 mb-2">
                Group Savings &amp; Micro-Loans
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight text-balance mb-6">
                Transparent deposits, fair charges, and private loan support whenever you need it.
              </h2>
              <div className="grid grid-cols-3 gap-6 pt-5 border-t border-white/25">
                <div>
                  <div className="font-mono tabular-nums font-semibold text-xl sm:text-2xl">
                    500
                  </div>
                  <div className="text-xs text-blue-100 mt-0.5">Member Capacity</div>
                </div>
                <div>
                  <div className="font-mono tabular-nums font-semibold text-xl sm:text-2xl">
                    100–500
                  </div>
                  <div className="text-xs text-blue-100 mt-0.5">UGX Deposit Fee</div>
                </div>
                <div>
                  <div className="font-mono tabular-nums font-semibold text-xl sm:text-2xl">
                    0.5%
                  </div>
                  <div className="text-xs text-blue-100 mt-0.5">Withdrawal Tax</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
