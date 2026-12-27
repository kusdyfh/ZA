-- The store's dolls: a homepage placement that makes a product a doll, and
-- the words and the discount staff set for them.

-- AlterEnum
ALTER TYPE "ProductPlacement" ADD VALUE 'DOLL_CABINET';

-- CreateTable
CREATE TABLE "doll_settings" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "settings" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doll_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "doll_settings_storeId_key" ON "doll_settings"("storeId");

-- AddForeignKey
ALTER TABLE "doll_settings" ADD CONSTRAINT "doll_settings_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
