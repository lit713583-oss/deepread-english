import type { ButtonHTMLAttributes, ReactNode } from 'react';

const baseClassName =
  'squircle liquid-glass-control inline-flex items-center justify-center font-medium transition-[transform,box-shadow,background-color,border-color,color,opacity] duration-200 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:focus:ring-slate-600';

const variantClassNames = {
  primary:
    'rounded-xl border border-slate-900 bg-slate-900 px-4 py-2 text-sm text-white shadow-[0_10px_22px_rgba(15,23,42,0.14)] hover:-translate-y-[1px] hover:bg-slate-800 active:translate-y-[1px] dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950 dark:shadow-none dark:hover:bg-white',
  secondary:
    'rounded-xl border border-slate-200 bg-white/70 px-4 py-2 text-sm text-slate-800 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset] hover:bg-slate-100 active:translate-y-[1px] dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-100 dark:hover:bg-white/[0.1]',
  soft:
    'rounded-xl border border-slate-200/80 bg-gradient-to-b from-white via-white to-slate-100 px-4 py-2 text-sm text-slate-800 shadow-[0_2px_0_rgba(255,255,255,0.95)_inset,0_1px_0_rgba(15,23,42,0.04)_inset,0_10px_18px_rgba(15,23,42,0.10)] hover:-translate-y-[1px] hover:border-slate-300 hover:shadow-[0_2px_0_rgba(255,255,255,0.98)_inset,0_1px_0_rgba(15,23,42,0.05)_inset,0_14px_24px_rgba(15,23,42,0.14)] active:translate-y-[2px] active:border-slate-300 active:bg-gradient-to-b active:from-slate-100 active:to-white active:shadow-[0_1px_0_rgba(255,255,255,0.82)_inset,0_1px_0_rgba(15,23,42,0.05)_inset,0_5px_10px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-gradient-to-b dark:from-white/[0.16] dark:via-white/[0.12] dark:to-white/[0.08] dark:text-slate-100 dark:shadow-[0_2px_0_rgba(255,255,255,0.08)_inset,0_1px_0_rgba(255,255,255,0.03)_inset,0_10px_18px_rgba(0,0,0,0.28)] dark:hover:-translate-y-[1px] dark:hover:border-white/15 dark:hover:shadow-[0_2px_0_rgba(255,255,255,0.09)_inset,0_1px_0_rgba(255,255,255,0.04)_inset,0_14px_24px_rgba(0,0,0,0.34)] dark:active:translate-y-[2px] dark:active:shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_1px_0_rgba(255,255,255,0.03)_inset,0_5px_10px_rgba(0,0,0,0.24)]',
  ghost:
    'rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60 hover:text-slate-950 active:translate-y-[1px] dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white',
  danger:
    'rounded-xl border border-rose-200/80 bg-rose-50/70 px-4 py-2 text-sm text-rose-700 hover:bg-rose-100/80 active:translate-y-[1px] dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-950/35',
  accent:
    'rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-2 text-sm text-slate-800 hover:bg-slate-200/80 active:translate-y-[1px] dark:border-white/10 dark:bg-white/[0.065] dark:text-slate-100 dark:hover:bg-white/[0.12]',
  success:
    'rounded-xl border border-stone-200 bg-stone-100 px-4 py-2 text-sm text-stone-800 hover:bg-stone-200 active:translate-y-[1px] dark:border-white/10 dark:bg-white/[0.055] dark:text-slate-100 dark:hover:bg-white/[0.1]',
} as const;

export type ButtonVariant = keyof typeof variantClassNames;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

const sizeClassNames = {
  sm: 'rounded-lg px-3 py-1.5 text-xs',
  md: 'rounded-xl px-4 py-2 text-sm',
  lg: 'rounded-2xl px-5 py-3 text-base',
} as const;

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  iconLeft,
  iconRight,
  className = '',
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[baseClassName, sizeClassNames[size], variantClassNames[variant], className].filter(Boolean).join(' ')}
      {...props}
    >
      {loading ? <span className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
      {iconLeft ? <span className="mr-1.5 inline-flex items-center">{iconLeft}</span> : null}
      <span>{children}</span>
      {iconRight ? <span className="ml-1.5 inline-flex items-center">{iconRight}</span> : null}
    </button>
  );
}
