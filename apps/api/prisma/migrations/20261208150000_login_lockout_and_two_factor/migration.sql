-- Security checklist (Dec 2026): two-step verification (TOTP) for staff
-- accounts, and the per-email counter behind the temporary lockout after
-- repeated failed sign-ins. Both are additive; existing rows are unchanged.

-- AlterTable
ALTER TABLE "admin_users" ADD COLUMN     "twoFactorEnabledAt" TIMESTAMP(3),
ADD COLUMN     "twoFactorLastUsedStep" INTEGER,
ADD COLUMN     "twoFactorSecret" TEXT;

-- CreateTable
CREATE TABLE "login_lockouts" (
    "id" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "windowStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedUntil" TIMESTAMP(3),
    "lastFailedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastIpAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "login_lockouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "login_lockouts_lastFailedAt_idx" ON "login_lockouts"("lastFailedAt");

-- CreateIndex
CREATE UNIQUE INDEX "login_lockouts_scope_identifier_key" ON "login_lockouts"("scope", "identifier");

