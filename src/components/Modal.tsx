import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  closeLabel: string;
  children: ReactNode;
}

/**
 * Accessible industrial modal dialog with Escape-to-close and backdrop dismissal.
 */
export function Modal({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  badge,
  closeLabel,
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    if (panel) {
      const firstFocusable = panel.querySelector<HTMLElement>(
        'input, select, textarea, button:not([data-modal-close]), [href], [tabindex]:not([tabindex="-1"])'
      );
      (firstFocusable ?? panel).focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-zinc-950/60 dark:bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="bg-white dark:bg-zinc-900 w-full sm:max-w-md rounded-t-lg sm:rounded-lg shadow-lg border border-zinc-400 dark:border-zinc-600 p-5 sm:p-6 max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="min-w-0">
            {badge && <div className="mb-1.5">{badge}</div>}
            <h2 id={titleId} className="text-base sm:text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            data-modal-close
            aria-label={closeLabel}
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
