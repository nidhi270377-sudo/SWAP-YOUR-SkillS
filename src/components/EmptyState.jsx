export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/80 bg-white/70 px-6 py-10 text-center backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/50">
      {Icon && (
        <div className="relative mb-3.5 flex h-14 w-14 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-brand-500/15 blur-md" />
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-200/70 bg-gradient-to-br from-brand-50 to-white text-brand-600 shadow-sm dark:border-brand-800/60 dark:from-brand-950/70 dark:to-slate-900 dark:text-brand-400">
            <Icon className="h-6 w-6" />
          </div>
        </div>
      )}
      <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
