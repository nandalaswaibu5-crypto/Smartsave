import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { formatTimestamp, formatUGX } from '../lib/constants';
import type { TransactionRecord } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface HistoryViewProps {
  transactions: TransactionRecord[];
  onStartDeposit: () => void;
}

type FilterOption = 'all' | 'deposit' | 'withdrawal' | 'pending';

export function HistoryView({ transactions, onStartDeposit }: HistoryViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [queryText, setQueryText] = useState('');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return transactions.filter((t) => {
      if (filter === 'deposit' && t.type !== 'deposit') return false;
      if (filter === 'withdrawal' && t.type !== 'withdrawal') return false;
      if (filter === 'pending' && t.status !== 'pending') return false;
      if (!q) return true;
      return (
        t.reference.toLowerCase().includes(q) ||
        t.adminNote.toLowerCase().includes(q) ||
        String(t.amount).includes(q) ||
        t.status.toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, queryText]);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'deposit', label: 'Deposits' },
              { id: 'withdrawal', label: 'Withdrawals' },
              { id: 'pending', label: 'Pending' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search reference or amount..."
            className="w-full min-h-[42px] pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/30 focus:border-[#0B5ED7]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm text-slate-600 mb-4">
            {transactions.length === 0
              ? 'No transactions recorded yet.'
              : 'No transactions match your current filter.'}
          </p>
          {transactions.length === 0 && (
            <button
              type="button"
              onClick={onStartDeposit}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
            >
              Record First Deposit
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500">
                <th className="py-3 px-6 font-medium">Transaction</th>
                <th className="py-3 px-4 font-medium">Reference</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Fee</th>
                <th className="py-3 px-6 font-medium text-right">Net Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((tx) => {
                const isDeposit = tx.type === 'deposit';
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-medium text-slate-900">
                        {isDeposit ? 'Deposit' : 'Withdrawal'}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {formatTimestamp(tx.createdAt)}
                      </div>
                      {tx.adminNote && (
                        <div className="text-xs text-[#0B5ED7] mt-1">Note: {tx.adminNote}</div>
                      )}
                    </td>
                    <td className="py-4 px-4 text-slate-700 max-w-[200px] truncate">
                      {tx.reference || '—'}
                    </td>
                    <td className="py-4 px-4">
                      <StatusIndicator status={tx.status} />
                    </td>
                    <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-600">
                      {formatUGX(tx.charge)}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div
                        className={`font-mono tabular-nums font-semibold ${
                          isDeposit ? 'text-[#15803D]' : 'text-slate-900'
                        }`}
                      >
                        {isDeposit ? '+' : '-'}
                        {formatUGX(isDeposit ? tx.netAmount : tx.amount)}
                      </div>
                      <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                        Gross {formatUGX(tx.amount)}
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
  );
}
