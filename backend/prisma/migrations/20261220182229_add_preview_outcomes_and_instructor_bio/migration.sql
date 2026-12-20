-- AlterTable
ALTER TABLE "courses" ADD COLUMN "learningOutcomes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "lessons" ADD COLUMN "isPreview" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users" ADD COLUMN "headline" VARCHAR(255),
ADD COLUMN "bio" TEXT;
