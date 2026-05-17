import { X } from 'lucide-react';

export interface ToolbarAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  color?: 'blue' | 'purple' | 'amber' | 'green' | 'rose';
}

interface SentenceToolbarProps {
  isVisible: boolean;
  selectedText?: string;
  actions: ToolbarAction[];
  onClose?: () => void;
  className?: string;
}

const colorClasses = {
  blue: 'bg-blue-100/80 hover:bg-blue-200/80 text-blue-700 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 dark:text-blue-300 border-blue-200/50 dark:border-blue-700/50',
  purple: 'bg-purple-100/80 hover:bg-purple-200/80 text-purple-700 dark:bg-purple-900/40 dark:hover:bg-purple-900/60 dark:text-purple-300 border-purple-200/50 dark:border-purple-700/50',
  amber: 'bg-amber-100/80 hover:bg-amber-200/80 text-amber-700 dark:bg-amber-900/40 dark:hover:bg-amber-900/60 dark:text-amber-300 border-amber-200/50 dark:border-amber-700/50',
  green: 'bg-green-100/80 hover:bg-green-200/80 text-green-700 dark:bg-green-900/40 dark:hover:bg-green-900/60 dark:text-green-300 border-green-200/50 dark:border-green-700/50',
  rose: 'bg-rose-100/80 hover:bg-rose-200/80 text-rose-700 dark:bg-rose-900/40 dark:hover:bg-rose-900/60 dark:text-rose-300 border-rose-200/50 dark:border-rose-700/50',
};

export function SentenceToolbar({
  isVisible,
  selectedText,
  actions,
  onClose,
  className = '',
}: SentenceToolbarProps) {
  if (!isVisible) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-black/10 opacity-100 transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Toolbar */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-40 translate-y-0 opacity-100 transition-all duration-300 ${className}`}
      >
        <div className="mx-auto max-w-[1120px] p-4">
          <div className="squircle rounded-2xl border border-white/30 bg-gradient-to-r from-white/90 via-white/95 to-slate-50/90 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:from-slate-800/90 dark:via-slate-800/95 dark:to-slate-900/90">
            {/* Selected text preview */}
            {selectedText && (
              <div className="border-b border-white/20 px-6 py-4 dark:border-white/10">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Selected Text
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">
                  {selectedText}
                </p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 p-4 sm:gap-3">
              {actions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => {
                    action.onClick();
                  }}
                  className={`group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    colorClasses[action.color || 'blue']
                  }`}
                >
                  <span className="flex items-center justify-center">{action.icon}</span>
                  <span className="hidden sm:inline">{action.label}</span>
                </button>
              ))}

              {/* Close button */}
              <button
                onClick={onClose}
                className="ml-auto flex items-center justify-center rounded-xl border border-slate-200/50 bg-slate-100/50 p-2.5 text-slate-600 transition-all duration-200 hover:bg-slate-200/50 dark:border-slate-700/50 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-700/50"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
