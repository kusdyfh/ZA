-- How each Instagram picture sits in its square on the homepage, set by staff:
-- its width in squares, and how far its middle is moved from the square's, in %
-- of the square. All three are NULL until then, and the picture fills the
-- square from its middle, as it did before.

-- AlterTable
ALTER TABLE "instagram_posts" ADD COLUMN     "offsetX" DOUBLE PRECISION,
ADD COLUMN     "offsetY" DOUBLE PRECISION,
ADD COLUMN     "zoom" DOUBLE PRECISION;
