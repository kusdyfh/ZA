import type { ActorType, ActorRef } from '@za/types';
import type { Email } from '../value-objects/email.vo';
import { InvalidAdminUserNameError } from '../errors/identity.errors';

export interface AdminUserProps {
  id: string;
  name: string;
  email: Email;
  passwordHash: string;
  roleId: string;
  isActive: boolean;
  deactivatedAt: Date | null;
  /**
   * Two-step verification (TOTP). The secret is encrypted by the auth
   * module before it gets here; it is set while setting up and only
   * enforced once `twoFactorEnabledAt` is set. Optional so existing
   * callers that build an AdminUser need not pass them.
   */
  twoFactorSecret?: string | null;
  twoFactorEnabledAt?: Date | null;
  /** The last accepted 30-second code step — a code is never accepted twice. */
  twoFactorLastUsedStep?: number | null;
  createdByActorId: string | null;
  createdByActorType: ActorType;
  updatedByActorId: string | null;
  updatedByActorType: ActorType;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * The staff-account entity ("User Domain"). Exactly one Role per user —
 * see docs/product/23-ROLES-PERMISSIONS.md. Actor attribution on every
 * mutation follows the polymorphic shape from
 * docs/v2/adr/0005-actor-reference-model.md.
 *
 * New instances are produced by the repository (see
 * AdminUserRepository.create), not by a public constructor here —
 * assigning an id/createdAt/updatedAt before the row actually exists in
 * Postgres would be misleading. `reconstitute` is for rebuilding an
 * entity that's already persisted.
 */
export class AdminUser {
  private constructor(private props: AdminUserProps) {}

  static reconstitute(props: AdminUserProps): AdminUser {
    return new AdminUser(props);
  }

  static validateName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new InvalidAdminUserNameError();
    }
    return trimmed;
  }

  deactivate(actor: ActorRef): void {
    if (!this.props.isActive) {
      return;
    }
    this.props.isActive = false;
    this.props.deactivatedAt = new Date();
    this.recordActor(actor);
  }

  activate(actor: ActorRef): void {
    if (this.props.isActive) {
      return;
    }
    this.props.isActive = true;
    this.props.deactivatedAt = null;
    this.recordActor(actor);
  }

  changeRole(roleId: string, actor: ActorRef): void {
    this.props.roleId = roleId;
    this.recordActor(actor);
  }

  /** Epic 7 (Authentication & Authorization) — self-service change or a completed reset. */
  changePassword(newPasswordHash: string, actor: ActorRef): void {
    this.props.passwordHash = newPasswordHash;
    this.recordActor(actor);
  }

  /** Stores a new (encrypted) secret, not yet enforced — EnableTwoFactorUseCase turns it on once a code from it checks out. */
  startTwoFactorSetup(encryptedSecret: string): void {
    this.props.twoFactorSecret = encryptedSecret;
    this.props.twoFactorEnabledAt = null;
    this.props.twoFactorLastUsedStep = null;
  }

  enableTwoFactor(usedStep: number, now: Date = new Date()): void {
    this.props.twoFactorEnabledAt = now;
    this.props.twoFactorLastUsedStep = usedStep;
  }

  /** Remembers the step of a code just accepted, so the same code can't be used again. */
  recordTwoFactorUse(usedStep: number): void {
    this.props.twoFactorLastUsedStep = usedStep;
  }

  disableTwoFactor(): void {
    this.props.twoFactorSecret = null;
    this.props.twoFactorEnabledAt = null;
    this.props.twoFactorLastUsedStep = null;
  }

  private recordActor(actor: ActorRef): void {
    this.props.updatedByActorId = actor.actorId;
    this.props.updatedByActorType = actor.actorType;
    this.props.updatedAt = new Date();
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get email(): Email {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get roleId(): string {
    return this.props.roleId;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get deactivatedAt(): Date | null {
    return this.props.deactivatedAt;
  }

  get twoFactorEnabled(): boolean {
    return Boolean(this.props.twoFactorEnabledAt && this.props.twoFactorSecret);
  }

  get twoFactorEnabledAt(): Date | null {
    return this.props.twoFactorEnabledAt ?? null;
  }

  /** Encrypted; also set (without being enforced) while setup is in progress. */
  get twoFactorSecret(): string | null {
    return this.props.twoFactorSecret ?? null;
  }

  get twoFactorLastUsedStep(): number | null {
    return this.props.twoFactorLastUsedStep ?? null;
  }

  toProps(): AdminUserProps {
    return { ...this.props };
  }
}
