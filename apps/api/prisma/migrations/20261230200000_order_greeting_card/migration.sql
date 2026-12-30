-- What the customer wrote for the greeting card in her box; null is the card
-- with the store's own words.

-- AlterTable
ALTER TABLE "orders" ADD COLUMN "greetingCardMessage" TEXT;
