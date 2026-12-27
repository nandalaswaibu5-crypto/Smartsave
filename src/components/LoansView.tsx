import React, { useState } from 'react';
import { Lock, AlertCircle } from 'lucide-react';
import {
  FIELD_LIMITS,
  MAX_LOAN_UGX,
  MIN_LOAN_UGX,
  formatTimestamp,
  formatUGX,
} from '../lib/constants';
import type { LoanRequest } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface LoansViewProps {
  loans: LoanRequest[];
  onSubmitLoan: (payload: {
    requestedAmount: number;
    repayTerm: string;
    message: string;
  }) => void;
}

const TERM_OPTIONS = ['1 week', '2 weeks', '1 month', '2 months', '3 months'];

export function LoansView({ loans, onSubmitLoan }: LoansViewProps) {
  const [amountInput, setAmountInput] = useState('');
  const [repayTerm, setRepayTerm] = useState('2 weeks');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const requestedAmount = Math.floor(Number(amountInput) || 0);
    const trimmedMessage = message.trim();

    if (requestedAmount < MIN_LOAN_UGX || requestedAmount > MAX_LOAN_UGX) {
      setError(
        `Enter a loan amount between ${formatUGX(MIN_LOAN_UGX)} and ${formatUGX(MAX_LOAN_UGX)}.`
      );
      return;
    }

    if (trimmedMessage.length < FIELD_LIMITS.loanMessageMin) {
      setError('Please describe your loan purpose and repayment plan.');
      return;
    }

    onSubmitLoan({
      requestedAmount,
      repayTerm,
      message: trimmedMessage.slice(0, FIELD_LIMITS.loanMessageMax),
    });

    setAmountInput('');
    setMessage('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Loan Request Form */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-9 h-9 rounded-full bg-[#0B5ED7]/10 text-[#0B5ED7] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">Request a Loan</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Private submission — only you and the group admin can view it.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="loan-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
              Amount Needed (UGX)
            </label>
            <input
              id="loan-amount"
              type="number"
              inputMode="numeric"
              min={MIN_LOAN_UGX}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="e.g. 50000"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-mono tabular-nums text-base focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
              required
            />
          </div>

          <div>
            <label htmlFor="loan-term" className="block text-sm font-medium text-slate-700 mb-1.5">
              Repayment Period
            </label>
            <select
              id="loan-term"
              value={repayTerm}
              onChange={(e) => setRepayTerm(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
            >
              {TERM_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="loan-msg" className="block text-sm font-medium text-slate-700 mb-1.5">
              Purpose &amp; Repayment Plan
            </label>
            <textarea
              id="loan-msg"
              rows={4}
              maxLength={FIELD_LIMITS.loanMessageMax}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. I need 50,000 UGX loan for stock restock, I will repay in 2 weeks."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
              required
            />
            <p className="text-xs text-slate-400 mt-1 text-right font-mono tabular-nums">
              {message.length} / {FIELD_LIMITS.loanMessageMax}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-[15px] transition-colors cursor-pointer"
          >
            Send Loan Request
          </button>
        </form>
      </section>

      {/* Member's Private Loan History */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-display font-bold text-base text-slate-900">Your Loan Requests</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track status updates and private messages from the group admin.
          </p>
        </div>

        {loans.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600">
              You have not submitted any loan requests yet. Your requests remain strictly private.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {loans.map((loan) => (
              <article key={loan.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono tabular-nums font-semibold text-lg text-slate-900">
                      {formatUGX(loan.requestedAmount)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Repay in {loan.repayTerm} · {formatTimestamp(loan.createdAt)}
                    </div>
                  </div>
                  <StatusIndicator status={loan.status} />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{loan.message}</p>

                {loan.adminReply && (
                  <div className="p-3.5 rounded-xl bg-[#F4F7FB] text-sm text-slate-700">
                    <span className="text-xs font-semibold text-[#0B5ED7] block mb-1">
                      Admin Reply
                    </span>
                    {loan.adminReply}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
