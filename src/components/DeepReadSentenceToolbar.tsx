import { useCallback, useEffect, useState, useRef } from 'react';
import { X, Loader } from 'lucide-react';

export interface DeepReadToolbarAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void | Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  color?: 'blue' | 'purple' | 'amber' | 'green' | 'rose';
  /** 已达成状态：只展示，不可点击，样式弱化 */
  variant?: 'action' | 'status';
}

interface DeepReadSentenceToolbarProps {
  isVisible: boolean;
  selectedText?: string;
  sentenceIndex?: number;
  actions: DeepReadToolbarAction[];
  onClose?: () => void;
  className?: string;
  abortController?: AbortController;
  showBackdrop?: boolean;
}

const colorClasses = {
  blue: 'bg-blue-50/60 hover:bg-blue-100/70 text-blue-700 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-300 border border-blue-200/50 dark:border-blue-700/50',
  purple: 'bg-purple-50/60 hover:bg-purple-100/70 text-purple-700 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 dark:text-purple-300 border border-purple-200/50 dark:border-purple-700/50',
  amber: 'bg-amber-50/60 hover:bg-amber-100/70 text-amber-700 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 dark:text-amber-300 border border-amber-200/50 dark:border-amber-700/50',
  green: 'bg-green-50/60 hover:bg-green-100/70 text-green-700 dark:bg-green-900/30 dark:hover:bg-green-900/50 dark:text-green-300 border border-green-200/50 dark:border-green-700/50',
  rose: 'bg-rose-50/60 hover:bg-rose-100/70 text-rose-700 dark:bg-rose-900/30 dark:hover:bg-rose-900/50 dark:text-rose-300 border border-rose-200/50 dark:border-rose-700/50',
};

export function DeepReadSentenceToolbar({
  isVisible,
  selectedText,
  sentenceIndex,
  actions,
  onClose,
  className = '',
  abortController,
  showBackdrop = true,
}: DeepReadSentenceToolbarProps) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const handleActionClick = useCallback(async (action: DeepReadToolbarAction) => {
    if (action.disabled || action.loading) {
      return;
    }

    setLoadingAction(action.id);
    try {
      await action.onClick();
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Action error:', error);
      }
    } finally {
      setLoadingAction(null);
    }
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onClose?.();
        return;
      }

      // Number keys 1-9 for quick action access
      const actionIndex = parseInt(e.code.replace('Digit', '')) - 1;
      if (actionIndex >= 0 && actionIndex < actions.length) {
        e.preventDefault();
        handleActionClick(actions[actionIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, actions, handleActionClick, onClose]);

  const handleCancel = () => {
    abortController?.abort();
    onClose?.();
  };

  if (!isVisible) return null;

  return (
    <>
      {showBackdrop && (
        <div
          className="fixed inset-0 z-30 bg-black/10 opacity-100 transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Toolbar */}
      <div
        ref={toolbarRef}
        className={`fixed bottom-0 left-0 right-0 z-40 translate-y-0 opacity-100 transition-all duration-300 ${className}`}
      >
        <div className="mx-auto max-w-[1120px] px-4 pb-4">
          <div className="squircle rounded-2xl border border-slate-300/20 bg-white/70 shadow-2xl backdrop-blur-xl dark:border-slate-600/20 dark:bg-slate-900/70">
            {/* Selected text preview */}
            {selectedText && (
              <div className="border-b border-slate-200/40 px-4 py-3 dark:border-slate-700/40">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-600 dark:text-slate-400">
                    {sentenceIndex !== undefined ? `句子 ${sentenceIndex + 1}` : '选中的文本'}
                  </p>
                  <span className="inline-block rounded-full bg-slate-100/60 px-2.5 py-0.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
                    {selectedText.length} 字符
                  </span>
                </div>
                <p className="line-clamp-2 text-sm text-slate-700 dark:text-slate-300">
                  {selectedText}
                </p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 p-3 sm:gap-2">
              {actions.map((action, index) => (
                <button
                  key={action.id}
                  onClick={() => handleActionClick(action)}
                  disabled={action.disabled || loadingAction !== null}
                  title={`${action.label} (快捷键: ${index + 1})`}
                  className={`group relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                    loadingAction === action.id
                      ? 'opacity-75'
                      : action.disabled
                        ? 'opacity-50 cursor-not-allowed'
                        : colorClasses[action.color || 'blue']
                  }`}
                >
                  <span className="flex items-center justify-center">
                    {loadingAction === action.id ? (
                      <Loader size={16} className="animate-spin" />
                    ) : (
                      action.icon
                    )}
                  </span>
                  <span className="hidden sm:inline">{action.label}</span>
                </button>
              ))}

              {/* Close button */}
              <button
                onClick={handleCancel}
                className="ml-auto flex items-center justify-center rounded-xl border border-slate-300/30 bg-slate-100/60 p-2.5 text-slate-600 transition-all hover:bg-slate-200/60 dark:border-slate-600/30 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-700/60"
              >
                <X size={18} />
              </button>
            </div>

            {/* Footer hint */}
            <div className="border-t border-slate-200/40 px-4 py-2 text-center text-xs text-slate-600 dark:border-slate-700/40 dark:text-slate-500">
              按 <kbd className="rounded bg-slate-200/40 px-1.5 py-0.5 font-mono dark:bg-slate-800/40">ESC</kbd> 关闭 • 按数字键快速操作
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
