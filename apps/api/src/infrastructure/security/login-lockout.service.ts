import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  OUTBOX_REPOSITORY,
  type OutboxRepository,
} from '../events/outbox.repository';
import { EVENT_TYPES } from '../events/domain-events';
import { StoreContext } from '../store/store-context.service';
import { SecurityEventLogger } from './security-event-logger';
import { TooManyLoginAttemptsError } from './too-many-login-attempts.error';

export type LoginScope = 'STAFF' | 'CUSTOMER';

export interface LoginAttempt {
  scope: LoginScope;
  /** As typed; trimmed and lower-cased here. */
  email: string;
  ipAddress?: string | null;
}

/** 5 failed sign-ins within 15 minutes lock that email for 15 minutes. */
export const LOGIN_LOCKOUT_POLICY = {
  MAX_FAILURES: 5,
  WINDOW_MS: 15 * 60 * 1000,
  LOCK_MS: 15 * 60 * 1000,
  /** Rows untouched for this long are deleted whenever a new lock is set. */
  STALE_AFTER_MS: 24 * 60 * 60 * 1000,
} as const;

function normalise(email: string): string {
  return email.trim().toLowerCase().slice(0, 320);
}

/**
 * The temporary lockout after repeated failed sign-ins, shared by staff
 * and customer login (and staff two-step-verification codes). Counted per
 * email, not per IP — the per-IP side is the throttler's job — and for
 * unknown emails too, so being locked reveals nothing about which emails
 * have accounts. Stored in Postgres, so it holds across restarts and
 * across several API instances.
 *
 * Locking also writes an `AccountLocked` outbox event, which the worker
 * turns into an alert email to the store's admin address.
 */
@Injectable()
export class LoginLockoutService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(OUTBOX_REPOSITORY) private readonly outbox: OutboxRepository,
    private readonly storeContext: StoreContext,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  /**
   * Throws TooManyLoginAttemptsError while the email is locked. Call it
   * before checking the password, so a correct password is turned away
   * too until the lock ends.
   */
  async assertNotLocked(
    attempt: LoginAttempt,
    now: Date = new Date(),
  ): Promise<void> {
    const identifier = normalise(attempt.email);
    const row = await this.prisma.loginLockout.findUnique({
      where: { scope_identifier: { scope: attempt.scope, identifier } },
    });
    if (row?.lockedUntil && row.lockedUntil > now) {
      this.securityEvents.record('login.blocked', {
        actorType: attempt.scope,
        email: identifier,
        ipAddress: attempt.ipAddress ?? null,
      });
      throw new TooManyLoginAttemptsError(
        Math.ceil((row.lockedUntil.getTime() - now.getTime()) / 1000),
      );
    }
  }

  /**
   * Counts one failed attempt. Returns the error to throw when this failure
   * is the one that locks the email, otherwise null (the caller then throws
   * its usual "wrong email or password").
   */
  async recordFailure(
    attempt: LoginAttempt,
    now: Date = new Date(),
  ): Promise<TooManyLoginAttemptsError | null> {
    const identifier = normalise(attempt.email);
    const ipAddress = attempt.ipAddress ?? null;
    let row = await this.prisma.loginLockout.upsert({
      where: { scope_identifier: { scope: attempt.scope, identifier } },
      create: {
        scope: attempt.scope,
        identifier,
        failedCount: 1,
        windowStartedAt: now,
        lastFailedAt: now,
        lastIpAddress: ipAddress,
      },
      update: {
        failedCount: { increment: 1 },
        lastFailedAt: now,
        lastIpAddress: ipAddress,
      },
    });
    if (
      row.windowStartedAt.getTime() <=
      now.getTime() - LOGIN_LOCKOUT_POLICY.WINDOW_MS
    ) {
      // The earlier failures are older than the window: this one starts a new count.
      row = await this.prisma.loginLockout.update({
        where: { id: row.id },
        data: { failedCount: 1, windowStartedAt: now },
      });
    }
    if (row.failedCount < LOGIN_LOCKOUT_POLICY.MAX_FAILURES) {
      return null;
    }

    const failedAttempts = row.failedCount;
    const lockedUntil = new Date(now.getTime() + LOGIN_LOCKOUT_POLICY.LOCK_MS);
    const storeId = await this.storeContext.getCurrentStoreId();
    const lockedNow = await this.prisma.$transaction(async (tx) => {
      // Conditional, so two simultaneous failures lock (and alert) only once.
      const locked = await tx.loginLockout.updateMany({
        where: {
          id: row.id,
          OR: [{ lockedUntil: null }, { lockedUntil: { lte: now } }],
        },
        // The count restarts from the end of the lock.
        data: { lockedUntil, failedCount: 0, windowStartedAt: lockedUntil },
      });
      if (locked.count === 0) {
        return false;
      }
      await this.outbox.writeInTransaction(tx, {
        storeId,
        eventType: EVENT_TYPES.ACCOUNT_LOCKED,
        aggregateId: row.id,
        aggregateType: 'LoginLockout',
        payload: {
          accountType: attempt.scope,
          email: identifier,
          failedAttempts,
          lockedUntil: lockedUntil.toISOString(),
          ipAddress,
        },
      });
      return true;
    });
    if (lockedNow) {
      this.securityEvents.record('account.locked', {
        actorType: attempt.scope,
        email: identifier,
        ipAddress,
        failedAttempts,
        lockedUntil: lockedUntil.toISOString(),
      });
      await this.prisma.loginLockout.deleteMany({
        where: {
          lastFailedAt: {
            lt: new Date(now.getTime() - LOGIN_LOCKOUT_POLICY.STALE_AFTER_MS),
          },
          OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }],
        },
      });
    }
    return new TooManyLoginAttemptsError(LOGIN_LOCKOUT_POLICY.LOCK_MS / 1000);
  }

  /** A successful sign-in clears the email's count. */
  async recordSuccess(attempt: LoginAttempt): Promise<void> {
    await this.prisma.loginLockout.deleteMany({
      where: { scope: attempt.scope, identifier: normalise(attempt.email) },
    });
  }
}
