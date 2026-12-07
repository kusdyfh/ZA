import {
  countPieces,
  describeDeliveryEstimate,
  describePayment,
  getOrderJourney,
  orderStatusKind,
  summarizeItems,
} from './order-status';
import type { OrderStatus, OrderStatusHistoryEntry } from './types';

function history(
  ...steps: [OrderStatus, string, (string | null)?][]
): OrderStatusHistoryEntry[] {
  return steps.map(([status, createdAt, note = null]) => ({
    id: `history-${status}`,
    status,
    createdAt,
    note,
  }));
}

const PLACED = history(
  ['PENDING', '2026-12-08T00:48:55Z'],
  ['CONFIRMED', '2026-12-08T00:48:56Z', 'Order confirmed (Cash on Delivery).'],
);

describe('getOrderJourney', () => {
  it('marks the stage the order is at as current, the ones behind it done and the rest upcoming', () => {
    const steps = getOrderJourney({
      status: 'PACKED',
      statusHistory: [
        ...PLACED,
        ...history(
          ['PREPARING', '2026-12-08T09:00:00Z'],
          ['PACKED', '2026-12-08T12:00:00Z', 'Gift-wrapped as asked.'],
        ),
      ],
    });

    expect(steps.map((step) => [step.label, step.state])).toEqual([
      ['Confirmed', 'done'],
      ['Preparing', 'done'],
      ['Packed', 'current'],
      ['On the way', 'upcoming'],
      ['Delivered', 'upcoming'],
    ]);
    expect(steps[0]).toMatchObject({
      reachedAt: '2026-12-08T00:48:56Z',
      note: 'Order confirmed (Cash on Delivery).',
    });
    expect(steps[2]?.note).toBe('Gift-wrapped as asked.');
    expect(steps[3]?.reachedAt).toBeNull();
  });

  it('shows a just-placed order at its first stage', () => {
    const steps = getOrderJourney({
      status: 'CONFIRMED',
      statusHistory: PLACED,
    });

    expect(steps.map((step) => step.state)).toEqual([
      'current',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
  });

  it('has no current stage before the order is confirmed', () => {
    const steps = getOrderJourney({
      status: 'PENDING',
      statusHistory: history(['PENDING', '2026-12-08T00:48:55Z']),
    });

    expect(steps.every((step) => step.state === 'upcoming')).toBe(true);
  });

  it('shows every stage done once delivered', () => {
    const steps = getOrderJourney({
      status: 'DELIVERED',
      statusHistory: [
        ...PLACED,
        ...history(
          ['PREPARING', '2026-12-08T09:00:00Z'],
          ['PACKED', '2026-12-08T12:00:00Z'],
          ['SHIPPED', '2026-12-09T08:00:00Z'],
          ['DELIVERED', '2026-12-10T15:30:00Z'],
        ),
      ],
    });

    expect(steps.map((step) => step.state)).toEqual([
      'done',
      'done',
      'done',
      'done',
      'done',
    ]);
    expect(steps[4]?.reachedAt).toBe('2026-12-10T15:30:00Z');
  });

  it('ends a cancelled order where it was cancelled, with the reason', () => {
    const steps = getOrderJourney({
      status: 'CANCELLED',
      statusHistory: [
        ...PLACED,
        ...history(
          ['PREPARING', '2026-12-08T09:00:00Z'],
          ['CANCELLED', '2026-12-08T10:00:00Z', 'Out of stock in your size.'],
        ),
      ],
    });

    expect(steps.map((step) => [step.label, step.state])).toEqual([
      ['Confirmed', 'done'],
      ['Preparing', 'done'],
      ['Cancelled', 'stopped'],
    ]);
    expect(steps[2]).toMatchObject({
      reachedAt: '2026-12-08T10:00:00Z',
      note: 'Out of stock in your size.',
    });
  });

  it('adds the return after the full journey of a returned order', () => {
    const steps = getOrderJourney({
      status: 'RETURNED',
      statusHistory: [
        ...PLACED,
        ...history(
          ['PREPARING', '2026-12-08T09:00:00Z'],
          ['PACKED', '2026-12-08T12:00:00Z'],
          ['SHIPPED', '2026-12-09T08:00:00Z'],
          ['DELIVERED', '2026-12-10T15:30:00Z'],
          ['RETURNED', '2026-12-12T11:00:00Z'],
        ),
      ],
    });

    expect(steps.map((step) => [step.label, step.state])).toEqual([
      ['Confirmed', 'done'],
      ['Preparing', 'done'],
      ['Packed', 'done'],
      ['On the way', 'done'],
      ['Delivered', 'done'],
      ['Returned', 'stopped'],
    ]);
  });
});

describe('orderStatusKind', () => {
  it.each<[OrderStatus, string]>([
    ['PENDING', 'active'],
    ['CONFIRMED', 'active'],
    ['PREPARING', 'active'],
    ['PACKED', 'active'],
    ['SHIPPED', 'active'],
    ['DELIVERED', 'delivered'],
    ['CANCELLED', 'closed'],
    ['RETURNED', 'closed'],
  ])('treats %s as %s', (status, kind) => {
    expect(orderStatusKind(status)).toBe(kind);
  });
});

describe('summarizeItems', () => {
  const item = (productNameSnapshot: string) => ({ productNameSnapshot });

  it('names one or two items in full', () => {
    expect(summarizeItems([item('Abaya')])).toBe('Abaya');
    expect(summarizeItems([item('Abaya'), item('Scarf')])).toBe(
      'Abaya and Scarf',
    );
  });

  it('names the first two and counts the rest', () => {
    expect(
      summarizeItems([item('Abaya'), item('Scarf'), item('Bag'), item('Pin')]),
    ).toBe('Abaya, Scarf and 2 more');
  });
});

describe('countPieces', () => {
  it('counts every piece, not every line', () => {
    expect(countPieces([{ quantity: 2 }, { quantity: 1 }])).toBe(3);
  });
});

describe('describePayment', () => {
  it('describes cash on delivery that is still to be paid', () => {
    expect(
      describePayment({
        paymentMethod: 'COD',
        paymentStatus: 'AWAITING_COLLECTION',
      }),
    ).toBe('Cash on delivery · Pay when it arrives');
  });

  it('describes a paid order', () => {
    expect(
      describePayment({ paymentMethod: 'COD', paymentStatus: 'PAID' }),
    ).toBe('Cash on delivery · Paid');
  });

  it('falls back to the method alone for a status it does not know', () => {
    expect(
      describePayment({ paymentMethod: 'COD', paymentStatus: 'SOMETHING_NEW' }),
    ).toBe('Cash on delivery');
  });
});

describe('describeDeliveryEstimate', () => {
  it('gives a range', () => {
    expect(describeDeliveryEstimate({ minDays: 2, maxDays: 4 })).toBe(
      'Delivery usually takes 2–4 days.',
    );
  });

  it('gives a single figure when the range is one day wide', () => {
    expect(describeDeliveryEstimate({ minDays: 1, maxDays: 1 })).toBe(
      'Delivery usually takes 1 day.',
    );
    expect(describeDeliveryEstimate({ minDays: 3, maxDays: 3 })).toBe(
      'Delivery usually takes 3 days.',
    );
  });
});
