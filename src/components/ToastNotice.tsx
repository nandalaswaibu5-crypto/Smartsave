import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  tone: 'success' | 'error';
  text: string;
}

export function ToastNotice({
  notice,
  onDismiss,
}: {
  notice: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;

  const isError = notice.tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`mb-5 flex items-start justify-between gap-3 px-4 py-3 rounded-xl border text-sm ${
        isError
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
        )}
        <span className="leading-snug">{notice.text}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-current opacity-60 hover:opacity-100 p-0.5 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
