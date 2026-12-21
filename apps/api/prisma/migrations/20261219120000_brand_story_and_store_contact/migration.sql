-- The homepage book becomes the brand's story, written from the admin, and
-- the store's contact details and social links become editable.
-- One row per store in each table, holding the whole document as last
-- saved; no row means the defaults in @za/shared (brand-story.ts,
-- store-contact.ts).

-- CreateTable
CREATE TABLE "brand_stories" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "story" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brand_stories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_contacts" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "contact" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "brand_stories_storeId_key" ON "brand_stories"("storeId");

-- CreateIndex
CREATE UNIQUE INDEX "store_contacts_storeId_key" ON "store_contacts"("storeId");

-- AddForeignKey
ALTER TABLE "brand_stories" ADD CONSTRAINT "brand_stories_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_contacts" ADD CONSTRAINT "store_contacts_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
