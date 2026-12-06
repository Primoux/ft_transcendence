/*
  Warnings:

  - You are about to drop the column `updatedAt` on the `GameSession` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "GameSession" DROP COLUMN "updatedAt",
ADD COLUMN     "elapsedTimeMs" INTEGER;
