ALTER TABLE "User"
ADD COLUMN "clerkUserId" TEXT,
DROP COLUMN "passwordHash";

CREATE UNIQUE INDEX "User_clerkUserId_key" ON "User"("clerkUserId");
