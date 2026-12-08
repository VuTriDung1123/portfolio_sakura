-- Sync Post columns with prisma/schema.prisma (idempotent for both fresh and db-pushed DBs)
ALTER TABLE "Post"
  ADD COLUMN IF NOT EXISTS "titleEn" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "titleJp" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "contentEn" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "contentJp" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Post"
  DROP COLUMN IF EXISTS "language";

ALTER TABLE "Post"
  ALTER COLUMN "images" SET DEFAULT '[]';

-- CreateTable PageSection
CREATE TABLE IF NOT EXISTS "PageSection" (
  "id" TEXT NOT NULL,
  "sectionKey" TEXT NOT NULL,
  "contentEn" TEXT NOT NULL,
  "contentVi" TEXT NOT NULL,
  "contentJp" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PageSection_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PageSection_sectionKey_key" ON "PageSection"("sectionKey");

-- CreateTable Visit
CREATE TABLE IF NOT EXISTS "Visit" (
  "id" TEXT NOT NULL,
  "lang" TEXT NOT NULL,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable ChatLog
CREATE TABLE IF NOT EXISTS "ChatLog" (
  "id" TEXT NOT NULL,
  "mode" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "response" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ChatLog_pkey" PRIMARY KEY ("id")
);
