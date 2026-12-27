import React, { useState } from 'react';
import { Copy, Check, ArrowDownLeft, ArrowUpRight, AlertCircle } from 'lucide-react';
import {
  AIRTEL_MONEY_NUMBER,
  DEPOSIT_FEE_HIGH_UGX,
  DEPOSIT_FEE_LOW_UGX,
  DEPOSIT_FEE_THRESHOLD_UGX,
  FIELD_LIMITS,
  MAX_TRANSACTION_UGX,
  MIN_DEPOSIT_UGX,
  calculateDepositCharge,
  calculateWithdrawalTax,
  formatUGX,
} from '../lib/constants';
import type { MemberProfile, TransactionRecord, TransactionType } from '../types';

interface TransactViewProps {
  profile: MemberProfile;
  transactions: TransactionRecord[];
  initialMode: TransactionType;
  onRequestDeposit: (payload: {
    amount: number;
    charge: number;
    netAmount: number;
    reference: string;
  }) => void;
  onRequestWithdrawal: (payload: {
    amount: number;
    charge: number;
    netAmount: number;
    reference: string;
  }) => void;
}

export function TransactView({
  profile,
  transactions,
  initialMode,
  onRequestDeposit,
  onRequestWithdrawal,
}: TransactViewProps) {
  const [mode, setMode] = useState<TransactionType>(initialMode);
  const [amountInput, setAmountInput] = useState('');
  const [reference, setReference] = useState(profile.fullName);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const pendingWithdrawals = transactions
    .filter((t) => t.type === 'withdrawal' && t.status === 'pending')
    .reduce((sum, t) => sum + t.amount, 0);
  const availableBalance = Math.max(0, profile.balance - pendingWithdrawals);

  const numericAmount = Math.floor(Number(amountInput) || 0);
  const charge =
    mode === 'deposit'
      ? calculateDepositCharge(numericAmount)
      : calculateWithdrawalTax(numericAmount);
  const netAmount = Math.max(0, numericAmount - charge);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(AIRTEL_MONEY_NUMBER);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!numericAmount || numericAmount < MIN_DEPOSIT_UGX) {
      setError(`Enter an amount of at least ${formatUGX(MIN_DEPOSIT_UGX)}.`);
      return;
    }

    if (numericAmount > MAX_TRANSACTION_UGX) {
      setError(`Amount cannot exceed ${formatUGX(MAX_TRANSACTION_UGX)}.`);
      return;
    }

    const trimmedRef = reference.trim().slice(0, FIELD_LIMITS.referenceMax);

    if (mode === 'deposit') {
      if (!trimmedRef) {
        setError('Enter your Airtel Money sender name or transaction reference.');
        return;
      }
      onRequestDeposit({
        amount: numericAmount,
        charge,
        netAmount,
        reference: trimmedRef,
      });
      setAmountInput('');
      return;
    }

    if (numericAmount > availableBalance) {
      setError(
        `Not enough available balance. You can withdraw up to ${formatUGX(availableBalance)}.`
      );
      return;
    }

    onRequestWithdrawal({
      amount: numericAmount,
      charge,
      netAmount,
      reference: trimmedRef || profile.fullName,
    });
    setAmountInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Form */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">
              {mode === 'deposit' ? 'Submit Deposit Claim' : 'Request Withdrawal'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === 'deposit'
                ? 'After sending on Airtel Money, confirm below so the admin can credit your account.'
                : `Available balance: ${formatUGX(availableBalance)}`}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('deposit');
                setError(null);
              }}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'deposit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Deposit
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('withdrawal');
                setError(null);
              }}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'withdrawal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Withdraw
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
              Amount (UGX)
            </label>
            <input
              id="tx-amount"
              type="number"
              inputMode="numeric"
              min={MIN_DEPOSIT_UGX}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={mode === 'deposit' ? 'e.g. 20000' : 'e.g. 10000'}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 text-slate-900 font-mono tabular-nums text-lg focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
              required
            />
            <div className="flex flex-wrap gap-2 mt-2.5">
              {[5000, 10000, 20000, 50000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountInput(String(preset))}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer"
                >
                  {preset.toLocaleString('en-UG')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="tx-ref" className="block text-sm font-medium text-slate-700 mb-1.5">
              {mode === 'deposit' ? 'Airtel Sender Name / Reference' : 'Payout Number or Note'}
            </label>
            <input
              id="tx-ref"
              type="text"
              maxLength={FIELD_LIMITS.referenceMax}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={
                mode === 'deposit'
                  ? 'e.g. Your Name or Airtel TX ID'
                  : 'e.g. 0755... (Airtel Money)'
              }
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
              required
            />
          </div>

          {/* Live Fee Breakdown */}
          <div className="bg-[#F4F7FB] rounded-xl p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-600">
                {mode === 'deposit' ? 'Amount Sent' : 'Requested Withdrawal'}
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatUGX(numericAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-600">
                {mode === 'deposit'
                  ? `Deposit Charge (${
                      numericAmount >= DEPOSIT_FEE_THRESHOLD_UGX
                        ? `${DEPOSIT_FEE_HIGH_UGX} UGX`
                        : `${DEPOSIT_FEE_LOW_UGX} UGX`
                    })`
                  : 'Withdrawal Tax (0.5% MoMo)'}
              </span>
              <span className="font-mono tabular-nums text-amber-800">
                -{formatUGX(charge)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between gap-4 font-semibold">
              <span className="text-slate-900">
                {mode === 'deposit' ? 'Net Added to Savings' : 'Estimated Payout'}
              </span>
              <span className="font-mono tabular-nums text-[#0B5ED7]">
                {formatUGX(netAmount)}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className={`w-full min-h-[48px] px-5 py-3 rounded-xl text-white font-semibold text-[15px] transition-colors cursor-pointer ${
              mode === 'deposit'
                ? 'bg-[#EA580C] hover:bg-[#C2410C]'
                : 'bg-[#0B5ED7] hover:bg-[#0847A6]'
            }`}
          >
            {mode === 'deposit' ? 'I Have Deposited — Submit' : 'Submit Withdrawal Request'}
          </button>
        </form>
      </section>

      {/* Airtel Guide Panel */}
      <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative h-40 bg-[#0847A6] overflow-hidden">
          {!imgFailed && (
            <img
              src="/src/assets/images/deposit_mobile_money_1798384844440.jpg"
              alt="Smartphone and savings ledger on a clean desk"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 mb-1.5">
              Airtel Money Deposit Line
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Send your savings to this Airtel Money line before tapping &ldquo;I Have Deposited —
              Submit&rdquo;. Charges apply on deposit and withdrawal.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F4F7FB]">
            <div>
              <div className="text-xs text-slate-500">Airtel Number</div>
              <div className="font-mono tabular-nums font-semibold text-xl text-[#0B5ED7] mt-0.5">
                {AIRTEL_MONEY_NUMBER}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Number
                </>
              )}
            </button>
          </div>

          <div className="text-xs text-slate-600 space-y-2 leading-relaxed border-t border-slate-100 pt-4">
            <p>
              <strong className="text-slate-900">1. Send funds:</strong> Transfer to{' '}
              <span className="font-mono tabular-nums">{AIRTEL_MONEY_NUMBER}</span> with reference{' '}
              <strong>{profile.fullName}</strong>.
            </p>
            <p>
              <strong className="text-slate-900">2. Fee schedule:</strong> Deposits under{' '}
              <span className="font-mono tabular-nums">15,001 UGX</span> carry a{' '}
              <span className="font-mono tabular-nums">100 UGX</span> fee;{' '}
              <span className="font-mono tabular-nums">15,001 UGX</span> and above carry a{' '}
              <span className="font-mono tabular-nums">500 UGX</span> fee.
            </p>
            <p>
              <strong className="text-slate-900">3. Admin verification:</strong> Once the admin
              confirms receipt, your confirmed savings balance updates automatically.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
