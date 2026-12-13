-- The words on the storefront homepage, edited from the admin.
-- One row per store, holding only the texts that differ from the defaults;
-- no row means every section shows its default text.

-- CreateTable
CREATE TABLE "homepage_texts" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "texts" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "homepage_texts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "homepage_texts_storeId_key" ON "homepage_texts"("storeId");

-- AddForeignKey
ALTER TABLE "homepage_texts" ADD CONSTRAINT "homepage_texts_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
