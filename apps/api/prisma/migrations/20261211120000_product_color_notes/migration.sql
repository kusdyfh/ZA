-- A short note about one color of one product, shown on the product page
-- when a shopper picks that color (e.g. a later delivery). Additive only.

-- CreateTable
CREATE TABLE "product_color_notes" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "colorId" TEXT NOT NULL,
    "note" TEXT NOT NULL,

    CONSTRAINT "product_color_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_color_notes_colorId_idx" ON "product_color_notes"("colorId");

-- CreateIndex
CREATE UNIQUE INDEX "product_color_notes_productId_colorId_key" ON "product_color_notes"("productId", "colorId");

-- AddForeignKey
ALTER TABLE "product_color_notes" ADD CONSTRAINT "product_color_notes_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_color_notes" ADD CONSTRAINT "product_color_notes_colorId_fkey" FOREIGN KEY ("colorId") REFERENCES "colors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
