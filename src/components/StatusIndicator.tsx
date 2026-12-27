import { CheckCircle2, Clock, XCircle, RotateCcw } from 'lucide-react';
import type { LoanStatus, TransactionStatus } from '../types';

export function StatusIndicator({ status }: { status: TransactionStatus | LoanStatus }) {
  switch (status) {
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Completed
        </span>
      );
    case 'approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Approved
        </span>
      );
    case 'repaid':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B5ED7] whitespace-nowrap">
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          Repaid
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Rejected
        </span>
      );
    case 'declined':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Declined
        </span>
      );
    case 'pending':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          Pending Review
        </span>
      );
  }
}
