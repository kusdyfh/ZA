-- WhatsApp phone verification was removed: orders need a signed-in customer
-- account instead, with no phone or email verification. The codes were
-- short-lived and single-use, so nothing worth keeping is lost.

-- DropForeignKey
ALTER TABLE "phone_verification_codes" DROP CONSTRAINT "phone_verification_codes_storeId_fkey";

-- DropTable
DROP TABLE "phone_verification_codes";
