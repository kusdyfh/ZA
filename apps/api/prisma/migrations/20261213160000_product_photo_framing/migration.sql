-- How each product photo sits in the storefront's 3:4 frame, set by staff so
-- a product's photos match: its zoom (1 = the whole photo) and how far it is
-- moved, in % of the frame's width and height. Existing photos keep showing
-- whole.

-- AlterTable
ALTER TABLE "product_media" ADD COLUMN     "offsetX" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "offsetY" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "zoom" DOUBLE PRECISION NOT NULL DEFAULT 1;
