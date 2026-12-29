-- AlterEnum
ALTER TYPE "ActivityType" ADD VALUE 'MESSENGER';
ALTER TYPE "ActivityType" ADD VALUE 'INSTAGRAM';
ALTER TYPE "ActivityType" ADD VALUE 'LINKEDIN';
ALTER TYPE "ActivityType" ADD VALUE 'PORTAL';

-- AlterTable
ALTER TABLE "Business" ADD COLUMN "interests" TEXT[];

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN "key" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_key_key" ON "Notification"("userId", "key");
