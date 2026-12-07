import type { LucideIcon } from 'lucide-react';
import {
  Check,
  ClipboardCheck,
  House,
  Package,
  PackageOpen,
  Truck,
  Undo2,
  X,
} from 'lucide-react';
import { cn } from '@za/shared';
import type { Order, OrderStatus } from '../types';
import {
  ORDER_STATUS_COPY,
  formatOrderDateTime,
  getOrderJourney,
  type JourneyStepState,
} from '../order-status';

type OrderProgressSource = Pick<Order, 'status' | 'statusHistory'>;

/**
 * A slim bar of the order's stages with each named under it — for an
 * order card. Screen readers get the same thing as one sentence.
 */
export function OrderProgressBar({
  order,
  className,
}: {
  order: OrderProgressSource;
  className?: string;
}) {
  const steps = getOrderJourney(order);
  const reached = steps.filter((step) => step.state !== 'upcoming').length;

  return (
    <div className={className}>
      <div
        role="progressbar"
        aria-label="Order progress"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={reached}
        aria-valuetext={`${ORDER_STATUS_COPY[order.status].label}, step ${reached} of ${steps.length}`}
        className="flex gap-1"
      >
        {steps.map((step) => (
          <span
            key={step.status}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              step.state === 'upcoming'
                ? 'bg-brand-petal-100 dark:bg-neutral-800'
                : 'bg-brand-plum dark:bg-pink-400',
            )}
          />
        ))}
      </div>
      <ol
        aria-hidden="true"
        className="mt-2 flex gap-1 text-center text-[11px] leading-tight"
      >
        {steps.map((step) => (
          <li
            key={step.status}
            className={cn(
              'flex-1',
              step.state === 'upcoming'
                ? 'text-brand-mauve dark:text-neutral-500'
                : 'text-brand-plum dark:text-pink-300',
              step.state === 'current' && 'font-semibold',
            )}
          >
            {step.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

const STEP_ICON: Record<OrderStatus, LucideIcon> = {
  PENDING: ClipboardCheck,
  CONFIRMED: ClipboardCheck,
  PREPARING: PackageOpen,
  PACKED: Package,
  SHIPPED: Truck,
  DELIVERED: House,
  CANCELLED: X,
  RETURNED: Undo2,
};

const CIRCLE_CLASS: Record<JourneyStepState, string> = {
  done: 'bg-brand-plum text-brand-paper dark:bg-pink-400 dark:text-neutral-950',
  current:
    'bg-brand-blush text-brand-plum ring-2 ring-brand-plum dark:bg-pink-500/15 dark:text-pink-300 dark:ring-pink-400',
  upcoming:
    'bg-brand-paper text-brand-mauve ring-1 ring-brand-petal-100 dark:bg-neutral-900 dark:text-neutral-500 dark:ring-neutral-700',
  stopped:
    'bg-brand-error-tint text-brand-error dark:bg-red-500/15 dark:text-red-300',
};

const STATE_FOR_SCREEN_READERS: Record<JourneyStepState, string> = {
  done: 'done',
  current: 'current step',
  upcoming: 'not yet',
  stopped: '',
};

/**
 * Every stage of the order as a vertical timeline: a check for each one
 * behind it, the current one ringed, the rest greyed out, each with the
 * time it was reached and any note the store wrote with it.
 */
export function OrderTimeline({
  order,
  className,
}: {
  order: OrderProgressSource;
  className?: string;
}) {
  const steps = getOrderJourney(order);

  return (
    <ol className={cn('flex flex-col', className)}>
      {steps.map((step, index) => {
        const next = steps[index + 1];
        const Icon = step.state === 'done' ? Check : STEP_ICON[step.status];
        const srState = STATE_FOR_SCREEN_READERS[step.state];
        return (
          <li
            key={step.status}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {next && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute bottom-1 start-[15px] top-9 w-0.5 rounded-full',
                  next.state === 'upcoming'
                    ? 'bg-brand-petal-100 dark:bg-neutral-800'
                    : 'bg-brand-plum dark:bg-pink-400',
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                CIRCLE_CLASS[step.state],
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0 pt-1">
              <p
                className={cn(
                  'text-sm font-medium',
                  step.state === 'upcoming'
                    ? 'text-brand-mauve dark:text-neutral-500'
                    : 'text-brand-ink dark:text-neutral-50',
                  step.state === 'stopped' &&
                    'text-brand-error dark:text-red-300',
                )}
              >
                {step.label}
                {srState && <span className="sr-only">, {srState}</span>}
              </p>
              {step.reachedAt && (
                <p className="text-brand-mauve text-xs dark:text-neutral-400">
                  <time dateTime={step.reachedAt}>
                    {formatOrderDateTime(step.reachedAt)}
                  </time>
                </p>
              )}
              {step.note && (
                <p className="text-brand-ink mt-1 text-sm dark:text-neutral-300">
                  {step.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
