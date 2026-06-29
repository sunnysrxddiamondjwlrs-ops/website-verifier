import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { WebsiteCheckStatus } from '@/types/api';

type Tone = 'green' | 'red' | 'amber' | 'slate' | 'brand';

const toneClasses: Record<Tone, string> = {
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  brand: 'bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300',
};

export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
        toneClasses[tone],
      )}
    >
      {children}
    </span>
  );
}

const statusTone: Record<WebsiteCheckStatus, Tone> = {
  valid: 'green',
  invalid: 'red',
  unreachable: 'amber',
};

export function StatusBadge({ status }: { status: WebsiteCheckStatus }) {
  return <Badge tone={statusTone[status]}>{status}</Badge>;
}

export function ScoreBadge({ score }: { score: number }) {
  const tone: Tone = score >= 75 ? 'green' : score >= 50 ? 'amber' : 'red';
  return <Badge tone={tone}>{score}/100</Badge>;
}
