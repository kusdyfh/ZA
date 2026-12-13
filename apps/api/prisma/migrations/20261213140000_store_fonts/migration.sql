-- The Arabic fonts of the storefront, picked from the admin.
-- One row per store, holding only the roles whose font differs from the
-- default; no row means every role uses its default font.

-- CreateTable
CREATE TABLE "store_fonts" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "fonts" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_fonts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "store_fonts_storeId_key" ON "store_fonts"("storeId");

-- AddForeignKey
ALTER TABLE "store_fonts" ADD CONSTRAINT "store_fonts_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
