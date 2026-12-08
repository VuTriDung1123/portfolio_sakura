-- Non-destructive sync: ensure shared Guestbook & Admin tables exist and add performance indexes.
CREATE TABLE IF NOT EXISTS "Guestbook" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "icon" TEXT NOT NULL,
  "row" INTEGER NOT NULL DEFAULT 0,
  "col" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Guestbook_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Admin" (
  "id" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "password" TEXT NOT NULL,

  CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Admin_username_key" ON "Admin"("username");

CREATE INDEX IF NOT EXISTS "Post_tag_createdAt_idx" ON "Post"("tag", "createdAt");
CREATE INDEX IF NOT EXISTS "Post_createdAt_idx" ON "Post"("createdAt");
CREATE INDEX IF NOT EXISTS "Visit_createdAt_idx" ON "Visit"("createdAt");
CREATE INDEX IF NOT EXISTS "Visit_lang_idx" ON "Visit"("lang");
CREATE INDEX IF NOT EXISTS "ChatLog_createdAt_idx" ON "ChatLog"("createdAt");
CREATE INDEX IF NOT EXISTS "Guestbook_row_col_idx" ON "Guestbook"("row", "col");
CREATE INDEX IF NOT EXISTS "Guestbook_createdAt_idx" ON "Guestbook"("createdAt");
