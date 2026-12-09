import type { PrismaService } from '../prisma/prisma.service';
import type { OutboxRepository } from '../events/outbox.repository';
import type { StoreContext } from '../store/store-context.service';
import { EVENT_TYPES } from '../events/domain-events';
import {
  LOGIN_LOCKOUT_POLICY,
  LoginLockoutService,
} from './login-lockout.service';
import type { SecurityEventLogger } from './security-event-logger';
import { TooManyLoginAttemptsError } from './too-many-login-attempts.error';

interface Row {
  id: string;
  scope: string;
  identifier: string;
  failedCount: number;
  windowStartedAt: Date;
  lockedUntil: Date | null;
  lastFailedAt: Date;
  lastIpAddress: string | null;
}

/** Just enough of Prisma's `loginLockout` delegate, in memory. */
function buildFakePrisma() {
  const rows: Row[] = [];
  let nextId = 1;
  const matches = (row: Row, where: Record<string, unknown>): boolean =>
    Object.entries(where).every(([key, value]) => {
      if (key === 'OR') {
        return (value as Record<string, unknown>[]).some((clause) =>
          matches(row, clause),
        );
      }
      const actual = row[key as keyof Row];
      if (value === null) return actual === null;
      if (value && typeof value === 'object' && !(value instanceof Date)) {
        const condition = value as { lt?: Date; lte?: Date };
        if (!(actual instanceof Date)) return false;
        if (condition.lt) return actual < condition.lt;
        if (condition.lte) return actual <= condition.lte;
      }
      return actual instanceof Date && value instanceof Date
        ? actual.getTime() === value.getTime()
        : actual === value;
    });
  const apply = (row: Row, data: Record<string, unknown>): Row => {
    for (const [key, value] of Object.entries(data)) {
      if (value && typeof value === 'object' && 'increment' in value) {
        const numbers = row as unknown as Record<string, number>;
        numbers[key] =
          (numbers[key] ?? 0) + (value as { increment: number }).increment;
      } else {
        (row as unknown as Record<string, unknown>)[key] = value;
      }
    }
    return { ...row };
  };
  const delegate = {
    findUnique: jest.fn(
      ({
        where,
      }: {
        where: { scope_identifier: { scope: string; identifier: string } };
      }) => {
        const key = where.scope_identifier;
        const row = rows.find(
          (r) => r.scope === key.scope && r.identifier === key.identifier,
        );
        return Promise.resolve(row ? { ...row } : null);
      },
    ),
    upsert: jest.fn(
      (args: {
        where: { scope_identifier: { scope: string; identifier: string } };
        create: Partial<Row>;
        update: Record<string, unknown>;
      }) => {
        const key = args.where.scope_identifier;
        const row = rows.find(
          (r) => r.scope === key.scope && r.identifier === key.identifier,
        );
        if (row) return Promise.resolve(apply(row, args.update));
        const created = {
          id: `row-${nextId++}`,
          lockedUntil: null,
          lastIpAddress: null,
          ...args.create,
        } as Row;
        rows.push(created);
        return Promise.resolve({ ...created });
      },
    ),
    update: jest.fn(
      ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const row = rows.find((r) => r.id === where.id);
        if (!row) return Promise.reject(new Error('not found'));
        return Promise.resolve(apply(row, data));
      },
    ),
    updateMany: jest.fn(
      ({
        where,
        data,
      }: {
        where: Record<string, unknown>;
        data: Record<string, unknown>;
      }) => {
        const hits = rows.filter((row) => matches(row, where));
        hits.forEach((row) => apply(row, data));
        return Promise.resolve({ count: hits.length });
      },
    ),
    deleteMany: jest.fn(({ where }: { where: Record<string, unknown> }) => {
      const before = rows.length;
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (matches(rows[i]!, where)) rows.splice(i, 1);
      }
      return Promise.resolve({ count: before - rows.length });
    }),
  };
  const prisma = {
    loginLockout: delegate,
    $transaction: jest.fn(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({ loginLockout: delegate }),
    ),
  };
  return { prisma, rows };
}

describe('LoginLockoutService', () => {
  const attempt = {
    scope: 'STAFF' as const,
    email: '  Jane@Example.com ',
    ipAddress: '203.0.113.7',
  };
  const start = new Date('2026-12-08T12:00:00.000Z');
  const at = (minutes: number): Date =>
    new Date(start.getTime() + minutes * 60_000);

  let fake: ReturnType<typeof buildFakePrisma>;
  let outbox: jest.Mocked<Pick<OutboxRepository, 'writeInTransaction'>>;
  let securityEvents: jest.Mocked<Pick<SecurityEventLogger, 'record'>>;
  let service: LoginLockoutService;

  beforeEach(() => {
    fake = buildFakePrisma();
    outbox = { writeInTransaction: jest.fn().mockResolvedValue(undefined) };
    securityEvents = { record: jest.fn() };
    service = new LoginLockoutService(
      fake.prisma as unknown as PrismaService,
      outbox as unknown as OutboxRepository,
      {
        getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
      } as unknown as StoreContext,
      securityEvents as unknown as SecurityEventLogger,
    );
  });

  async function failTimes(
    count: number,
    minute = 0,
  ): Promise<(TooManyLoginAttemptsError | null)[]> {
    const results: (TooManyLoginAttemptsError | null)[] = [];
    for (let i = 0; i < count; i += 1) {
      results.push(await service.recordFailure(attempt, at(minute)));
    }
    return results;
  }

  it('locks on the 5th failure within 15 minutes, and only then', async () => {
    const results = await failTimes(LOGIN_LOCKOUT_POLICY.MAX_FAILURES);

    expect(results.slice(0, 4)).toEqual([null, null, null, null]);
    expect(results[4]).toBeInstanceOf(TooManyLoginAttemptsError);
    await expect(service.assertNotLocked(attempt, at(1))).rejects.toThrow(
      TooManyLoginAttemptsError,
    );
  });

  it('stores the email trimmed and lower-cased, so case tricks share one count', async () => {
    await service.recordFailure(attempt, start);
    await service.recordFailure(
      { ...attempt, email: 'JANE@example.COM' },
      start,
    );

    expect(fake.rows).toHaveLength(1);
    expect(fake.rows[0]).toMatchObject({
      identifier: 'jane@example.com',
      failedCount: 2,
    });
  });

  it('writes one AccountLocked alert event and a security log line when it locks', async () => {
    await failTimes(5);

    const expectedPayload: unknown = expect.objectContaining({
      accountType: 'STAFF',
      email: 'jane@example.com',
      failedAttempts: 5,
      ipAddress: '203.0.113.7',
    });
    expect(outbox.writeInTransaction).toHaveBeenCalledTimes(1);
    expect(outbox.writeInTransaction).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        storeId: 'store-1',
        eventType: EVENT_TYPES.ACCOUNT_LOCKED,
        payload: expectedPayload,
      }),
    );
    expect(securityEvents.record).toHaveBeenCalledWith(
      'account.locked',
      expect.anything(),
    );
  });

  it('lifts the lock after 15 minutes', async () => {
    await failTimes(5);

    await expect(service.assertNotLocked(attempt, at(14))).rejects.toThrow(
      TooManyLoginAttemptsError,
    );
    await expect(
      service.assertNotLocked(attempt, at(15)),
    ).resolves.toBeUndefined();
  });

  it('starts a new count when earlier failures are older than the window', async () => {
    await failTimes(4, 0);
    const result = await service.recordFailure(attempt, at(16));

    expect(result).toBeNull();
    expect(fake.rows[0]).toMatchObject({ failedCount: 1 });
  });

  it('clears the count after a successful sign-in', async () => {
    await failTimes(4);
    await service.recordSuccess(attempt);

    expect(fake.rows).toHaveLength(0);
    expect(await service.recordFailure(attempt, at(1))).toBeNull();
  });

  it('keeps staff and customer counts apart', async () => {
    await failTimes(5);

    await expect(
      service.assertNotLocked({ ...attempt, scope: 'CUSTOMER' }, at(1)),
    ).resolves.toBeUndefined();
  });
});
