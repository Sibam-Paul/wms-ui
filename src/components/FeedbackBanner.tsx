import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface FeedbackBannerProps {
  type: 'success' | 'error';
  text: string;
  testId: string;
  onDismiss: () => void;
}

/**
 * Shared status/alert banner for warehouse and user administration feedback.
 */
export function FeedbackBanner({ type, text, testId, onDismiss }: FeedbackBannerProps) {
  const isError = type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      data-testid={testId}
      className={`flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-sm ${
        isError
          ? 'border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/70 text-red-900 dark:text-red-200'
          : 'border-emerald-700 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
        )}
        <span className="font-medium break-words">{text}</span>
      </div>
      <button
        type="button"
        aria-label="Dismiss message"
        onClick={onDismiss}
        className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0 transition-colors"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
