import { useState } from 'react';
import { Check, X, Loader2 } from 'lucide-react';
import {
  FIELD_LIMITS,
  MAX_MEMBERS,
  formatTimestamp,
  formatUGX,
} from '../lib/constants';
import type {
  GroupMeta,
  LoanRequest,
  LoanStatus,
  MemberProfile,
  TransactionRecord,
} from '../types';
import { StatusIndicator } from './StatusIndicator';

interface AdminViewProps {
  groupMeta: GroupMeta | null;
  members: MemberProfile[];
  allTransactions: TransactionRecord[];
  allLoans: LoanRequest[];
  onApproveTransaction: (tx: TransactionRecord, note: string) => Promise<void>;
  onRejectTransaction: (tx: TransactionRecord, note: string) => Promise<void>;
  onUpdateLoan: (loan: LoanRequest, status: LoanStatus, reply: string) => Promise<void>;
}

type AdminSection = 'transactions' | 'loans' | 'members';

export function AdminView({
  groupMeta,
  members,
  allTransactions,
  allLoans,
  onApproveTransaction,
  onRejectTransaction,
  onUpdateLoan,
}: AdminViewProps) {
  const [section, setSection] = useState<AdminSection>('transactions');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [txNotes, setTxNotes] = useState<Record<string, string>>({});
  const [loanReplies, setLoanReplies] = useState<Record<string, string>>({});

  const pendingTxCount = allTransactions.filter((t) => t.status === 'pending').length;
  const pendingLoanCount = allLoans.filter((l) => l.status === 'pending').length;

  const handleTxAction = async (tx: TransactionRecord, approve: boolean) => {
    setBusyId(tx.id);
    try {
      const note = (txNotes[tx.id] || '').trim().slice(0, FIELD_LIMITS.adminNoteMax);
      if (approve) {
        await onApproveTransaction(tx, note);
      } else {
        await onRejectTransaction(tx, note);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleLoanAction = async (loan: LoanRequest, status: LoanStatus) => {
    setBusyId(loan.id);
    try {
      const reply = (loanReplies[loan.id] ?? loan.adminReply ?? '')
        .trim()
        .slice(0, FIELD_LIMITS.adminReplyMax);
      await onUpdateLoan(loan, status, reply);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Group Totals */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="pt-2 lg:pt-0 lg:pr-6">
          <p className="text-xs text-slate-500 mb-1">Total Savings Pool</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-[#0B5ED7]">
            {formatUGX(groupMeta?.totalPool ?? 0)}
          </p>
        </div>
        <div className="pt-2 lg:pt-0 lg:px-6">
          <p className="text-xs text-slate-500 mb-1">Registered Members</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-slate-900">
            {members.length}{' '}
            <span className="text-sm font-normal text-slate-400">/ {MAX_MEMBERS}</span>
          </p>
        </div>
        <div className="pt-4 lg:pt-0 lg:px-6">
          <p className="text-xs text-slate-500 mb-1">Pending Deposits/Withdrawals</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-amber-700">
            {pendingTxCount}
          </p>
        </div>
        <div className="pt-4 lg:pt-0 lg:pl-6">
          <p className="text-xs text-slate-500 mb-1">Pending Loan Requests</p>
          <p className="font-mono tabular-nums font-semibold text-lg sm:text-xl text-amber-700">
            {pendingLoanCount}
          </p>
        </div>
      </section>

      {/* Segmented Switch */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
        <button
          type="button"
          onClick={() => setSection('transactions')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            section === 'transactions'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Transactions ({pendingTxCount} pending)
        </button>
        <button
          type="button"
          onClick={() => setSection('loans')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            section === 'loans'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Loan Requests ({pendingLoanCount} pending)
        </button>
        <button
          type="button"
          onClick={() => setSection('members')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            section === 'members'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Members ({members.length})
        </button>
      </div>

      {/* Transactions Verification Queue */}
      {section === 'transactions' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {allTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No member transactions submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allTransactions.map((tx) => {
                const isDeposit = tx.type === 'deposit';
                const isPending = tx.status === 'pending';
                const isBusy = busyId === tx.id;

                return (
                  <div key={tx.id} className="p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {tx.memberName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            · {tx.memberCode}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {isDeposit ? 'Deposit claim' : 'Withdrawal request'} · Ref:{' '}
                          <strong className="text-slate-700">{tx.reference || '—'}</strong> ·{' '}
                          {formatTimestamp(tx.createdAt)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`font-mono tabular-nums font-semibold text-base ${
                            isDeposit ? 'text-[#15803D]' : 'text-slate-900'
                          }`}
                        >
                          {isDeposit ? '+' : '-'}
                          {formatUGX(isDeposit ? tx.netAmount : tx.amount)}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          Gross {formatUGX(tx.amount)} · Fee {formatUGX(tx.charge)}
                        </div>
                      </div>
                    </div>

                    {isPending ? (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                        <input
                          type="text"
                          maxLength={FIELD_LIMITS.adminNoteMax}
                          value={txNotes[tx.id] ?? ''}
                          onChange={(e) =>
                            setTxNotes((prev) => ({ ...prev, [tx.id]: e.target.value }))
                          }
                          placeholder="Optional note (e.g. Airtel receipt verified)"
                          className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTxAction(tx, true)}
                            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            {isDeposit ? 'Approve & Credit' : 'Approve & Deduct'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTxAction(tx, false)}
                            className="min-h-[40px] px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <StatusIndicator status={tx.status} />
                        {tx.adminNote && <span>· {tx.adminNote}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Admin-Only Loan Requests */}
      {section === 'loans' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {allLoans.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No loan requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allLoans.map((loan) => {
                const isBusy = busyId === loan.id;
                return (
                  <article key={loan.id} className="p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {loan.memberName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            · {loan.memberCode}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Repay in {loan.repayTerm} · {formatTimestamp(loan.createdAt)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono tabular-nums font-semibold text-base text-slate-900">
                          {formatUGX(loan.requestedAmount)}
                        </div>
                        <StatusIndicator status={loan.status} />
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{loan.message}</p>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.adminReplyMax}
                        value={loanReplies[loan.id] ?? loan.adminReply ?? ''}
                        onChange={(e) =>
                          setLoanReplies((prev) => ({ ...prev, [loan.id]: e.target.value }))
                        }
                        placeholder="Private reply visible to this member only..."
                        className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
                      />
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {loan.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleLoanAction(loan, 'approved')}
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleLoanAction(loan, 'declined')}
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {loan.status === 'approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleLoanAction(loan, 'repaid')}
                            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0B5ED7] hover:bg-[#0847A6] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Mark Repaid
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Member Directory */}
      {section === 'members' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {members.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">No members registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="py-3 px-6 font-medium">Member</th>
                    <th className="py-3 px-4 font-medium">Age</th>
                    <th className="py-3 px-4 font-medium text-right">Deposited</th>
                    <th className="py-3 px-4 font-medium text-right">Withdrawn</th>
                    <th className="py-3 px-6 font-medium text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {members.map((m) => (
                    <tr key={m.uid} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-900">{m.fullName}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {m.memberCode}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700">{m.age}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatUGX(m.totalDeposited)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatUGX(m.totalWithdrawn)}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums font-semibold text-[#0B5ED7]">
                        {formatUGX(m.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
