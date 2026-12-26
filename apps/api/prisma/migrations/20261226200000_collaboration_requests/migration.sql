-- People with an audience leave their email and account on the store, and
-- staff contact them about advertising.

-- CreateEnum
CREATE TYPE "CollaborationStatus" AS ENUM ('NEW', 'CONTACTED', 'AGREED', 'DECLINED');

-- CreateTable
CREATE TABLE "collaboration_requests" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "followers" INTEGER NOT NULL,
    "status" "CollaborationStatus" NOT NULL DEFAULT 'NEW',
    "note" TEXT NOT NULL DEFAULT '',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collaboration_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "collaboration_requests_storeId_status_requestedAt_idx" ON "collaboration_requests"("storeId", "status", "requestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "collaboration_requests_storeId_email_platform_username_key" ON "collaboration_requests"("storeId", "email", "platform", "username");

-- AddForeignKey
ALTER TABLE "collaboration_requests" ADD CONSTRAINT "collaboration_requests_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

