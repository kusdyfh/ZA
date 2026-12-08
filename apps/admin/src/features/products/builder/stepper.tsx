'use client';

import { AlertCircle, Check, Lock } from 'lucide-react';
import { cn } from '@za/shared';
import { useMessages } from '@/lib/i18n';
import { productMessages } from '../messages';

export type StepKey = 'details' | 'variants' | 'media' | 'review';

export type StepState = 'complete' | 'attention' | 'todo' | 'locked';

export interface StepInfo {
  key: StepKey;
  label: string;
  hint: string;
  state: StepState;
  /** Unsaved changes on this step. */
  isDirty: boolean;
}

/**
 * The builder's step list: where you are, what is done, what needs
 * attention, and overall progress. Unlocked steps can be visited in any
 * order; nothing typed is lost by moving between them.
 */
export function Stepper({
  steps,
  current,
  onSelect,
}: {
  steps: StepInfo[];
  current: StepKey;
  onSelect: (key: StepKey) => void;
}) {
  const t = useMessages(productMessages).stepper;
  const done = steps.filter((step) => step.state === 'complete').length;
  const percent = Math.round((done / steps.length) * 100);

  return (
    <nav aria-label={t.navLabel} className="mb-6">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="font-medium text-neutral-800 dark:text-neutral-200">
          {t.title}
        </span>
        <span
          className="text-neutral-500 dark:text-neutral-400"
          aria-live="polite"
        >
          {t.stepsComplete(done, steps.length)}
        </span>
      </div>
      <div
        className="mb-4 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
        role="progressbar"
        aria-label={t.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div
          className="h-full rounded-full bg-pink-500 transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {steps.map((step, index) => {
          const isCurrent = step.key === current;
          const isLocked = step.state === 'locked';
          return (
            <li key={step.key}>
              <button
                type="button"
                disabled={isLocked}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => onSelect(step.key)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-start transition-colors',
                  isCurrent
                    ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/30'
                    : 'border-neutral-200 hover:border-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700',
                  isLocked &&
                    'cursor-not-allowed opacity-60 hover:border-neutral-200',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    step.state === 'complete' && 'bg-success-500 text-white',
                    step.state === 'attention' && 'bg-warning-500 text-white',
                    step.state === 'todo' &&
                      (isCurrent
                        ? 'bg-pink-500 text-white'
                        : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200'),
                    step.state === 'locked' &&
                      'bg-neutral-200 text-neutral-500 dark:bg-neutral-800',
                  )}
                  aria-hidden="true"
                >
                  {step.state === 'complete' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : step.state === 'attention' ? (
                    <AlertCircle className="h-3.5 w-3.5" />
                  ) : step.state === 'locked' ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    {step.label}
                    {step.isDirty && (
                      <span className="text-warning-500 ms-1.5 text-xs font-normal">
                        {t.unsaved}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {isLocked ? t.saveDetailsFirst : step.hint}
                  </span>
                  <span className="sr-only">
                    {step.state === 'complete'
                      ? t.srComplete
                      : step.state === 'attention'
                        ? t.srAttention
                        : step.state === 'locked'
                          ? t.srLocked
                          : ''}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
