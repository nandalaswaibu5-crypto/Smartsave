import {
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Phone,
  Users,
  ChevronRight,
} from 'lucide-react';
import {
  AIRTEL_MONEY_NUMBER,
  CUSTOMER_CARE_NUMBER,
  MAX_MEMBERS,
  formatTimestamp,
  formatUGX,
} from '../lib/constants';
import type { ActiveTab, GroupMeta, LoanRequest, MemberProfile, TransactionRecord } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface OverviewViewProps {
  profile: MemberProfile;
  groupMeta: GroupMeta | null;
  transactions: TransactionRecord[];
  loans: LoanRequest[];
  isAdmin: boolean;
  adminPendingTxCount: number;
  adminPendingLoanCount: number;
  onNavigate: (tab: ActiveTab, mode?: 'deposit' | 'withdrawal') => void;
}

export function OverviewView({
  profile,
  groupMeta,
  transactions,
  loans,
  isAdmin,
  adminPendingTxCount,
  adminPendingLoanCount,
  onNavigate,
}: OverviewViewProps) {
  const pendingDeposits = transactions
    .filter((t) => t.type === 'deposit' && t.status === 'pending')
    .reduce((sum, t) => sum + t.netAmount, 0);

  const pendingWithdrawals = transactions
    .filter((t) => t.type === 'withdrawal' && t.status === 'pending')
    .reduce((sum, t) => sum + t.amount, 0);

  const availableForWithdrawal = Math.max(0, profile.balance - pendingWithdrawals);
  const recentTxns = transactions.slice(0, 6);
  const pendingLoans = loans.filter((l) => l.status === 'pending').length;

  return (
    <div className="space-y-8">
      {/* Primary Balance Anchor */}
      <section className="bg-[#0B5ED7] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-blue-100">
            <span>Welcome back, {profile.fullName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-white font-medium">
              {profile.memberCode}
            </span>
          </div>
          <p className="text-xs text-blue-100 pt-1">Confirmed Savings Balance</p>
          <div className="font-mono tabular-nums font-semibold text-4xl sm:text-5xl tracking-tight leading-none">
            {formatUGX(profile.balance)}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-blue-100">
            <span>
              Available to withdraw:{' '}
              <strong className="text-white font-mono tabular-nums">
                {formatUGX(availableForWithdrawal)}
              </strong>
            </span>
            {pendingDeposits > 0 && (
              <span>
                · Pending deposits:{' '}
                <strong className="text-amber-300 font-mono tabular-nums">
                  +{formatUGX(pendingDeposits)}
                </strong>
              </span>
            )}
            {pendingWithdrawals > 0 && (
              <span>
                · Pending withdrawals:{' '}
                <strong className="text-amber-300 font-mono tabular-nums">
                  -{formatUGX(pendingWithdrawals)}
                </strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('transact', 'deposit')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowDownLeft className="w-4 h-4" />
            I Have Deposited
          </button>
          <button
            type="button"
            onClick={() => onNavigate('transact', 'withdrawal')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUpRight className="w-4 h-4" />
            Withdraw
          </button>
          <button
            type="button"
            onClick={() => onNavigate('loans')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <HandCoins className="w-4 h-4" />
            Request Loan
          </button>
        </div>
      </section>

      {/* Summary Figures Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="pt-2 lg:pt-0 lg:pr-6">
          <p className="text-xs text-slate-500 mb-1">Total Deposited</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-slate-900">
            {formatUGX(profile.totalDeposited)}
          </p>
        </div>
        <div className="pt-2 lg:pt-0 lg:px-6">
          <p className="text-xs text-slate-500 mb-1">Total Withdrawn</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-slate-900">
            {formatUGX(profile.totalWithdrawn)}
          </p>
        </div>
        <div className="pt-4 lg:pt-0 lg:px-6">
          <p className="text-xs text-slate-500 mb-1">Open Loan Requests</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-slate-900">
            {pendingLoans}
          </p>
        </div>
        <div className="pt-4 lg:pt-0 lg:pl-6">
          <p className="text-xs text-slate-500 mb-1">Group Members</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-slate-900">
            {groupMeta ? groupMeta.memberCount : 1}{' '}
            <span className="text-sm font-normal text-slate-400">/ {MAX_MEMBERS}</span>
          </p>
        </div>
      </section>

      {/* Admin Action Banner (shown only to admins with pending items) */}
      {isAdmin && (adminPendingTxCount > 0 || adminPendingLoanCount > 0) && (
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Users className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display font-semibold text-sm text-amber-950">
                Admin review needed
              </h2>
              <p className="text-sm text-amber-900/80 mt-0.5">
                <span className="font-mono tabular-nums font-semibold">{adminPendingTxCount}</span>{' '}
                pending deposit/withdrawal request(s) ·{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {adminPendingLoanCount}
                </span>{' '}
                pending loan request(s).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-900 hover:bg-amber-950 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-center"
          >
            Open Admin Console
            <ChevronRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Two-Column Content: Deposit Instructions + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Airtel Deposit Instructions */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display font-bold text-base text-slate-900">How to Deposit</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Send money to Airtel Money using your registered full name as the reference. Include
            the transfer charge when sending.
          </p>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Airtel Number</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900">
                {AIRTEL_MONEY_NUMBER}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Reference</dt>
              <dd className="font-medium text-slate-900 truncate max-w-[200px]">
                {profile.fullName}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Deposit Fee</dt>
              <dd className="font-mono tabular-nums text-slate-700 text-right">
                100 / 500 UGX
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Withdrawal Tax</dt>
              <dd className="font-mono tabular-nums text-slate-700 text-right">0.5%</dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('transact', 'deposit')}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B5ED7] hover:bg-[#0847A6] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Confirm Deposit
            </button>
            <a
              href={`tel:${CUSTOMER_CARE_NUMBER}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#166534] whitespace-nowrap"
            >
              <Phone className="w-4 h-4" />
              Call Care
            </a>
          </div>
        </section>

        {/* Recent Transactions */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <h2 className="font-display font-bold text-base text-slate-900">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#0B5ED7] hover:underline whitespace-nowrap cursor-pointer"
            >
              View All
            </button>
          </div>

          {recentTxns.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600 mb-4">
                No transactions yet. Submit your first Airtel Money deposit to start growing your
                savings.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('transact', 'deposit')}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
              >
                Add First Deposit
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="py-3 px-6 font-medium">Type &amp; Date</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-6 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentTxns.map((tx) => {
                    const isDeposit = tx.type === 'deposit';
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="font-medium text-slate-900">
                            {isDeposit ? 'Deposit' : 'Withdrawal'}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {formatTimestamp(tx.createdAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusIndicator status={tx.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div
                            className={`font-mono tabular-nums font-semibold ${
                              isDeposit ? 'text-[#15803D]' : 'text-slate-900'
                            }`}
                          >
                            {isDeposit ? '+' : '-'}
                            {formatUGX(isDeposit ? tx.netAmount : tx.amount)}
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            Fee {formatUGX(tx.charge)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
