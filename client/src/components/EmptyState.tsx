import { type ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center flex flex-col items-center justify-center space-y-3">
      {icon && <div className="text-zinc-500 mb-1">{icon}</div>}
      <h3 className="text-base font-semibold text-zinc-200">{title}</h3>
      <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
