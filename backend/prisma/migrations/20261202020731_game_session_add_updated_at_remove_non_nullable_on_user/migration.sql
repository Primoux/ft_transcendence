/*
  Warnings:

  - A unique constraint covering the columns `[mode,date]` on the table `DailyGame` will be added. If there are existing duplicate values, this will fail.
  - Made the column `userId` on table `GameSession` required. This step will fail if there are existing NULL values in that column.

*/
-- DropIndex
DROP INDEX "DailyGame_date_mode_key";

-- AlterTable
ALTER TABLE "Friendship" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "GameSession" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "userId" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "DailyGame_mode_date_key" ON "DailyGame"("mode", "date");
