-- AlterTable
ALTER TABLE "GameSession" ADD COLUMN     "wonAt" TIMESTAMP(3);

-- Backfill existing won sessions
UPDATE "GameSession"
SET "wonAt" = COALESCE(
  "createdAt" + ("elapsedTimeMs" * interval '1 millisecond'),
  "createdAt"
)
WHERE "status" = 'WON' AND "wonAt" IS NULL;