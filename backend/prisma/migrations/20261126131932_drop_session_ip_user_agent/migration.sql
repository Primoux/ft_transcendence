/*
  Warnings:

  - You are about to drop the column `ip` on the `AuthSession` table. All the data in the column will be lost.
  - You are about to drop the column `userAgent` on the `AuthSession` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "AuthSession" DROP COLUMN "ip",
DROP COLUMN "userAgent";
